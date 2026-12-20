import ImageSlot from './ImageSlot.jsx'
import './BuildJournal.css'

/**
 * Horizontal filmstrip of in-progress workshop photos with mono captions.
 * `stages` is an array of { id, label, caption } — e.g.
 * { id: 'tree', label: 'Tree — in progress', caption: 'STAGE 01 · TREE — DAY 2' }
 */
export default function BuildJournal({ stages, itemWidth = 'clamp(220px, 26vw, 280px)' }) {
  return (
    <div className="bnx-build-journal">
      {stages.map((stage) => (
        <div className="bnx-build-journal__item" style={{ width: itemWidth }} key={stage.id}>
          <div className="bnx-build-journal__photo">
            <ImageSlot id={`journal-${stage.id}`} label={stage.label} src={stage.src} shape="rect" />
          </div>
          <div className="bnx-build-journal__caption">{stage.caption}</div>
        </div>
      ))}
    </div>
  )
}
