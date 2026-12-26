/**
 * Renders an order brief (free text + "Label: value" configuration lines) as a
 * readable block: notes as paragraphs, headings in caps, options as a spec list.
 */
export default function BriefView({ brief }) {
  if (!brief?.trim()) return <span>—</span>

  const blocks = []
  let spec = null
  for (const raw of brief.split('\n')) {
    const line = raw.trim()
    if (!line) {
      spec = null
      continue
    }
    const pair = /^([^:]{1,40}):\s+(.+)$/.exec(line)
    if (/:$/.test(line) && line.length < 120) {
      blocks.push({ type: 'heading', text: line.replace(/:$/, '') })
      spec = null
    } else if (pair) {
      if (!spec) {
        spec = { type: 'spec', rows: [] }
        blocks.push(spec)
      }
      spec.rows.push(pair.slice(1))
    } else {
      blocks.push({ type: 'note', text: line })
      spec = null
    }
  }

  return (
    <div className="bnx-brief">
      {blocks.map((b, i) => {
        if (b.type === 'heading') return <div key={i} className="bnx-brief__heading">{b.text}</div>
        if (b.type === 'note') return <p key={i} className="bnx-brief__note">{b.text}</p>
        return (
          <dl key={i} className="bnx-brief__spec">
            {b.rows.map(([k, v], j) => (
              <div key={j} className={/^(estimated total|total)/i.test(k) ? 'is-total' : ''}>
                <dt>{k}</dt>
                <dd>
                  {/^https:\/\//.test(v) ? (
                    <a href={v} target="_blank" rel="noreferrer noopener" className="bnx-brief__photo">
                      <img src={v} alt={k} loading="lazy" />
                    </a>
                  ) : (
                    v
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )
      })}
    </div>
  )
}
