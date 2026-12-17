import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const faza = process.argv[2];
assert(['para', 'pas'].includes(faza), 'Përdor: node scripts/mat-java13.mjs para|pas');
const base = process.env.JAVA13_URL ?? 'http://localhost:3013';
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const output = path.resolve('../provat/java13');
fs.mkdirSync(output, { recursive: true });
fs.mkdirSync('artifacts/java13', { recursive: true });
const log = fs.openSync(`artifacts/java13/server-${faza}.log`, 'w');
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', new URL(base).port || '80'], {
  windowsHide: true, stdio: ['ignore', log, log],
});
let ready = false;
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base, { signal: AbortSignal.timeout(10000) })).ok) { ready = true; break; }
  } catch {}
  if (server.exitCode !== null) throw new Error(`Serveri u mbyll. Shiko artifacts/java13/server-${faza}.log`);
  await delay(500);
}
if (!ready) { server.kill(); throw new Error('Serveri nuk u nis.'); }
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = {
  faza, data: new Date().toISOString(), shfletuesi: browser.version(),
  mjeti: 'Chrome DOM, getBoundingClientRect, getComputedStyle dhe Performance API përmes Playwright',
  mjedisi: 'Next.js dev, pa kufizim CPU ose rrjeti, sesion publik, service worker i bllokuar',
  faqet: [],
};
try {
  for (const width of [375, 320]) {
    for (const route of ['/', '/udhetimi/2']) {
      const context = await browser.newContext({ viewport: { width, height: 812 }, serviceWorkers: 'block' });
      const page = await context.newPage();
      await page.goto(base + route, { waitUntil: 'load' });
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
      await page.locator('main h1').waitFor();
      if (route === '/') await page.locator('.trip-card').first().waitFor();
      else await page.locator('[data-testid="sync-status"][data-state="login"]').waitFor();
      const matja = await page.evaluate(() => {
        const controls = [...document.querySelectorAll('a, button, input')].filter(e => e.getBoundingClientRect().height && !e.closest('nextjs-portal'));
        const navigation = performance.getEntriesByType('navigation')[0];
        return {
          viewport: innerWidth, gjeresiaFaqes: document.documentElement.scrollWidth,
          zmadhimi: visualViewport.scale,
          loadMs: Math.round(navigation.loadEventEnd - navigation.startTime),
          kontrollet: controls.map(e => {
            const r = e.getBoundingClientRect();
            return { etiketa: e.innerText || e.getAttribute('placeholder'), tag: e.tagName,
              gjeresia: +r.width.toFixed(2), lartesia: +r.height.toFixed(2),
              fontPx: parseFloat(getComputedStyle(e).fontSize) };
          }),
        };
      });
      await page.mouse.click(1, 1);
      const focus = [];
      const focusableCount = await page.evaluate(() => [...document.querySelectorAll('a, button:not(:disabled), input:not(:disabled)')].filter(e => e.getBoundingClientRect().height).length);
      for (let i = 0; i < focusableCount; i++) {
        await page.keyboard.press('Tab');
        focus.push(await page.evaluate(() => {
          const e = document.activeElement;
          const s = getComputedStyle(e);
          return { etiketa: e.innerText || e.getAttribute('placeholder'), tag: e.tagName,
            focusVisible: e.matches(':focus-visible'), outline: s.outlineStyle,
            outlinePx: parseFloat(s.outlineWidth), ngjyra: s.outlineColor };
        }));
      }
      let konfirmimi = null;
      if (route !== '/') {
        const input = page.getByTestId('meeting-input');
        await input.focus();
        await page.keyboard.type('Biblioteka Test 13');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        konfirmimi = await page.getByTestId('confirmed-meeting').innerText();
        assert.equal(konfirmimi, 'Biblioteka Test 13');
      } else {
        await page.getByRole('link', { name: 'Shiko detajet' }).first().focus();
        await page.keyboard.press('Enter');
        await page.waitForURL('**/udhetimi/1');
        await page.goBack({ waitUntil: 'load' });
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      const emri = `${faza}-${route === '/' ? 'lista' : 'detajet'}-${width}.png`;
      await page.screenshot({ path: path.join(output, emri), fullPage: true });
      report.faqet.push({ route, ...matja, focus, konfirmimi, pamja: emri });
      if (faza === 'pas') {
        assert.equal(matja.gjeresiaFaqes, width, 'Faqja tejkalon ekranin');
        assert(matja.kontrollet.every(c => c.lartesia >= 44 && c.gjeresia >= 44), 'Kontroll nën 44 × 44 px');
        assert(focus.every(f => f.focusVisible && f.outline !== 'none' && f.outlinePx >= 3), 'Fokus i padukshëm');
      }
      await context.close();
    }
  }
} finally {
  fs.writeFileSync(path.join(output, `${faza}.json`), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
  server.kill();
}
console.log(JSON.stringify(report.faqet.map(p => ({ route: p.route, width: p.viewport,
  overflow: p.gjeresiaFaqes - p.viewport, teVegjel: p.kontrollet.filter(c => c.lartesia < 44 || c.gjeresia < 44),
  fokus: p.focus.map(f => f.outlinePx), konfirmimi: p.konfirmimi })), null, 2));
