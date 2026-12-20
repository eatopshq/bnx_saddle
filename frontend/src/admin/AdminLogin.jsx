import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { adminLogin, adminSession } from '../lib/adminApi.js'
import { useEffect } from 'react'
import './admin.css'

export default function AdminLogin() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [checked, setChecked] = useState(false)
  const [authed, setAuthed] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    adminSession()
      .then((data) => setAuthed(Boolean(data.authenticated)))
      .catch(() => setAuthed(false))
      .finally(() => setChecked(true))
  }, [])

  if (checked && authed) return <Navigate to="/admin/orders" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await adminLogin(password)
      navigate('/admin/orders', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bnx-admin-login">
      <div className="bnx-admin-login__card">
        <h1 className="bnx-admin-login__title">Balius &amp; Xanthus</h1>
        <div className="bnx-admin-login__sub">Admin Access</div>
        <form onSubmit={handleSubmit}>
          {error && <div className="bnx-admin__error">{error}</div>}
          <input
            type="password"
            placeholder="Admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            required
          />
          <button className="bnx-admin-btn" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  )
}
