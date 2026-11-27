import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { TopBar } from '@/components/layout'
import { Bar, Segmented } from '@/components/ui'
import { eventsBetween, eventsInMonth, eventsOnDay, expenseByCategory, totals } from '@/domain/accounts'
import { dayKey, fyLabel, fyStart, lastNMonths, monthName, monthShort } from '@/lib/date'
import { money, moneyShort, pct } from '@/lib/format'
import { useMoneyEvents } from '@/store/selectors'

export function AccountsScreen() {
  const events = useMoneyEvents()
  const sheet = useSheetLinkState()
  const [p, setP] = useState<'m' | 'y'>('m')
  const m = p === 'm'
  const now = new Date()
  const month = dayKey().slice(0, 7)
  const periodEvents = m ? eventsInMonth(events, month) : eventsBetween(events, fyStart(), new Date(now.getTime() + 86400000))
  const t = totals(periodEvents)
  const cats = expenseByCategory(periodEvents)

  const bars = m
    ? lastNMonths(6).map((k) => ({ label: monthShort(k), ...totals(eventsInMonth(events, k)) }))
    : [2, 1, 0].map((back) => {
        const start = new Date(fyStart().getFullYear() - back, 3, 1)
        const end = new Date(start.getFullYear() + 1, 3, 1)
        return { label: 'FY ' + fyLabel(start), ...totals(eventsBetween(events, start, end)) }
      })
  const max = Math.max(1, ...bars.flatMap((b) => [b.income, b.expense]))
  const today = eventsOnDay(events, dayKey()).slice(0, 5)
  const cashShare = pct(t.cashIn, t.income)

  return (
    <div className="screen">
      <TopBar back="/more" title="Accounts" right={<Link to="/accounts/reports" state={sheet} className="btn btn--outline btn--sm">Report</Link>} />
      <div className="section" style={{ marginTop: 16 }}>
        <Segmented label="Period" value={p} onChange={setP} options={[{ value: 'm', label: 'This month' }, { value: 'y', label: 'This year (FY)' }]} />
      </div>

      <section aria-label="Profit and loss" className="section section--tight card--dark" style={{ borderRadius: 24, padding: 20 }}>
        <div style={{ fontSize: 13, color: 'var(--dark-muted)' }}>Net profit · {m ? monthName(month) : `FY ${fyLabel()} so far`}</div>
        <div className="big-num" style={{ fontSize: 40, marginTop: 8, color: t.profit >= 0 ? '#fff' : '#fca5a5' }}>{money(t.profit)}</div>
        <div className="grid-2" style={{ marginTop: 16 }}>
          <div className="tile-dark">
            <div className="tile-dark__label">Income</div>
            <div className="tile-dark__value" style={{ color: 'var(--green-light)' }}>{money(t.income)}</div>
          </div>
          <div className="tile-dark">
            <div className="tile-dark__label">Expense</div>
            <div className="tile-dark__value" style={{ color: '#fdba74' }}>{money(t.expense)}</div>
          </div>
        </div>
      </section>

      <section aria-label="Income and expense chart" className="section card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 className="h2">{m ? 'Last 6 months' : 'Year by year'}</h2>
          <span className="row" style={{ gap: 10, fontSize: 12, color: 'var(--muted)' }}>
            <span className="row" style={{ gap: 4 }}><span className="legend-dot" style={{ background: 'var(--blue-chart)' }} />Income</span>
            <span className="row" style={{ gap: 4 }}><span className="legend-dot" style={{ background: 'var(--accent)' }} />Expense</span>
          </span>
        </div>
        <div className="chart" role="img" aria-label={bars.map((b) => `${b.label}: income ${money(b.income)}, expense ${money(b.expense)}`).join('; ')}>
          {bars.map((b) => (
            <div key={b.label} className="chart__group" title={`${b.label} · Income ${moneyShort(b.income)} · Expense ${moneyShort(b.expense)}`}>
              <div className="chart__bar" style={{ width: m ? 14 : 28, height: `${(b.income / max) * 100}%`, background: 'var(--blue-chart)' }} />
              <div className="chart__bar" style={{ width: m ? 14 : 28, height: `${(b.expense / max) * 100}%`, background: 'var(--accent)' }} />
            </div>
          ))}
        </div>
        <div className="chart__labels">{bars.map((b) => <span key={b.label}>{b.label}</span>)}</div>
      </section>

      <section aria-label="Cash and online" className="section card">
        <h2 className="h2" style={{ marginBottom: 12 }}>Cash vs online</h2>
        <div style={{ display: 'flex', height: 10, gap: 2, borderRadius: 5, overflow: 'hidden', background: 'var(--line-3)' }}>
          {t.income > 0 && (
            <>
              <div style={{ flex: cashShare, background: 'var(--accent)', borderRadius: 4 }} />
              <div style={{ flex: 100 - cashShare, background: 'var(--blue-chart)', borderRadius: 4 }} />
            </>
          )}
        </div>
        <div className="row-between" style={{ marginTop: 10, fontSize: 13 }}>
          <span className="muted">Cash <strong style={{ color: 'var(--ink)' }}>{money(t.cashIn)}</strong></span>
          <span className="muted">UPI / card <strong style={{ color: 'var(--ink)' }}>{money(t.onlineIn)}</strong></span>
        </div>
      </section>

      <section aria-label="Where money went" className="section card stack">
        <h2 className="h2">Where the money went</h2>
        {cats.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No expenses in this period.</p>}
        {cats.map((c) => (
          <div key={c.name}>
            <div className="row-between" style={{ fontSize: 13, marginBottom: 6 }}>
              <span>{c.name}</span>
              <strong>{money(c.amount)}</strong>
            </div>
            <Bar pct={c.pct} color="var(--ink)" />
          </div>
        ))}
      </section>

      <section aria-label="Today's entries" className="section">
        <div className="row-between" style={{ marginBottom: 10 }}>
          <Link to="/accounts/daybook" className="h2" style={{ color: 'var(--ink)' }}>
            Today's entries <span className="muted" style={{ fontSize: 13, fontFamily: 'var(--font-body)' }}>· Day book</span>
          </Link>
          <span className="row" style={{ gap: 12 }}>
            <Link to="/accounts/entry/new?kind=income" state={sheet} style={{ fontSize: 13, fontWeight: 600, color: 'var(--green)' }}>+ Income</Link>
            <Link to="/accounts/entry/new?kind=expense" state={sheet} style={{ fontSize: 13, fontWeight: 600, color: 'var(--red)' }}>+ Expense</Link>
          </span>
        </div>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {today.length === 0 && <p className="muted" style={{ fontSize: 13 }}>Nothing entered today.</p>}
          {today.map((e) => (
            <Link key={e.id} to={e.to} state={e.to.startsWith('/accounts/entry') || e.to.startsWith('/store/sales') ? sheet : undefined} className="line-row">
              <span className="flex-1">
                <span className="line-row__title">{e.title}</span>
                <span className="line-row__sub">{e.sub}</span>
              </span>
              <strong className={e.direction === 'in' ? 'amt-in' : 'amt-out'}>
                {e.direction === 'in' ? '+ ' : '− '}
                {money(e.amount)}
              </strong>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
