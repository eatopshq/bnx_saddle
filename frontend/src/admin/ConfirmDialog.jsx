import { useCallback, useEffect, useRef, useState } from 'react'
import './admin.css'

/**
 * Promise-based confirmation popup.
 *
 *   const [confirm, confirmDialog] = useConfirm()
 *   if (!(await confirm({ title: 'Save changes?', message: '…', confirmLabel: 'Save' }))) return
 *   …
 *   return <div>…{confirmDialog}</div>
 */
export function useConfirm() {
  const [state, setState] = useState(null)
  const resolver = useRef(null)

  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        resolver.current = resolve
        setState(opts)
      }),
    [],
  )

  const close = useCallback((result) => {
    resolver.current?.(result)
    resolver.current = null
    setState(null)
  }, [])

  const dialog = state ? <ConfirmDialog {...state} onClose={close} /> : null
  return [confirm, dialog]
}

function ConfirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, onClose }) {
  const confirmRef = useRef(null)

  useEffect(() => {
    confirmRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="bnx-modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose(false)}>
      <div className="bnx-modal__card" role="alertdialog" aria-modal="true" aria-labelledby="bnx-modal-title">
        <h2 id="bnx-modal-title" className="bnx-modal__title">{title}</h2>
        {message && <p className="bnx-modal__msg">{message}</p>}
        <div className="bnx-modal__actions">
          <button type="button" className="bnx-admin-btn bnx-admin-btn--secondary" onClick={() => onClose(false)}>
            {cancelLabel}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={`bnx-admin-btn ${danger ? 'bnx-admin-btn--danger' : ''}`}
            onClick={() => onClose(true)}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
