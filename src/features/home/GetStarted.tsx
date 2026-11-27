import { Link } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { Icon } from '@/components/ui'
import type { AppData } from '@/domain/types'

/** First-run checklist on Home. Hides itself once every step is done. */
export function GetStarted({ data }: { data: AppData }) {
  const sheet = useSheetLinkState()
  const steps = [
    { done: !!data.settings.garageName.trim(), label: 'Add your garage name, phone & GSTIN', to: '/settings', asSheet: false },
    { done: data.staff.length > 0, label: 'Add your mechanics & helpers', to: '/staff/new', asSheet: true },
    { done: data.suppliers.length > 0, label: 'Add a spare-parts supplier', to: '/suppliers/new', asSheet: true },
    { done: data.parts.length > 0, label: 'Add spare parts to the store', to: '/store/parts/new', asSheet: true },
    { done: data.customers.length > 0, label: 'Add your first customer & car', to: '/customers/new', asSheet: true },
    { done: data.jobs.length > 0, label: 'Open your first job card', to: '/jobs/new', asSheet: false },
  ]
  const doneCount = steps.filter((s) => s.done).length
  if (doneCount === steps.length) return null

  return (
    <section aria-label="Get started" className="section card">
      <div className="row-between">
        <h2 className="h2">Get started</h2>
        <span className="eyebrow">
          {doneCount} of {steps.length} done
        </span>
      </div>
      <div className="bar" style={{ marginTop: 10 }}>
        <div className="bar__fill" style={{ width: `${(doneCount / steps.length) * 100}%`, background: 'var(--accent)' }} />
      </div>
      <div style={{ marginTop: 6 }}>
        {steps.map((s) => (
          <Link key={s.to} to={s.to} state={s.asSheet ? sheet : undefined} className="line-row" aria-disabled={s.done}>
            <span
              style={{
                width: 24, height: 24, borderRadius: 8, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: s.done ? 'var(--green)' : '#fff', border: s.done ? 'none' : '2px solid var(--line-4)', color: '#fff',
              }}
            >
              {s.done && <Icon name="check" size={14} stroke={3} />}
            </span>
            <span className="flex-1 line-row__title" style={{ fontWeight: s.done ? 500 : 600, color: s.done ? 'var(--muted)' : 'var(--ink)', textDecoration: s.done ? 'line-through' : 'none' }}>
              {s.label}
            </span>
            {!s.done && <Icon name="chevronRight" size={18} className="muted" />}
          </Link>
        ))}
      </div>
    </section>
  )
}
