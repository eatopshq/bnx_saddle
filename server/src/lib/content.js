/** DB blog row -> the shape the storefront already uses (same as blog.json). */
export function mapPost(row) {
  const body = String(row.body || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
  return {
    slug: row.slug,
    title: row.title,
    category: row.category,
    date: (row.published_at || row.created_at || new Date().toISOString()).slice(0, 10),
    readTime: row.read_time || `${Math.max(1, Math.round(body.join(' ').split(/\s+/).length / 200))} min read`,
    author: row.author,
    excerpt: row.excerpt,
    image: row.image || null,
    body,
  }
}

export const mapReview = (r) => ({
  id: r.id,
  name: r.name,
  location: r.location || '',
  product: r.product || '',
  quote: r.quote,
  rating: r.rating,
  source: r.source,
  sourceUrl: r.source_url || null,
})

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Validates a blog post payload. Returns { error } or { value }. */
export function parsePost(body = {}) {
  const slug = str(body.slug, 120).toLowerCase()
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { error: 'Slug may only contain lowercase letters, numbers and hyphens.' }
  const title = str(body.title, 200)
  if (!title) return { error: 'Title is required.' }
  const text = Array.isArray(body.body) ? body.body.join('\n\n') : body.body
  return {
    value: {
      slug,
      title,
      category: str(body.category, 60) || 'Craft',
      excerpt: str(body.excerpt, 400),
      body: typeof text === 'string' ? text.slice(0, 60000) : '',
      image: str(body.image, 300) || null,
      author: str(body.author, 80) || 'BnX Workshop',
      read_time: str(body.readTime ?? body.read_time, 30) || null,
      published: Boolean(body.published),
    },
  }
}

/** Validates a review payload (public or admin). */
export function parseReview(body = {}) {
  const name = str(body.name, 80)
  const quote = str(body.quote, 1500)
  if (!name) return { error: 'Name is required.' }
  if (quote.length < 5) return { error: 'Please write a little more.' }
  const rating = Number.isInteger(Number(body.rating)) ? Math.min(5, Math.max(1, Number(body.rating))) : 5
  const sourceUrl = str(body.sourceUrl ?? body.source_url, 300)
  if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) return { error: 'Source link must start with https://' }
  return {
    value: {
      name,
      location: str(body.location, 80) || null,
      product: str(body.product, 80) || null,
      quote,
      rating,
      source: body.source === 'facebook' ? 'facebook' : 'website',
      source_url: sourceUrl || null,
    },
  }
}
