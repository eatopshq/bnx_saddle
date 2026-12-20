import { Link } from 'react-router-dom'
import { contact } from '../data/copy.js'
import BrandMark from './BrandMark.jsx'
import HorseRunnerGame from './HorseRunnerGame.jsx'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="bnx-footer">
      <BrandMark className="bnx-footer__watermark" />
      <div className="bnx-footer__grid container">
        <div>
          <img className="bnx-footer__logo" src="/images/logo-bnx.png" alt="Balius & Xanthus Saddlery" width="84" height="84" loading="lazy" />
          <div className="bnx-footer__brand">Balius &amp; Xanthus</div>
          <address className="bnx-footer__address">
            Workshop: India<br />
            <a href="tel:+918853418666">+91-8853418666</a><br />
            <a href="mailto:bnxsaddlery@gmail.com">bnxsaddlery@gmail.com</a>
          </address>
          <div className="bnx-footer__hours">{contact.hours}</div>
          <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="bnx-footer__whatsapp">
            Chat on WhatsApp
          </a>
          <div className="bnx-footer__social">
            <a href="https://instagram.com/bnxsaddlery" target="_blank" rel="noreferrer">Instagram</a>
            <a href="https://facebook.com/BnXSaddlery" target="_blank" rel="noreferrer">Facebook</a>
          </div>
          <div className="bnx-footer__currency-note">Prices in USD · Import duties &amp; taxes on international orders are the buyer&rsquo;s responsibility</div>
        </div>

        <div>
          <div className="bnx-footer__heading">Shop</div>
          <div className="bnx-footer__links">
            <Link to="/saddles">Saddles</Link>
            <Link to="/tack">Tack &amp; Gear</Link>
            <Link to="/custom">Custom Saddles</Link>
            <Link to="/popular">Popular Saddles</Link>
          </div>
        </div>

        <div>
          <div className="bnx-footer__heading">Company</div>
          <div className="bnx-footer__links">
            <Link to="/story">Our Story</Link>
            <Link to="/ridden-by">Ridden By</Link>
            <Link to="/care">Saddle Care &amp; Fit</Link>
            <Link to="/blog">Blog</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>

        <div>
          <div className="bnx-footer__heading">Legal</div>
          <div className="bnx-footer__links">
            <Link to="/faq">FAQ</Link>
            <Link to="/shipping-returns">Shipping &amp; Returns</Link>
            <Link to="/product-registration">Product Registration</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Service</Link>
          </div>
        </div>
      </div>

      <div className="bnx-footer__rule container" />

      <div className="bnx-footer__game container">
        <HorseRunnerGame />
      </div>

      <div className="bnx-footer__rule container" />
      <div className="bnx-footer__copyright">&copy; Balius &amp; Xanthus Saddlery</div>
    </footer>
  )
}
