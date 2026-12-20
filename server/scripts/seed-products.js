// One-time migration: loads frontend/src/data/products.json into Supabase.
// Run after applying supabase/schema.sql:
//   cd server && node scripts/seed-products.js
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { apiToDb } from '../src/lib/productMapper.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (env vars) before running this script.')
  process.exit(1)
}

const supabase = createClient(url, key)
const products = JSON.parse(readFileSync(path.join(__dirname, '../../frontend/src/data/products.json'), 'utf-8'))

const rows = products.map(apiToDb)
const { data, error } = await supabase.from('products').upsert(rows, { onConflict: 'sku' }).select('sku')

if (error) {
  console.error('Seed failed:', error.message)
  process.exit(1)
}
console.log(`Seeded ${data.length} products.`)
