import { Link } from 'react-router-dom'
import './Button.css'

/**
 * Pill CTA. `variant` controls color: 'brass' (default), 'dark', 'rawhide'.
 * Renders a <Link> when `to` is given, an external <a> when `href` is given,
 * otherwise a <button>.
 */
export default function Button({ to, href, variant = 'brass', children, className = '', ...rest }) {
  const cls = `bnx-button bnx-button--${variant} ${className}`
  if (to) {
    return <Link to={to} className={cls} {...rest}>{children}</Link>
  }
  if (href) {
    return <a href={href} target="_blank" rel="noreferrer" className={cls} {...rest}>{children}</a>
  }
  return <button className={cls} {...rest}>{children}</button>
}
