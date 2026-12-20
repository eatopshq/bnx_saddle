import './BuckstitchDivider.css'

/** The signature stitch motif — a dashed brass rule between major sections. */
export default function BuckstitchDivider({ background = 'var(--leather-espresso)' }) {
  return <div className="bnx-buckstitch-divider" style={{ backgroundColor: background }} />
}
