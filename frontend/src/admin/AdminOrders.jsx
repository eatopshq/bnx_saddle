import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listAdminOrders } from '../lib/adminApi.js'
import SortSelect from '../components/SortSelect.jsx'
import { STAGES, STAGE_KEYS } from './stageMeta.js'
import './admin.css'

const productCode = (o) => {
  if (o.sku) return o.sku
  const style = /Custom barrel saddle builder — (.+)/.exec(o.brief || '')
  return style ? `Custom · ${style[1].trim()}` : '—'
}

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Amount: High to Low' },
  { value: 'amount-asc', label: 'Amount: Low to High' },
  { value: 'customer', label: 'Customer A–Z' },
  { value: 'stage', label: 'Stage (earliest first)' },
]

const orderRef = (o) => o.order_number || o.id.slice(0, 8).toUpperCase()

export default function AdminOrders() {
  const [orders, setOrders] = useState(null)
  const [stage, setStage] = useState('')
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    listAdminOrders()
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err.message))
  }, [])

  const counts = useMemo(() => {
    const c = {}
    for (const o of orders || []) c[o.status] = (c[o.status] || 0) + 1
    return c
  }, [orders])

  const stageOptions = useMemo(
    () => [
      { value: '', label: `All stages (${orders?.length || 0})` },
      ...STAGES.map((st) => ({ value: st.key, label: `${st.label} (${counts[st.key] || 0})` })),
    ],
    [orders, counts],
  )

  const shown = useMemo(() => {
    if (!orders) return []
    const needle = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const list = orders.filter((o) => {
      if (stage && o.status !== stage) return false
      if (!needle.length) return true
      const hay = [orderRef(o), o.customer_name, o.customer_email, o.phone, productCode(o), o.discipline, o.tracking_id, STAGES.find((x) => x.key === o.status)?.label]
        .join(' ')
        .toLowerCase()
      return needle.every((w) => hay.includes(w))
    })
    const time = (o) => Date.parse(o.created_at) || 0
    const amount = (o) => (o.quoted_price == null ? null : Number(o.quoted_price))
    // Orders with no amount always sort last, whichever direction.
    const byAmount = (dir) => (a, b) => {
      const x = amount(a)
      const y = amount(b)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      return dir * (x - y)
    }
    const cmp = {
      newest: (a, b) => time(b) - time(a),
      oldest: (a, b) => time(a) - time(b),
      'amount-desc': byAmount(-1),
      'amount-asc': byAmount(1),
      customer: (a, b) => String(a.customer_name).localeCompare(String(b.customer_name), undefined, { sensitivity: 'base' }),
      stage: (a, b) => STAGE_KEYS.indexOf(a.status) - STAGE_KEYS.indexOf(b.status) || time(b) - time(a),
    }[sortBy]
    return list.sort(cmp)
  }, [orders, stage, query, sortBy])

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Orders</h1>
      </div>

      {error && <div className="bnx-admin__error">{error}</div>}
      {!orders && !error && <div className="bnx-admin__loading">Loading orders…</div>}
      {orders && orders.length === 0 && <div className="bnx-admin__empty">No orders yet.</div>}

      {orders && orders.length > 0 && (
        <>
          <div className="bnx-admin-toolbar">
            <div className="bnx-admin-search">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <circle cx="10" cy="10" r="7" />
                <line x1="20" y1="20" x2="15" y2="15" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order #, customer, email, product…"
                aria-label="Search orders"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                  ×
                </button>
              )}
            </div>
            <SortSelect value={stage} onChange={setStage} options={stageOptions} label="Stage" />
            <SortSelect value={sortBy} onChange={setSortBy} options={SORTS} label="Sort" />
            <span className="bnx-admin-toolbar__count">
              {shown.length === orders.length ? `${orders.length} orders` : `${shown.length} of ${orders.length}`}
            </span>
          </div>

          {shown.length === 0 && <div className="bnx-admin__empty">No orders match these filters.</div>}

          {shown.length > 0 && (
            <table className="bnx-admin-table bnx-admin-table--clickable">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer name</th>
                  <th>Product code</th>
                  <th>Stage</th>
                  <th>Amount</th>
                  <th>Order placed</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((o) => (
                  <tr
                    key={o.id}
                    tabIndex={0}
                    onClick={() => navigate(`/admin/orders/${o.id}`)}
                    onKeyDown={(e) => e.key === 'Enter' && navigate(`/admin/orders/${o.id}`)}
                  >
                    <td data-label="Order #"><span className="bnx-admin__orderno">{orderRef(o)}</span></td>
                    <td data-label="Customer">
                      <strong>{o.customer_name}</strong>
                      <div style={{ fontSize: '12px', opacity: 0.6 }}>{o.customer_email}</div>
                    </td>
                    <td data-label="Product">{productCode(o)}</td>
                    <td data-label="Stage">
                      <span className={`bnx-admin__badge bnx-admin__badge--${o.status}`}>
                        {STAGES.find((x) => x.key === o.status)?.label || o.status}
                      </span>
                    </td>
                    <td data-label="Amount">{o.quoted_price != null ? `$${Number(o.quoted_price).toFixed(2)}` : '—'}</td>
                    <td data-label="Placed">{new Date(o.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  )
}
