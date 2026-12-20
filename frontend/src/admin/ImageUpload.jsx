import { useRef, useState } from 'react'
import { uploadImage } from '../lib/adminApi.js'

/**
 * Photo field: thumbnail + "Upload" button, with the URL still editable by hand.
 * `value` is the image path/URL; `onChange(newValue)` receives the uploaded public URL.
 */
export default function ImageUpload({ value, onChange, placeholder = '/images/example.jpg' }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      onChange(await uploadImage(file))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bnx-imgup">
      <div className="bnx-imgup__row">
        <div className="bnx-imgup__thumb">
          {value ? <img src={value} alt="" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} onLoad={(e) => (e.currentTarget.style.visibility = 'visible')} /> : <span>No photo</span>}
        </div>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label="Image URL" />
        <button type="button" className="bnx-admin-btn bnx-admin-btn--secondary" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? 'Uploading…' : 'Upload'}
        </button>
        <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} hidden />
      </div>
      {error && <div className="bnx-admin__error" style={{ marginTop: 6 }}>{error}</div>}
    </div>
  )
}
