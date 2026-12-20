import { Link } from 'react-router-dom'
import ImageSlot from './ImageSlot.jsx'
import { useTilt } from '../hooks/useTilt.js'
import './DisciplineCard.css'

/**
 * Tall portrait card for the "Find your ride" grid. Flips on hover to
 * reveal a description and shop link. `eyebrow` is used for the Spectrum
 * card's "Signature line" tag in place of the arrow.
 */
export default function DisciplineCard({ name, to, photoLabel, photoSrc, description, shopLabel, eyebrow }) {
  const tiltRef = useTilt(6)
  return (
    <Link to={to} className="bnx-discipline-card" ref={tiltRef}>
      <div className="bnx-discipline-card__flip">
        <div className="bnx-discipline-card__face bnx-discipline-card__face--front">
          <ImageSlot id={`discipline-${name.toLowerCase()}`} label={photoLabel} src={photoSrc} shape="rect" />
          <div className="bnx-discipline-card__scrim" />
          <div className="bnx-discipline-card__front-content">
            <div className="bnx-discipline-card__name">{name}</div>
            {eyebrow ? (
              <div className="bnx-discipline-card__eyebrow">{eyebrow}</div>
            ) : (
              <div className="bnx-discipline-card__arrow-row">
                <span className="bnx-discipline-card__tick" />
                <span>&rarr;</span>
              </div>
            )}
          </div>
        </div>
        <div className="bnx-discipline-card__face bnx-discipline-card__face--back">
          <div className="bnx-discipline-card__name">{name}</div>
          <p className="bnx-discipline-card__description">{description}</p>
          <div className="bnx-discipline-card__shop-link">{shopLabel} &rarr;</div>
        </div>
      </div>
    </Link>
  )
}
