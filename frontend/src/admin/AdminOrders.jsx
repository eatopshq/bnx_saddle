import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listAdminOrders } from '../lib/adminApi.js'
import { STAGES } from './stageMeta.js'
import './admin.css'

const productCode = (o) => {
  if (o.sku) return o.sku
  const style = /Custom barrel saddle builder — (.+)/.exec(o.brief || '')
  return style ? `Custom · ${style[1].trim()}` : '—'
}

export default function AdminOrders() {
  const [orders, setOrders] = useState(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    setOrders(null)
    listAdminOrders(statusFilter || undefined)
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err.message))
  }, [statusFilter])

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Orders</h1>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: '8px 12px' }}>
          <option value="">All stages</option>
          {STAGES.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="bnx-admin__error">{error}</div>}
      {!orders && !error && <div className="bnx-admin__loading">Loading orders…</div>}
      {orders && orders.length === 0 && <div className="bnx-admin__empty">No orders yet.</div>}

      {orders && orders.length > 0 && (
        <table className="bnx-admin-table bnx-admin-table--clickable">
          <thead>
            <tr>
              <th>Customer name</th>
              <th>Product code</th>
              <th>Stage</th>
              <th>Amount</th>
              <th>Order placed</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                tabIndex={0}
                onClick={() => navigate(`/admin/orders/${o.id}`)}
                onKeyDown={(e) => e.key === 'Enter' && navigate(`/admin/orders/${o.id}`)}
              >
                <td data-label="Customer">
                  <strong>{o.customer_name}</strong>
                  <div style={{ fontSize: '12px', opacity: 0.6 }}>{o.customer_email}</div>
                </td>
                <td data-label="Product">{productCode(o)}</td>
                <td data-label="Stage">
                  <span className={`bnx-admin__badge bnx-admin__badge--${o.status}`}>
                    {STAGES.find((s) => s.key === o.status)?.label || o.status}
                  </span>
                </td>
                <td data-label="Amount">{o.quoted_price != null ? `$${Number(o.quoted_price).toFixed(2)}` : '—'}</td>
                <td data-label="Placed">{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
