import { builderConfig } from '../data/builderConfig.js'

export const getStyle = (id, config = builderConfig) => config.styles.find((s) => s.id === id)

export function optionsFor(step, styleId) {
  return step.optionsByStyle?.[styleId] || step.options || []
}

/** Steps that apply to this style and are visible given the current selections. */
export function visibleSteps(styleId, selections = {}, config = builderConfig) {
  return config.steps.filter((s) => {
    if (s.only && !s.only.includes(styleId)) return false
    if (s.except && s.except.includes(styleId)) return false
    if (s.showWhen && selections[s.showWhen.id] !== s.showWhen.equals) return false
    return true
  })
}

/** Validates a submitted build and recomputes its price. Never trusts client prices. */
export function evaluateBuild(styleId, rawSelections, config = builderConfig) {
  const style = getStyle(styleId, config)
  if (!style) return { error: 'Unknown saddle style.' }
  const selections = rawSelections && typeof rawSelections === 'object' ? rawSelections : {}

  const lines = []
  let total = style.basePrice
  for (const step of visibleSteps(styleId, selections, config)) {
    const raw = selections[step.id]
    const value = typeof raw === 'string' ? raw.trim() : ''
    if (step.input === 'text' || step.input === 'textarea') {
      if (value) lines.push({ label: step.label, value: value.slice(0, step.maxLength || 800), price: 0 })
      continue
    }
    const match = optionsFor(step, styleId).find((o) => o.value === value)
    if (!match) {
      if (step.required) return { error: `Please choose: ${step.label}.` }
      continue
    }
    const price = Number(match.price) || 0
    total += price
    lines.push({ label: step.label, value: match.value, price })
  }
  return { style, lines, total }
}

export function briefFromBuild({ style, lines, total }, note) {
  const body = lines.map((l) => `${l.label}: ${l.value}${l.price ? ` (+$${l.price})` : ''}`).join('\n')
  return [
    note?.trim(),
    `Custom barrel saddle builder — ${style.name}`,
    body,
    `Base price: $${style.basePrice}`,
    `Estimated total: $${total}`,
  ]
    .filter(Boolean)
    .join('\n\n')
}
