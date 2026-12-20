/**
 * A buckstitch diamond inside a dashed "stitched" circle — the brand ornament
 * used for icons, step numbers and badges. Inherits colour via currentColor.
 */
export default function StitchMark({ className = '', children }) {
  return (
    <span className={`bnx-stitchmark ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.5 4.5" strokeLinecap="round" />
        {!children && <path d="M50 30 L66 50 L50 70 L34 50 Z" fill="currentColor" opacity="0.9" />}
      </svg>
      {children && <span className="bnx-stitchmark__label">{children}</span>}
    </span>
  )
}
