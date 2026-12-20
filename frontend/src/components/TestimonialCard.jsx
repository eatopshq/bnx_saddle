import InitialsAvatar from './InitialsAvatar.jsx'
import './TestimonialCard.css'

export default function TestimonialCard({ quote, attribution, name, photo, source, sourceUrl }) {
  const avatarName = name || attribution.split('·')[0].trim()
  return (
    <div className="bnx-testimonial-card">
      {photo && (
        <div className="bnx-testimonial-card__photo">
          <img src={photo} alt="A saddle built by Balius & Xanthus" loading="lazy" />
        </div>
      )}
      <div className="bnx-testimonial-card__stars" aria-hidden="true">★★★★★</div>
      <p className="bnx-testimonial-card__quote">&ldquo;{quote}&rdquo;</p>
      {source === 'facebook' && (
        <div className="bnx-testimonial-card__source">
          {sourceUrl ? (
            <a href={sourceUrl} target="_blank" rel="noreferrer noopener">Facebook review &rarr;</a>
          ) : (
            'Facebook review'
          )}
        </div>
      )}
      <div className="bnx-testimonial-card__attribution">
        <div className="bnx-testimonial-card__avatar">
          <InitialsAvatar name={avatarName} />
        </div>
        <div className="bnx-testimonial-card__name">{attribution}</div>
      </div>
    </div>
  )
}
