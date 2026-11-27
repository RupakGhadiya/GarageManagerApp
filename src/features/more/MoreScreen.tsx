import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { PageHeader } from '@/components/layout'
import { Icon, Switch, toast, type IconName } from '@/components/ui'
import { supplierBalance } from '@/domain/accounts'
import { createBackup, formatBytes, listBackups } from '@/data/storage'
import { fmtDayMonth, fmtTime, fyStart, relDay } from '@/lib/date'
import { money, phone } from '@/lib/format'
import { getAppData, useAppData, useAppStore } from '@/store'
import { exportAllCsv } from './exportAll'

const SECTIONS: { to: string; label: string; icon: IconName; sheet?: boolean }[] = [
  { to: '/accounts', label: 'Profit & loss', icon: 'chart' },
  { to: '/accounts/daybook', label: 'Day book', icon: 'book' },
  { to: '/staff', label: 'Staff & salary', icon: 'users' },
  { to: '/accounts/reports', label: 'Reports', icon: 'file', sheet: true },
  { to: '/customers/callback', label: 'Old customers', icon: 'phone', sheet: true },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

export function MoreScreen() {
  const data = useAppData()
  const updateSettings = useAppStore((s) => s.updateSettings)
  const sheet = useSheetLinkState()
  const [, force] = useState(0)
  const rows = data.suppliers.map((s) => ({ s, b: supplierBalance(s, data.purchases, data.supplierPayments, fyStart()) }))
  const owed = rows.reduce((x, r) => x + r.b.owed, 0)
  const last = listBackups()[0]

  return (
    <div className="screen screen--nav">
      <PageHeader title="More" />
      <nav aria-label="Sections" className="section grid-3" style={{ marginTop: 16 }}>
        {SECTIONS.map((x) => (
          <Link key={x.to} to={x.to} state={x.sheet ? sheet : undefined} className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--ink)', fontSize: 13, fontWeight: 600 }}>
            <span className="ico ico--orange"><Icon name={x.icon} /></span>
            {x.label}
          </Link>
        ))}
      </nav>

      <section id="suppliers" aria-label="Suppliers and payment due" className="section card">
        <div className="row-between">
          <h2 className="h2">Suppliers · you owe</h2>
          <Link to="/suppliers/new" state={sheet} style={{ fontSize: 13, fontWeight: 600 }}>+ Add</Link>
        </div>
        <div className="display" style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>{money(owed)}</div>
        <div style={{ marginTop: 6 }}>
          {rows.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No suppliers yet.</p>}
          {rows.map(({ s, b }) => (
            <div key={s.id} className="line-row">
              <Link to={`/suppliers/${s.id}`} className="flex-1" style={{ color: 'var(--ink)' }}>
                <span className="line-row__title">{s.name}</span>
                <span className="line-row__sub">{s.kinds[0] ?? 'Supplier'} · {phone(s.mobile)}</span>
                <span className="line-row__sub" style={{ fontWeight: 600, color: b.owed ? 'var(--accent-deep)' : 'var(--green)' }}>
                  {b.owed ? `${money(b.owed)}${b.nextDue ? ' · due ' + fmtDayMonth(b.nextDue) : ''}` : 'All paid'}
                </span>
              </Link>
              {b.owed > 0 ? (
                <Link to={`/suppliers/${s.id}/pay`} state={sheet} className="btn btn--dark btn--sm">Pay</Link>
              ) : (
                <Link to={`/suppliers/${s.id}`} className="btn btn--outline btn--sm">History</Link>
              )}
            </div>
          ))}
        </div>
      </section>

      <section id="backup" aria-label="Backup and restore" className="section card">
        <div className="row">
          <span className="ico ico--blue"><Icon name="cloud" /></span>
          <div className="flex-1">
            <div style={{ fontSize: 15, fontWeight: 600 }}>Backup & restore</div>
            <div className="eyebrow">{last ? `Last backup ${relDay(last.at)}, ${fmtTime(last.at)} · ${formatBytes(last.size)}` : 'No backup yet'}</div>
          </div>
        </div>
        <div className="row-between" style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--line-3)' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Auto backup every day</div>
            <div className="eyebrow">On this phone, when you open the app</div>
          </div>
          <Switch label="Auto backup every day" checked={data.settings.autoBackup} onChange={(v) => updateSettings({ autoBackup: v })} />
        </div>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <button
            type="button"
            className="btn btn--dark btn--md"
            onClick={() => {
              createBackup(getAppData(), 'manual')
              toast('Backup saved')
              force((n) => n + 1)
            }}
          >
            Backup now
          </button>
          <Link to="/backup" className="btn btn--outline btn--md">Restore</Link>
        </div>
      </section>

      <div className="section">
        <button type="button" className="btn btn--outline" onClick={() => { exportAllCsv(getAppData()); toast('Excel (CSV) file downloaded') }}>
          <Icon name="sheet" /> Export all data to Excel
        </button>
      </div>
    </div>
  )
}
