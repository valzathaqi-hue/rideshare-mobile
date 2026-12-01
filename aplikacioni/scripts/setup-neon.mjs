// Initial setup only: refuses to change an existing RideShare schema.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nextEnv from '@next/env';
import { neon } from '@neondatabase/serverless';

const { loadEnvConfig } = nextEnv;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['schema.sql', 'schema-java05.sql', 'schema-java09.sql', 'schema-java10.sql', 'schema-java11.sql'];

// These checked-in files use $$ function bodies and no semicolons in strings.
function statements(source) {
  const chunks = source.replace(/^\s*--.*$/gm, '').split('$$');
  if (chunks.length % 2 !== 1) throw new Error('Unclosed SQL function body');
  const result = [];
  let current = '';
  chunks.forEach((chunk, index) => {
    if (index % 2) {
      current += '$$' + chunk + '$$';
      return;
    }
    const parts = chunk.split(';');
    parts.forEach((part, position) => {
      current += part;
      if (position < parts.length - 1) {
        if (current.trim()) result.push(current.trim());
        current = '';
      }
    });
  });
  if (current.trim()) result.push(current.trim());
  return result;
}

async function main() {
  const queries = files.flatMap(file => {
    const parsed = statements(fs.readFileSync(path.join(root, file), 'utf8'));
    console.log(`${file}: ${parsed.length} statements`);
    return parsed;
  });
  if (!process.argv.includes('--apply')) {
    console.log('Dry run. Pass --apply to initialize a new database.');
    return;
  }
  loadEnvConfig(root);
  const url = new URL(process.env.DATABASE_URL);
  if (!url.hostname.endsWith('.neon.tech')) throw new Error('Expected a Neon database');
  // Migrations use a direct connection; application keeps its pooled URL.
  url.hostname = url.hostname.replace('-pooler.', '.');
  const sql = neon(url.toString());
  console.log('Checking the empty schema over a direct connection.');
  const existing = await sql.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename IN ('udhetimet', 'profilet', 'preferimet', 'kerkesat')");
  if (existing.length) throw new Error('RideShare tables already exist; initial setup was not applied');
  console.log('Applying schema transaction.');
  await sql.transaction(queries.map(query => sql.query(query)));
  console.log('Initial schema applied in one transaction.');
  const counts = await sql.query('SELECT count(*)::int AS udhetimet FROM public.udhetimet');
  console.log(JSON.stringify(counts));
}

main().catch(error => {
  // Do not print driver errors: they may contain connection credentials.
  console.error('Setup failed; code: ' + (error.code || error.name));
  console.error('Network error: ' + /fetch|network|connect|ECONN|EACCES|ENOTFOUND/i.test(String(error.message)));
  process.exitCode = 1;
});
