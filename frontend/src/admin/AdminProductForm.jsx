import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { getAdminProduct, createProduct, updateProduct } from '../lib/adminApi.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

const EMPTY = {
  sku: '',
  name: '',
  type: 'saddle',
  discipline: '',
  category: '',
  family: '',
  price: '',
  stockStatus: 'made-to-order',
  leadTime: '',
  quickSpec: '',
  photoLabel: '',
  photoSrc: '',
  popular: false,
  hidden: false,
  discountRibbon: '',
}

function zipToRows(labels = [], images = []) {
  const len = Math.max(labels.length, images.length)
  return Array.from({ length: len }, (_, i) => ({ label: labels[i] || '', src: images[i] || '' }))
}

function cleanVariants(rows) {
  return rows
    .map((v) => ({
      field: v.field.trim(),
      options: v.options
        .map((o) => ({ label: o.label.trim(), price: Math.max(0, Number(o.price) || 0) }))
        .filter((o) => o.label),
    }))
    .filter((v) => v.field && v.options.length > 0)
}

const usd = (n) => `$${Number(n).toFixed(Number.isInteger(n) ? 0 : 2)}`

export default function AdminProductForm() {
  const { sku } = useParams()
  const isEdit = Boolean(sku)
  const [searchParams] = useSearchParams()
  const copyFrom = isEdit ? null : searchParams.get('copy')
  const navigate = useNavigate()

  const [fields, setFields] = useState(EMPTY)
  const [gallery, setGallery] = useState([])
  const [plate, setPlate] = useState([])
  const [variants, setVariants] = useState([])
  const [defaultVariants, setDefaultVariants] = useState({})
  const [loading, setLoading] = useState(isEdit || Boolean(copyFrom))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [confirm, confirmDialog] = useConfirm()

  useEffect(() => {
    if (!isEdit && !copyFrom) return
    getAdminProduct(isEdit ? sku : copyFrom)
      .then((data) => {
        const p = data.product
        setFields({
          sku: copyFrom ? '' : p.sku || '',
          name: copyFrom ? `${p.name || ''} (copy)` : p.name || '',
          type: p.type || 'saddle',
          discipline: p.discipline || '',
          category: p.category || '',
          family: p.family || '',
          price: p.price ?? '',
          stockStatus: p.stockStatus || 'made-to-order',
          leadTime: p.leadTime || '',
          quickSpec: p.quickSpec || '',
          photoLabel: p.photoLabel || '',
          photoSrc: p.photoSrc || '',
          popular: Boolean(p.popular),
          hidden: copyFrom ? true : Boolean(p.hidden),
          discountRibbon: p.discountRibbon || '',
        })
        setGallery(zipToRows(p.galleryLabels, p.galleryImages))
        setPlate(Object.entries(p.builderPlate || {}).map(([key, value]) => ({ key, value })))
        setVariants(
          Object.entries(p.variants || {}).map(([field, options]) => ({
            field,
            options:
              Array.isArray(options) && options.length
                ? options.map((label) => ({ label, price: p.variantPrices?.[field]?.[label] ?? '' }))
                : [{ label: '', price: '' }],
          })),
        )
        setDefaultVariants(p.defaultVariants || {})
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [sku, isEdit, copyFrom])

  function set(key, value) {
    setFields((prev) => ({ ...prev, [key]: value }))
  }

  // --- Gallery -------------------------------------------------------
  const addGalleryRow = () => setGallery((g) => [...g, { label: '', src: '' }])
  const removeGalleryRow = (i) => setGallery((g) => g.filter((_, idx) => idx !== i))
  const updateGalleryRow = (i, patch) =>
    setGallery((g) => g.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))

  // --- Builder's plate -------------------------------------------------
  const addPlateRow = () => setPlate((p) => [...p, { key: '', value: '' }])
  const removePlateRow = (i) => setPlate((p) => p.filter((_, idx) => idx !== i))
  const updatePlateRow = (i, patch) =>
    setPlate((p) => p.map((row, idx) => (idx === i ? { ...row, ...patch } : row)))

  // --- Variants ----------------------------------------------------------
  const addVariantField = () => setVariants((v) => [...v, { field: '', options: [{ label: '', price: '' }] }])
  const removeVariantField = (i) => setVariants((v) => v.filter((_, idx) => idx !== i))
  const updateVariantFieldName = (i, name) =>
    setVariants((v) => v.map((row, idx) => (idx === i ? { ...row, field: name } : row)))
  const addVariantOption = (vi) =>
    setVariants((v) =>
      v.map((row, idx) => (idx === vi ? { ...row, options: [...row.options, { label: '', price: '' }] } : row)),
    )
  const removeVariantOption = (vi, oi) =>
    setVariants((v) =>
      v.map((row, idx) => (idx === vi ? { ...row, options: row.options.filter((_, o) => o !== oi) } : row)),
    )
  const updateVariantOption = (vi, oi, patch) =>
    setVariants((v) =>
      v.map((row, idx) =>
        idx === vi ? { ...row, options: row.options.map((o, oidx) => (oidx === oi ? { ...o, ...patch } : o)) } : row,
      ),
    )
  const setDefaultFor = (field, value) => setDefaultVariants((d) => ({ ...d, [field]: value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const galleryRows = gallery.filter((r) => r.label.trim() || r.src.trim())
    const builderPlate = Object.fromEntries(
      plate.filter((r) => r.key.trim()).map((r) => [r.key.trim(), r.value]),
    )
    const variantEntries = cleanVariants(variants)
    const variantsObj = Object.fromEntries(variantEntries.map((v) => [v.field, v.options.map((o) => o.label)]))
    const variantPricesObj = Object.fromEntries(
      variantEntries
        .map((v) => [v.field, Object.fromEntries(v.options.filter((o) => o.price > 0).map((o) => [o.label, o.price]))])
        .filter(([, prices]) => Object.keys(prices).length > 0),
    )
    const defaultVariantsObj = Object.fromEntries(
      variantEntries.map((v) => [
        v.field,
        v.options.some((o) => o.label === defaultVariants[v.field]) ? defaultVariants[v.field] : v.options[0].label,
      ]),
    )

    const payload = {
      ...fields,
      price: Number(fields.price),
      discipline: fields.discipline || undefined,
      category: fields.category || undefined,
      family: fields.family || undefined,
      galleryLabels: galleryRows.map((r) => r.label),
      galleryImages: galleryRows.map((r) => r.src),
      builderPlate,
      variants: variantsObj,
      variantPrices: variantPricesObj,
      defaultVariants: defaultVariantsObj,
    }

    const ok = await confirm(
      isEdit
        ? { title: `Save changes to ${sku}?`, message: 'The updated details go live on the store right away.', confirmLabel: 'Save changes' }
        : { title: 'Create this product?', message: copyFrom || fields.hidden ? 'It will be created as shown.' : 'It will be visible on the store right away.', confirmLabel: 'Create product' },
    )
    if (!ok) return

    setSaving(true)
    try {
      if (isEdit) {
        await updateProduct(sku, payload)
      } else {
        await createProduct(payload)
      }
      navigate('/admin/products')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const cleaned = cleanVariants(variants)
  const basePrice = Number(fields.price) || 0
  const chosenFor = (v) =>
    v.options.some((o) => o.label === defaultVariants[v.field]) ? defaultVariants[v.field] : v.options[0].label
  const defaultTotal = cleaned.reduce(
    (sum, v) => sum + (v.options.find((o) => o.label === chosenFor(v))?.price || 0),
    basePrice,
  )
  const maxTotal = cleaned.reduce((sum, v) => sum + Math.max(...v.options.map((o) => o.price)), basePrice)

  if (loading) return <div className="bnx-admin__loading">Loading product…</div>

  return (
    <div>
      <div className="bnx-admin__title-row">
        <div className="bnx-admin__title-left">
          <Link to="/admin/products" className="bnx-admin-back" aria-label="Back to products" title="Back to products">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          </Link>
          <h1>{isEdit ? `Edit ${sku}` : 'New Product'}</h1>
        </div>
      </div>

      <form className="bnx-admin-form" onSubmit={handleSubmit}>
        {error && <div className="bnx-admin__error">{error}</div>}

        <div className="bnx-admin-form__row">
          <label>
            SKU
            <input value={fields.sku} onChange={(e) => set('sku', e.target.value)} disabled={isEdit} required />
          </label>
          <label>
            Name
            <input value={fields.name} onChange={(e) => set('name', e.target.value)} required />
          </label>
        </div>

        <div className="bnx-admin-form__row">
          <label>
            Type
            <select value={fields.type} onChange={(e) => set('type', e.target.value)}>
              <option value="saddle">Saddle</option>
              <option value="tack">Tack</option>
            </select>
          </label>
          <label>
            Stock status
            <select value={fields.stockStatus} onChange={(e) => set('stockStatus', e.target.value)}>
              <option value="made-to-order">Made to order</option>
              <option value="ships-now">Ships now</option>
            </select>
          </label>
        </div>

        <div className="bnx-admin-form__row">
          <label>
            Discipline
            <input value={fields.discipline} onChange={(e) => set('discipline', e.target.value)} />
          </label>
          <label>
            Category
            <input value={fields.category} onChange={(e) => set('category', e.target.value)} />
          </label>
          <label>
            Family
            <input value={fields.family} onChange={(e) => set('family', e.target.value)} />
          </label>
        </div>

        <div className="bnx-admin-form__row">
          <label>
            Price (USD)
            <input type="number" step="0.01" value={fields.price} onChange={(e) => set('price', e.target.value)} required />
          </label>
          <label>
            Lead time
            <input value={fields.leadTime} onChange={(e) => set('leadTime', e.target.value)} placeholder="28–31 days" />
          </label>
        </div>

        <label>
          Quick spec
          <input value={fields.quickSpec} onChange={(e) => set('quickSpec', e.target.value)} />
        </label>

        <div className="bnx-admin-form__row">
          <label>
            Photo label (alt text)
            <input value={fields.photoLabel} onChange={(e) => set('photoLabel', e.target.value)} />
          </label>
          <label>
            Photo src (path or URL)
            <input value={fields.photoSrc} onChange={(e) => set('photoSrc', e.target.value)} placeholder="/images/example.jpg" />
          </label>
        </div>

        <label style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
          <input type="checkbox" checked={fields.popular} onChange={(e) => set('popular', e.target.checked)} style={{ width: 'auto' }} />
          Featured as popular
        </label>

        <label style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
          <input type="checkbox" checked={!fields.hidden} onChange={(e) => set('hidden', !e.target.checked)} style={{ width: 'auto' }} />
          Show in online store
        </label>

        <label>
          Discount ribbon (optional)
          <input value={fields.discountRibbon} onChange={(e) => set('discountRibbon', e.target.value)} placeholder="e.g. 15% OFF, Clearance" />
        </label>

        <div className="bnx-admin-section">
          <h3>Gallery photos</h3>
          <div className="bnx-admin-repeat">
            {gallery.map((row, i) => (
              <div className="bnx-admin-repeat__row" key={i}>
                <input
                  placeholder="Label (alt text)"
                  value={row.label}
                  onChange={(e) => updateGalleryRow(i, { label: e.target.value })}
                />
                <input
                  placeholder="/images/example.jpg"
                  value={row.src}
                  onChange={(e) => updateGalleryRow(i, { src: e.target.value })}
                />
                <button type="button" className="bnx-admin-repeat__delete" onClick={() => removeGalleryRow(i)} aria-label="Remove photo">
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="bnx-admin-repeat__add" onClick={addGalleryRow}>
              + Add photo
            </button>
          </div>
        </div>

        <div className="bnx-admin-section">
          <h3>Builder&rsquo;s plate</h3>
          <div className="bnx-admin-repeat">
            {plate.map((row, i) => (
              <div className="bnx-admin-repeat__row" key={i}>
                <input
                  placeholder="Field (e.g. Horn)"
                  value={row.key}
                  onChange={(e) => updatePlateRow(i, { key: e.target.value })}
                />
                <input
                  placeholder="Value (e.g. Leather Wrapped Horn)"
                  value={row.value}
                  onChange={(e) => updatePlateRow(i, { value: e.target.value })}
                />
                <button type="button" className="bnx-admin-repeat__delete" onClick={() => removePlateRow(i)} aria-label="Remove field">
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="bnx-admin-repeat__add" onClick={addPlateRow}>
              + Add spec field
            </button>
          </div>
        </div>

        <div className="bnx-admin-section">
          <h3>Variants</h3>
          <p className="bnx-admin-hint">
            Each option can add to the product price (leave 0 for included). The customer&rsquo;s total is the base
            price plus the add-on of every option they pick.
          </p>
          {variants.map((row, vi) => (
            <div className="bnx-admin-variant-block" key={vi}>
              <div className="bnx-admin-variant-block__header">
                <input
                  placeholder="Variant name (e.g. Size)"
                  value={row.field}
                  onChange={(e) => updateVariantFieldName(vi, e.target.value)}
                />
                <button type="button" className="bnx-admin-repeat__delete" onClick={() => removeVariantField(vi)} aria-label="Remove variant">
                  ×
                </button>
              </div>
              <div className="bnx-admin-variant-options">
                {row.options.map((opt, oi) => (
                  <div className="bnx-admin-repeat__row bnx-admin-variant-option" key={oi}>
                    <input
                      placeholder="Option (e.g. 15&quot;)"
                      value={opt.label}
                      onChange={(e) => updateVariantOption(vi, oi, { label: e.target.value })}
                    />
                    <label className="bnx-admin-variant-option__price">
                      <span>+ $</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0"
                        value={opt.price}
                        onChange={(e) => updateVariantOption(vi, oi, { price: e.target.value })}
                        aria-label={`Price add-on for ${opt.label || 'option'}`}
                      />
                    </label>
                    <button
                      type="button"
                      className="bnx-admin-repeat__delete"
                      onClick={() => removeVariantOption(vi, oi)}
                      aria-label="Remove option"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button type="button" className="bnx-admin-repeat__add" onClick={() => addVariantOption(vi)}>
                  + Add option
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="bnx-admin-repeat__add" onClick={addVariantField}>
            + Add variant
          </button>
        </div>

        {cleaned.length > 0 && (
          <div className="bnx-admin-section">
            <h3>Default selections</h3>
            <div className="bnx-admin-form__row">
              {cleaned.map((v) => (
                <label key={v.field}>
                  {v.field}
                  <select value={chosenFor(v)} onChange={(e) => setDefaultFor(v.field, e.target.value)}>
                    {v.options.map((o) => (
                      <option key={o.label} value={o.label}>
                        {o.label}
                        {o.price > 0 ? ` (+${usd(o.price)})` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="bnx-admin-price-preview">
              <div>
                <span>Base price</span>
                <strong>{usd(basePrice)}</strong>
              </div>
              <div>
                <span>With default selections</span>
                <strong>{usd(defaultTotal)}</strong>
              </div>
              <div>
                <span>With every add-on</span>
                <strong>{usd(maxTotal)}</strong>
              </div>
            </div>
          </div>
        )}

        <div>
          <button className="bnx-admin-btn" type="submit" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
          </button>
        </div>
      </form>
      {confirmDialog}
    </div>
  )
}
