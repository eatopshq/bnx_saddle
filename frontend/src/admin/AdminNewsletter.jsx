import { useEffect, useState } from 'react'
import { listNewsletterSubscribers, importNewsletterContacts, adminApiUrl } from '../lib/adminApi.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

export default function AdminNewsletter() {
  const [confirm, confirmDialog] = useConfirm()
  const [subscribers, setSubscribers] = useState(null)
  const [error, setError] = useState('')
  const [importText, setImportText] = useState('')
  const [importResult, setImportResult] = useState('')
  const [importBusy, setImportBusy] = useState(false)

  useEffect(() => {
    listNewsletterSubscribers()
      .then((data) => setSubscribers(data.subscribers))
      .catch((err) => setError(err.message))
  }, [])

  const EMAIL_RE = /[^\s@,;"'<>()]+@[^\s@,;"'<>()]+\.[^\s@,;"'<>()]+/g

  async function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setImportResult('That file is over 5 MB — please split it.')
      return
    }
    setImportText(await file.text())
    e.target.value = ''
  }

  async function handleImport() {
    const found = [...new Set((importText.match(EMAIL_RE) || []).map((x) => x.toLowerCase()))]
    if (!found.length) {
      setImportResult('No email addresses found in that text.')
      return
    }
    const ok = await confirm({ title: `Import ${found.length} address${found.length === 1 ? '' : 'es'}?`, message: 'New addresses are added to the subscriber list.', confirmLabel: 'Import' })
    if (!ok) return
    setImportBusy(true)
    setImportResult('')
    try {
      const r = await importNewsletterContacts(found)
      setImportResult(`Found ${r.valid} valid address${r.valid === 1 ? '' : 'es'}: ${r.added} added, ${r.alreadySubscribed} already subscribed.`)
      setImportText('')
      listNewsletterSubscribers().then((d) => setSubscribers(d.subscribers))
    } catch (err) {
      setImportResult(err.message)
    } finally {
      setImportBusy(false)
    }
  }

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Newsletter</h1>
        <a className="bnx-admin-btn" href={adminApiUrl('/api/admin/newsletter/export.csv')}>
          Export CSV
        </a>
      </div>
      <p style={{ fontSize: '13.5px', opacity: 0.75, marginTop: '-8px', marginBottom: '20px' }}>
        Signups from the site's "Get saddle fit help" form. Export the list to send real campaigns through
        Mailchimp, Klaviyo, or similar — sending isn't built here.
      </p>

      <div className="bnx-order-detail__panel" style={{ marginBottom: 24 }}>
        <h3>Import contacts</h3>
        <p style={{ fontSize: 13.5, opacity: 0.75, marginTop: 0 }}>
          Moving over from the old Wix site? Export your contacts there as a CSV, then upload it or paste it here. Only the email
          addresses are read; duplicates are skipped. Only import people who agreed to hear from you.
        </p>
        <div className="bnx-admin-form">
          <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={handleFile} />
          <textarea rows={4} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder="…or paste emails / CSV text here" />
          <button className="bnx-admin-btn" type="button" onClick={handleImport} disabled={importBusy || !importText.trim()}>
            {importBusy ? 'Importing…' : 'Import addresses'}
          </button>
          {importResult && <div style={{ fontSize: 13.5 }}>{importResult}</div>}
        </div>
      </div>

      {error && <div className="bnx-admin__error">{error}</div>}
      {!subscribers && !error && <div className="bnx-admin__loading">Loading…</div>}
      {subscribers && subscribers.length === 0 && <div className="bnx-admin__empty">No signups yet.</div>}

      {subscribers && subscribers.length > 0 && (
        <table className="bnx-admin-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Subscribed</th>
            </tr>
          </thead>
          <tbody>
            {subscribers.map((s) => (
              <tr key={s.id}>
                <td>{s.email}</td>
                <td>{new Date(s.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {confirmDialog}
    </div>
  )
}
