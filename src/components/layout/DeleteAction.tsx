import { useState, type ReactNode } from 'react'
import { Icon } from '@/components/ui'
import { ConfirmSheet } from './Sheet'

interface Props {
  /** Button text (full button) or accessible name (icon button). */
  label: string
  /** Confirm sheet title, e.g. "Delete customer?" */
  title: string
  /** What will be removed. */
  children: ReactNode
  onDelete: () => void
  variant?: 'button' | 'icon'
}

/** A delete button that always asks first, in a confirm sheet. */
export function DeleteAction({ label, title, children, onDelete, variant = 'button' }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {variant === 'icon' ? (
        <button
          type="button"
          className="icon-del"
          aria-label={label}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            setOpen(true)
          }}
        >
          <Icon name="trash" size={16} />
        </button>
      ) : (
        <button type="button" className="btn btn--md btn--delete" onClick={() => setOpen(true)}>
          <Icon name="trash" size={18} /> {label}
        </button>
      )}
      {open && (
        <ConfirmSheet
          title={title}
          confirmLabel="Delete"
          danger
          onClose={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false)
            onDelete()
          }}
        >
          {children}
          <div style={{ marginTop: 8, fontWeight: 600 }}>This can't be undone — take a backup first if you may need it.</div>
        </ConfirmSheet>
      )}
    </>
  )
}
