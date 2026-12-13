// Creates (or resets the password of) the single Office owner account.
//
//   OWNER_EMAIL=you@example.com OWNER_PASSWORD='...' npm run owner:create
//
// The password is only read from the environment for this one run; only its
// scrypt hash (same format as src/auth/password.ts) is written to the database.
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync } from 'node:fs';
import pg from 'pg';

if (existsSync('.env')) process.loadEnvFile('.env');

const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
const password = process.env.OWNER_PASSWORD;
const name = process.env.OWNER_NAME?.trim() || 'Tekenatei Franklyn';
const url = process.env.DATABASE_URL;

if (!email || !password) {
  console.error('Set OWNER_EMAIL and OWNER_PASSWORD for this command.');
  process.exit(1);
}
if (!url) {
  console.error('DATABASE_URL is not set (backend/.env).');
  process.exit(1);
}

const N = 2 ** 16;
const R = 8;
const P = 1;
const salt = randomBytes(16);
const key = scryptSync(password, salt, 64, { N, r: R, p: P, maxmem: 256 * N * R + 32 * 1024 * 1024 });
const passwordHash = ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
const client = new pg.Client({ connectionString: url });
await client.connect();
const { rows } = await client.query(
  `insert into users (email, name, password_hash) values ($1, $2, $3)
   on conflict (email) do update set password_hash = excluded.password_hash, name = excluded.name,
     failed_attempts = 0, locked_until = null, updated_at = now()
   returning (xmax = 0) as created`,
  [email, name, passwordHash],
);
await client.end();
console.log(`[owner] ${rows[0].created ? 'Created' : 'Updated'} owner account for ${email}.`);
