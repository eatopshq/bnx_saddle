import { useReveal } from '../hooks/useReveal.js'

export default function Reveal({ as: Tag = 'div', className = '', style, children }) {
  const { ref, visible } = useReveal()
  return (
    <Tag ref={ref} className={`bnx-reveal ${visible ? 'is-visible' : ''} ${className}`} style={style}>
      {children}
    </Tag>
  )
}
