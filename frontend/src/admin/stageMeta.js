// Mirrors server/src/lib/stages.js — kept in sync manually since the
// frontend build doesn't share code with the server.
export const STAGES = [
  { key: 'received', label: 'Order Received' },
  { key: 'tree', label: 'Saddle Tree' },
  { key: 'leather_cut', label: 'Leather Cut' },
  { key: 'tooling', label: 'Tooling / Carving' },
  { key: 'assembly', label: 'Assembly' },
  { key: 'qc', label: 'QC' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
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
