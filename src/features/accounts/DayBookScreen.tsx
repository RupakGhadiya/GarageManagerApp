import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { Sheet, TopBar, dismissTopSheet } from '@/components/layout'
import { FilterTabs, Icon, TextField, toast } from '@/components/ui'
import { cashDrawer, eventsOnDay, totals } from '@/domain/accounts'
import { addDays, dayKey, fmtDate, weekday } from '@/lib/date'
import { money, parseAmount } from '@/lib/format'
import { useAppData, useAppStore } from '@/store'
import { useMoneyEvents } from '@/store/selectors'

export function DayBookScreen() {
  const data = useAppData()
  const events = useMoneyEvents()
  const closeDay = useAppStore((s) => s.closeDay)
  const sheet = useSheetLinkState()
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6))
  const [day, setDay] = useState(dayKey())
  const [f, setF] = useState<'all' | 'cash' | 'online'>('all')
  const [counting, setCounting] = useState(false)
  const [counted, setCounted] = useState('')

  const dayEvents = eventsOnDay(events, day)
  const t = totals(dayEvents)
  const drawer = cashDrawer(data, events, day)
  const rows = dayEvents.filter((e) => f === 'all' || e.channel === f)

  return (
    <div className="screen">
      <TopBar
        back="/accounts"
        title="Day book"
        right={
          <Link to="/accounts/entry/new" state={sheet} className="icon-btn icon-btn--accent" aria-label="Add entry">
            <Icon name="plus" />
          </Link>
        }
      />
      <div role="tablist" aria-label="Day" className="section scroll-x" style={{ marginTop: 16 }}>
        {days.map((d) => {
          const k = dayKey(d)
          const on = k === day
          return (
            <button key={k} role="tab" type="button" aria-selected={on} onClick={() => setDay(k)} style={{ flex: 'none', width: 52, height: 60, borderRadius: 14, border: `1px solid ${on ? 'var(--accent)' : 'var(--line)'}`, background: on ? 'var(--accent)' : '#fff', color: on ? '#fff' : 'var(--ink)' }}>
              <span style={{ display: 'block', fontSize: 11, opacity: 0.85 }}>{weekday(d)}</span>
              <span style={{ display: 'block', fontSize: 18, fontWeight: 700 }}>{d.getDate()}</span>
            </button>
          )
        })}
      </div>

      <section aria-label="Cash in drawer" className="section section--tight card--dark">
        <div style={{ fontSize: 13, color: 'var(--dark-muted)' }}>{drawer.closed ? `Counted at closing · ${fmtDate(drawer.closed.closedAt)}` : 'Cash in drawer at closing'}</div>
        <div className="big-num" style={{ fontSize: 36, marginTop: 8 }}>{money(drawer.closed?.countedCash ?? drawer.closing)}</div>
        {drawer.closed && drawer.closed.countedCash !== drawer.closing && (
          <div style={{ fontSize: 12, color: '#fdba74', marginTop: 6 }}>Expected {money(drawer.closing)} · difference {money(drawer.closed.countedCash - drawer.closing)}</div>
        )}
        <div className="grid-3" style={{ marginTop: 14 }}>
          <div className="tile-dark"><div className="tile-dark__label">Opening</div><div className="tile-dark__value">{money(drawer.opening)}</div></div>
          <div className="tile-dark"><div className="tile-dark__label">Cash in</div><div className="tile-dark__value" style={{ color: 'var(--green-light)' }}>+ {money(drawer.cashIn)}</div></div>
          <div className="tile-dark"><div className="tile-dark__label">Cash out</div><div className="tile-dark__value" style={{ color: '#fca5a5' }}>− {money(drawer.cashOut)}</div></div>
        </div>
        <button
          type="button"
          className="btn btn--md"
          style={{ marginTop: 14, background: '#fff', color: 'var(--ink)' }}
          onClick={() => {
            setCounted(String(drawer.closed?.countedCash ?? drawer.closing))
            setCounting(true)
          }}
        >
          {drawer.closed ? 'Recount cash' : 'Count cash & close day'}
        </button>
      </section>

      <section className="section section--tight grid-2">
        <div className="card" style={{ padding: 14 }}>
          <div className="eyebrow">Total in</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--green)' }}>{money(t.income)}</div>
          <div className="eyebrow">Online {money(t.onlineIn)}</div>
        </div>
        <div className="card" style={{ padding: 14 }}>
          <div className="eyebrow">Total out</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--red)' }}>{money(t.expense)}</div>
          <div className="eyebrow">Online {money(t.onlineOut)}</div>
        </div>
      </section>

      <div className="section">
        <FilterTabs label="Filter" value={f} onChange={setF} options={[{ value: 'all', label: `All · ${dayEvents.length}` }, { value: 'cash', label: 'Cash' }, { value: 'online', label: 'Online' }]} />
      </div>
      <div className="section section--tight card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {rows.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No entries.</p>}
        {rows.map((e) => (
          <Link key={e.id} to={e.to} state={e.to.startsWith('/accounts/entry') || e.to.startsWith('/store/sales') ? sheet : undefined} className="line-row">
            <span className={'ico ico--sm ' + (e.direction === 'in' ? 'ico--green' : 'ico--red')} style={{ fontSize: 18, fontWeight: 700 }}>{e.direction === 'in' ? '+' : '−'}</span>
            <span className="flex-1">
              <span className="line-row__title">{e.title}</span>
              <span className="line-row__sub">{e.sub}</span>
            </span>
            <strong className={e.direction === 'in' ? 'amt-in' : 'amt-out'}>{money(e.amount)}</strong>
          </Link>
        ))}
      </div>

      {counting && (
        <Sheet
          title="Count cash & close day"
          sub={fmtDate(day + 'T12:00:00')}
          fallback="/accounts/daybook"
          onClose={() => setCounting(false)}
          onSubmit={() => {
            closeDay(day, drawer.opening, parseAmount(counted))
            toast('Day closed')
            dismissTopSheet(() => setCounting(false))
          }}
        >
          <div className="note note--plain">Expected in drawer: {money(drawer.closing)}</div>
          <TextField label="Cash counted in drawer" inputMode="numeric" value={counted} onChange={(e) => setCounted(e.target.value)} autoFocus />
          {parseAmount(counted) !== drawer.closing && <div className="note note--warn">Difference {money(parseAmount(counted) - drawer.closing)}. Tomorrow starts with the counted amount.</div>}
          <button type="submit" className="btn btn--primary">Close day</button>
        </Sheet>
      )}
    </div>
  )
}
