import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listAdminProducts, deleteProduct, bulkUpdateProducts, getAdminSettings, setTopPick } from '../lib/adminApi.js'
import SortSelect from '../components/SortSelect.jsx'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

const Icon = ({ children }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name A–Z' },
  { value: 'sku', label: 'SKU' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'stock', label: 'Ships now first' },
  { value: 'visible', label: 'Visible first' },
]

const byText = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })

const StarIcon = () => <Icon><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></Icon>
const CopyIcon = () => <Icon><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></Icon>
const TrashIcon = () => <Icon><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>


export default function AdminProducts() {
  const [topPick, setTopPickState] = useState(null)
  const [topPickMessage, setTopPickMessage] = useState('')
  const [products, setProducts] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkMessage, setBulkMessage] = useState('')
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [confirm, confirmDialog] = useConfirm()

  // `products` arrives newest-first from the API; every sort below keeps that as the tie-breaker.
  const shown = useMemo(() => {
    if (!products) return []
    const needle = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const list = needle.length
      ? products.filter((p) => {
          const hay = [p.sku, p.name, p.type, p.discipline, p.category, p.family, p.stockStatus === 'ships-now' ? 'ships now' : 'made to order', p.hidden ? 'hidden' : 'visible']
            .join(' ')
            .toLowerCase()
          return needle.every((w) => hay.includes(w))
        })
      : [...products]
    const cmp = {
      name: (a, b) => byText(a.name, b.name),
      sku: (a, b) => byText(a.sku, b.sku),
      'price-asc': (a, b) => Number(a.price) - Number(b.price),
      'price-desc': (a, b) => Number(b.price) - Number(a.price),
      stock: (a, b) => (b.stockStatus === 'ships-now') - (a.stockStatus === 'ships-now'),
      visible: (a, b) => Boolean(a.hidden) - Boolean(b.hidden),
    }[sortBy]
    return cmp ? list.sort(cmp) : list
  }, [products, query, sortBy])

  function load() {
    listAdminProducts()
      .then((data) => setProducts(data.products))
      .catch((err) => setError(err.message))
  }

  useEffect(load, [])

  async function handleDelete(sku) {
    const ok = await confirm({
      title: `Delete ${sku}?`,
      message: 'This permanently removes the product from the store. This cannot be undone.',
      confirmLabel: 'Delete product',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteProduct(sku)
      setProducts((prev) => prev.filter((p) => p.sku !== sku))
    } catch (err) {
      setError(err.message)
    }
  }

  function toggleSelected(sku) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(sku)) next.delete(sku)
      else next.add(sku)
      return next
    })
  }

  function toggleSelectAll() {
    setSelected((prev) => (shown.length > 0 && shown.every((p) => prev.has(p.sku)) ? new Set() : new Set(shown.map((p) => p.sku))))
  }

  async function applyBulk(fields, label) {
    if (selected.size === 0) return
    const n = selected.size
    const ok = await confirm({
      title: `${label} for ${n} product${n === 1 ? '' : 's'}?`,
      message: 'This changes every selected product immediately.',
      confirmLabel: 'Apply',
    })
    if (!ok) return
    setBulkBusy(true)
    setBulkMessage('')
    try {
      await bulkUpdateProducts([...selected], fields)
      setBulkMessage(`Updated ${selected.size} product${selected.size === 1 ? '' : 's'}.`)
      setSelected(new Set())
      load()
    } catch (err) {
      setBulkMessage(err.message)
    } finally {
      setBulkBusy(false)
    }
  }

  useEffect(() => {
    getAdminSettings()
      .then((d) => setTopPickState(d.topPickSku))
      .catch(() => {})
  }, [])

  async function chooseTopPick(sku) {
    setTopPickMessage('')
    const ok = await confirm({
      title: sku ? `Make ${sku} the homepage top pick?` : 'Clear the homepage top pick?',
      message: sku ? 'It replaces the current top pick on the homepage.' : 'The homepage will go back to its default.',
      confirmLabel: sku ? 'Make top pick' : 'Clear',
    })
    if (!ok) return
    try {
      const r = await setTopPick(sku)
      setTopPickState(r.topPickSku)
      setTopPickMessage(r.topPickSku ? `${r.topPickSku} is now the homepage top pick.` : 'Top pick cleared — the homepage uses its default.')
    } catch (err) {
      setTopPickMessage(err.message)
    }
  }

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Products</h1>
        <Link to="/admin/products/new" className="bnx-admin-btn">
          + New Product
        </Link>
      </div>

      {error && <div className="bnx-admin__error">{error}</div>}

      {!products && !error && <div className="bnx-admin__loading">Loading products…</div>}
      {products && products.length === 0 && <div className="bnx-admin__empty">No products yet.</div>}

      {products && products.length > 0 && (
        <>
          {selected.size > 0 && (
            <div className="bnx-admin-bulkbar">
              <span>{selected.size} selected</span>
              <button className="bnx-admin-btn--secondary bnx-admin-btn" disabled={bulkBusy} onClick={() => applyBulk({ hidden: true }, 'Hide from store')}>
                Hide from store
              </button>
              <button className="bnx-admin-btn--secondary bnx-admin-btn" disabled={bulkBusy} onClick={() => applyBulk({ hidden: false }, 'Show in store')}>
                Show in store
              </button>
              <button className="bnx-admin-btn--secondary bnx-admin-btn" disabled={bulkBusy} onClick={() => applyBulk({ stockStatus: 'ships-now' }, 'Mark ships-now')}>
                Mark ships-now
              </button>
              <button className="bnx-admin-btn--secondary bnx-admin-btn" disabled={bulkBusy} onClick={() => applyBulk({ stockStatus: 'made-to-order' }, 'Mark made-to-order')}>
                Mark made-to-order
              </button>
              {bulkMessage && <span style={{ fontSize: '13px', opacity: 0.75 }}>{bulkMessage}</span>}
            </div>
          )}

          {topPickMessage && <div style={{ fontSize: 13.5, margin: '0 0 12px' }}>{topPickMessage}</div>}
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
                placeholder="Search SKU, name, type, discipline…"
                aria-label="Search products"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                  ×
                </button>
              )}
            </div>
            <SortSelect value={sortBy} onChange={setSortBy} options={SORTS} label="Sort" />
            <span className="bnx-admin-toolbar__count">
              {shown.length === products.length ? `${products.length} products` : `${shown.length} of ${products.length}`}
            </span>
          </div>

          {shown.length === 0 && <div className="bnx-admin__empty">No products match “{query}”.</div>}

          <label className="bnx-admin-selectall">
            <input type="checkbox" checked={shown.length > 0 && shown.every((p) => selected.has(p.sku))} onChange={toggleSelectAll} />
            <span>{shown.length > 0 && shown.every((p) => selected.has(p.sku)) ? 'Deselect all' : 'Select all'} ({shown.length})</span>
          </label>
          <table className="bnx-admin-table bnx-admin-table--clickable bnx-admin-table--selectable">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={shown.length > 0 && shown.every((p) => selected.has(p.sku))} onChange={toggleSelectAll} />
                </th>
                <th>SKU</th>
                <th>Name</th>
                <th>Type</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Store</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const open = () => navigate(`/admin/products/${encodeURIComponent(p.sku)}`)
                const stop = (e) => e.stopPropagation()
                return (
                  <tr key={p.sku} tabIndex={0} onClick={open} onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && open()}>
                    <td className="bnx-admin-table__check" onClick={stop}>
                      <input type="checkbox" aria-label={`Select ${p.sku}`} checked={selected.has(p.sku)} onChange={() => toggleSelected(p.sku)} />
                    </td>
                    <td data-label="SKU"><strong>{p.sku}</strong></td>
                    <td data-label="Name">
                      {p.name}
                      {topPick === p.sku && <span className="bnx-admin__badge bnx-admin__badge--ribbon">Top pick</span>}
                      {p.discountRibbon && <span className="bnx-admin__badge bnx-admin__badge--ribbon">{p.discountRibbon}</span>}
                    </td>
                    <td data-label="Type">{p.type}</td>
                    <td data-label="Price">${p.price}</td>
                    <td data-label="Stock" className="bnx-admin-table__chip">
                      <span className={`bnx-admin__badge bnx-admin__badge--${p.stockStatus}`}>
                        {p.stockStatus === 'ships-now' ? 'Ships now' : 'Made to order'}
                      </span>
                    </td>
                    <td data-label="Store" className="bnx-admin-table__chip">
                      {p.hidden ? <span className="bnx-admin__badge bnx-admin__badge--hidden">Hidden</span> : <span className="bnx-admin__badge bnx-admin__badge--visible">Visible</span>}
                    </td>
                    <td className="bnx-admin-table__actions" onClick={stop}>
                      <div className="bnx-admin-actions" role="group" aria-label={`Actions for ${p.sku}`}>
                        {p.type === 'saddle' && !p.hidden && (
                          <button
                            type="button"
                            className={`bnx-admin-actions__btn ${topPick === p.sku ? 'is-on' : ''}`}
                            title={topPick === p.sku ? 'Clear top pick' : 'Make top pick'}
                            aria-label={topPick === p.sku ? 'Clear top pick' : 'Make top pick'}
                            onClick={() => chooseTopPick(topPick === p.sku ? '' : p.sku)}
                          >
                            <StarIcon /><span>{topPick === p.sku ? 'Clear pick' : 'Top pick'}</span>
                          </button>
                        )}
                        <Link
                          to={`/admin/products/new?copy=${encodeURIComponent(p.sku)}`}
                          className="bnx-admin-actions__btn"
                          title="Duplicate"
                          aria-label="Duplicate product"
                        >
                          <CopyIcon /><span>Copy</span>
                        </Link>
                        <button
                          type="button"
                          className="bnx-admin-actions__btn bnx-admin-actions__btn--danger"
                          title="Delete"
                          aria-label="Delete product"
                          onClick={() => handleDelete(p.sku)}
                        >
                          <TrashIcon /><span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}
      {confirmDialog}
    </div>
  )
}
