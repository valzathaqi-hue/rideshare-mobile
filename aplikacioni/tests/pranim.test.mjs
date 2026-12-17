import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { encode } from 'next-auth/jwt';
import { testDatabase } from './java14-db.mjs';

const sql = testDatabase();
const base = 'http://localhost:3014';
const run = String(Date.now());
const [dritoni, arta, lira, beni] = [1, 2, 3, 4].map(i => run + i);
const trips = [1, 2, 3, 9].map(i => `W14-${run}-U${i}`);
const cookies = {};
const results = { date: new Date().toISOString(), branch: process.env.RIDESHARE_TEST_BRANCH,
  environment: 'Next.js production, Neon PostgreSQL, fictional signed NextAuth sessions', cases: [] };
let server;
let log;
fs.mkdirSync('artifacts/java14', { recursive: true });

async function post(trip, user, body) {
  const response = await fetch(`${base}/api/udhetimet/${trip}/gjendja`, {
    method: 'POST', headers: { origin: base, 'Content-Type': 'application/json', cookie: cookies[user] },
    body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
  });
  return { status: response.status, body: await response.json() };
}

async function state(trip) {
  return (await sql.query(`SELECT u.vende, COALESCE(jsonb_agg(jsonb_build_object(
    'id', k.id::text, 'statusi', k.statusi, 'pranuar_me', k.pranuar_me) ORDER BY k.id)
    FILTER (WHERE k.id IS NOT NULL), '[]') AS kerkesat FROM udhetimet u
    LEFT JOIN kerkesat k ON k.udhetimi_id=u.id WHERE u.id=$1 GROUP BY u.id`, [trip]))[0];
}

async function request(trip, user) {
  assert.equal((await post(trip, user, { veprimi: 'kerko' })).status, 200);
  return (await sql.query('SELECT id::text FROM kerkesat WHERE udhetimi_id=$1 AND udhetari_id=$2', [trip, user]))[0].id;
}

const accept = (trip, id, user = dritoni) => post(trip, user, { veprimi: 'prano', kerkesaId: id });

before(async () => {
  const migration = fs.readFileSync('schema-java12.sql', 'utf8');
  await sql.transaction(migration.split(/\n(?=CREATE OR REPLACE FUNCTION)/).map(query => sql.query(query)));
  for (const id of [dritoni, arta, lira, beni]) {
    cookies[id] = 'next-auth.session-token=' + await encode({
      token: { sub: id, name: 'Java 14 test' }, secret: process.env.NEXTAUTH_SECRET, maxAge: 3600,
    });
  }
  await sql.query(`INSERT INTO profilet (github_id, emri, roli) VALUES
    ($1,'Dritoni W14','shofer'),($2,'Arta W14','udhetar'),
    ($3,'Lira W14','udhetar'),($4,'Beni W14','shofer')`, [dritoni, arta, lira, beni]);
  for (const [i, trip] of trips.entries()) {
    await sql.query(`INSERT INTO udhetimet (id,nisja,destinacioni,ora,vendtakimi,vende,shofer_id)
      VALUES ($1,'Gjilan','AAB','08:15','Stacioni',1,$2)`, [trip, i === 3 ? beni : dritoni]);
  }
  log = fs.openSync('artifacts/java14/server.log', 'w');
  server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '3014'], {
    env: { ...process.env, NEXTAUTH_URL: base, NEON_AUTH_BASE_URL: '' },
    windowsHide: true, stdio: ['ignore', log, log],
  });
  const deadline = Date.now() + 60000;
  let ready = false;
  while (Date.now() < deadline) {
    assert.equal(server.exitCode, null, 'Serveri u ndal; kontrollo artifacts/java14/server.log.');
    try {
      if ((await fetch(base + '/api/udhetimet', { signal: AbortSignal.timeout(2000) })).ok) {
        ready = true;
        break;
      }
    } catch {}
    await delay(300);
  }
  assert(ready, 'Serveri nuk u pergatit brenda 60 sekondave.');
  const manifest = await fetch(base + '/manifest.webmanifest');
  assert.equal(manifest.status, 200);
  assert.equal((await manifest.json()).name, 'RideShare AAB');
  assert.equal((await fetch(base + '/favicon.ico')).status, 200);
  assert((await (await fetch(base)).text()).includes('rel="manifest"'));
});

after(async () => {
  try {
    fs.writeFileSync('artifacts/java14/rezultatet.json', JSON.stringify(results, null, 2) + '\n');
    await sql.transaction([
      sql.query('DELETE FROM udhetimet WHERE id = ANY($1::text[])', [trips]),
      sql.query('DELETE FROM profilet WHERE github_id = ANY($1::text[])', [[dritoni, arta, lira, beni]]),
    ]);
  } finally {
    if (server && server.exitCode === null) {
      const exited = new Promise(resolve => server.once('exit', resolve));
      server.kill();
      await exited;
    }
    if (log !== undefined) fs.closeSync(log);
  }
});

test('pranimi i vlefshem konsumon nje vend', async () => {
  const trip = trips[0];
  const id = await request(trip, arta);
  const before = await state(trip);
  assert.equal(before.vende, 1);
  const response = await accept(trip, id);
  assert.equal(response.status, 200);
  const after = await state(trip);
  assert.equal(after.vende, 0);
  assert.equal(after.kerkesat[0].statusi, 'e_pranuar');
  assert(after.kerkesat[0].pranuar_me);
  for (const user of [dritoni, arta]) {
    const read = await fetch(`${base}/api/udhetimet/${trip}/gjendja`, { headers: { cookie: cookies[user] } });
    assert.equal(read.status, 200);
    const actual = await read.json();
    assert.equal(actual.vende, 0);
    assert.equal(actual.kerkesat.find(k => k.id === id).statusi, 'e_pranuar');
  }
  assert.equal((await accept(trip, id)).status, 200);
  assert.deepEqual(await state(trip), after);
  results.cases.push({ case: 1, trip, request: id, before, response, after, bothSessionsReread: true });
});

test('vendi i zene refuzon kerkesen tjeter me 409', async () => {
  const trip = trips[1];
  const k1 = await request(trip, lira);
  const k2 = await request(trip, arta);
  assert.equal((await accept(trip, k1)).status, 200);
  const before = await state(trip);
  assert.equal(before.vende, 0);
  const response = await accept(trip, k2);
  assert.equal(response.status, 409);
  const after = await state(trip);
  assert.deepEqual(after, before);
  assert.equal(after.kerkesat.find(k => k.id === k2).statusi, 'ne_pritje');
  results.cases.push({ case: 2, trip, firstRequest: k1, request: k2, before, response, after });
});

test('shoferi tjeter nuk ka leje dhe merr 403', async () => {
  const trip = trips[2];
  const id = await request(trip, arta);
  const before = await state(trip);
  assert.equal(before.vende, 1);
  const response = await accept(trip, id, beni);
  assert.equal(response.status, 403);
  const after = await state(trip);
  assert.deepEqual(after, before);
  assert.equal(after.kerkesat[0].statusi, 'ne_pritje');
  results.cases.push({ case: 3, trip, otherTrip: trips[3], request: id, before, response, after });
});
