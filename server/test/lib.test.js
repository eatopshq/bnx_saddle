import test from 'node:test'
import assert from 'node:assert/strict'

process.env.SESSION_SECRET = 'test-secret-test-secret'

const { evaluateBuild, visibleSteps, briefFromBuild } = await import('../src/lib/builder.js')
const { builderConfig } = await import('../src/data/builderConfig.js')
const { trackToken, verifyTrackToken } = await import('../src/lib/track.js')
const { esc } = await import('../src/lib/mailer.js')
const { parsePost, parseReview, mapPost } = await import('../src/lib/content.js')
const { rateLimit } = await import('../src/lib/rateLimit.js')
const { isMissingTable } = await import('../src/lib/db.js')

// A full, valid selection set for a style, using each step's first option.
function fullBuild(styleId, overrides = {}) {
  const selections = {}
  // two passes: some steps (suede colour) only appear once an earlier choice is set
  for (let pass = 0; pass < 2; pass++) {
    for (const step of visibleSteps(styleId, selections)) {
      if (step.input === 'text' || step.input === 'textarea' || step.id in selections) continue
      const options = step.optionsByStyle?.[styleId] || step.options
      selections[step.id] = step.default ?? options[0].value
    }
  }
  return { ...selections, ...overrides }
}

test('every style can be built with default choices, and the price is the base price', () => {
  for (const style of builderConfig.styles) {
    const selections = fullBuild(style.id)
    const res = evaluateBuild(style.id, selections)
    assert.equal(res.error, undefined, `${style.id}: ${res.error}`)
    assert.equal(res.total, style.basePrice, style.id)
  }
})

test('add-ons are priced server-side and match the old site price list', () => {
  const s = (o) => evaluateBuild('short-round', fullBuild('short-round', o)).total
  assert.equal(s({}), 715)
  assert.equal(s({ tackset: 'Yes' }), 770)
  assert.equal(s({ rearCinch: 'Yes' }), 760)
  assert.equal(s({ tackset: 'Yes', rearCinch: 'Yes' }), 815)
  assert.equal(s({ lining: 'Real wool lining' }), 790)
  assert.equal(s({ lining: 'Real wool lining', tackset: 'Yes' }), 845)
  assert.equal(s({ lining: 'Real wool lining', rearCinch: 'Yes' }), 835)
  assert.equal(s({ lining: 'Real wool lining', tackset: 'Yes', rearCinch: 'Yes' }), 890)
  const l = (o) => evaluateBuild('lightweight', fullBuild('lightweight', o)).total
  assert.equal(l({}), 725)
  assert.equal(l({ lining: 'Real wool lining', tackset: 'Yes', rearCinch: 'Yes' }), 900)
})

test('client-supplied prices and unknown fields are ignored', () => {
  const sel = fullBuild('square', { price: 1, total: 1, tackset: 'Yes', hacked: 'yes', 'tackset.price': 0 })
  const res = evaluateBuild('square', sel)
  assert.equal(res.total, 770)
  assert.ok(!res.lines.some((l) => l.label === 'hacked'))
})

test('invalid options, wrong types and prototype tricks are rejected', () => {
  assert.ok(evaluateBuild('square', fullBuild('square', { seat: '99"' })).error)
  assert.ok(evaluateBuild('square', fullBuild('square', { leather: 'Chocolate Suede' })).error)
  assert.ok(evaluateBuild('square', fullBuild('square', { seat: ['14"'] })).error)
  assert.ok(evaluateBuild('square', fullBuild('square', { seat: { toString: 1 } })).error)
  assert.ok(evaluateBuild('constructor', {}).error)
  assert.ok(evaluateBuild('__proto__', {}).error)
  assert.ok(evaluateBuild('square', 'nope').error)
  assert.ok(evaluateBuild(undefined, {}).error)
})

test('style-specific rules: options exist only where they should', () => {
  // lightweight has no Hard Seat and no suede-colour step
  assert.ok(evaluateBuild('lightweight', fullBuild('lightweight', { seatStyle: 'Hard Seat' })).error)
  assert.ok(!visibleSteps('lightweight', {}).some((s) => s.id === 'suede'))
  // square-only jockey step
  assert.ok(visibleSteps('square', {}).some((s) => s.id === 'jockey'))
  assert.ok(!visibleSteps('diamond', {}).some((s) => s.id === 'jockey'))
  // lightweight-only choices
  assert.ok(visibleSteps('lightweight', {}).some((s) => s.id === 'skirtOption'))
  assert.ok(!visibleSteps('square', {}).some((s) => s.id === 'skirtOption'))
  // Chocolate Brown is not a lightweight colour; Black Suede is not a square colour
  assert.ok(evaluateBuild('lightweight', fullBuild('lightweight', { leather: 'Chocolate Brown' })).error)
  assert.ok(evaluateBuild('square', fullBuild('square', { leather: 'Black Suede' })).error)
})

test('suede colour is only required (and priced) for a padded suede seat', () => {
  const hard = fullBuild('square', { seatStyle: 'Hard Seat' })
  delete hard.suede
  assert.equal(evaluateBuild('square', hard).error, undefined)
  const padded = fullBuild('square', { seatStyle: 'Padded Suede Seat' })
  delete padded.suede
  assert.ok(evaluateBuild('square', padded).error)
})

