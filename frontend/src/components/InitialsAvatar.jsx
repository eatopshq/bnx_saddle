import './InitialsAvatar.css'

const getInitials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

/**
 * Branded stand-in for a customer photo. Real testimonials name real
 * people we don't have photos of — inventing a face for them would be
 * dishonest, so this renders initials on a brass circle instead.
 */
export default function InitialsAvatar({ name, className = '' }) {
  return (
    <div className={`bnx-initials-avatar ${className}`} role="img" aria-label={name}>
      {getInitials(name)}
    </div>
  )
}
