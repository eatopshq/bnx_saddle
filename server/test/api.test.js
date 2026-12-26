import test from 'node:test'
import assert from 'node:assert/strict'

// Fake credentials: routes under test reject bad input *before* touching the
// database, so no network call is ever made.
process.env.SUPABASE_URL = 'http://127.0.0.1:9'
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'
process.env.SESSION_SECRET = 'test-secret-test-secret'
process.env.ADMIN_PASSWORD = 'not-the-real-password'

const { default: app } = await import('../src/app.js')

let server
let base
test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve)
  })
  base = `http://127.0.0.1:${server.address().port}`
})
test.after(() => server.close())

const post = (path, body) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

test('builder config is served and complete', async () => {
  const res = await fetch(`${base}/api/builder/config`)
  assert.equal(res.status, 200)
  const cfg = await res.json()
  assert.equal(cfg.styles.length, 5)
  assert.ok(cfg.steps.some((s) => s.id === 'paymentPlan'))
})

test('orders: rejects missing / malformed contact details', async () => {
  for (const body of [
    {},
    { name: 'A' },
    { email: 'a@b.co' },
    { name: 'A', email: 'not-an-email' },
    { name: 'A', email: 'a b@c.co' },
    { name: 123, email: 'a@b.co' },
    { name: 'A'.repeat(500), email: 'a@b.co' },
    { name: ['x'], email: { $ne: 1 } },
  ]) {
    const res = await post('/api/orders', body)
    assert.equal(res.status, 400, JSON.stringify(body).slice(0, 60))
  }
})

test('orders: tampered builder submissions are rejected', async () => {
  const good = { name: 'T', email: 't@example.com', phone: '+1 555 0100', address: '1 Main St, Austin, USA', postalCode: '78701' }
  const cases = [
    { styleId: 'nope', selections: {} },
    { styleId: 'square', selections: {} },
    { styleId: 'square', selections: { seat: '99"' } },
    { styleId: '__proto__', selections: { seat: '14"' } },
    { styleId: 'square', selections: null },
    null,
  ]
  for (const build of cases) {
    const res = await post('/api/orders', { ...good, build })
    // either rejected for a bad build, or (build:null) treated as a plain brief and hitting the fake DB
    if (build) assert.equal(res.status, 400, JSON.stringify(build))
  }
})

test('track: bad ids and tokens look identical (404) and never reach the DB', async () => {
  const id = '11111111-2222-3333-4444-555555555555'
  for (const url of [
    '/api/track/not-a-uuid?t=abc',
    `/api/track/${id}`,
    `/api/track/${id}?t=${'a'.repeat(24)}`,
    `/api/track/${id}?t=${'a'.repeat(5)}`,
  ]) {
    const res = await fetch(base + url)
    assert.equal(res.status, 404, url)
  }
  const res = await post(`/api/track/${id}/messages`, { t: 'x'.repeat(24), body: 'hi' })
  assert.equal(res.status, 404)
})

test('reviews: validation and honeypot', async () => {
  assert.equal((await post('/api/content/reviews', { name: '', quote: 'Great saddle indeed' })).status, 400)
  assert.equal((await post('/api/content/reviews', { name: 'A', quote: 'no' })).status, 400)
  assert.equal((await post('/api/testimonials', { name: 'A' })).status, 400)
  // bots that fill the hidden field get a quiet success and nothing is stored
  assert.equal((await post('/api/content/reviews', { name: 'Bot', quote: 'buy cheap stuff now', company: 'x' })).status, 201)
})

test('admin endpoints require a session', async () => {
  const gets = ['/api/admin/orders', '/api/admin/content/blog', '/api/admin/content/reviews', '/api/admin/content/settings', '/api/admin/newsletter']
  for (const url of gets) assert.equal((await fetch(base + url)).status, 401, url)
  const writes = [
    ['/api/admin/content/blog', { slug: 'x', title: 'x' }],
    ['/api/admin/content/reviews', { name: 'x', quote: 'hello there' }],
    ['/api/admin/newsletter/import', { emails: ['a@b.co'] }],
    ['/api/admin/orders/11111111-2222-3333-4444-555555555555/messages', { body: 'hi' }],
  ]
  for (const [url, body] of writes) assert.equal((await post(url, body)).status, 401, url)
  const put = await fetch(`${base}/api/admin/content/settings/top-pick`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{"sku":"X"}' })
  assert.equal(put.status, 401)
})

test('admin login: wrong password is refused', async () => {
  assert.equal((await post('/api/admin/login', { password: 'wrong' })).status, 401)
  assert.equal((await post('/api/admin/login', { password: 'x'.repeat(200) })).status, 401)
  assert.equal((await post('/api/admin/login', {})).status, 401)
})

test('unknown routes 404 as JSON; malformed JSON does not crash the server', async () => {
  const res = await fetch(`${base}/api/does-not-exist`)
  assert.equal(res.status, 404)
  assert.deepEqual(await res.json(), { error: 'Not found' })
  const bad = await fetch(`${base}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not json' })
  assert.ok(bad.status >= 400 && bad.status < 500)
  assert.equal((await fetch(`${base}/api/health`)).status, 200)
})