test('fit choices are mandatory, extras are optional', () => {
  for (const key of ['seat', 'gullet', 'bars', 'cantle', 'leather']) {
    const sel = fullBuild('classic-round')
    delete sel[key]
    assert.ok(evaluateBuild('classic-round', sel).error, `missing ${key}`)
  }
  const sel = fullBuild('classic-round')
  delete sel.paymentPlan
  assert.equal(evaluateBuild('classic-round', sel).error, undefined)
})

test('free-text fields are trimmed, capped and kept as plain text', () => {
  const res = evaluateBuild(
    'square',
    fullBuild('square', { lettering: '  <b>J.R.</b>  ', notes: 'x'.repeat(5000), tooling: 5, riderHeight: '5′7″' }),
  )
  assert.equal(res.error, undefined)
  const get = (label) => res.lines.find((l) => l.label === label)?.value
  assert.equal(get('Lettering or brand'), '<b>J.R.</b>')
  assert.equal(get('Anything else').length, 800)
  assert.equal(get('Tooling'), undefined)
  assert.equal(get('Rider height'), '5′7″')
})

test('brief contains style, choices and totals', () => {
  const res = evaluateBuild('diamond', fullBuild('diamond', { tackset: 'Yes' }))
  const brief = briefFromBuild(res, 'hello')
  assert.match(brief, /Custom barrel saddle builder — Diamond skirt/)
  assert.match(brief, /Matching tack set: Yes \(\+\$55\)/)
  assert.match(brief, /Estimated total: \$770/)
  assert.match(brief, /^hello/)
})

test('track tokens: stable, per-order, tamper-proof', () => {
  const a = '11111111-2222-3333-4444-555555555555'
  const b = '11111111-2222-3333-4444-555555555556'
  assert.equal(trackToken(a), trackToken(a))
  assert.notEqual(trackToken(a), trackToken(b))
  assert.ok(verifyTrackToken(a, trackToken(a)))
  assert.ok(!verifyTrackToken(b, trackToken(a)))
  for (const bad of [undefined, null, '', 'short', 123, ['x'], trackToken(a) + 'x', trackToken(a).slice(1)]) {
    assert.ok(!verifyTrackToken(a, bad), String(bad))
  }
})

test('email HTML escaping neutralises markup and quotes', () => {
  assert.equal(esc('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;')
  assert.equal(esc('Tom & "Jerry" \'s'), 'Tom &amp; &quot;Jerry&quot; &#39;s')
  assert.equal(esc(null), '')
  assert.equal(esc(undefined), '')
  assert.equal(esc(42), '42')
})

test('blog post validation', () => {
  assert.ok(parsePost({ slug: 'Bad Slug', title: 'x' }).error)
  assert.ok(parsePost({ slug: 'ok-slug', title: '   ' }).error)
  assert.ok(parsePost({ slug: '-bad', title: 'x' }).error)
  assert.ok(parsePost({ slug: 'bad--double', title: 'x' }).error)
  const ok = parsePost({ slug: 'Ok-Slug', title: ' Title ', body: ['a', 'b'], published: 1 })
  assert.equal(ok.value.slug, 'ok-slug')
  assert.equal(ok.value.title, 'Title')
  assert.equal(ok.value.body, 'a\n\nb')
  assert.equal(ok.value.published, true)
  const mapped = mapPost({ slug: 's', title: 't', category: 'c', excerpt: 'e', body: 'one\n\n\ntwo\n\n', author: 'a', published_at: '2026-01-05T10:00:00Z' })
  assert.deepEqual(mapped.body, ['one', 'two'])
  assert.equal(mapped.date, '2026-01-05')
  assert.match(mapped.readTime, /min read/)
})

test('review validation', () => {
  assert.ok(parseReview({ name: '', quote: 'long enough' }).error)
  assert.ok(parseReview({ name: 'A', quote: 'abc' }).error)
  assert.ok(parseReview({ name: 'A', quote: 'long enough', sourceUrl: 'javascript:alert(1)' }).error)
  assert.ok(parseReview({ name: 'A', quote: 'long enough', sourceUrl: 'http://insecure.example' }).error)
  const ok = parseReview({ name: ' A ', quote: ' long enough ', rating: 9, source: 'facebook', sourceUrl: 'https://facebook.com/x' })
  assert.equal(ok.value.rating, 5)
  assert.equal(ok.value.source, 'facebook')
  assert.equal(parseReview({ name: 'A', quote: 'long enough', source: 'twitter' }).value.source, 'website')
  assert.equal(parseReview({ name: 'A', quote: 'long enough', rating: 'abc' }).value.rating, 5)
})

test('rate limiter blocks after the limit and recovers after the window', async () => {
  const limiter = rateLimit({ windowMs: 50, max: 2 })
  const run = () => {
    let status = 200
    limiter({ headers: { 'x-forwarded-for': '9.9.9.9, 1.1.1.1' } }, { status: (c) => ({ json: () => (status = c) }) }, () => {})
    return status
  }
  assert.equal(run(), 200)
  assert.equal(run(), 200)
  assert.equal(run(), 429)
  await new Promise((r) => setTimeout(r, 70))
  assert.equal(run(), 200)
})

test('missing-table detection', () => {
  assert.ok(isMissingTable({ code: 'PGRST205', message: 'x' }))
  assert.ok(isMissingTable({ code: '42P01', message: 'x' }))
  assert.ok(isMissingTable({ message: "Could not find the table 'public.reviews' in the schema cache" }))
  assert.ok(!isMissingTable({ code: '23505', message: 'duplicate key' }))
  assert.ok(!isMissingTable(null))
})
