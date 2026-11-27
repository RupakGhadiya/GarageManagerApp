import type { ReactNode } from 'react'
import { useBack } from '@/app/navigation'
import { Icon } from '@/components/ui'

/** Back button + title + optional action on the right. */
export function TopBar({ back, title, eyebrow, right, center }: { back: string; title?: ReactNode; eyebrow?: ReactNode; right?: ReactNode; center?: boolean }) {
  const goBack = useBack(back)
  return (
    <header className="top-bar">
      <button type="button" className="icon-btn" aria-label="Back" onClick={goBack}>
        <Icon name="back" stroke={2.2} />
      </button>
      {center ? (
        <div className="top-bar__center">
          {eyebrow && <div className="top-bar__eyebrow">{eyebrow}</div>}
          <div className="top-bar__name">{title}</div>
        </div>
      ) : (
        <div className="top-bar__title">
          {eyebrow && <div className="top-bar__eyebrow" style={{ fontFamily: 'var(--font-body)', fontWeight: 400 }}>{eyebrow}</div>}
          {title}
        </div>
      )}
      {right ?? (center ? <span style={{ width: 44 }} /> : null)}
    </header>
  )
}

/** Big page title used on the tab screens. */
export function PageHeader({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub && <div className="page-sub">{sub}</div>}
      </div>
      {right && <div className="row" style={{ gap: 8 }}>{right}</div>}
    </header>
  )
}
