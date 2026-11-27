import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { Icon, Plate, StatusBadge } from '@/components/ui'
import { customersWithDue, eventsInMonth, eventsOnDay, totals } from '@/domain/accounts'
import { buildAlerts } from '@/domain/alerts'
import { isOpenJob, jobChip } from '@/domain/billing'
import { isLow } from '@/domain/stock'
import { lastBackupAt } from '@/data/storage'
import { dayKey, fmtLongDay, lastNMonths, monthShort } from '@/lib/date'
import { money, pct } from '@/lib/format'
import { useAppData } from '@/store'
import { GetStarted } from './GetStarted'
import { carTitle, useMoneyEvents } from '@/store/selectors'

const CHIP_ICON = { work: 'car', wait: 'car', ready: 'check', done: 'check' } as const
const CHIP_TONE = { work: 'ico--blue', wait: 'ico--orange', ready: 'ico--green', done: 'ico--grey' } as const

export function HomeScreen() {
  const data = useAppData()
  const events = useMoneyEvents()
  const sheet = useSheetLinkState()

  const today = totals(eventsOnDay(events, dayKey()))
  const months = lastNMonths(6)
  const monthProfits = months.map((m) => totals(eventsInMonth(events, m)).profit)
  const thisMonth = monthProfits[5]!
  const lastMonth = monthProfits[4]!
  const change = lastMonth ? Math.round(((thisMonth - lastMonth) / Math.abs(lastMonth)) * 100) : 0
  const maxProfit = Math.max(1, ...monthProfits.map(Math.abs))

  const low = data.parts.filter(isLow)
  const dues = customersWithDue(data)
  const dueTotal = dues.reduce((s, d) => s + d.balance, 0)
  const oldestDue = Math.max(0, ...dues.map((d) => d.oldestDueDays))
  const open = data.jobs.filter(isOpenJob).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = useMemo(() => buildAlerts(data, lastBackupAt()).filter((a) => !data.readAlerts.includes(a.id)).length, [data])
  const cashShare = pct(today.cashIn, today.income)

  return (
    <div className="screen screen--nav">
      <header className="page-head">
        <div className="row">
          <span className="ico ico--lg" style={{ background: 'var(--dark)', color: 'var(--orange-light)' }}>
            <Icon name="wrench" size={22} />
          </span>
          <div>
            <div className="eyebrow">{fmtLongDay()}</div>
            <div className="display" style={{ fontSize: 20, fontWeight: 700 }}>
              {data.settings.garageName || 'My garage'}
            </div>
          </div>
        </div>
        <Link to="/alerts" className="icon-btn" aria-label={`Alerts, ${unread} new`}>
          <Icon name="bell" />
          {unread > 0 && <span className="icon-btn__dot" />}
        </Link>
      </header>

      <section aria-label="Today's collection" className="section section--tight card--dark" style={{ borderRadius: 24, padding: 20, position: 'relative', overflow: 'hidden' }}>
        <Icon name="settings" size={150} stroke={1.2} style={{ position: 'absolute', right: -30, top: -30, color: 'var(--dark-line)' }} />
        <Link to="/accounts/daybook" style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 14, color: '#fff' }}>
          <div style={{ fontSize: 13, color: 'var(--dark-muted)' }}>Today's collection</div>
          <div className="big-num" style={{ fontSize: 42 }}>{money(today.income)}</div>
          <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2, background: 'var(--dark-2)' }}>
            {today.income > 0 && (
              <>
                <div style={{ flex: cashShare, background: 'var(--orange-light)', borderRadius: 4 }} />
                <div style={{ flex: 100 - cashShare, background: 'var(--blue-light)', borderRadius: 4 }} />
              </>
            )}
          </div>
          <div className="grid-2">
            {(
              [
                ['Cash', today.cashIn, 'var(--orange-light)'],
                ['Online / UPI', today.onlineIn, 'var(--blue-light)'],
              ] as const
            ).map(([l, v, c]) => (
              <div key={l} style={{ background: 'var(--dark-2)', borderRadius: 14, padding: '10px 12px' }}>
                <div className="row" style={{ gap: 6, fontSize: 12, color: 'var(--dark-muted)' }}>
                  <span className="legend-dot" style={{ background: c }} />
                  {l}
                </div>
                <div style={{ fontSize: 17, fontWeight: 600, marginTop: 4 }}>{money(v)}</div>
              </div>
            ))}
          </div>
          <div className="row-between" style={{ fontSize: 13, color: 'var(--dark-muted)', borderTop: '1px solid var(--dark-line)', paddingTop: 12 }}>
            <span>
              Expenses <strong style={{ color: '#fff', fontWeight: 600 }}>{money(today.expense)}</strong>
            </span>
            <span>
              Net today <strong style={{ color: today.profit >= 0 ? 'var(--green-light)' : '#fca5a5', fontWeight: 600 }}>{money(today.profit)}</strong>
            </span>
          </div>
        </Link>
      </section>

      <section aria-label="Quick actions" className="section grid-4" style={{ gap: 10 }}>
        <QuickAction to="/jobs/new" icon="plus" label="New job" primary />
        <QuickAction to="/jobs/pick?for=estimate" state={sheet} icon="file" label="Estimate" />
        <QuickAction to="/accounts/entry/new?kind=expense" state={sheet} icon="wallet" label="Expense" />
        <QuickAction to="/payments/receive" state={sheet} icon="rupee" label="Take payment" />
      </section>

      <GetStarted data={data} />

      <section aria-label="Alerts" className="section stack">
        {low.length > 0 && (
          <Link to="/store/reorder" state={sheet} className="alert-card alert-card--warn">
            <span className="ico ico--warn">
              <Icon name="warn" />
            </span>
            <span className="flex-1">
              <span className="alert-card__title">
                {low.length} spare part{low.length > 1 ? 's' : ''} running low
              </span>
              <span className="alert-card__sub" style={{ color: 'var(--warn-text)' }}>
                {low.slice(0, 2).map((p) => p.name).join(', ')}
                {low.length > 2 ? `, +${low.length - 2} more` : ''}
              </span>
            </span>
            <span className="alert-card__action" style={{ color: 'var(--accent-deep)' }}>Reorder</span>
          </Link>
        )}
        {dues.length > 0 && (
          <Link to="/customers?filter=due" className="alert-card">
            <span className="ico ico--red">
              <Icon name="clock" />
            </span>
            <span className="flex-1">
              <span className="alert-card__title">
                {money(dueTotal)} due from {dues.length} customer{dues.length > 1 ? 's' : ''}
              </span>
              <span className="alert-card__sub">{oldestDue ? `Oldest due: ${oldestDue} days` : 'Billed today'}</span>
            </span>
            <span className="alert-card__action">Remind</span>
          </Link>
        )}
      </section>

      <Link to="/accounts" className="section card row-between" style={{ color: 'var(--ink)' }}>
        <span>
          <span className="eyebrow" style={{ display: 'block' }}>{monthShort(months[5]!)} profit so far</span>
          <span className="display" style={{ display: 'block', fontSize: 24, fontWeight: 700, marginTop: 2 }}>{money(thisMonth)}</span>
          {lastMonth !== 0 && (
            <span className="row" style={{ gap: 4, fontSize: 12, fontWeight: 600, marginTop: 4, color: change >= 0 ? 'var(--green)' : 'var(--red)' }}>
              <Icon name="trendUp" size={14} stroke={2.4} style={change < 0 ? { transform: 'scaleY(-1)' } : undefined} />
              {Math.abs(change) <= 200 ? `${Math.abs(change)}% vs ${monthShort(months[4]!)}` : `${monthShort(months[4]!)} was ${money(lastMonth)}`}
            </span>
          )}
        </span>
        <span style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 56 }} aria-hidden="true">
          {monthProfits.map((p, i) => (
            <span key={i} style={{ width: 10, height: Math.max(4, Math.round((Math.max(0, p) / maxProfit) * 54)), background: i === 5 ? 'var(--accent)' : 'var(--line-2)', borderRadius: '4px 4px 0 0' }} />
          ))}
        </span>
      </Link>

      <section aria-label="Cars in the workshop" className="section" style={{ marginTop: 24 }}>
        <div className="row-between" style={{ marginBottom: 12, alignItems: 'baseline' }}>
          <h2 className="h2-lg">
            In the workshop <span className="muted">· {open.length}</span>
          </h2>
          <Link to="/jobs" style={{ fontSize: 13, fontWeight: 600 }}>See all</Link>
        </div>
        <div className="stack">
          {open.length === 0 && (
            <div className="empty">
              <strong>No cars in the workshop</strong>
              <Link to="/jobs/new">Open a new job card</Link>
            </div>
          )}
          {open.slice(0, 4).map((j) => {
            const car = data.cars.find((c) => c.id === j.carId)
            const cust = data.customers.find((c) => c.id === j.customerId)
            const chip = jobChip(j)
            return (
              <Link key={j.id} to={chip === 'ready' ? `/jobs/${j.id}/bill` : `/jobs/${j.id}`} className="list-card">
                <span className={'ico ico--lg ' + CHIP_TONE[chip]}>
                  <Icon name={CHIP_ICON[chip]} size={22} />
                </span>
                <span className="flex-1">
                  <span className="list-card__title">{carTitle(car)}</span>
                  <span className="row" style={{ gap: 8, marginTop: 4, fontSize: 12, color: 'var(--muted)' }}>
                    <Plate>{car?.number}</Plate>
                    {cust?.name}
                  </span>
                </span>
                <StatusBadge chip={chip} />
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function QuickAction({ to, icon, label, primary, state }: { to: string; icon: 'plus' | 'file' | 'wallet' | 'rupee'; label: string; primary?: boolean; state?: unknown }) {
  return (
    <Link to={to} state={state} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, color: 'var(--ink)', fontSize: 12, fontWeight: 500, textAlign: 'center' }}>
      <span
        style={{
          width: 60, height: 60, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: primary ? 'var(--accent)' : 'var(--surface)', color: primary ? '#fff' : 'var(--accent-ink)', border: primary ? 'none' : '1px solid var(--line)',
        }}
      >
        <Icon name={icon} size={24} />
      </span>
      {label}
    </Link>
  )
}
