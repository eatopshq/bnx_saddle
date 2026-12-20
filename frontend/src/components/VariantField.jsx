import './VariantField.css'

/** One labeled select in a buy box: Size, Gullet Size, Matching Tackset, etc. `prices` maps option → USD add-on. */
export default function VariantField({ label, options, value, onChange, id, prices = {} }) {
  const fieldId = id || `variant-${label.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <label className="bnx-variant-field" htmlFor={fieldId}>
      {label}
      <select id={fieldId} value={value} onChange={onChange}>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {prices[opt] > 0 ? `${opt} (+$${prices[opt]})` : opt}
          </option>
        ))}
      </select>
    </label>
  )
}
