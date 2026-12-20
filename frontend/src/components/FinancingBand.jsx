import { contact } from '../data/copy.js'
import './FinancingBand.css'

export default function FinancingBand() {
  return (
    <div>
      <h3 className="bnx-financing-band__heading">Financing &amp; payment plans</h3>
      <p className="bnx-financing-band__copy">
        For financing and payment plans, please reach out to us by email.
      </p>
      <a className="bnx-financing-band__mail" href={`mailto:${contact.email}?subject=Payment%20plan%20enquiry`}>
        {contact.email}
      </a>
    </div>
  )
}
