// Integration test against a dedicated Neon branch and a running Next.js server.
// OAuth is replaced with signed, fictitious NextAuth sessions, not real accounts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { encode } from 'next-auth/jwt';
import { neon } from '@neondatabase/serverless';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE
  ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const base = process.env.TEST_BASE_URL || 'http://localhost:3011';
assert(process.env.DATABASE_URL && process.env.NEXTAUTH_SECRET, 'Test environment required');
const sql = neon(process.env.DATABASE_URL);
// Never run the fixture writes against the application's normal environment.
assert(process.env.RIDESHARE_TEST_BRANCH === 'java-11-njoftimet-test', 'Dedicated test branch required');
const run = String(Date.now());
const driverId = run + '1';
const passengerId = run + '2';
const otherId = run + '3';
const trips = [1, 2, 3, 4].map(i => 'W11-' + run + '-' + i);
await sql.query('INSERT INTO profilet (github_id,emri,roli) VALUES ($1,$2,$3),($4,$5,$6),($7,$8,$9)',
  [driverId, 'Shoferi W11', 'shofer', passengerId, 'Udhetari W11', 'udhetar', otherId, 'Tjetri W11', 'udhetar']);
for (const trip of trips) await sql.query('INSERT INTO udhetimet (id,nisja,destinacioni,ora,vendtakimi,vende,shofer_id) VALUES ($1,$2,$3,$4,$5,2,$6)',
  [trip, 'Prishtinë', 'AAB', '08:15', 'Stacioni', driverId]);
const artifacts = path.resolve('artifacts/java11');
fs.mkdirSync(artifacts, { recursive: true });
const executablePath = process.env.BROWSER_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(file => fs.existsSync(file));
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const outcomes = [];

async function session(id, name) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
  const token = await encode({ token: { sub: id, name }, secret: process.env.NEXTAUTH_SECRET, maxAge: 3600 });
  await context.addCookies([{ name: 'next-auth.session-token', value: token, url: base, httpOnly: true, sameSite: 'Lax' }]);
  await context.addInitScript(() => {
    window.w11Toasts = [];
    document.addEventListener('DOMContentLoaded', () => {
      let previous = null;
      let previousId = null;
      new MutationObserver(() => {
        const toast = document.querySelector('[data-testid="notification-toast"]');
        const id = toast?.getAttribute('data-notification-id') || null;
        if (toast && (toast !== previous || id !== previousId)) window.w11Toasts.push(id);
        previous = toast;
        previousId = id;
      }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-notification-id'] });
    });
  });
  return context;
}

async function count(page, expected) {
  await page.waitForFunction(value => document.querySelector('[data-testid="unread-count"]')?.textContent === String(value), expected, { timeout: 30000 });
}
async function post(context, route, data) {
  return context.request.post(base + route, { headers: { origin: base }, data });
}
async function requestTrip(passenger, driver, trip) {
  await passenger.goto(base + '/udhetimi/' + trip);
  await passenger.getByTestId('request-seat').click({ timeout: 30000 });
  await driver.goto(base + '/udhetimi/' + trip);
  const card = driver.locator('[data-request-id]').first();
  await card.waitFor({ timeout: 30000 });
  const id = await card.getAttribute('data-request-id');
  await passenger.getByRole('link', { name: /^Njoftimet / }).click();
  await passenger.waitForURL(base + '/njoftimet');
  await passenger.getByTestId('notifications-list').waitFor({ state: 'attached' });
  return id;
}
async function readAgain(page) {
  const received = page.waitForResponse(r => new URL(r.url()).pathname === '/api/njoftimet' && r.status() === 200);
  await page.getByRole('button', { name: 'Rilexo njoftimet' }).click();
  await received;
}
async function dbNotification(requestId) {
  return (await sql.query('SELECT id::text, read_at::text FROM njoftimet WHERE kerkesa_id=$1::bigint', [requestId]));
}

