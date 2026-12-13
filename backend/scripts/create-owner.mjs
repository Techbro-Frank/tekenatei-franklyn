// Creates (or resets the password of) the single Office owner account.
//
//   OWNER_EMAIL=you@example.com OWNER_PASSWORD='...' npm run owner:create
//
// The password is only read from the environment for this one run; only its
// Argon2 hash is written to the database.
import { existsSync } from 'node:fs';
import { hash } from '@node-rs/argon2';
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

const passwordHash = await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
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
