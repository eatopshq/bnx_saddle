import './ImageSlot.css'

/**
 * Seeded stock photo used until real photography exists for a slot. Same
 * `id` always resolves to the same image, so a slot doesn't reshuffle on
 * every render/reload.
 */
const stockPhotoUrl = (id) => `https://picsum.photos/seed/${encodeURIComponent(id)}/900/900`

/**
 * Image slot with a graceful fallback chain: real photo (`src`) → seeded
 * stock placeholder → nothing (only if picsum itself is unreachable).
 */
export default function ImageSlot({ id, label, src, shape = 'rect', className = '' }) {
  if (src) {
    return (
      <img
        src={src}
        alt={label}
        className={`bnx-image-slot bnx-image-slot--${shape} ${className}`}
      />
    )
  }

  return (
    <div className={`bnx-image-slot-wrap bnx-image-slot--${shape} ${className}`} data-slot-id={id}>
      <img
        src={stockPhotoUrl(id)}
        alt={label}
        className="bnx-image-slot bnx-image-slot--placeholder-photo"
        loading="lazy"
      />
      {shape !== 'circle' && <span className="bnx-image-slot__badge">Placeholder</span>}
    </div>
  )
}
