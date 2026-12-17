import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseEnv } from 'node:util';
import { neon } from '@neondatabase/serverless';

export function testDatabase() {
  assert.match(process.env.RIDESHARE_TEST_BRANCH ?? '', /^java-(12-pranimi|14-pranimi)-test$/,
    'Kerkohet nje dege e vecuar testimi.');
  const url = new URL(process.env.DATABASE_URL);
  const endpoint = url.hostname.replace('-pooler.', '.');
  assert.equal(endpoint, process.env.RIDESHARE_TEST_ENDPOINT, 'Endpoint-i nuk perputhet me degen test.');
  if (fs.existsSync('.env.local')) {
    const local = parseEnv(fs.readFileSync('.env.local', 'utf8'));
    if (local.DATABASE_URL) {
      assert.notEqual(endpoint, new URL(local.DATABASE_URL).hostname.replace('-pooler.', '.'),
        'Testet nuk lejohen ne databazen e aplikacionit.');
    }
  }
  assert(process.env.NEXTAUTH_SECRET, 'Mungon sekreti lokal i testimit.');
  assert.equal(process.env.NEON_AUTH_BASE_URL ?? '', '', 'Testet perdorin sesione NextAuth fiktive.');
  url.hostname = endpoint;
  return neon(url.toString());
}
