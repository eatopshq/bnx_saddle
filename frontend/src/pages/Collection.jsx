import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { Header, Footer, ProductCard, DisciplineCard, Button } from '../components/index.js'
import { useProducts } from '../lib/useProducts.js'
import { seatRangeFor, secondPhotoFor } from '../lib/productDisplay.js'
import { disciplines as disciplineCopy } from '../data/copy.js'
import SortSelect from '../components/SortSelect.jsx'
import './Collection.css'

const DISCIPLINES = ['barrel', 'lightweight', 'ranch', 'roper', 'trail']
const CATEGORIES = ['Tack Set', 'Western Bag', 'Breastplate', 'Saddle Pad']
const IN_STOCK_CATEGORIES = ['Tack Set', 'Breastplate', 'Saddle Pad']
const PRICE_BANDS = [
  { key: 'under700', label: 'Under $700', test: (p) => p < 700 },
  { key: '700to1000', label: '$700–1,000', test: (p) => p >= 700 && p <= 1000 },
  { key: 'over1000', label: '$1,000+', test: (p) => p > 1000 },
]
const GULLET_ORDER = ['Regular', 'Wide', 'Extra Wide']

const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const plural = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`

/**
 * Shared PLP for every collection route: /saddles(/:discipline), /tack,
 * /tack/sets, /tack/western-bags, /in-stock, /popular. `mode` + `fixedCategory`
 * decide the source set and which filters (if any) show in the sidebar.
 *
 * Discipline lives in the route (so switching it is a real navigation, not
 * just local state — a filtered view used to keep the same URL as "all",
 * which broke sharing, the back button, and analytics). Every other filter
 * (availability, seat, gullet, price, category, sort) lives in the query
 * string, so every combination is a shareable, bookmarkable, indexable URL.
 */
export default function Collection({ mode, fixedCategory }) {
  const navigate = useNavigate()
  const params = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { products, error: productsError } = useProducts()

  const disciplineFilter = mode === 'saddles' ? params.discipline || 'all' : 'all'
  const categoryFilter = fixedCategory || searchParams.get('category') || 'all'
  const stockFilter = searchParams.get('availability') || 'all'
  const seatFilter = searchParams.get('seat') || 'all'
  const gulletFilter = searchParams.get('gullet') || 'all'
  const priceBand = searchParams.get('price') || 'all'
  const sortBy = searchParams.get('sort') || 'recommended'

  const showFilters = mode === 'saddles' || mode === 'tack'
  const [filtersOpen, setFiltersOpen] = useState(false)

  useEffect(() => {
    if (!filtersOpen) return undefined
    const onKey = (e) => e.key === 'Escape' && setFiltersOpen(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [filtersOpen])
  const showSeatGulletFilters = mode === 'saddles'

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all') next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  function goToDiscipline(d) {
    navigate(d === 'all' ? '/saddles' : `/saddles/${d}`)
  }

  const baseSource = useMemo(() => {
    if (!products) return []
    if (mode === 'saddles') return products.filter((p) => p.type === 'saddle' && p.discipline !== 'spectrum')
    if (mode === 'tack') return products.filter((p) => p.type === 'tack')
    if (mode === 'in-stock') {
      return products.filter(
        (p) => p.type === 'tack' && p.stockStatus === 'ships-now' && IN_STOCK_CATEGORIES.includes(p.category),
      )
    }
    if (mode === 'popular') return products.filter((p) => p.popular)
    return []
  }, [products, mode])

  // Spectrum is a signature price tier, not a discipline — it gets its own
  // small group in the sidebar instead of sitting in the Discipline pills
  // (mixing them meant a barrel shopper had no idea where Spectrum belonged).
  const disciplineSource = useMemo(() => {
    if (mode !== 'saddles') return baseSource
    if (disciplineFilter === 'all') return baseSource
    if (disciplineFilter === 'spectrum') return (products || []).filter((p) => p.discipline === 'spectrum')
    return baseSource.filter((p) => p.discipline === disciplineFilter)
  }, [products, mode, disciplineFilter, baseSource])

  const seatOptions = useMemo(() => {
    if (!showSeatGulletFilters) return []
    const counts = new Map()
    disciplineSource.forEach((p) => (p.variants?.Size || []).forEach((s) => counts.set(s, (counts.get(s) || 0) + 1)))
    return [...counts.entries()].sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]))
  }, [disciplineSource, showSeatGulletFilters])

  const gulletOptions = useMemo(() => {
    if (!showSeatGulletFilters) return []
    const counts = new Map()
    disciplineSource.forEach((p) =>
      (p.variants?.['Gullet Size'] || []).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1)),
    )
    return [...counts.entries()].sort((a, b) => GULLET_ORDER.indexOf(a[0]) - GULLET_ORDER.indexOf(b[0]))
  }, [disciplineSource, showSeatGulletFilters])

  const filtered = useMemo(() => {
    let items = disciplineSource
    if (mode === 'tack' && categoryFilter !== 'all') {
      items = items.filter((p) => p.category === categoryFilter)
    }
    if (showFilters) {
      if (stockFilter === 'stock') items = items.filter((p) => p.stockStatus === 'ships-now')
      if (stockFilter === 'order') items = items.filter((p) => p.stockStatus === 'made-to-order')
      if (priceBand !== 'all') {
        const band = PRICE_BANDS.find((b) => b.key === priceBand)
        if (band) items = items.filter((p) => band.test(p.price))
      }
    }
    if (showSeatGulletFilters) {
      if (seatFilter !== 'all') items = items.filter((p) => p.variants?.Size?.includes(seatFilter))
      if (gulletFilter !== 'all') items = items.filter((p) => p.variants?.['Gullet Size']?.includes(gulletFilter))
    }
    items = [...items]
    if (sortBy === 'price-asc') items.sort((a, b) => a.price - b.price)
    else if (sortBy === 'price-desc') items.sort((a, b) => b.price - a.price)
    else if (sortBy === 'ships-first') {
      items.sort((a, b) => (a.stockStatus === 'ships-now' ? -1 : 1) - (b.stockStatus === 'ships-now' ? -1 : 1))
    }
    return items
  }, [disciplineSource, mode, categoryFilter, stockFilter, seatFilter, gulletFilter, priceBand, sortBy, showFilters, showSeatGulletFilters])

  const resultNoun = mode === 'tack' || mode === 'in-stock' ? 'item' : 'saddle'

  const title = useMemo(() => {
    if (mode === 'saddles') return disciplineFilter !== 'all' ? `${titleCase(disciplineFilter)} Saddles` : 'All Saddles'
    if (mode === 'tack') return categoryFilter !== 'all' ? `${categoryFilter}s` : 'Tack & Gear'
    if (mode === 'in-stock') return 'In-Stock — Ships Now'
    if (mode === 'popular') return 'Popular Saddles'
    return ''
  }, [mode, disciplineFilter, categoryFilter])

  const intro = {
    saddles: 'Made to your seat, gullet, and horse in 28–31 days — or ready to ship now from stock within 48 hours. Filter by discipline or availability below.',
    tack: 'Tack sets, western bags, breastplates, and saddle pads — built and finished to match your saddle.',
    'in-stock': 'Tack sets, saddle pads, and breastplates that ship now — no wait on the build.',
    popular: 'Rider favorites across every discipline.',
  }[mode]

  useEffect(() => {
    document.title = title ? `${title} | Balius & Xanthus Saddlery` : 'Balius & Xanthus Saddlery'
    const meta = document.querySelector('meta[name="description"]')
    if (meta && intro) meta.setAttribute('content', intro)
  }, [title, intro])

  const disciplineInfo = disciplineCopy.find((d) => d.slug === disciplineFilter)

  const eyebrow = useMemo(() => {
    if (mode === 'in-stock') return 'Ships Now'
    if (mode === 'popular') return 'Rider Favorites'
    if (stockFilter === 'stock') return 'Ships Now'
    if (stockFilter === 'order') return 'Made to Order'
    return 'Made to Order & In Stock'
  }, [mode, stockFilter])

  const activeFilters = []
  if (mode === 'saddles' && disciplineFilter !== 'all') {
    activeFilters.push({ key: 'discipline', label: titleCase(disciplineFilter), clear: () => goToDiscipline('all') })
  }
  if (categoryFilter !== 'all' && !fixedCategory) {
    activeFilters.push({ key: 'category', label: categoryFilter, clear: () => setParam('category', 'all') })
  }
  if (stockFilter !== 'all') {
    activeFilters.push({
      key: 'availability',
      label: stockFilter === 'stock' ? 'Ships now' : 'Made to order',
      clear: () => setParam('availability', 'all'),
    })
  }
  if (seatFilter !== 'all') {
    activeFilters.push({ key: 'seat', label: `Seat ${seatFilter}`, clear: () => setParam('seat', 'all') })
  }
  if (gulletFilter !== 'all') {
    activeFilters.push({ key: 'gullet', label: gulletFilter, clear: () => setParam('gullet', 'all') })
  }
  if (priceBand !== 'all') {
    const band = PRICE_BANDS.find((b) => b.key === priceBand)
    activeFilters.push({ key: 'price', label: band?.label, clear: () => setParam('price', 'all') })
  }

  const clearFilters = () => {
    if (mode === 'saddles') goToDiscipline('all')
    setSearchParams({}, { replace: true })
  }

  const otherDisciplines = disciplineCopy.filter((d) => d.slug !== disciplineFilter && d.slug !== 'spectrum')

  return (
    <div className="bnx-page">
      <Header />

      {mode === 'saddles' && (
        <nav className="bnx-breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link> / <Link to="/saddles">Saddles</Link>
          {disciplineFilter !== 'all' && <> / {titleCase(disciplineFilter)}</>}
        </nav>
      )}

      <section className="bnx-collection-header">
        <div className="bnx-collection-header__eyebrow">{eyebrow}</div>
        <h1 className="bnx-collection-header__title">{title}</h1>
        <p className="bnx-collection-header__intro">
          {disciplineInfo && disciplineFilter !== 'spectrum' ? disciplineInfo.description + ' ' : ''}
          {intro}
        </p>
        {mode === 'saddles' && (
          <Link to="/care" className="bnx-collection-header__fit-link">
            Not sure which gullet you need? Get a free fit check →
          </Link>
        )}
      </section>

      <section className="bnx-collection-body">
        {showFilters && (
          <aside className={`bnx-collection-filters ${filtersOpen ? 'is-open' : ''}`} aria-label="Filters">
            <div className="bnx-collection-filters__sheet-head">
              <strong>Filters</strong>
              <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters">&times;</button>
            </div>
            {mode === 'saddles' && (
              <div className="bnx-collection-filters__group">
                <div className="bnx-collection-filters__label">Discipline</div>
                <div className="bnx-collection-filters__pills">
                  <button className={disciplineFilter === 'all' ? 'is-active' : ''} onClick={() => goToDiscipline('all')}>
                    All
                  </button>
                  {DISCIPLINES.map((d) => (
                    <button key={d} className={disciplineFilter === d ? 'is-active' : ''} onClick={() => goToDiscipline(d)}>
                      {titleCase(d)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'saddles' && (
              <div className="bnx-collection-filters__group">
                <div className="bnx-collection-filters__label">Collection</div>
                <div className="bnx-collection-filters__pills">
                  <button className={disciplineFilter === 'spectrum' ? 'is-active' : ''} onClick={() => goToDiscipline('spectrum')}>
                    Spectrum — Signature
                  </button>
                </div>
              </div>
            )}

            {mode === 'tack' && !fixedCategory && (
              <div className="bnx-collection-filters__group">
                <div className="bnx-collection-filters__label">Category</div>
                <div className="bnx-collection-filters__pills">
                  <button className={categoryFilter === 'all' ? 'is-active' : ''} onClick={() => setParam('category', 'all')}>
                    All
                  </button>
                  {CATEGORIES.map((c) => (
                    <button key={c} className={categoryFilter === c ? 'is-active' : ''} onClick={() => setParam('category', c)}>
                      {c}s
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showSeatGulletFilters && seatOptions.length > 0 && (
              <div className="bnx-collection-filters__group">
                <div className="bnx-collection-filters__label">Seat Size</div>
                <div className="bnx-collection-filters__pills">
                  <button className={seatFilter === 'all' ? 'is-active' : ''} onClick={() => setParam('seat', 'all')}>
                    All
                  </button>
                  {seatOptions.map(([size, count]) => (
                    <button key={size} className={seatFilter === size ? 'is-active' : ''} onClick={() => setParam('seat', size)}>
                      {size} ({count})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showSeatGulletFilters && gulletOptions.length > 0 && (
              <div className="bnx-collection-filters__group">
                <div className="bnx-collection-filters__label">Gullet</div>
                <div className="bnx-collection-filters__pills">
                  <button className={gulletFilter === 'all' ? 'is-active' : ''} onClick={() => setParam('gullet', 'all')}>
                    All
                  </button>
                  {gulletOptions.map(([g, count]) => (
                    <button key={g} className={gulletFilter === g ? 'is-active' : ''} onClick={() => setParam('gullet', g)}>
                      {g} ({count})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="bnx-collection-filters__group">
              <div className="bnx-collection-filters__label">Availability</div>
              <div className="bnx-collection-filters__stock">
                <button className={stockFilter === 'all' ? 'is-active' : ''} onClick={() => setParam('availability', 'all')}>
                  All
                </button>
                <button className={stockFilter === 'stock' ? 'is-active' : ''} onClick={() => setParam('availability', 'stock')}>
                  Ships now
                </button>
                <button className={stockFilter === 'order' ? 'is-active' : ''} onClick={() => setParam('availability', 'order')}>
                  Made to order
                </button>
              </div>
            </div>

            <div className="bnx-collection-filters__group">
              <div className="bnx-collection-filters__label">Price</div>
              <div className="bnx-collection-filters__pills">
                <button className={priceBand === 'all' ? 'is-active' : ''} onClick={() => setParam('price', 'all')}>
                  All
                </button>
                {PRICE_BANDS.map((b) => (
                  <button key={b.key} className={priceBand === b.key ? 'is-active' : ''} onClick={() => setParam('price', b.key)}>
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <button className="bnx-collection-filters__clear" onClick={clearFilters}>
              Clear filters
            </button>
            <div className="bnx-collection-filters__apply">
              <button type="button" onClick={() => setFiltersOpen(false)}>
                Show {products ? plural(filtered.length, resultNoun) : 'results'}
              </button>
            </div>
          </aside>
        )}

        <main className="bnx-collection-main">
          <div className="bnx-collection-main__toolbar">
            <div className="bnx-collection-main__count">{products ? plural(filtered.length, resultNoun) : ''}</div>
            {showFilters && (
              <button type="button" className="bnx-collection-main__filter-btn" onClick={() => setFiltersOpen(true)}>
                Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ''}
              </button>
            )}
            {showFilters && (
              <SortSelect
                value={sortBy}
                onChange={(v) => setParam('sort', v)}
                options={[
                  { value: 'recommended', label: 'Featured' },
                  { value: 'ships-first', label: 'Ships first' },
                  { value: 'price-asc', label: 'Price: Low to High' },
                  { value: 'price-desc', label: 'Price: High to Low' },
                ]}
              />
            )}
          </div>

          {activeFilters.length > 0 && (
            <div className="bnx-collection-active-filters">
              {activeFilters.map((f) => (
                <button key={f.key} className="bnx-collection-active-filters__pill" onClick={f.clear}>
                  {f.label} <span aria-hidden="true">&times;</span>
                </button>
              ))}
            </div>
          )}

          {!products && !productsError ? (
            <div className="bnx-collection-main__empty">Loading…</div>
          ) : filtered.length === 0 ? (
            <div className="bnx-collection-main__empty">
              <p>Nothing matches those filters yet.</p>
              <div className="bnx-collection-main__empty-actions">
                <Button variant="dark" onClick={clearFilters}>Clear filters</Button>
                <Button to="/custom" variant="brass">Start a custom build →</Button>
              </div>
            </div>
          ) : (
            <div className="bnx-collection-grid">
              {filtered.map((p) => (
                <ProductCard
                  key={p.sku}
                  sku={p.sku}
                  name={p.name}
                  price={p.price}
                  photoLabel={p.photoLabel}
                  photoSrc={p.photoSrc}
                  secondPhotoSrc={secondPhotoFor(p)}
                  quickSpec={p.quickSpec}
                  stockStatus={p.stockStatus}
                  leadTime={p.stockStatus === 'ships-now' ? 'Ships in 48 hrs' : p.leadTime}
                  seatRange={seatRangeFor(p)}
                  discountRibbon={p.discountRibbon}
                />
              ))}
            </div>
          )}
        </main>
      </section>

      {mode === 'saddles' && disciplineFilter !== 'all' && (
        <>
          <section className="bnx-collection-custom-band">
            <div className="container">
              <h3>None of these? We&rsquo;ll cut one.</h3>
              <p>
                A {disciplineFilter === 'spectrum' ? 'Spectrum' : titleCase(disciplineFilter)} saddle is a five-week job,
                built in whatever leather, colour and tooling you want, on your horse&rsquo;s measurements. Same tree,
                same bench, same five-year warranty.
              </p>
              <Button to="/custom" variant="brass">Start a build →</Button>
            </div>
          </section>

          {otherDisciplines.length > 0 && (
            <section className="section bnx-collection-crosslinks container">
              <h3 className="bnx-collection-crosslinks__title">Looking for a different ride?</h3>
              <div className="bnx-collection-crosslinks__grid">
                {otherDisciplines.map((d) => (
                  <DisciplineCard
                    key={d.slug}
                    name={d.name}
                    to={`/saddles/${d.slug}`}
                    photoLabel={`${d.name} discipline photo`}
                    photoSrc={d.image}
                    description={d.description}
                    shopLabel={d.shopLabel}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <Footer />
    </div>
  )
}
