import { useEffect, useState } from 'react'
import { listReviews, createReview, setReviewStatus, deleteReview } from '../lib/adminApi.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

const EMPTY = { name: '', location: '', product: '', quote: '', source: 'facebook', sourceUrl: '', rating: 5 }

export default function AdminReviews() {
  const [confirm, confirmDialog] = useConfirm()
  const [reviews, setReviews] = useState(null)
  const [needsMigration, setNeedsMigration] = useState(false)
  const [filter, setFilter] = useState('pending')
  const [form, setForm] = useState(EMPTY)
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function load() {
    return listReviews()
      .then((d) => {
        setReviews(d.reviews)
        setNeedsMigration(Boolean(d.needsMigration))
      })
      .catch((e) => setError(e.message))
  }
  useEffect(() => {
    load()
  }, [])

  async function act(fn) {
    setError('')
    try {
      await fn()
      await load()
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!(await confirm({ title: 'Add this review?', message: 'It is added to the review list as entered.', confirmLabel: 'Add review' }))) return
    setBusy(true)
    setError('')
    try {
      await createReview(form)
      setForm(EMPTY)
      setAdding(false)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const shown = (reviews || []).filter((r) => filter === 'all' || r.status === filter)
  const counts = (reviews || []).reduce((m, r) => ({ ...m, [r.status]: (m[r.status] || 0) + 1 }), {})
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Reviews</h1>
        <button className="bnx-admin-btn" onClick={() => setAdding((v) => !v)}>
          {adding ? 'Close' : 'Add a review'}
        </button>
      </div>
      <p style={{ fontSize: '13.5px', opacity: 0.75, marginTop: -8, marginBottom: 20 }}>
        Testimonials sent from the website wait here for approval. You can also paste in reviews from your Facebook page — they
        show on the Ridden By page with a “Facebook review” tag and a link back.
      </p>

      {error && <div className="bnx-admin__error">{error}</div>}
      {needsMigration && (
        <div className="bnx-admin__error">
          Reviews need database migration 004 first — run supabase/migrations/004_content_backend.sql in the Supabase SQL Editor.
        </div>
      )}

      {adding && (
        <form className="bnx-admin-form" onSubmit={handleAdd} style={{ maxWidth: 640, marginBottom: 28 }}>
          <label>
            Where is it from?
            <select value={form.source} onChange={(e) => set('source', e.target.value)}>
              <option value="facebook">Facebook</option>
              <option value="website">Website / email / other</option>
            </select>
          </label>
          <label>
            Reviewer name
            <input required maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} />
          </label>
          <label>
            Location (optional)
            <input maxLength={80} value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Texas, USA" />
          </label>
          <label>
            Product (optional)
            <input maxLength={80} value={form.product} onChange={(e) => set('product', e.target.value)} placeholder="e.g. Custom barrel saddle" />
          </label>
          <label>
            Review text
            <textarea required minLength={5} maxLength={1500} rows={4} value={form.quote} onChange={(e) => set('quote', e.target.value)} />
          </label>
          {form.source === 'facebook' && (
            <label>
              Link to the review (optional)
              <input type="url" value={form.sourceUrl} onChange={(e) => set('sourceUrl', e.target.value)} placeholder="https://www.facebook.com/…" />
            </label>
          )}
          <button className="bnx-admin-btn" type="submit" disabled={busy}>
            {busy ? 'Adding…' : 'Add & publish'}
          </button>
        </form>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {['pending', 'approved', 'rejected', 'all'].map((f) => (
          <button
            key={f}
            className={`bnx-admin-btn ${filter === f ? '' : 'bnx-admin-btn--secondary'}`}
            onClick={() => setFilter(f)}
          >
            {f[0].toUpperCase() + f.slice(1)}
            {f !== 'all' && counts[f] ? ` (${counts[f]})` : ''}
          </button>
        ))}
      </div>

      {!reviews && !error && <div className="bnx-admin__loading">Loading…</div>}
      {reviews && shown.length === 0 && <div className="bnx-admin__empty">Nothing here.</div>}

      {shown.length > 0 && (
        <table className="bnx-admin-table">
          <thead>
            <tr>
              <th>Review</th>
              <th>Source</th>
              <th>Status</th>
              <th>Received</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td style={{ whiteSpace: 'normal', minWidth: 260 }}>
                  <strong>{r.name}</strong>
                  {[r.product, r.location].filter(Boolean).length > 0 && (
                    <span style={{ opacity: 0.6 }}> · {[r.product, r.location].filter(Boolean).join(' · ')}</span>
                  )}
                  <div style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>{r.quote}</div>
                </td>
                <td>{r.source === 'facebook' ? 'Facebook' : 'Website'}</td>
                <td>
                  <span className={`bnx-admin__badge ${r.status === 'approved' ? 'bnx-admin__badge--shipped' : ''}`}>{r.status}</span>
                </td>
                <td>{new Date(r.created_at).toLocaleDateString()}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {r.status !== 'approved' && (
                    <button className="bnx-admin-btn" onClick={() => confirm({ title: 'Approve this review?', message: 'It becomes visible on the public site.', confirmLabel: 'Approve' }).then((ok) => ok && act(() => setReviewStatus(r.id, 'approved')))}>
                      Approve
                    </button>
                  )}{' '}
                  {r.status !== 'rejected' && (
                    <button className="bnx-admin-btn bnx-admin-btn--secondary" onClick={() => confirm({ title: 'Reject this review?', message: 'It will not appear on the site.', confirmLabel: 'Reject', danger: true }).then((ok) => ok && act(() => setReviewStatus(r.id, 'rejected')))}>
                      Reject
                    </button>
                  )}{' '}
                  <button
                    className="bnx-admin-btn bnx-admin-btn--secondary"
                    onClick={async () => (await confirm({ title: 'Delete this review?', message: `Review by ${r.name} is removed permanently.`, confirmLabel: 'Delete review', danger: true })) && act(() => deleteReview(r.id))}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {confirmDialog}
    </div>
  )
}
