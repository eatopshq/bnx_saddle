import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useIsNarrow } from '../hooks/useIsNarrow.js'
import { useCartCount } from '../hooks/useCart.js'
import { contact } from '../data/copy.js'
import './Header.css'

const SADDLE_LINKS = [
  { label: 'Barrel', to: '/saddles/barrel' },
  { label: 'Lightweight', to: '/saddles/lightweight' },
  { label: 'Ranch', to: '/saddles/ranch' },
  { label: 'Roper', to: '/saddles/roper' },
  { label: 'Trail', to: '/saddles/trail' },
  { label: 'Spectrum', to: '/saddles/spectrum' },
]

const TACK_LINKS = [
  { label: 'Tack Sets', to: '/tack/sets' },
  { label: 'Western Bags', to: '/tack/western-bags' },
  { label: 'In-Stock', to: '/in-stock', tag: 'Ships now' },
]

function SearchIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <circle cx="10" cy="10" r="7" />
      <line x1="20" y1="20" x2="15" y2="15" />
    </svg>
  )
}

function AccountIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <circle cx="12" cy="7" r="3.5" />
      <circle cx="12" cy="18" r="6" />
    </svg>
  )
}

function CartIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
      <rect x="4" y="8" width="16" height="12" rx="1" />
      <line x1="8" y1="8" x2="8" y2="5" />
      <line x1="16" y1="8" x2="16" y2="5" />
    </svg>
  )
}

function WhatsAppIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.46 1.32 4.96L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.92 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.8 14.09c-.24.68-1.4 1.33-1.94 1.4-.5.08-1.12.11-1.81-.11-.42-.13-.95-.31-1.65-.6-2.9-1.25-4.79-4.17-4.94-4.36-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.02-2.41.27-.29.58-.36.78-.36.2 0 .39 0 .56.01.18.01.42-.07.65.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.09.2-.14.31-.28.48-.14.16-.29.37-.42.49-.14.14-.28.29-.12.57.16.28.72 1.19 1.55 1.93 1.06.95 1.96 1.24 2.24 1.38.28.14.44.12.61-.07.16-.19.7-.81.88-1.09.18-.28.37-.23.62-.14.25.09 1.6.76 1.87.9.28.14.46.21.53.32.07.12.07.68-.17 1.36z" />
    </svg>
  )
}

function MegaMenu({ links }) {
  return (
    <div className="bnx-header__mega">
      <div className="bnx-header__mega-inner">
        {links.map((l) => (
          <Link key={l.to} to={l.to} className="bnx-header__mega-link">
            {l.label}
            {l.tag && <span className="bnx-header__tag">{l.tag}</span>}
          </Link>
        ))}
      </div>
    </div>
  )
}

export default function Header() {
  const isNarrow = useIsNarrow()
  const cartCount = useCartCount()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openAccordion, setOpenAccordion] = useState(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const toggleAccordion = (key) => setOpenAccordion((cur) => (cur === key ? null : key))

  function handleSearchSubmit(e) {
    e.preventDefault()
    if (!searchQuery.trim()) return
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
    setSearchOpen(false)
    setMobileOpen(false)
  }

  return (
    <>
      <header className="bnx-header">
        <Link to="/" className="bnx-header__wordmark">
          <img className="bnx-header__logo" src="/images/logo-bnx.png" alt="Balius & Xanthus Saddlery" width="56" height="56" />
        </Link>

        {isNarrow ? (
          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
            className="bnx-header__burger"
          >
            <span /><span /><span />
          </button>
        ) : (
          <>
            <nav className="bnx-header__nav">
              <div className="bnx-header__nav-item">
                <Link to="/saddles">Saddles</Link>
                <MegaMenu links={SADDLE_LINKS} />
              </div>
              <div className="bnx-header__nav-item">
                <Link to="/tack">Tack &amp; Gear</Link>
                <MegaMenu links={TACK_LINKS} />
              </div>
              <Link to="/popular">Popular Saddles</Link>
              <Link to="/custom">Custom</Link>
              <Link to="/story">Our Story</Link>
              <Link to="/ridden-by">Ridden By</Link>
              <Link to="/blog">Blog</Link>
            </nav>
            <div className="bnx-header__utility">
              <span className="bnx-header__currency" title="Prices shown in US Dollars">USD $</span>
              <a
                href={contact.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="bnx-header__utility-link bnx-header__utility-link--whatsapp"
                aria-label="Chat with us on WhatsApp"
              >
                <WhatsAppIcon />WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                className="bnx-header__utility-link"
                aria-expanded={searchOpen}
                aria-label="Search"
              >
                <SearchIcon />Search
              </button>
              <Link to="/account" className="bnx-header__utility-link"><AccountIcon />Account</Link>
              <Link to="/cart" className="bnx-header__utility-link"><CartIcon />Cart ({cartCount})</Link>
            </div>
          </>
        )}
      </header>

      {!isNarrow && searchOpen && (
        <form className="bnx-header__search-bar" onSubmit={handleSearchSubmit}>
          <SearchIcon />
          <input
            type="search"
            autoFocus
            placeholder="Search saddles, tack, SKU…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>
      )}

      {isNarrow && mobileOpen && (
        <nav className="bnx-header__mobile-nav">
          <button
            className="bnx-header__accordion-trigger"
            onClick={() => toggleAccordion('saddles')}
            aria-expanded={openAccordion === 'saddles'}
          >
            Saddles
            <span className={`bnx-header__chevron ${openAccordion === 'saddles' ? 'is-open' : ''}`} aria-hidden="true">&#9662;</span>
          </button>
          {openAccordion === 'saddles' && (
            <div className="bnx-header__accordion-panel">
              {SADDLE_LINKS.map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setMobileOpen(false)}>{l.label}</Link>
              ))}
            </div>
          )}
          <button
            className="bnx-header__accordion-trigger"
            onClick={() => toggleAccordion('tack')}
            aria-expanded={openAccordion === 'tack'}
          >
            Tack &amp; Gear
            <span className={`bnx-header__chevron ${openAccordion === 'tack' ? 'is-open' : ''}`} aria-hidden="true">&#9662;</span>
          </button>
          {openAccordion === 'tack' && (
            <div className="bnx-header__accordion-panel">
              {TACK_LINKS.map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setMobileOpen(false)}>
                  {l.label}{l.tag && <span className="bnx-header__tag">{l.tag}</span>}
                </Link>
              ))}
            </div>
          )}
          <Link to="/popular" onClick={() => setMobileOpen(false)}>Popular Saddles</Link>
          <Link to="/custom" onClick={() => setMobileOpen(false)}>Custom</Link>
          <Link to="/story" onClick={() => setMobileOpen(false)}>Our Story</Link>
          <Link to="/ridden-by" onClick={() => setMobileOpen(false)}>Ridden By</Link>
          <Link to="/blog" onClick={() => setMobileOpen(false)}>Blog</Link>
          <div className="bnx-header__mobile-utility">
            <span className="bnx-header__currency" title="Prices shown in US Dollars">USD $</span>
            <a href={contact.whatsapp} target="_blank" rel="noreferrer">
              <WhatsAppIcon />WhatsApp
            </a>
            <Link to="/account" onClick={() => setMobileOpen(false)}>Account</Link>
            <Link to="/cart" onClick={() => setMobileOpen(false)}>Cart ({cartCount})</Link>
          </div>
          <form className="bnx-header__search-bar" onSubmit={handleSearchSubmit}>
            <SearchIcon />
            <input
              type="search"
              placeholder="Search saddles, tack, SKU…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        </nav>
      )}
    </>
  )
}
