import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { requireAdmin } from '../lib/adminAuth.js'

const BUCKET = 'product-images'
const MAX_BYTES = 4 * 1024 * 1024 // Vercel functions cap request bodies at ~4.5 MB

const router = Router()
router.use(requireAdmin)

let bucketReady = false
async function ensureBucket(db) {
  if (bucketReady) return
  const { data } = await db.storage.getBucket(BUCKET)
  if (!data) {
    const { error } = await db.storage.createBucket(BUCKET, { public: true })
    if (error && !/already exists/i.test(error.message)) throw new Error(error.message)
  }
  bucketReady = true
}

// Body: { image: "data:image/jpeg;base64,...", name?: "original-file-name" }
// Returns the public URL to store in the product's photo fields.
router.post('/', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(req.body?.image || '')
  if (!match) return res.status(400).json({ error: 'Please upload a JPG, PNG, WebP or GIF image.' })
  const [, mime, base64] = match
  const buffer = Buffer.from(base64, 'base64')
  if (buffer.length > MAX_BYTES) return res.status(413).json({ error: 'Image is too large (max 4 MB).' })

  const ext = mime.split('/')[1].replace('jpeg', 'jpg')
  const base = String(req.body?.name || 'photo')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'photo'
  const path = `${new Date().getFullYear()}/${Date.now()}-${base}.${ext}`

  try {
    await ensureBucket(db)
    const { error } = await db.storage.from(BUCKET).upload(path, buffer, { contentType: mime, cacheControl: '31536000' })
    if (error) return res.status(500).json({ error: `Upload failed: ${error.message}` })
    const { data } = db.storage.from(BUCKET).getPublicUrl(path)
    res.status(201).json({ url: data.publicUrl })
  } catch (err) {
    res.status(500).json({ error: `Upload failed: ${err.message}` })
  }
})

export default router
