import { useState } from 'react'
import { submitNewsletter } from '../lib/api.js'
import './EmailCapture.css'

/** Newsletter signup, wired to POST /api/newsletter. */
export default function EmailCapture() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await submitNewsletter(email)
      setSent(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    }
  }

  return (
    <div>
      <h3 className="bnx-email-capture__heading">Get saddle fit help in your inbox</h3>
      <p className="bnx-email-capture__copy">Gullet and wither-clearance tips from the men who cut the trees, plus a note when new builds and the Spectrum line come off the bench.</p>
      {sent ? (
        <div className="bnx-email-capture__confirm">Thanks — you&rsquo;re on the list.</div>
      ) : (
        <form onSubmit={handleSubmit} className="bnx-email-capture__form">
          <input
            type="email"
            required
            placeholder="you@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Email address"
          />
          <button type="submit">Join</button>
        </form>
      )}
      {error && <div className="bnx-email-capture__error">{error}</div>}
    </div>
  )
}
