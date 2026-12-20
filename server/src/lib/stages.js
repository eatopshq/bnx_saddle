// Matches the client's requested 8-stage build pipeline (Back End
// Requirements doc): Order Received → Saddle Tree → Leather Cut →
// Tooling/Carving → Assembly → QC → Packed → Shipped.
export const STAGES = [
  { key: 'received', label: 'Order Received', description: 'We’ve received your order and it’s queued for the bench.' },
  { key: 'tree', label: 'Saddle Tree', description: 'Your saddle’s tree is being hand-built.' },
  { key: 'leather_cut', label: 'Leather Cut', description: 'The leather is being cut to pattern.' },
  { key: 'tooling', label: 'Tooling / Carving', description: 'Hand-tooling and carving is underway.' },
  { key: 'assembly', label: 'Assembly', description: 'The saddle is being assembled on the bench.' },
  { key: 'qc', label: 'QC', description: 'Your saddle is going through quality control.' },
  { key: 'packed', label: 'Packed', description: 'Your saddle is boxed and ready to ship.' },
  { key: 'shipped', label: 'Shipped', description: 'Your saddle has shipped.' },
]

export const STAGE_KEYS = STAGES.map((s) => s.key)

export function stageLabel(key) {
  return STAGES.find((s) => s.key === key)?.label || key
}

export function nextStage(key) {
  const i = STAGE_KEYS.indexOf(key)
  if (i === -1 || i === STAGE_KEYS.length - 1) return null
  return STAGE_KEYS[i + 1]
}
