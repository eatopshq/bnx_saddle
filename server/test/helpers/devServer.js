// Local API backed by the in-memory fake database, seeded with sample data.
// Lets the admin panel and customer pages be exercised end to end without
// touching the real Supabase project.
//   node --experimental-test-module-mocks test/helpers/devServer.js
import { mock } from 'node:test'
import { readFileSync } from 'node:fs'
import { createFakeDb } from './fakeDb.js'

process.env.ADMIN_PASSWORD = 'devtest-only'
process.env.SESSION_SECRET = 'dev-secret-dev-secret'
delete process.env.GMAIL_USER
delete process.env.GMAIL_APP_PASSWORD

const db = createFakeDb()
mock.module('../../src/lib/supabase.js', { namedExports: { supabase: db, requireSupabase: () => db } })

const { apiToDb } = await import('../../src/lib/productMapper.js')
const { trackToken } = await import('../../src/lib/track.js')
const seed = JSON.parse(readFileSync(new URL('../../src/data/products.json', import.meta.url), 'utf8'))
const products = Array.isArray(seed) ? seed : seed.products
db.tables.products = products.map((p, i) => ({ ...apiToDb(p), created_at: new Date(Date.now() - i * 1000).toISOString() }))

const now = Date.now()
const mk = (o, i) => ({ id: `00000000-0000-4000-8000-00000000000${i}`, status: 'received', created_at: new Date(now - i * 86400000).toISOString(), ...o })
db.tables.orders = [
  mk({ customer_name: 'Casey Rider', customer_email: 'casey@example.com', phone: '+1 555 0101', discipline: 'barrel', brief: 'Custom barrel saddle builder — Square skirt\n\nSeat size: 14"\nEstimated total: $770', quoted_price: 770, status: 'tree' }, 1),
  mk({ customer_name: 'Jordan Lee', customer_email: 'jordan@example.com', sku: products[0].sku, discipline: 'barrel', quoted_price: 675 }, 2),
  mk({ customer_name: 'Sam Ortiz', customer_email: 'sam@example.com', brief: 'Roper saddle please' }, 3),
]
db.tables.order_stage_events = [{ id: 1, order_id: db.tables.orders[0].id, stage: 'received', note: 'Order submitted.', created_at: new Date(now - 86400000).toISOString() }]
db.tables.order_messages = [{ id: 1, order_id: db.tables.orders[0].id, sender: 'customer', body: 'Can I change the buckstitch colour?', created_at: new Date(now - 3600000).toISOString() }]
db.tables.reviews = [
  { id: 1, name: 'Pat, Ohio', quote: 'Beautiful saddle, fits my mare perfectly.', rating: 5, source: 'website', status: 'pending', created_at: new Date().toISOString() },
  { id: 2, name: 'Alex Kim', location: 'Texas', quote: 'Great communication through the whole build.', rating: 5, source: 'facebook', source_url: 'https://www.facebook.com/BnXSaddlery/reviews', status: 'approved', created_at: new Date().toISOString() },
]
db.seq.reviews = 2
db.tables.newsletter_subscribers = [{ id: 1, email: 'fan@example.com', created_at: new Date().toISOString() }]

const { default: app } = await import('../../src/app.js')
app.listen(4000, () => {
  console.log('FAKE-DB API on http://localhost:4000 (admin password: devtest-only)')
  for (const o of db.tables.orders) console.log(`order ${o.id.slice(0, 8)} → /order/${o.id}?t=${trackToken(o.id)}`)
})
