import assert from 'node:assert/strict';
import fs from 'node:fs';
import { testDatabase } from './java14-db.mjs';

const sql = testDatabase();
const original = (await sql.query("SELECT pg_get_functiondef('prano_kerkesen(text,bigint,text)'::regprocedure) AS source"))[0].source;
assert(original.includes('vende = vende - 1'), 'Funksioni duhet te ule vendet.');
const mutated = original.replace('vende = vende - 1', 'vende = vende');
const run = String(Date.now());
const driver = run + '1';
const passenger = run + '2';
const trip = `W14-M-${run}`;
let observed;
try {
  await sql.transaction([
    sql.query(mutated),
    sql.query("INSERT INTO profilet (github_id,emri,roli) VALUES ($1,'Dritoni mutation','shofer'),($2,'Arta mutation','udhetar')", [driver, passenger]),
    sql.query("INSERT INTO udhetimet (id,nisja,destinacioni,ora,vendtakimi,vende,shofer_id) VALUES ($1,'Gjilan','AAB','08:15','Stacioni',1,$2)", [trip, driver]),
    sql.query('SELECT kerko_vend($1,$2)', [trip, passenger]),
    sql.query('SELECT prano_kerkesen($1,(SELECT id FROM kerkesat WHERE udhetimi_id=$1),$2)', [trip, driver]),
    sql.query(`DO $$ DECLARE actual integer; BEGIN
      SELECT vende INTO actual FROM udhetimet WHERE id='${trip}';
      RAISE EXCEPTION 'expected=0 actual=%', actual USING ERRCODE='P0001';
      END $$`),
  ]);
} catch (error) {
  observed = error;
}
assert.equal(observed?.code, 'P0001');
assert.equal(observed?.message, 'expected=0 actual=1');
const restored = (await sql.query("SELECT pg_get_functiondef('prano_kerkesen(text,bigint,text)'::regprocedure) AS source"))[0].source;
assert.equal(restored, original);
assert.equal((await sql.query('SELECT count(*)::int AS n FROM udhetimet WHERE id=$1', [trip]))[0].n, 0);
const result = { date: new Date().toISOString(), branch: process.env.RIDESHARE_TEST_BRANCH,
  mutation: 'vende = vende - 1 -> vende = vende', expected: 0, actual: 1,
  detected: true, functionRestored: true, transactionRolledBack: true };
fs.mkdirSync('artifacts/java14', { recursive: true });
fs.writeFileSync('artifacts/java14/mutation.json', JSON.stringify(result, null, 2) + '\n');
console.log('Gabimi u kap: priteshin 0 vende, u lexua 1. Transaksioni u anulua dhe funksioni u rikthye.');
