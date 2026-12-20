/**
 * BnX horseshoe monogram — a small reusable brand mark used next to the
 * wordmark in the header and as a large faint watermark in the footer.
 * Pure vector, inherits color via `currentColor` so it can be recolored
 * with CSS `color` in any context.
 */
export default function BrandMark({ className = '', title }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <path
        d="M18 8C13 14 11 21 11 28c0 12 8 21 21 21s21-9 21-21c0-7-2-14-7-20"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="15.5" cy="10.5" r="3" fill="currentColor" />
      <circle cx="48.5" cy="10.5" r="3" fill="currentColor" />
      <circle cx="11.5" cy="24" r="2.4" fill="currentColor" />
      <circle cx="52.5" cy="24" r="2.4" fill="currentColor" />
      <circle cx="14" cy="37" r="2.4" fill="currentColor" />
      <circle cx="50" cy="37" r="2.4" fill="currentColor" />
      <path
        d="M32 30v14m0 0-5 8m5-8 5 8"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
    </svg>
  )
}
