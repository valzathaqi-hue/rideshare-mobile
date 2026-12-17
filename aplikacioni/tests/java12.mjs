import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { encode } from 'next-auth/jwt';
import { neon } from '@neondatabase/serverless';
import { chromium } from 'playwright';

assert.equal(process.env.RIDESHARE_TEST_BRANCH, 'java-12-pranimi-test');
const url = new URL(process.env.DATABASE_URL);
assert.equal(url.hostname.replace('-pooler.', '.'), process.env.RIDESHARE_TEST_ENDPOINT);
assert(process.env.NEXTAUTH_SECRET);
assert.equal(process.env.NEON_AUTH_BASE_URL, '');
const sql = neon(process.env.DATABASE_URL);
const direct = new URL(url);
direct.hostname = direct.hostname.replace('-pooler.', '.');
const migrationSql = neon(direct.toString());
const migration = fs.readFileSync('schema-java12.sql', 'utf8');
await migrationSql.transaction(migration.split(/\n(?=CREATE OR REPLACE FUNCTION)/).map(q => migrationSql.query(q)));
await migrationSql.transaction(migration.split(/\n(?=CREATE OR REPLACE FUNCTION)/).map(q => migrationSql.query(q)));
const base = 'http://localhost:3012';
const artifacts = path.resolve('artifacts/java12');
fs.mkdirSync(artifacts, { recursive: true });
const log = fs.openSync(path.join(artifacts, 'server.log'), 'w');
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '3012'], {
  env: { ...process.env, NEXTAUTH_URL: base }, windowsHide: true, stdio: ['ignore', log, log],
});
let browser;
const results = { date: new Date().toISOString(), branch: process.env.RIDESHARE_TEST_BRANCH, cases: [] };
const run = String(Date.now());
const [driver, arta, lira, otherDriver] = [1, 2, 3, 4].map(i => run + i);
const trips = [1, 2, 3, 4, 5].map(i => `W12-${run}-${i}`);
const cookies = {};
for (const id of [driver, arta, lira, otherDriver]) {
  cookies[id] = 'next-auth.session-token=' + await encode({ token: { sub: id, name: 'Test W12' }, secret: process.env.NEXTAUTH_SECRET, maxAge: 3600 });
}
async function post(trip, id, body, origin = base) {
  const start = Date.now();
  const response = await fetch(`${base}/api/udhetimet/${trip}/gjendja`, {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json', ...(id ? { cookie: cookies[id] } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body), signal: AbortSignal.timeout(30000),
  });
  return { status: response.status, body: await response.json(), start, end: Date.now() };
}
const accept = (trip, request, id = driver, extra = {}) => post(trip, id, { veprimi: 'prano', kerkesaId: request, ...extra });
async function state(trip) {
  return (await sql.query(`SELECT u.vende, COALESCE(jsonb_agg(jsonb_build_object(
    'id',k.id::text,'statusi',k.statusi,'pranuar_me',k.pranuar_me) ORDER BY k.id)
    FILTER (WHERE k.id IS NOT NULL),'[]') AS kerkesat FROM udhetimet u
    LEFT JOIN kerkesat k ON k.udhetimi_id=u.id WHERE u.id=$1 GROUP BY u.id`, [trip]))[0];
}
async function read(trip, id) {
  const response = await fetch(`${base}/api/udhetimet/${trip}/gjendja`, { headers: { cookie: cookies[id] } });
  assert.equal(response.status, 200);
  return response.json();
}
async function request(trip, passenger) {
  assert.equal((await post(trip, passenger, { veprimi: 'kerko' })).status, 200);
  return (await read(trip, passenger)).kerkesat[0].id;
}
async function until(check, message) {
  const end = Date.now() + 20000;
  while (Date.now() < end) {
    if (await check()) return;
    await delay(150);
  }
  throw new Error(message);
}
try {
  await until(async () => {
    if (server.exitCode !== null) throw new Error('Next server exited; inspect artifacts/java12/server.log');
    try { return (await fetch(base + '/api/udhetimet', { signal: AbortSignal.timeout(1000) })).ok; } catch { return false; }
  }, 'Server not ready');
  await sql.query(`INSERT INTO profilet (github_id,emri,roli) VALUES
    ($1,'Shoferi W12','shofer'),($2,'Arta W12','udhetar'),($3,'Lira W12','udhetar'),($4,'Shofer tjetër W12','shofer')`,
  [driver, arta, lira, otherDriver]);
  for (const [i, trip] of trips.entries()) await sql.query(`INSERT INTO udhetimet
    (id,nisja,destinacioni,ora,vendtakimi,vende,shofer_id) VALUES ($1,'Prishtinë','AAB','08:15','Stacioni',$2,$3)`,
  [trip, i < 2 || i === 4 ? 2 : 1, driver]);

  const k1 = await request(trips[0], arta);
  const before = await state(trips[0]);
  const response = await accept(trips[0], k1);
  assert.equal(response.status, 200);
  const saved = await state(trips[0]);
  assert.equal(saved.vende, 1);
  assert.equal(saved.kerkesat[0].statusi, 'e_pranuar');
  const repeats = await Promise.all([accept(trips[0], k1), accept(trips[0], k1)]);
  assert(repeats.every(r => r.status === 200));
  assert.deepEqual(await state(trips[0]), saved);
  for (const id of [driver, arta]) assert.equal((await read(trips[0], id)).vende, 1);
  assert.deepEqual(await state(trips[0]), saved);
  results.cases.push({ case: 1, trip: trips[0], request: k1, before, response, repeats, after: saved });

  const k2 = await request(trips[1], arta);
  const unchanged = await state(trips[1]);
  const denials = [];
  for (const [label, action, status] of [
    ['pa sesion', () => accept(trips[1], k2, null), 401],
    ['cookie e dëmtuar', () => post(trips[1], null, { veprimi: 'prano', kerkesaId: k2 }), 401],
    ['udhëtar me fusha të falsifikuara', () => accept(trips[1], k2, arta, { role: 'shofer', ownerId: driver, vende: 999 }), 403],
    ['shofer tjetër', () => accept(trips[1], k2, otherDriver), 403],
    ['ID e pavlefshme', () => accept(trips[1], 'K-42'), 400],
    ['ID jashtë bigint', () => accept(trips[1], '9223372036854775808'), 400],
    ['ID numerike JSON', () => accept(trips[1], Number(k2)), 400],
    ['kërkesë e udhëtimit tjetër', () => accept(trips[1], k1), 404],
    ['JSON i prishur', () => post(trips[1], driver, '{'), 400],
    ['origjinë tjetër', () => post(trips[1], driver, { veprimi: 'prano', kerkesaId: k2 }, 'https://other.example'), 403],
  ]) {
    if (label === 'cookie e dëmtuar') cookies.corrupt = 'next-auth.session-token=invalid-token';
    const result = label === 'cookie e dëmtuar' ? await accept(trips[1], k2, 'corrupt') : await action();
    assert.equal(result.status, status, label);
    assert.deepEqual(await state(trips[1]), unchanged, label);
    denials.push({ label, ...result });
  }
  results.cases.push({ case: 2, trip: trips[1], request: k2, denials, after: unchanged });

  for (const [index, trip] of trips.slice(2, 4).entries()) {
    const ids = [await request(trip, arta), await request(trip, lira)];
    const order = index === 0 ? ids : [...ids].reverse();
    const marker = `W12_gate_${run}_${index}`;
    const gate = sql.transaction([
      sql.query('SELECT id FROM udhetimet WHERE id=$1 FOR UPDATE', [trip]),
      sql.query(`SELECT pg_sleep(8), '${marker}' AS marker`),
    ]);
    const gateResult = gate.then(() => null, error => error);
    await until(async () => (await sql.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE query=$1 AND state='active'", [`SELECT pg_sleep(8), '${marker}' AS marker`]))[0].n === 1, 'Gate not acquired');
    const calls = order.map(id => accept(trip, id));
    const waiting = await (async () => {
      let observed = 0;
      await until(async () => {
        observed = (await sql.query("SELECT count(*)::int AS n FROM pg_stat_activity WHERE pid <> pg_backend_pid() AND query LIKE 'SELECT prano_kerkesen%' AND wait_event_type='Lock' AND state='active'"))[0].n;
        return observed >= 2;
      }, 'Two overlapping database calls were not observed');
      return observed;
    })();
    assert.equal(await gateResult, null);
    const responses = await Promise.all(calls);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 409]);
    assert(Math.max(...responses.map(r => r.start)) < Math.min(...responses.map(r => r.end)));
    const final = await state(trip);
    assert.equal(final.vende, 0);
    assert.equal(final.kerkesat.filter(k => k.statusi === 'e_pranuar').length, 1);
    const winner = final.kerkesat.find(k => k.statusi === 'e_pranuar').id;
    const loser = final.kerkesat.find(k => k.statusi === 'ne_pritje').id;
    assert.equal((await accept(trip, winner)).status, 200);
    assert.equal((await accept(trip, loser)).status, 409);
    for (const id of [driver, arta, lira]) assert.equal((await read(trip, id)).vende, 0);
    assert.deepEqual(await state(trip), final);
    results.cases.push({ case: 3, order: index + 1, trip, requests: ids, launchOrder: order, databaseCallsWaitingTogether: waiting, responses, winner, loser, after: final });
  }

  const k5 = await request(trips[4], arta);
  const beforeFailure = await state(trips[4]);
  await assert.rejects(migrationSql.transaction([
    migrationSql.query(`CREATE FUNCTION w12_skip_update() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END; $$`),
    migrationSql.query(`CREATE TRIGGER w12_skip_update BEFORE UPDATE ON kerkesat FOR EACH ROW EXECUTE FUNCTION w12_skip_update()`),
    migrationSql.query('SELECT prano_kerkesen($1,$2::bigint,$3)', [trips[4], k5, driver]),
  ]), error => error.code === 'P0001');
  assert.deepEqual(await state(trips[4]), beforeFailure);
  await assert.rejects(sql.query('UPDATE udhetimet SET vende=-1 WHERE id=$1', [trips[4]]), error => error.code === '23514');
  assert.deepEqual(await state(trips[4]), beforeFailure);
  results.cases.push({ case: 'rollback-and-negative-seats', trip: trips[4], request: k5, after: beforeFailure });

  const executablePath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  for (const [i, trip] of trips.slice(0, 3).entries()) {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });
    const id = i === 1 ? driver : arta;
    await context.addCookies([{ name: 'next-auth.session-token', value: cookies[id].split('=')[1], url: base }]);
    const page = await context.newPage();
    await page.goto(base + '/udhetimi/' + trip);
    await page.waitForFunction(() => document.querySelector('[data-testid="sync-status"]')?.getAttribute('data-state') === 'online');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: path.join(artifacts, `rasti-${i + 1}.png`), fullPage: true });
    await context.close();
  }
  fs.writeFileSync(path.join(artifacts, 'results.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser?.close();
  server.kill();
  fs.closeSync(log);
}
