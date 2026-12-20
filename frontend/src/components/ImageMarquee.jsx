import ImageSlot from './ImageSlot.jsx'
import './ImageMarquee.css'

/** Continuously scrolling strip of images — the visual counterpart to the text Marquee. */
export default function ImageMarquee({ images, speed = '38s', tall = false }) {
  const track = [...images, ...images]

  return (
    <div className="bnx-image-marquee">
      <div className="bnx-image-marquee__track" data-bnx-anim="1" style={{ animationDuration: speed }}>
        {track.map((img, i) => (
          <div className={`bnx-image-marquee__tile${tall ? ' bnx-image-marquee__tile--tall' : ''}`} key={`${img.id}-${i}`}>
            <ImageSlot id={`marquee-${img.id}-${i}`} label={img.label} src={img.src} shape="rect" />
          </div>
        ))}
      </div>
    </div>
  )
}
