import { useEffect, useMemo, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { Header, Footer, ProductCard, Button } from '../components/index.js'
import { useProducts } from '../lib/useProducts.js'
import { seatRangeFor, secondPhotoFor } from '../lib/productDisplay.js'
import '../pages/Collection.css'

const plural = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`

function matches(product, needle) {
  const haystack = [product.sku, product.name, product.quickSpec, product.category, product.discipline]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return needle.every((term) => haystack.includes(term))
}

export default function Search() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const query = searchParams.get('q') || ''
  const { products } = useProducts()
  const [inputValue, setInputValue] = useState(query)

  useEffect(() => {
    setInputValue(query)
    document.title = query ? `Search: ${query} | Balius & Xanthus Saddlery` : 'Search | Balius & Xanthus Saddlery'
  }, [query])

  const results = useMemo(() => {
    if (!products || !query.trim()) return []
    const needle = query.toLowerCase().trim().split(/\s+/)
    return products.filter((p) => matches(p, needle))
  }, [products, query])

  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-collection-header">
        <div className="bnx-collection-header__eyebrow">Search</div>
        <h1 className="bnx-collection-header__title">
          {query ? `Results for “${query}”` : 'Search BnX Saddlery'}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (inputValue.trim()) navigate(`/search?q=${encodeURIComponent(inputValue.trim())}`)
          }}
          className="bnx-searchform"
        >
          <input
            className="bnx-searchform__input"
            type="search"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search saddles, tack, SKU…"
          />
          <Button type="submit">Search</Button>
        </form>
      </section>

      <section className="bnx-collection-body">
        <div className="bnx-collection-main" style={{ flex: '1 1 100%' }}>
          {query && (
            <div className="bnx-collection-main__count" style={{ marginBottom: '24px' }}>
              {plural(results.length, 'result')}
            </div>
          )}

          {query && results.length === 0 && (
            <div className="bnx-collection-main__empty">
              <p>Nothing matches “{query}”. Try a discipline name, a SKU, or a material like “roughout”.</p>
              <div className="bnx-collection-main__empty-actions">
                <Button to="/saddles" variant="dark">Browse all saddles</Button>
                <Button to="/tack" variant="brass">Shop tack &amp; gear</Button>
              </div>
            </div>
          )}

          {results.length > 0 && (
            <div className="bnx-collection-grid">
              {results.map((p) => (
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
        </div>
      </section>

      <Footer />
    </div>
  )
}
