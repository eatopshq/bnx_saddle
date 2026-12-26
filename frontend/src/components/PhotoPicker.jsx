import { useRef, useState } from 'react'
import './PhotoPicker.css'

export const MAX_PHOTOS = 5
const MAX_FILE_BYTES = 8 * 1024 * 1024 // refuse huge originals before even decoding them
const MAX_SIDE = 1200
const TARGET_BYTES = 280 * 1024

// Decide the type from the file's first bytes, not its name or the label the browser gives it.
async function sniff(file) {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const is = (...v) => v.every((x, i) => b[i] === x)
  if (is(0xff, 0xd8, 0xff)) return 'jpeg'
  if (is(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'png'
  if (is(0x52, 0x49, 0x46, 0x46) && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'webp'
  return null
}

// Redrawing onto a canvas produces a brand-new JPEG: no scripts, metadata or hidden payloads survive.
async function cleanJpeg(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  for (let q = 0.85; q >= 0.4; q -= 0.15) {
    const url = canvas.toDataURL('image/jpeg', q)
    if (url.length * 0.75 <= TARGET_BYTES) return url
  }
  throw new Error('too large')
}

/**
 * Photo selector. `photos` is [{ id, name, url }] (url = cleaned JPEG data URL).
 * `max` is how many this picker may still hold (lets two pickers share the 5-photo limit).
 */
export default function PhotoPicker({ photos, onChange, max = MAX_PHOTOS, used, label = 'Add reference photos' }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [drag, setDrag] = useState(false)
  const room = Math.max(0, max - photos.length)
  const total = used ?? photos.length // photos in the whole order, not just this picker

  async function addFiles(fileList) {
    const files = [...fileList]
    if (!files.length) return
    setError('')
    if (files.length > room) {
      setError(room ? `You can add ${room} more photo${room === 1 ? '' : 's'} (5 per section).` : 'You have reached the limit of 5 photos here.')
      files.length = room
    }
    setBusy(true)
    const added = []
    const problems = []
    for (const f of files) {
      if (f.size > MAX_FILE_BYTES) {
        problems.push(`${f.name} is larger than 8 MB.`)
        continue
      }
      const kind = await sniff(f).catch(() => null)
      if (!kind) {
        problems.push(`${f.name} isn’t a JPG, PNG or WebP image.`)
        continue
      }
      try {
        added.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, name: f.name, url: await cleanJpeg(f) })
      } catch {
        problems.push(`${f.name} couldn’t be used — try a smaller or different photo.`)
      }
    }
    if (added.length) onChange([...photos, ...added])
    if (problems.length) setError(problems.join(' '))
    setBusy(false)
  }

  return (
    <div className="bnx-photos">
      <div
        className={`bnx-photos__drop ${drag ? 'is-drag' : ''} ${room ? '' : 'is-full'}`}
        onDragOver={(e) => {
          e.preventDefault()
          if (room) setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          if (room) addFiles(e.dataTransfer.files)
        }}
      >
        <button type="button" className="bnx-photos__btn" disabled={!room || busy} onClick={() => inputRef.current?.click()}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="11" r="1.8" />
            <path d="m21 16-5-5-8 8" />
          </svg>
          {busy ? 'Preparing…' : label}
        </button>
        <span className="bnx-photos__hint">
          {total}/{MAX_PHOTOS} · JPG, PNG or WebP · up to 8 MB each
        </span>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
      </div>
      {error && <p className="bnx-photos__error" role="alert">{error}</p>}
      {photos.length > 0 && (
        <ul className="bnx-photos__grid">
          {photos.map((p) => (
            <li key={p.id}>
              <img src={p.url} alt={p.name} />
              <button type="button" aria-label={`Remove ${p.name}`} onClick={() => onChange(photos.filter((x) => x.id !== p.id))}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
