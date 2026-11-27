import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useCloseSheetNow } from '@/app/navigation'
import { Icon } from '@/components/ui'
import { dismissTopSheet, prefersReducedMotion, pushSheet } from './sheetStack'

interface Props {
  title: ReactNode
  sub?: ReactNode
  /** Where to go on close if the sheet was opened directly by URL. */
  fallback: string
  onSubmit?: () => void
  children: ReactNode
  /** Override close (e.g. for local, non-route sheets). */
  onClose?: () => void
}

const CLOSE_MS = 240

/** Sheets render into #overlay-root (index.html), outside the animated page. */
const overlayRoot = () => {
  let el = document.getElementById('overlay-root')
  if (!el) {
    el = document.createElement('div')
    el.id = 'overlay-root'
    document.body.appendChild(el)
  }
  return el
}
/** Drag further than this (px), or flick faster than this (px/ms), to close. */
const DRAG_CLOSE_PX = 110
const DRAG_CLOSE_VELOCITY = 0.6

/**
 * Bottom sheet. Slides up on open and down on close, and can be swiped down
 * to close. As a route it closes back to the page behind it.
 */
export function Sheet({ title, sub, fallback, onSubmit, onClose, children }: Props) {
  const closeNow = useCloseSheetNow(fallback)
  const doClose = onClose ?? closeNow
  const panelRef = useRef<HTMLElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const closingRef = useRef(false)
  const drag = useRef<{ y: number; samples: { y: number; t: number }[] } | null>(null)

  /** Animate out, then run `after`. */
  const unregister = useRef<() => void>(() => {})
  const dismiss = useCallback((after: () => void) => {
    if (closingRef.current) return
    closingRef.current = true
    unregister.current() // a closing sheet is no longer the "top" sheet
    setClosing(true)
    setTimeout(after, prefersReducedMotion() ? 0 : CLOSE_MS)
  }, [])
  const close = useCallback(() => dismiss(doClose), [dismiss, doClose])

  useEffect(() => {
    unregister.current = pushSheet(dismiss)
    return () => unregister.current()
  }, [dismiss])

  // Make everything outside the sheet inert (no focus, no screen reader) while it is open.
  useEffect(() => {
    const changed: Element[] = []
    let node: Element | null = rootRef.current
    while (node && node.parentElement && node !== document.body) {
      for (const sib of Array.from(node.parentElement.children)) {
        if (sib !== node && sib.tagName !== 'SCRIPT' && sib.id !== 'toast-root' && !sib.hasAttribute('inert')) {
          sib.setAttribute('inert', '')
          changed.push(sib)
        }
      }
      node = node.parentElement
    }
    return () => changed.forEach((el) => el.removeAttribute('inert'))
  }, [])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = prev
    }
  }, [])
  // Escape closes the top sheet only (sheets underneath are inert).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && rootRef.current && !rootRef.current.closest('[inert]')) close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [close])

  /* ---------------------------- swipe to close ---------------------------- */
  const onPointerDown = (e: RPointerEvent) => {
    if (closingRef.current || (e.pointerType === 'mouse' && e.button !== 0)) return
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select')) return
    drag.current = { y: e.clientY, samples: [{ y: e.clientY, t: performance.now() }] }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setDragging(true)
  }
  const onPointerMove = (e: RPointerEvent) => {
    if (!drag.current) return
    const now = performance.now()
    // Keep only the last 100 ms of movement to measure flick speed.
    drag.current.samples = [...drag.current.samples.filter((p) => now - p.t < 100), { y: e.clientY, t: now }]
    const dy = e.clientY - drag.current.y
    // Pulling up past the top is resisted.
    setDragY(dy > 0 ? dy : dy / 6)
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    setDragging(false)
    if (!d) return
    const last = d.samples[d.samples.length - 1]!
    const first = d.samples[0]!
    const dy = last.y - d.y
    const velocity = (last.y - first.y) / Math.max(16, last.t - first.t)
    if (dy > DRAG_CLOSE_PX || (dy > 30 && velocity > DRAG_CLOSE_VELOCITY)) close()
    else setDragY(0)
  }
  const dragHandlers = { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp }

  const body = (
    <>
      <div className="sheet__grab" {...dragHandlers}>
        <div className="sheet__handle" />
        <div className="sheet__head">
          <div>
            <h1 className="sheet__title">{title}</h1>
            {sub && <div className="sheet__sub">{sub}</div>}
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={close}>
            <Icon name="x" />
          </button>
        </div>
      </div>
      {children}
    </>
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit?.()
  }

  const panelClass = 'sheet' + (closing ? ' sheet--closing' : '') + (dragging ? ' sheet--dragging' : '')
  const panelStyle = !closing && dragY !== 0 ? { transform: `translateY(${dragY}px)` } : undefined
  const backdropStyle = !closing && dragY > 0 ? { opacity: Math.max(0.15, 1 - dragY / 500) } : undefined

  return createPortal(
    <div className="sheet-root" ref={rootRef}>
      <button
        type="button"
        className={'sheet-backdrop' + (closing ? ' sheet-backdrop--closing' : '') + (dragging ? ' sheet-backdrop--dragging' : '')}
        style={backdropStyle}
        aria-label="Close"
        onClick={close}
        tabIndex={-1}
      />
      {onSubmit ? (
        <form className={panelClass} style={panelStyle} role="dialog" aria-modal="true" ref={panelRef as never} tabIndex={-1} onSubmit={submit} noValidate>
          {body}
        </form>
      ) : (
        <div className={panelClass} style={panelStyle} role="dialog" aria-modal="true" ref={panelRef as never} tabIndex={-1}>
          {body}
        </div>
      )}
    </div>,
    overlayRoot(),
  )
}

/** Local confirm sheet (not a route). */
export function ConfirmSheet({ title, children, confirmLabel, danger, onConfirm, onClose }: { title: string; children: ReactNode; confirmLabel: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Sheet title={title} fallback="/" onClose={onClose}>
      <div style={{ fontSize: 14, color: 'var(--ink-2)', lineHeight: 1.5 }}>{children}</div>
      <div className="grid-2">
        <button type="button" className="btn btn--outline" onClick={() => dismissTopSheet(onClose)}>
          Cancel
        </button>
        <button type="button" className={'btn ' + (danger ? 'btn--danger' : 'btn--primary')} onClick={() => dismissTopSheet(onConfirm)}>
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  )
}
