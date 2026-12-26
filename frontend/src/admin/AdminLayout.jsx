import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { adminLogout, adminSession } from '../lib/adminApi.js'
import './admin.css'

export default function AdminLayout() {
  const [status, setStatus] = useState('checking') // checking | authed | anon
  const navigate = useNavigate()

  useEffect(() => {
    adminSession()
      .then((data) => setStatus(data.authenticated ? 'authed' : 'anon'))
      .catch(() => setStatus('anon'))
  }, [])

  if (status === 'checking') return <div className="bnx-admin__loading">Loading admin panel…</div>
  if (status === 'anon') return <Navigate to="/admin/login" replace />

  async function handleLogout() {
    await adminLogout().catch(() => {})
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="bnx-admin">
      <header className="bnx-admin__header">
        <div className="bnx-admin__brand">
          Balius &amp; Xanthus <span>ADMIN</span>
        </div>
        <nav className="bnx-admin__nav">
          <NavLink to="/admin/orders" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Orders
          </NavLink>
          <NavLink to="/admin/products" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Products
          </NavLink>
          <NavLink to="/admin/newsletter" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Newsletter
          </NavLink>
          <NavLink to="/admin/invoices" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Invoices
          </NavLink>
          <NavLink to="/admin/pricing" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Pricing
          </NavLink>
          <NavLink to="/admin/blog" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Blog
          </NavLink>
          <NavLink to="/admin/reviews" className={({ isActive }) => (isActive ? 'is-active' : '')}>
            Reviews
          </NavLink>
        </nav>
        <button className="bnx-admin__logout" onClick={handleLogout}>
          Log out
        </button>
      </header>
      <div className="bnx-admin__body">
        <Outlet />
      </div>
    </div>
  )
}