try {
  const driverContext = await session(driverId, 'Shoferi W11');
  const passengerContext = await session(passengerId, 'Udhetari W11');
  const otherContext = await session(otherId, 'Tjetri W11');
  const driver = await driverContext.newPage();
  const passenger = await passengerContext.newPage();
  await passenger.goto(base + '/njoftimet');
  await count(passenger, 0);
  assert.equal(await passenger.getByTestId('notification-toast').count(), 0);

  const request1 = await requestTrip(passenger, driver, trips[0]);
  await driver.getByRole('button', { name: 'Prano kërkesën' }).click();
  await count(passenger, 1);
  const notification1 = (await dbNotification(request1))[0].id;
  await passenger.getByTestId('notification-toast').waitFor();
  await passenger.screenshot({ path: path.join(artifacts, 'rasti-1.png'), fullPage: true });
  const duplicates = await Promise.all([1, 2].map(() => post(driverContext, '/api/udhetimet/' + trips[0] + '/gjendja', { veprimi: 'prano', kerkesaId: request1 })));
  assert(duplicates.every(r => r.status() === 200));
  await readAgain(passenger);
  await readAgain(passenger);
  assert.equal((await dbNotification(request1)).length, 1);
  assert.equal((await sql.query('SELECT vende FROM udhetimet WHERE id=$1', [trips[0]]))[0].vende, 1);
  assert.equal((await passenger.evaluate(() => window.w11Toasts)).filter(id => id === notification1).length, 1);
  outcomes.push({ case: 1, requestId: request1, notificationId: notification1, rows: 1, unread: 1, duplicateToast: false });

  const otherList = await otherContext.request.get(base + '/api/njoftimet');
  assert.equal(otherList.status(), 200);
  assert.equal((await otherList.json()).njoftimet.length, 0);
  assert.equal((await otherContext.request.get(base + '/api/kerkesat/' + request1)).status(), 404);
  assert.equal((await post(otherContext, '/api/njoftimet/' + notification1 + '/lexuar')).status(), 404);
  const anonymous = await browser.newContext();
  assert.equal((await anonymous.request.get(base + '/api/njoftimet')).status(), 401);
  assert.equal((await anonymous.request.get(base + '/api/kerkesat/' + request1)).status(), 401);
  assert.equal((await post(passengerContext, '/api/njoftimet/0/lexuar')).status(), 400);
  assert.equal((await passengerContext.request.post(base + '/api/njoftimet/' + notification1 + '/lexuar', { headers: { origin: 'https://other.example' } })).status(), 403);

  await passenger.getByTestId('notifications-list').getByRole('link', { name: 'Hap kërkesën K-' + request1 }).click();
  await count(passenger, 0);
  assert.equal(await passenger.getByTestId('request-details').getAttribute('data-request-id'), request1);
  assert.equal(await passenger.getByTestId('request-seats').textContent(), '1');
  const beforeRepeat = (await dbNotification(request1))[0].read_at;
  assert(beforeRepeat);
  assert.equal((await post(passengerContext, '/api/njoftimet/' + notification1 + '/lexuar')).status(), 200);
  assert.equal((await dbNotification(request1))[0].read_at, beforeRepeat);
  await passenger.screenshot({ path: path.join(artifacts, 'rasti-2.png'), fullPage: true });
  await passenger.getByRole('link', { name: '← Kthehu te njoftimet' }).click();
  await passenger.waitForURL(base + '/njoftimet');
  await passenger.reload();
  await count(passenger, 0);
  await passenger.getByTestId('notifications-list').waitFor({ state: 'attached' });
  assert.equal(await passenger.locator('article[data-notification-id]').count(), 1);
  assert.equal(await passenger.getByTestId('notification-toast').count(), 0);
  outcomes.push({ case: 2, requestId: request1, unread: 0, historyRows: 1, readAtPreserved: true });

  const request2 = await requestTrip(passenger, driver, trips[1]);
  await count(passenger, 0);
  await passengerContext.setOffline(true);
  await passenger.getByText('Pa lidhje · pamja e fundit').waitFor();
  await driver.getByRole('button', { name: 'Prano kërkesën' }).click();
  await driver.getByText('U pranua', { exact: true }).waitFor({ timeout: 30000 });
  assert.equal(await passenger.getByTestId('unread-count').textContent(), '0');
  await passengerContext.setOffline(false);
  await count(passenger, 1);
  const notification2 = (await dbNotification(request2))[0].id;
  await passenger.getByTestId('notification-toast').waitFor();
  await readAgain(passenger);
  await readAgain(passenger);
  assert.equal((await dbNotification(request2)).length, 1);
  assert.equal((await passenger.evaluate(() => window.w11Toasts)).filter(id => id === notification2).length, 1);
  await passenger.screenshot({ path: path.join(artifacts, 'rasti-3.png'), fullPage: true });
  outcomes.push({ case: 3, requestId: request2, notificationId: notification2, unread: 1, rows: 1, duplicateToast: false });

  const request3 = await requestTrip(passenger, driver, trips[2]);
  await driver.getByRole('button', { name: 'Prano kërkesën' }).click();
  await count(passenger, 2);
  const notification3 = (await dbNotification(request3))[0].id;
  const blockedRoute = '**/api/njoftimet/' + notification3 + '/lexuar';
  await passenger.route(blockedRoute, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Dështim prove' }) }));
  await passenger.getByTestId('notifications-list').getByRole('link', { name: 'Hap kërkesën K-' + request3 }).click();
  await passenger.getByText(/Nuk u konfirmua leximi/).waitFor();
  await count(passenger, 2);
  assert.equal((await dbNotification(request3))[0].read_at, null);
  await passenger.unroute(blockedRoute);
  await passenger.getByRole('button', { name: 'Provo sërish' }).click();
  await count(passenger, 1);
  assert((await dbNotification(request3))[0].read_at);
  assert.equal((await sql.query('SELECT vende FROM udhetimet WHERE id=$1', [trips[2]]))[0].vende, 1);
  const width = await passenger.evaluate(() => ({ content: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  assert(width.content <= width.viewport);
  outcomes.push({ case: 'failure-and-authorization', unreadOnFailure: 2, unreadAfterRetry: 1, otherUserDenied: true, viewport: width.viewport });
  assert.equal((await post(passengerContext, '/api/udhetimet/' + trips[3] + '/gjendja', { veprimi: 'kerko' })).status(), 200);
  const request4 = (await sql.query('SELECT id::text FROM kerkesat WHERE udhetimi_id=$1', [trips[3]]))[0].id;
  await assert.rejects(sql.transaction([
    sql.query('ALTER TABLE njoftimet ADD CONSTRAINT w11_atomicity_failure CHECK (false) NOT VALID'),
    sql.query('SELECT prano_kerkesen($1,$2::bigint,$3)', [trips[3], request4, driverId]),
  ]), error => error.code === '23514');
  assert.equal((await sql.query('SELECT vende FROM udhetimet WHERE id=$1', [trips[3]]))[0].vende, 2);
  assert.equal((await sql.query('SELECT statusi FROM kerkesat WHERE id=$1', [request4]))[0].statusi, 'ne_pritje');
  assert.equal((await dbNotification(request4)).length, 0);
  outcomes.push({ case: 'transaction-rollback', seats: 2, requestStatus: 'ne_pritje', notificationRows: 0 });
  fs.writeFileSync(path.join(artifacts, 'results.json'), JSON.stringify(outcomes, null, 2));
  console.log(JSON.stringify(outcomes, null, 2));
} finally {
  await browser.close();
}
