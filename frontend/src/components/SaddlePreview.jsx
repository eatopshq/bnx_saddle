import './SaddlePreview.css'

// Stylised side-view saddle that recolours and reshapes as the customer builds.
// Horn on the left, cantle on the right. Purely illustrative.

const SKIRT_BOX = { x: 62, y: 150, w: 376 }

function skirtPath(shape, inset = 0) {
  const { x, y, w } = SKIRT_BOX
  const i = inset
  const left = x + i
  const right = x + w - i
  const top = y + i
  const heights = { 'short-round': 112, 'classic-round': 130, square: 120, diamond: 124 }
  const h = (heights[shape] || 68) - i * 2
  const bottom = top + h
  if (shape === 'square') {
    const r = 5
    return `M${left + r} ${top} H${right - r} Q${right} ${top} ${right} ${top + r} V${bottom - r} Q${right} ${bottom} ${right - r} ${bottom} H${left + r} Q${left} ${bottom} ${left} ${bottom - r} V${top + r} Q${left} ${top} ${left + r} ${top} Z`
  }
  if (shape === 'diamond') {
    const c = 40
    return `M${left + c} ${top} H${right - c} L${right} ${top + h / 2} L${right - c} ${bottom} H${left + c} L${left} ${top + h / 2} Z`
  }
  const r = shape === 'classic-round' ? 52 : 38
  return `M${left + r} ${top} H${right - r} Q${right} ${top} ${right} ${top + r} V${bottom - r} Q${right} ${bottom} ${right - r} ${bottom} H${left + r} Q${left} ${bottom} ${left} ${bottom - r} V${top + r} Q${left} ${top} ${left + r} ${top} Z`
}

export default function SaddlePreview({
  skirt = 'short-round',
  leather,
  accent,
  stitch,
  seatFill,
  seatKind = 'Padded Suede Seat',
  braidedHorn = false,
  cantleHeight = 5,
  cheyenneRoll = false,
  safePommel = false,
  squareJockey = false,
  fenderThrough = false,
  hornFallback,
}) {
  const base = leather || '#CBBDA5'
  const seat = seatKind === 'Padded Suede Seat' ? seatFill || base : base
  const cantleTop = 66 - (cantleHeight - 4) * 12
  const rollWidth = cheyenneRoll ? 9 : 3.5
  const hornCap = braidedHorn ? '#F1E8D4' : hornFallback || base
  const showStitch = stitch

  return (
    <svg className="bnx-saddle-preview" viewBox="0 0 500 400" role="img" aria-label="Illustration of your saddle, updating as you choose">
      <defs>
        <linearGradient id="bnx-sp-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
        <pattern id="bnx-sp-tool" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="4.5" cy="4.5" r="1.6" fill="#000" opacity="0.28" />
        </pattern>
        <pattern id="bnx-sp-braid" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
          <rect width="6" height="2" fill="#B9A988" opacity="0.7" />
        </pattern>
      </defs>

      <ellipse cx="250" cy="388" rx="200" ry="8" fill="#000" opacity="0.14" />

      {/* skirt */}
      <path d={skirtPath(skirt)} className="bnx-sp-fill" fill={base} stroke="#000" strokeOpacity="0.35" strokeWidth="1.5" />
      {accent && <path d={skirtPath(skirt, 16)} className="bnx-sp-fill" fill={accent} opacity="0.9" />}
      <path d={skirtPath(skirt)} fill="url(#bnx-sp-shade)" />
      {showStitch && (
        <path d={skirtPath(skirt, 9)} className="bnx-sp-stroke" fill="none" stroke={showStitch} strokeWidth="3.2" strokeDasharray="7 6" strokeLinecap="round" />
      )}

      {/* fender + stirrup */}
      <g>
        <path d="M214 150 H286 V330 Q286 340 276 340 H224 Q214 340 214 330 Z" className="bnx-sp-fill" fill={base} stroke="#000" strokeOpacity="0.4" strokeWidth="1.5" />
        <path d="M214 150 H286 V330 Q286 340 276 340 H224 Q214 340 214 330 Z" fill="url(#bnx-sp-shade)" />
        {showStitch && (
          <path d="M222 196 V328 Q222 333 228 333 H272 Q278 333 278 328 V196" className="bnx-sp-stroke" fill="none" stroke={showStitch} strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" />
        )}
        {fenderThrough && <rect x="238" y="170" width="24" height="5" rx="2.5" fill="#000" opacity="0.4" />}
        <rect x="232" y="336" width="36" height="14" rx="3" fill="#5C3D22" />
        <path d="M222 354 Q222 376 250 376 Q278 376 278 354" fill="none" stroke="#BDBDB8" strokeWidth="6" strokeLinecap="round" />
        <rect x="226" y="360" width="48" height="8" rx="3" fill="#1b1613" />
      </g>

      {/* seat jockeys */}
      <rect x="150" y="126" width="268" height="34" rx={squareJockey ? 3 : 17} className="bnx-sp-fill" fill={base} stroke="#000" strokeOpacity="0.35" strokeWidth="1.5" />

      {/* cantle */}
      <path
        d={`M376 150 C378 ${cantleTop + 40} 384 ${cantleTop + 8} 398 ${cantleTop} C416 ${cantleTop - 4} 426 ${cantleTop + 20} 424 ${cantleTop + 54} L424 150 Z`}
        className="bnx-sp-fill"
        fill={base}
        stroke="#000"
        strokeOpacity="0.4"
        strokeWidth="1.5"
      />
      <path d={`M376 150 C378 ${cantleTop + 40} 384 ${cantleTop + 8} 398 ${cantleTop} C416 ${cantleTop - 4} 426 ${cantleTop + 20} 424 ${cantleTop + 54}`} fill="none" stroke="#000" strokeOpacity="0.3" strokeWidth={rollWidth} strokeLinecap="round" />

      {/* seat */}
      <path d="M176 108 Q262 190 386 92 L394 128 Q262 212 184 146 Z" className="bnx-sp-fill" fill={seat} stroke="#000" strokeOpacity="0.4" strokeWidth="1.5" />
      {seatKind === 'Tooled Inlay Seat' && <path d="M200 124 Q262 178 372 104 L376 118 Q262 192 204 138 Z" fill="url(#bnx-sp-tool)" />}
      <path d="M176 108 Q262 190 386 92 L394 128 Q262 212 184 146 Z" fill="url(#bnx-sp-shade)" opacity="0.55" />
      <path d="M186 116 Q262 196 380 100" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="3 4" />

      {/* swell + horn */}
      <path
        d={safePommel ? 'M98 160 C86 116 100 76 136 66 C176 58 202 96 198 160 Z' : 'M102 160 C94 120 106 84 138 76 C172 70 194 104 192 160 Z'}
        className="bnx-sp-fill"
        fill={base}
        stroke="#000"
        strokeOpacity="0.4"
        strokeWidth="1.5"
      />
      <path d="M132 82 L138 48 L158 48 L164 84 Z" className="bnx-sp-fill" fill={hornCap} stroke="#000" strokeOpacity="0.4" strokeWidth="1.5" />
      {braidedHorn && <path d="M139 50 L142 82 L156 82 L157 50 Z" fill="url(#bnx-sp-braid)" />}
      <ellipse cx="148" cy="46" rx="22" ry="8.5" className="bnx-sp-fill" fill={hornCap} stroke="#000" strokeOpacity="0.4" strokeWidth="1.5" />
    </svg>
  )
}
