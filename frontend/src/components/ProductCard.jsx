import { useState } from 'react'
import { Link } from 'react-router-dom'
import ImageSlot from './ImageSlot.jsx'
import { useTilt } from '../hooks/useTilt.js'
import './ProductCard.css'

const formatPrice = (price) => (price % 1 === 0 ? `$${price}` : `$${price.toFixed(2)}`)

const STOCK_LABEL = {
  'ships-now': 'Ships now',
  'made-to-order': 'Made to order',
}

/**
 * Product card: photo, always-visible spec line (never hidden behind a
 * hover — the previous flip card hid the spec on touch devices, which is
 * most of our traffic), and a hover swap to a second photo where one exists.
 */
export default function ProductCard({
  sku,
  name,
  price,
  photoLabel,
  photoSrc,
  secondPhotoSrc,
  quickSpec,
  stockStatus,
  leadTime,
  seatRange,
  discountRibbon,
}) {
  const to = `/product/${sku.replace(/\s+/g, '-')}`
  const tiltRef = useTilt(6)
  const [hovering, setHovering] = useState(false)

  const stockLabel = STOCK_LABEL[stockStatus]
  const metaBits = [seatRange && `Seats ${seatRange}`, leadTime].filter(Boolean)

  return (
    <Link
      to={to}
      className="bnx-product-card"
      ref={tiltRef}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <div className="bnx-product-card__media">
        <ImageSlot
          id={`product-${sku}`}
          label={photoLabel}
          src={hovering && secondPhotoSrc ? secondPhotoSrc : photoSrc}
          shape="rect"
        />
        {stockLabel && (
          <div className={`bnx-product-card__tag bnx-product-card__tag--${stockStatus}`}>{stockLabel}</div>
        )}
        {discountRibbon && <div className="bnx-product-card__ribbon">{discountRibbon}</div>}
      </div>
      <div className="bnx-product-card__sku">{sku}</div>
      <div className="bnx-product-card__name">{name}</div>
      {quickSpec && <div className="bnx-product-card__quick-spec">{quickSpec}</div>}
      {metaBits.length > 0 && <div className="bnx-product-card__meta">{metaBits.join(' · ')}</div>}
      <div className="bnx-product-card__price">{formatPrice(price)}</div>
    </Link>
  )
}
