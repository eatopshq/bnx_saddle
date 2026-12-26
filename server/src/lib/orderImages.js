// Reference photos attached to a custom order. Customers are anonymous, so everything is
// treated as hostile: only JPEGs (the site re-encodes uploads in the browser), verified by
// their bytes rather than their label, small, few, and never containing markup.
import { randomUUID } from 'node:crypto'

export const MAX_IMAGES = 5 // per section
const MAX_EACH = 400 * 1024
const MAX_TOTAL = 3 * 1024 * 1024
const MAX_ALL = 10
const BUCKET = 'order-images'
const SECTIONS = { tooling: 'Tooling reference photo', notes: 'Extra reference photo', order: 'Reference photo' }
const MARKUP = /<\s*(script|svg|html|iframe|object|embed)|<\?php|javascript:/i

export function validateImages(input) {
  if (input === undefined || input === null) return { items: [] }
  if (!Array.isArray(input)) return { error: 'Photos could not be read.' }
  if (input.length > MAX_ALL) return { error: 'You have attached too many photos.' }
  const perSection = {}
  for (const img of input) {
    const k = SECTIONS[img?.section] ? img.section : 'order'
    if ((perSection[k] = (perSection[k] || 0) + 1) > MAX_IMAGES) return { error: `You can attach up to ${MAX_IMAGES} photos per section.` }
  }
  const items = []
  let total = 0
  for (const img of input) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(img?.data || '')
    if (!m) return { error: 'Photos must be JPG, PNG or WebP images.' }
    const buf = Buffer.from(m[1], 'base64')
    total += buf.length
    if (buf.length > MAX_EACH || total > MAX_TOTAL) return { error: 'One of your photos is too large. Please choose smaller images.' }
    const isJpeg = buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff && buf[buf.length - 2] === 0xff && buf[buf.length - 1] === 0xd9
    if (!isJpeg) return { error: 'One of your files is not a valid image.' }
    if (MARKUP.test(buf.toString('latin1'))) return { error: 'One of your files was rejected for safety reasons.' }
    items.push({ buf, label: SECTIONS[img.section] || SECTIONS.order })
  }
  return { items }
}

let bucketReady = false
export async function uploadOrderImages(db, items) {
  if (!items.length) return []
  if (!db.storage) throw new Error('Photo storage is not available')
  if (!bucketReady) {
    const { data } = await db.storage.getBucket(BUCKET)
    if (!data) {
      const { error } = await db.storage.createBucket(BUCKET, { public: true, fileSizeLimit: MAX_EACH, allowedMimeTypes: ['image/jpeg'] })
      if (error && !/already exists/i.test(error.message)) throw new Error(error.message)
    }
    bucketReady = true
  }
  const out = []
  for (const it of items) {
    const path = `${new Date().getFullYear()}/${randomUUID()}.jpg`
    const { error } = await db.storage.from(BUCKET).upload(path, it.buf, { contentType: 'image/jpeg', cacheControl: '31536000' })
    if (error) throw new Error(error.message)
    out.push({ label: it.label, url: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl })
  }
  return out
}

export function photoLines(uploaded) {
  const counts = {}
  return uploaded.map((u) => {
    counts[u.label] = (counts[u.label] || 0) + 1
    return `${u.label} ${counts[u.label]}: ${u.url}`
  })
}
