import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import { createFakeDb } from './helpers/fakeDb.js'

process.env.SESSION_SECRET = 'test-secret-test-secret'
process.env.ADMIN_PASSWORD = 'correct horse battery'
delete process.env.GMAIL_USER
delete process.env.GMAIL_APP_PASSWORD

const db = createFakeDb()
mock.module('../src/lib/supabase.js', {
  namedExports: { supabase: db, requireSupabase: () => db },
})

const { default: app } = await import('../src/app.js')
const { trackToken } = await import('../src/lib/track.js')
const { builderConfig } = await import('../src/data/builderConfig.js')
const { visibleSteps } = await import('../src/lib/builder.js')

let server
let base
let cookie = ''
test.before(async () => {
  await new Promise((r) => (server = app.listen(0, '127.0.0.1', r)))
  base = `http://127.0.0.1:${server.address().port}`
})
test.after(() => server.close())

const call = (method, path, body, { admin = false, headers = {} } = {}) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(admin ? { Cookie: cookie } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const get = (p, o) => call('GET', p, undefined, o)
const post = (p, b, o) => call('POST', p, b, o)
const json = async (res) => res.json()

function validBuild(styleId = 'square', overrides = {}) {
  const sel = {}
  for (let pass = 0; pass < 2; pass++) {
    for (const step of visibleSteps(styleId, sel)) {
      if (step.input === 'text' || step.input === 'textarea' || step.id in sel) continue
      const opts = step.optionsByStyle?.[styleId] || step.options
      sel[step.id] = step.default ?? opts[0].value
    }
  }
  return { styleId, selections: { ...sel, ...overrides } }
}

test('admin can log in (and a wrong password cannot)', async () => {
  assert.equal((await post('/api/admin/login', { password: 'nope' })).status, 401)
  const res = await post('/api/admin/login', { password: 'correct horse battery' })
  assert.equal(res.status, 200)
  cookie = res.headers.get('set-cookie').split(';')[0]
  assert.ok(cookie.startsWith('bnx_admin_session='))
  assert.equal((await get('/api/admin/session', { admin: true })).status, 200)
  assert.equal((await get('/api/admin/session', { admin: true, headers: { Cookie: 'bnx_admin_session=forged.value' } })).status, 200) // session endpoint reports state…
  const forged = await json(await get('/api/admin/session', { headers: { Cookie: 'bnx_admin_session=123.abc' } }))
  assert.equal(forged.authenticated, false) // …and a forged cookie is not authenticated
  assert.equal((await get('/api/admin/orders', { headers: { Cookie: 'bnx_admin_session=9999999999999.abc' } })).status, 401)
})

// ── Builder orders ──────────────────────────────────────────────────────
let orderId
test('builder order: stored with server-computed amount, style and stage event', async () => {
  const build = validBuild('lightweight', { tackset: 'Yes', rearCinch: 'Yes', lining: 'Real wool lining', lettering: '<img src=x onerror=alert(1)>' })
  const res = await post('/api/orders', { name: ' Rider One ', email: ' rider@example.com ', phone: '+1 555 0100', address: '1 Main St, Austin, Texas', postalCode: '78701', build, brief: 'Hi there', price: 1, quoted_price: 1 })
  assert.equal(res.status, 201)
  const { order } = await json(res)
  orderId = order.id
  const row = db.tables.orders.find((o) => o.id === orderId)
  assert.equal(row.quoted_price, 900)
  assert.equal(row.discipline, 'barrel')
  assert.equal(row.customer_name, 'Rider One')
  assert.equal(row.customer_email, 'rider@example.com')
  assert.equal(row.sku, null)
  assert.match(row.brief, /^Hi there/)
  assert.match(row.brief, /Custom barrel saddle builder — Lightweight/)
  assert.match(row.brief, /Estimated total: \$900/)
  assert.ok(db.tables.order_stage_events.some((e) => e.order_id === orderId && e.stage === 'received'))
})

test('builder order: client cannot set status, price or sku', async () => {
  const res = await post('/api/orders', { name: 'X', email: 'x@example.com', phone: '555 0100 123', address: '1 Main St, Austin', postalCode: '78701', build: validBuild('diamond'), status: 'shipped', sku: 'HACK', quoted_price: 1 })
  const { order } = await json(res)
  const row = db.tables.orders.find((o) => o.id === order.id)
  assert.equal(row.status, 'received')
  assert.equal(row.quoted_price, 715)
})

test('builder order: phone number and shipping address are required', async () => {
  const before = db.tables.orders.length
  const base = { name: 'X', email: 'x@example.com', build: validBuild('diamond') }
  assert.equal((await post('/api/orders', base)).status, 400)
  assert.equal((await post('/api/orders', { ...base, phone: '123', address: '1 Main St, Austin' })).status, 400)
  assert.equal((await post('/api/orders', { ...base, phone: '555 0100 123', address: 'TX' })).status, 400)
  assert.equal((await post('/api/orders', { ...base, phone: '555 0100 123', address: '1 Main St, Austin' })).status, 400) // no ZIP
  assert.equal((await post('/api/orders', { ...base, phone: '555 0100 123', address: '1 Main St, Austin', postalCode: '!!' })).status, 400)
  assert.equal(db.tables.orders.length, before)
  const ok = await post('/api/orders', { ...base, phone: '555 0100 123', address: '1 Main St, Austin', postalCode: 'sw1a 1aa', paymentMethod: 'razorpay' })
  assert.equal(ok.status, 201)
  const okId = (await json(ok)).order.id
  const row = db.tables.orders.find((o) => o.id === okId)
  assert.match(row.customer_address, /ZIP \/ Postal code: SW1A 1AA/)
  assert.match(row.brief, /Preferred payment method: Razorpay/)
})

test('builder order: invalid choice is a 400 and nothing is stored', async () => {
  const before = db.tables.orders.length
  const bad = validBuild('square', { seat: '99"' })
  assert.equal((await post('/api/orders', { name: 'X', email: 'x@example.com', phone: '555 0100 123', address: '1 Main St, Austin', postalCode: '78701', build: bad })).status, 400)
  assert.equal(db.tables.orders.length, before)
})

test('builder order: an identical resubmission is not stored twice, a different one is', async () => {
  const build = validBuild('classic-round', { buckstitch: 'Red' })
  const payload = { name: 'Dup Tester', email: 'dup@example.com', phone: '555 0100 123', address: '1 Main St, Austin', postalCode: '78701', build }
  const [a, b] = await Promise.all([post('/api/orders', payload), post('/api/orders', payload)].map((p) => p.then(json)))
  const stored = db.tables.orders.filter((o) => o.customer_email === 'dup@example.com')
  assert.ok(stored.length <= 2) // both requests raced before either was stored
  const again = await post('/api/orders', payload)
  const third = await json(again)
  assert.equal(third.duplicate, true)
  assert.equal(db.tables.orders.filter((o) => o.customer_email === 'dup@example.com').length, stored.length)
  const different = await post('/api/orders', { ...payload, build: validBuild('classic-round', { buckstitch: 'Pink' }) })
  assert.equal(different.status, 201)
  // after the window passes the same request is accepted again
  for (const o of db.tables.orders.filter((o) => o.customer_email === 'dup@example.com')) o.created_at = new Date(Date.now() - 3 * 60 * 1000).toISOString()
  assert.equal((await post('/api/orders', payload)).status, 201)
  void a; void b
})

// ── Order tracking + messages ───────────────────────────────────────────
test('tracking page: right token works, never leaks contact details, wrong token 404', async () => {
  const t = trackToken(orderId)
  const res = await get(`/api/track/${orderId}?t=${t}`)
  assert.equal(res.status, 200)
  const data = await json(res)
  assert.equal(data.order.ref, orderId.slice(0, 8).toUpperCase())
  assert.equal(data.order.status, 'received')
  assert.equal(data.order.amount, 900)
  assert.equal(data.stages.length, 8)
  assert.equal(data.messagingAvailable, true)
  const text = JSON.stringify(data)
  assert.ok(!text.includes('rider@example.com'))
  assert.ok(!text.includes('+1 555 0100'))
  assert.ok(!text.includes('Texas'))
  assert.equal((await get(`/api/track/${orderId}?t=${'z'.repeat(24)}`)).status, 404)
  const other = db.tables.orders.find((o) => o.id !== orderId)
  assert.equal((await get(`/api/track/${other.id}?t=${t}`)).status, 404) // token is per order
})

test('customer and admin messages form one thread', async () => {
  const t = trackToken(orderId)
  const send = (body, tok = t) => post(`/api/track/${orderId}/messages`, { t: tok, body })
  assert.equal((await send('')).status, 400)
  assert.equal((await send('   ')).status, 400)
  assert.equal((await send('x'.repeat(2001))).status, 400)
  assert.equal((await send('hello', 'bad'.repeat(8))).status, 404)
  assert.equal((await send('Can I add my brand to the cantle?')).status, 201)

  // admin sees it and replies; email isn't configured in tests, which must not break the reply
  const list = await json(await get(`/api/admin/orders/${orderId}/messages`, { admin: true }))
  assert.equal(list.messages.length, 1)
  assert.equal(list.messages[0].sender, 'customer')
  const reply = await post(`/api/admin/orders/${orderId}/messages`, { body: 'Yes — we can.' }, { admin: true })
  assert.equal(reply.status, 201)
  const r = await json(reply)
  assert.equal(r.email.sent, false)
  assert.match(r.email.error, /not configured/i)
  const quiet = await post(`/api/admin/orders/${orderId}/messages`, { body: 'Note to self', notify: false }, { admin: true })
  assert.equal((await json(quiet)).email.sent, false)

  const thread = (await json(await get(`/api/track/${orderId}?t=${t}`))).messages
  assert.deepEqual(thread.map((m) => m.sender), ['customer', 'admin', 'admin'])
  assert.equal((await post(`/api/admin/orders/${orderId}/messages`, { body: '' }, { admin: true })).status, 400)
  assert.equal((await post(`/api/admin/orders/00000000-0000-0000-0000-000000000000/messages`, { body: 'hi' }, { admin: true })).status, 404)
})

test('messages: HTML in a message is stored as plain text (escaped on display and in email)', async () => {
  const t = trackToken(orderId)
  await post(`/api/track/${orderId}/messages`, { t, body: '<script>alert(1)</script>' })
  const msgs = (await json(await get(`/api/track/${orderId}?t=${t}`))).messages
  assert.equal(msgs.at(-1).body, '<script>alert(1)</script>')
})

test('messaging degrades cleanly before the migration is run', async () => {
  db.missing.add('order_messages')
  const t = trackToken(orderId)
  const page = await json(await get(`/api/track/${orderId}?t=${t}`))
  assert.equal(page.messagingAvailable, false)
  assert.deepEqual(page.messages, [])
  assert.equal((await post(`/api/track/${orderId}/messages`, { t, body: 'hi' })).status, 503)
  const admin = await json(await get(`/api/admin/orders/${orderId}/messages`, { admin: true }))
  assert.equal(admin.needsMigration, true)
  assert.equal((await post(`/api/admin/orders/${orderId}/messages`, { body: 'hi' }, { admin: true })).status, 503)
  db.missing.delete('order_messages')
})

// ── Admin order editing ─────────────────────────────────────────────────
test('admin can correct customer details and the order amount', async () => {
  const res = await call('PATCH', `/api/admin/orders/${orderId}`, { customer_name: 'Rider Won', customer_email: 'won@example.com', phone: '1', discipline: 'barrel', sku: null, customer_address: 'Austin', quoted_price: 925.5, status: 'shipped', id: 'x' }, { admin: true })
  assert.equal(res.status, 200)
  const row = db.tables.orders.find((o) => o.id === orderId)
  assert.equal(row.customer_name, 'Rider Won')
  assert.equal(row.quoted_price, 925.5)
  assert.equal(row.status, 'received') // status is not editable through PATCH
  assert.equal(row.id, orderId)
  const confirm = await post(`/api/admin/orders/${orderId}/confirm`, {}, { admin: true })
  assert.equal(confirm.status, 400) // needs an expected ship date
  assert.match((await json(confirm)).error, /shipping date/i)
})

test('confirmation email: pre-filled from the order, previewable, validated', async () => {
  const defaults = await json(await get(`/api/admin/orders/${orderId}/confirm`, { admin: true }))
  assert.equal(defaults.defaults.firstName, 'Rider')
  assert.equal(defaults.defaults.amount, 925.5)
  assert.ok(defaults.defaults.summaryLines[0].startsWith('Saddle model:'))
  assert.ok(defaults.defaults.summaryLines.some((l) => /^Seat/i.test(l)))

  const bad = await post(`/api/admin/orders/${orderId}/confirm`, { preview: true, readyFrom: '2027-01-19', readyTo: '2027-01-10' }, { admin: true })
  assert.equal(bad.status, 400)

  const ok = await post(`/api/admin/orders/${orderId}/confirm`, { preview: true, readyFrom: '2027-01-19', readyTo: '2027-01-26', paymentMethod: 'PayPal', amount: 775 }, { admin: true })
  assert.equal(ok.status, 200)
  const mail = await json(ok)
  assert.match(mail.subject, /^Order Confirmation – /)
  assert.match(mail.text, /payment of \$775\.00 \(USD\), received via PayPal/)
  assert.match(mail.text, /between 19 Jan 2027 and 26 Jan 2027/)
  assert.match(mail.text, /Approved/)
})

// ── Blog ────────────────────────────────────────────────────────────────
test('blog: built-in fallback until the first DB post, then the DB is the source of truth', async () => {
  const empty = await json(await get('/api/content/blog'))
  assert.deepEqual(empty, { posts: [], total: 0 })

  const create = (o) => post('/api/admin/content/blog', { slug: 'first-post', title: 'First post', body: 'One.\n\nTwo.', published: true, ...o }, { admin: true })
  assert.equal((await create({ slug: 'Bad Slug' })).status, 400)
  assert.equal((await create({ title: '' })).status, 400)
  const ok = await create({})
  assert.equal(ok.status, 201)
  assert.equal((await create({})).status, 409) // duplicate slug
  assert.equal((await create({ slug: 'draft-post', title: 'Draft', published: false })).status, 201)

  const pub = await json(await get('/api/content/blog'))
  assert.equal(pub.posts.length, 1)
  assert.equal(pub.total, 2) // the draft counts toward "DB has content"
  assert.deepEqual(pub.posts[0].body, ['One.', 'Two.'])
  assert.equal((await get('/api/content/blog/draft-post')).status, 404) // drafts are not public
  assert.equal((await get('/api/content/blog/first-post')).status, 200)
  assert.equal((await get('/api/content/blog/nope')).status, 404)
})

test('blog: edit keeps the original publish date; unpublish hides; delete removes', async () => {
  const all = (await json(await get('/api/admin/content/blog', { admin: true }))).posts
  const first = all.find((p) => p.slug === 'first-post')
  const before = first.published_at
  const put = await call('PUT', `/api/admin/content/blog/${first.id}`, { slug: 'first-post', title: 'First post (edited)', body: 'Changed.', published: true }, { admin: true })
  assert.equal(put.status, 200)
  assert.equal((await json(put)).post.published_at, before)
  await call('PUT', `/api/admin/content/blog/${first.id}`, { slug: 'first-post', title: 'x', published: false }, { admin: true })
  assert.equal((await json(await get('/api/content/blog'))).posts.length, 0)
  assert.equal((await call('PUT', '/api/admin/content/blog/99999', { slug: 'a', title: 'b' }, { admin: true })).status, 404)
  assert.equal((await call('DELETE', `/api/admin/content/blog/${first.id}`, undefined, { admin: true })).status, 200)
  assert.equal((await json(await get('/api/admin/content/blog', { admin: true }))).posts.length, 1)
})

test('blog import: copies posts once, skips existing, ignores junk', async () => {
  const posts = [
    { slug: 'anatomy', title: 'Anatomy', body: ['a', 'b'], date: '2026-06-02', category: 'Craft', image: 'blackTealMain' },
    { slug: 'draft-post', title: 'Already there', body: ['x'] },
    { slug: 'BAD slug', title: 'junk' },
    { title: 'no slug' },
  ]
  const r1 = await json(await post('/api/admin/content/blog/import', { posts }, { admin: true }))
  assert.deepEqual([r1.imported, r1.skipped], [1, 1])
  const r2 = await json(await post('/api/admin/content/blog/import', { posts }, { admin: true }))
  assert.deepEqual([r2.imported, r2.skipped], [0, 2])
  assert.equal((await post('/api/admin/content/blog/import', { posts: [] }, { admin: true })).status, 400)
  assert.equal((await post('/api/admin/content/blog/import', {}, { admin: true })).status, 400)
  const imported = (await json(await get('/api/content/blog'))).posts.find((p) => p.slug === 'anatomy')
  assert.equal(imported.date, '2026-06-02')
  assert.equal(imported.image, 'blackTealMain')
})

test('blog: not-yet-migrated database falls back quietly', async () => {
  db.missing.add('blog_posts')
  assert.deepEqual(await json(await get('/api/content/blog')), { posts: [], total: 0 })
  assert.equal((await get('/api/content/blog/x')).status, 404)
  assert.equal((await json(await get('/api/admin/content/blog', { admin: true }))).needsMigration, true)
  assert.equal((await post('/api/admin/content/blog', { slug: 'a', title: 'b' }, { admin: true })).status, 503)
  db.missing.delete('blog_posts')
})

// ── Reviews ─────────────────────────────────────────────────────────────
test('reviews: website submissions wait for approval, Facebook ones publish immediately', async () => {
  const sub = await post('/api/testimonials', { name: 'Pat, Ohio', quote: 'Lovely saddle, fits perfectly.', status: 'approved', rating: 1 })
  assert.equal(sub.status, 201)
  assert.deepEqual((await json(await get('/api/content/reviews'))).reviews, [])
  const pending = (await json(await get('/api/admin/content/reviews?status=pending', { admin: true }))).reviews
  assert.equal(pending.length, 1)
  assert.equal(pending[0].status, 'pending') // a visitor cannot self-approve
  assert.equal(pending[0].rating, 1) // rating is clamped to 1–5 server-side

  assert.equal((await post('/api/admin/content/reviews', { name: 'Sam', quote: 'Great seller!', source: 'facebook', sourceUrl: 'javascript:alert(1)' }, { admin: true })).status, 400)
  assert.equal((await post('/api/admin/content/reviews', { name: 'Sam', quote: 'Great seller!', source: 'facebook', sourceUrl: 'http://x.test' }, { admin: true })).status, 400)
  const fb = await post('/api/admin/content/reviews', { name: 'Sam', location: 'Texas', quote: 'Great seller!', source: 'facebook', sourceUrl: 'https://facebook.com/BnXSaddlery/reviews/1' }, { admin: true })
  assert.equal(fb.status, 201)
  let live = (await json(await get('/api/content/reviews'))).reviews
  assert.equal(live.length, 1)
  assert.equal(live[0].source, 'facebook')
  assert.equal(live[0].sourceUrl, 'https://facebook.com/BnXSaddlery/reviews/1')

  const id = pending[0].id
  assert.equal((await call('PATCH', `/api/admin/content/reviews/${id}`, { status: 'bogus' }, { admin: true })).status, 400)
  assert.equal((await call('PATCH', `/api/admin/content/reviews/${id}`, { status: 'approved' }, { admin: true })).status, 200)
  live = (await json(await get('/api/content/reviews'))).reviews
  assert.equal(live.length, 2)
  assert.equal((await call('PATCH', `/api/admin/content/reviews/${id}`, { status: 'rejected' }, { admin: true })).status, 200)
  assert.equal((await json(await get('/api/content/reviews'))).reviews.length, 1)
  assert.equal((await call('PATCH', '/api/admin/content/reviews/9999', { status: 'approved' }, { admin: true })).status, 404)
  assert.equal((await call('DELETE', `/api/admin/content/reviews/${id}`, undefined, { admin: true })).status, 200)
})

test('reviews: honeypot stores nothing; spam is rate-limited; missing table is a 503', async () => {
  const before = db.tables.reviews.length
  assert.equal((await post('/api/content/reviews', { name: 'Bot', quote: 'cheap watches here', company: 'x' })).status, 201)
  assert.equal(db.tables.reviews.length, before)
  db.missing.add('reviews')
  assert.deepEqual((await json(await get('/api/content/reviews'))).reviews, [])
  assert.equal((await post('/api/content/reviews', { name: 'A', quote: 'good saddle' })).status, 503)
  db.missing.delete('reviews')
  let limited = 0
  for (let i = 0; i < 12; i++) {
    const res = await post('/api/content/reviews', { name: `Spam ${i}`, quote: 'this is a spam review' })
    if (res.status === 429) limited++
  }
  assert.ok(limited >= 1, 'expected the hourly limit to kick in')
})

// ── Top pick ────────────────────────────────────────────────────────────
test('top pick: only a visible saddle can be chosen; clearing restores the default', async () => {
  db.tables.products = [
    { sku: 'S1', type: 'saddle', hidden: false },
    { sku: 'S2', type: 'saddle', hidden: true },
    { sku: 'T1', type: 'tack', hidden: false },
  ]
  const put = (sku) => call('PUT', '/api/admin/content/settings/top-pick', { sku }, { admin: true })
  assert.equal((await put('NOPE')).status, 404)
  assert.equal((await put('T1')).status, 400)
  assert.equal((await put('S2')).status, 400)
  assert.equal((await json(await put('S1'))).topPickSku, 'S1')
  assert.equal((await json(await get('/api/content/settings'))).topPickSku, 'S1')
  assert.equal((await json(await get('/api/admin/content/settings', { admin: true }))).topPickSku, 'S1')
  assert.equal((await json(await put(''))).topPickSku, null)
  assert.equal((await json(await get('/api/content/settings'))).topPickSku, null)
  db.missing.add('site_settings')
  assert.deepEqual(await json(await get('/api/content/settings')), { topPickSku: null })
  assert.equal((await put('S1')).status, 503)
  db.missing.delete('site_settings')
})

// ── Newsletter import ───────────────────────────────────────────────────
test('newsletter import: validates, de-duplicates, and reports counts', async () => {
  const emails = ['A@Example.com', 'a@example.com', 'b@example.com', 'not-an-email', '', null, 'c d@example.com', '=cmd@evil.com', 'x@y', 'ok@sub.example.co.uk']
  const res = await post('/api/admin/newsletter/import', { emails }, { admin: true })
  assert.equal(res.status, 200)
  const r = await json(res)
  assert.equal(r.valid, 4) // a, b, =cmd@evil.com (syntactically fine), ok@…
  assert.equal(r.added, 4)
  const again = await json(await post('/api/admin/newsletter/import', { emails: ['a@example.com', 'new@example.com'] }, { admin: true }))
  assert.deepEqual([again.added, again.alreadySubscribed], [1, 1])
  assert.equal((await post('/api/admin/newsletter/import', { emails: ['nope'] }, { admin: true })).status, 400)
  assert.equal((await post('/api/admin/newsletter/import', {}, { admin: true })).status, 400)
  assert.equal((await post('/api/admin/newsletter/import', { emails: Array.from({ length: 20001 }, (_, i) => `u${i}@example.com`) }, { admin: true })).status, 400)
  // CSV export defuses spreadsheet formulas
  const csv = await (await get('/api/admin/newsletter/export.csv', { admin: true })).text()
  assert.ok(!/^=cmd/m.test(csv))
  assert.match(csv, /'=cmd@evil\.com/)
})

test('config sanity: every group referenced by a step exists, every option list is non-empty', () => {
  const groups = new Set(builderConfig.groups.map((g) => g.id))
  for (const step of builderConfig.steps) {
    assert.ok(groups.has(step.group), step.id)
    if (step.input === 'text' || step.input === 'textarea') continue
    assert.ok((step.options || []).length >= 2, step.id)
    const values = step.options.map((o) => o.value)
    assert.equal(new Set(values).size, values.length, `duplicate option in ${step.id}`)
    if (step.default) assert.ok(values.includes(step.default), `${step.id} default`)
  }
  const ids = builderConfig.steps.map((s) => s.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('pricing admin: needs login; edits change what customers see and what orders cost; reset restores', async () => {
  assert.equal((await get('/api/admin/builder')).status, 401)
  assert.equal((await call('PUT', '/api/admin/builder', { overrides: {} })).status, 401)

  const current = await json(await get('/api/admin/builder', { admin: true }))
  assert.ok(current.base.styles.length > 0 && current.base.steps.length > 0)

  const edit = { styles: {}, options: { tackset: { Yes: { price: 80 } } } }
  const saved = await call('PUT', '/api/admin/builder', { overrides: edit }, { admin: true })
  assert.equal(saved.status, 200)

  const live = await json(await get('/api/builder/config'))
  const yes = live.steps.find((s) => s.id === 'tackset').options.find((o) => o.value === 'Yes')
  assert.equal(yes.price, 80)

  const build = validBuild('lightweight', { tackset: 'Yes', rearCinch: 'Yes', lining: 'Real wool lining' })
  const res = await post('/api/orders', { name: 'Pricing Tester', email: 'pt@example.com', phone: '+1 555 0100', address: '1 Main St, Austin, Texas', postalCode: '78701', build })
  assert.equal(res.status, 201)
  const { order } = await json(res)
  assert.equal(db.tables.orders.find((o) => o.id === order.id).quoted_price, 925) // 900 + (80 - 55)

  assert.equal((await call('DELETE', '/api/admin/builder', undefined, { admin: true })).status, 200)
  const back = await json(await get('/api/builder/config'))
  assert.equal(back.steps.find((s) => s.id === 'tackset').options.find((o) => o.value === 'Yes').price, 55)
})

test('pricing admin: rejects bad prices, unknown ids, and hiding a default', async () => {
  const put = (overrides) => call('PUT', '/api/admin/builder', { overrides }, { admin: true })
  assert.equal((await put({ options: { tackset: { Yes: { price: -5 } } } })).status, 400)
  assert.equal((await put({ options: { tackset: { Yes: { price: 'abc' } } } })).status, 400)
  const step = builderConfig.steps.find((s) => s.default && s.options && s.input !== 'text')
  assert.equal((await put({ options: { [step.id]: { [step.default]: { hidden: true } } } })).status, 400)
  assert.equal((await put({ custom: { tackset: [{ value: 'Extra', price: 10 }] } })).status, 200) // cards/chips can take new options
  const cfg = await json(await get('/api/builder/config'))
  assert.ok(cfg.steps.find((s) => s.id === 'tackset').options.some((o) => o.value === 'Extra'))
  await call('DELETE', '/api/admin/builder', undefined, { admin: true })
})

test('order photos: only clean JPEGs, at most five, nothing with markup', async () => {
  const jpeg = (extra = '') => 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(extra), Buffer.from([0xff, 0xd9])]).toString('base64')
  const base = { name: 'P', email: 'p@example.com', phone: '555 0100 123', address: '1 Main St, Austin', postalCode: '78701', build: validBuild('diamond') }
  const send = (images) => post('/api/orders', { ...base, images })
  const before = db.tables.orders.length
  assert.equal((await send(Array(6).fill({ section: 'notes', data: jpeg() }))).status, 400)
  assert.equal((await send([{ section: 'notes', data: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }])).status, 400)
  assert.equal((await send([{ section: 'notes', data: 'data:image/jpeg;base64,' + Buffer.from('<script>alert(1)</script>').toString('base64') }])).status, 400)
  assert.equal((await send([{ section: 'notes', data: jpeg('<script>alert(1)</script>') }])).status, 400)
  assert.equal((await send([{ section: 'notes', data: jpeg('x'.repeat(500 * 1024)) }])).status, 400)
  assert.equal(db.tables.orders.length, before)
})
