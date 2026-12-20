import { randomUUID } from 'node:crypto'

// A tiny in-memory stand-in for the parts of the Supabase query builder the API
// uses, so every route can be tested end to end without a real database.

const UNIQUE = {
  blog_posts: ['slug'],
  site_settings: ['key'],
  newsletter_subscribers: ['email'],
  products: ['sku'],
}
const UUID_TABLES = new Set(['orders'])

class Query {
  constructor(db, table) {
    this.db = db
    this.table = table
    this.op = 'select'
    this.filters = []
    this.orderBy = null
    this.limitN = null
    this.payload = null
    this.opts = {}
    this.returning = false
    this.mode = 'many'
  }

  select(_cols, opts = {}) {
    if (this.op !== 'select') this.returning = true
    this.opts = { ...this.opts, ...opts }
    return this
  }
  insert(rows) { this.op = 'insert'; this.payload = rows; return this }
  update(patch) { this.op = 'update'; this.payload = patch; return this }
  delete() { this.op = 'delete'; return this }
  upsert(rows, opts = {}) { this.op = 'upsert'; this.payload = rows; this.opts = opts; return this }
  eq(col, val) { this.filters.push((r) => (r[col] === val || (r[col] != null && val != null && String(r[col]) === String(val)))); return this }
  order(col, { ascending = true } = {}) { this.orderBy = { col, ascending }; return this }
  limit(n) { this.limitN = n; return this }
  maybeSingle() { this.mode = 'maybe'; return this }
  single() { this.mode = 'single'; return this }
  then(resolve, reject) { return Promise.resolve(this.run()).then(resolve, reject) }

  run() {
    const { db, table } = this
    if (db.missing.has(table)) return { data: null, error: { code: 'PGRST205', message: `Could not find the table 'public.${table}' in the schema cache` } }
    const rows = (db.tables[table] ||= [])
    const match = (r) => this.filters.every((f) => f(r))
    const finish = (list, error = null) => {
      if (error) return { data: null, error }
      const copy = list.map((r) => ({ ...r }))
      if (this.mode === 'many') return { data: copy, error: null }
      if (this.mode === 'maybe') return { data: copy[0] || null, error: null }
      return copy.length === 1 ? { data: copy[0], error: null } : { data: null, error: { code: 'PGRST116', message: 'no single row' } }
    }
    const make = (row) => {
      const out = { ...row }
      if (out.id === undefined) out.id = UUID_TABLES.has(table) ? randomUUID() : (db.seq[table] = (db.seq[table] || 0) + 1)
      out.created_at ||= new Date().toISOString()
      return out
    }
    const dup = (row) => (UNIQUE[table] || []).some((k) => rows.some((r) => r[k] === row[k]))

    if (this.op === 'select') {
      let list = rows.filter(match)
      if (this.orderBy) {
        const { col, ascending } = this.orderBy
        list = [...list].sort((a, b) => (String(a[col] ?? '') < String(b[col] ?? '') ? -1 : 1) * (ascending ? 1 : -1))
      }
      if (this.limitN) list = list.slice(0, this.limitN)
      if (this.opts.head) return { data: null, count: list.length, error: null }
      const res = finish(list)
      if (this.opts.count) res.count = list.length
      return res
    }
    if (this.op === 'insert') {
      const incoming = (Array.isArray(this.payload) ? this.payload : [this.payload]).map(make)
      for (const row of incoming) if (dup(row)) return { data: null, error: { code: '23505', message: 'duplicate key value violates unique constraint' } }
      rows.push(...incoming)
      return this.returning ? finish(incoming) : { data: null, error: null }
    }
    if (this.op === 'upsert') {
      const key = this.opts.onConflict
      const added = []
      for (const row of Array.isArray(this.payload) ? this.payload : [this.payload]) {
        const existing = key ? rows.find((r) => r[key] === row[key]) : null
        if (existing) {
          if (!this.opts.ignoreDuplicates) Object.assign(existing, row)
          continue
        }
        const made = make(row)
        rows.push(made)
        added.push(made)
      }
      return this.returning ? finish(added) : { data: null, error: null }
    }
    if (this.op === 'update') {
      const hit = rows.filter(match)
      hit.forEach((r) => Object.assign(r, this.payload))
      return this.returning ? finish(hit) : { data: null, error: null }
    }
    if (this.op === 'delete') {
      db.tables[table] = rows.filter((r) => !match(r))
      return { data: null, error: null }
    }
    return { data: null, error: { message: 'unsupported' } }
  }
}

export function createFakeDb() {
  const db = {
    tables: {},
    seq: {},
    missing: new Set(),
    from: (table) => new Query(db, table),
    storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: () => ({ data: { publicUrl: 'https://example.test/p.jpg' } }) }) },
  }
  return db
}
