// One-time fix: push the corrected product names + quickSpec (· None bug)
// from frontend/src/data/products.json into Supabase, without touching any
// other field — so admin-panel edits made since seeding aren't clobbered.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this script.')
  process.exit(1)
}

const supabase = createClient(url, key)
const products = JSON.parse(readFileSync(path.join(__dirname, '../../frontend/src/data/products.json'), 'utf-8'))

let updated = 0
for (const p of products) {
  const { error } = await supabase
    .from('products')
    .update({ name: p.name, quick_spec: p.quickSpec, updated_at: new Date().toISOString() })
    .eq('sku', p.sku)
  if (error) {
    console.error(`Failed to update ${p.sku}:`, error.message)
    process.exit(1)
  }
  updated++
}

console.log(`Updated name + quick_spec for ${updated} products.`)
