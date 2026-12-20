// Applies a SQL migration from supabase/migrations to your Supabase database.
//
//   npm run migrate            -> runs 004_content_backend.sql
//   npm run migrate -- 003     -> runs the file whose name starts with 003
//
// Needs DATABASE_URL in server/.env — Supabase dashboard → Project Settings →
// Database → Connection string (URI). Use the "Session pooler" string and put
// your database password in it. Migrations are written to be safe to re-run.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) {
  console.error(
    'DATABASE_URL is not set.\nAdd it to server/.env (Supabase → Project Settings → Database → Connection string → URI), then run again.',
  )
  process.exit(1)
}

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'supabase', 'migrations')
const prefix = process.argv[2] || '004'
const file = readdirSync(dir).find((f) => f.startsWith(prefix) && f.endsWith('.sql'))
if (!file) {
  console.error(`No migration starting with "${prefix}" in ${dir}`)
  process.exit(1)
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
try {
  await client.connect()
  await client.query(readFileSync(join(dir, file), 'utf8'))
  console.log(`✓ Applied ${file}`)
} catch (err) {
  console.error(`✗ Migration failed: ${err.message}`)
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
