import './BuildersPlate.css'

/**
 * The product spec table, stamped like a brass dossier. `fields` is an
 * ordered array of [label, value] pairs so PDPs can control field order.
 */
export default function BuildersPlate({ sku, fields }) {
  return (
    <div className="bnx-builders-plate">
      <div className="bnx-builders-plate__eyebrow">The Builder&rsquo;s Plate</div>
      <div className="bnx-builders-plate__sku">{sku}</div>
      <dl className="bnx-builders-plate__rows">
        {fields.map(([label, value]) => (
          <div className="bnx-builders-plate__row" key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
