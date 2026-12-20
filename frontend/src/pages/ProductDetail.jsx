import { useEffect, useMemo, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Header,
  Footer,
  BuckstitchDivider,
  BuildersPlate,
  BuildJournal,
  ProductCard,
  VariantField,
  ImageSlot,
  Button,
  Reveal,
} from '../components/index.js'
import { useProducts } from '../lib/useProducts.js'
import { seatRangeFor, secondPhotoFor } from '../lib/productDisplay.js'
import { useDocumentMeta } from '../hooks/useDocumentMeta.js'
import { pdpJournalStages, furtherDetails, shipWarrantyPayment, guarantee } from '../data/copy.js'
import { addToCart } from '../lib/cartStore.js'
import { formatMoney, totalPrice, priceBreakdown } from '../lib/pricing.js'
import './Home.css'
import './ProductDetail.css'

export default function ProductDetail() {
  const { sku: skuParam } = useParams()
  const { products } = useProducts()
  const product = useMemo(
    () => products && (products.find((p) => p.sku.replace(/\s+/g, '-') === skuParam) || products[0]),
    [products, skuParam],
  )

  const [variants, setVariants] = useState({})
  const [qty, setQty] = useState(1)
  const [selectedThumb, setSelectedThumb] = useState(0)
  const [added, setAdded] = useState(false)
  const touchStartX = useRef(null)

  useEffect(() => {
    if (product) {
      setVariants(product.defaultVariants)
      setSelectedThumb(0)
    }
  }, [product])

  useDocumentMeta(
    product ? `${product.name} | Balius & Xanthus Saddlery` : undefined,
    product ? `${product.name} (${product.sku}) — ${product.quickSpec || 'hand-built by Balius & Xanthus Saddlery'}. $${product.price}.` : undefined,
  )

  if (!product) {
    return (
      <div className="bnx-page">
        <Header />
        <div style={{ padding: '96px 20px', textAlign: 'center', opacity: 0.6 }}>Loading…</div>
        <Footer />
      </div>
    )
  }

  const handleVariantChange = (field) => (e) =>
    setVariants((v) => ({ ...v, [field]: e.target.value }))

  const unitPrice = totalPrice(product, variants)
  const addOns = priceBreakdown(product, variants)

  const handleAddToCart = () => {
    addToCart({
      sku: product.sku,
      name: product.name,
      price: unitPrice,
      qty,
      variant: JSON.stringify(variants),
    })
    setAdded(true)
    window.clearTimeout(handleAddToCart._t)
    handleAddToCart._t = window.setTimeout(() => setAdded(false), 1800)
  }

  const isSaddle = product.type === 'saddle'
  const related = isSaddle
    ? products.filter((p) => p.discipline === product.discipline && p.sku !== product.sku)
    : products.filter((p) => p.category === product.category && p.sku !== product.sku)

  const CATEGORY_ROUTES = {
    'Tack Set': '/tack/sets',
    'Western Bag': '/tack/western-bags',
  }
  const categoryHref = CATEGORY_ROUTES[product.category] || '/tack'

  const plateFields = Object.entries(product.builderPlate)

  return (
    <div className="bnx-page">
      <Header />

      <nav className="bnx-breadcrumb" aria-label="Breadcrumb">
        {isSaddle ? (
          <>
            <Link to="/">Home</Link> / <Link to="/saddles">Saddles</Link> /{' '}
            <Link to={`/saddles/${product.discipline}`}>
              {product.discipline.charAt(0).toUpperCase() + product.discipline.slice(1)}
            </Link>{' '}
            / {product.sku}
          </>
        ) : (
          <>
            <Link to="/">Home</Link> / <Link to="/tack">Tack &amp; Gear</Link> /{' '}
            <Link to={categoryHref}>{product.category}</Link> / {product.sku}
          </>
        )}
      </nav>

      <section className="bnx-pdp-main">
        <div className="bnx-pdp-main__grid container">
          <div>
            <div
              className="bnx-pdp-gallery__main"
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0].clientX
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return
                const dx = e.changedTouches[0].clientX - touchStartX.current
                touchStartX.current = null
                if (Math.abs(dx) < 40) return
                setSelectedThumb((i) => Math.max(0, Math.min(product.galleryLabels.length - 1, i + (dx < 0 ? 1 : -1))))
              }}
            >
              <ImageSlot
                id="pdp-gallery-main"
                label={product.galleryLabels[selectedThumb] || product.galleryLabels[0]}
                src={product.galleryImages?.[selectedThumb]}
                shape="rect"
              />
            </div>
            <div className="bnx-pdp-gallery__thumbs" hidden={product.galleryLabels.length < 2}>
              {product.galleryLabels.map((label, i) => (
                <button
                  key={label}
                  onClick={() => setSelectedThumb(i)}
                  aria-label={`Show ${label}`}
                  aria-pressed={selectedThumb === i}
                  className={`bnx-pdp-gallery__thumb ${selectedThumb === i ? 'is-active' : ''}`}
                >
                  <ImageSlot id={`pdp-thumb-${i}`} label={label} src={product.galleryImages?.[i]} shape="rect" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="bnx-pdp-buybox__sku">{product.sku}</div>
            <h1 className="bnx-pdp-buybox__name">{product.name}</h1>
            <div className="bnx-pdp-buybox__price">
              {product.type === 'saddle' && 'From '}${(product.type === 'saddle' ? product.price : unitPrice).toFixed(2)}
            </div>
            {product.type !== 'saddle' && addOns.length > 0 && (
              <div className="bnx-pdp-buybox__price-note">
                {formatMoney(product.price)} base{addOns.map((a) => ` + ${formatMoney(a.price)} ${a.field.toLowerCase()}`).join('')}
              </div>
            )}

            {product.stockStatus === 'ships-now' ? (
              <div className="bnx-pdp-buybox__tag bnx-pdp-buybox__tag--ships-now">Ships now</div>
            ) : (
              <div className="bnx-pdp-buybox__tag bnx-pdp-buybox__tag--made-to-order">
                Made to order · {product.leadTime}
              </div>
            )}

            <div className="bnx-pdp-buybox__rule" />

            {isSaddle ? (
              <div className="bnx-pdp-buybox__customize">
                <p className="bnx-pdp-buybox__customize-copy">
                  Every {product.name.toLowerCase()} is built to order — seat size, gullet, leather, and buckstitch
                  color are yours to choose. Step through the build, one choice at a time.
                </p>
                <Button
                  variant="brass"
                  className="bnx-pdp-buybox__add"
                  to={`/customize/${product.sku.replace(/\s+/g, '-')}`}
                >
                  Start Customizing &rarr;
                </Button>
              </div>
            ) : (
              <>
                <div className="bnx-pdp-buybox__fields">
                  {Object.entries(product.variants).map(([field, options]) => (
                    <VariantField
                      key={field}
                      label={field}
                      options={options}
                      value={variants[field]}
                      prices={product.variantPrices?.[field]}
                      onChange={handleVariantChange(field)}
                    />
                  ))}
                </div>

                <div className="bnx-pdp-buybox__actions">
                  <div className="bnx-pdp-buybox__qty">
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                    >
                      &ndash;
                    </button>
                    <div aria-live="polite">{qty}</div>
                    <button onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity">+</button>
                  </div>

                  {added ? (
                    <Button variant="dark" className="bnx-pdp-buybox__add" disabled>Added ✓</Button>
                  ) : (
                    <Button variant="brass" className="bnx-pdp-buybox__add" onClick={handleAddToCart}>
                      Add to cart
                    </Button>
                  )}
                </div>
              </>
            )}

            <Link to="/contact" className="bnx-pdp-buybox__ask">
              Ask a question about this {isSaddle ? 'saddle' : 'item'}
            </Link>

            <div className="bnx-pdp-buybox__meta">
              {shipWarrantyPayment.map((line) => <div key={line}>{line}</div>)}
            </div>
          </div>
        </div>
      </section>

      <BuckstitchDivider background="var(--leather-espresso)" />

      <section className="section bnx-pdp-plate">
        <BuildersPlate sku={product.sku} fields={plateFields} />
      </section>

      <section className="section bnx-pdp-details">
        <div className="bnx-pdp-details__inner">
          <h3 className="bnx-pdp-details__heading">Further details</h3>
          {furtherDetails.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </section>

      <section className="bnx-pdp-related">
        <div className="bnx-pdp-related__journal">
          <div className="bnx-pdp-related__eyebrow container">From the Workshop</div>
          <h3 className="bnx-pdp-related__title container">Build journal preview</h3>
          <BuildJournal stages={pdpJournalStages} itemWidth="clamp(200px, 24vw, 240px)" />
        </div>

        {related.length > 0 && (
          <div className="container bnx-pdp-related__more">
            <h3 className="bnx-pdp-related__title">
              More {isSaddle ? `${product.discipline} saddles` : product.category.toLowerCase() + 's'}
            </h3>
            <div className="bnx-pdp-related__grid">
              {related.map((p) => (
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
                  leadTime={p.leadTime}
                  seatRange={seatRangeFor(p)}
                  discountRibbon={p.discountRibbon}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      <Reveal as="section" className="section bnx-guarantee">
        <div className="bnx-guarantee__header">
          <div className="bnx-story__eyebrow">{guarantee.eyebrow}</div>
          <h2>{guarantee.title}</h2>
        </div>
        <div className="bnx-guarantee__grid">
          {guarantee.points.map((pt) => (
            <div className="bnx-guarantee__point" key={pt.title}>
              <h3>{pt.title}</h3>
              <p>{pt.body}</p>
            </div>
          ))}
        </div>
        <p className="bnx-guarantee__closing">{guarantee.closing}</p>
      </Reveal>

      <Footer />
    </div>
  )
}
