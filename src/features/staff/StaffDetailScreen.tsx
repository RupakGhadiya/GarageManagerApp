import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { afterNavigation, useSheetLinkState } from '@/app/navigation'
import { DeleteAction, TopBar, NotFound } from '@/components/layout'
import { Avatar, Icon, toast } from '@/components/ui'
import { daysOfMonth, isWeeklyOff, monthPay } from '@/domain/staff'
import type { AttendanceMark } from '@/domain/types'
import { dayKey, fmtDate, monthKey, monthName } from '@/lib/date'
import { money, phone } from '@/lib/format'
import { telHref } from '@/lib/whatsapp'
import { useAppStore } from '@/store'
import { useStaffMember } from '@/store/selectors'

const NEXT: Record<string, AttendanceMark | undefined> = { none: 'p', p: 'h', h: 'a', a: undefined }
const KIND = { salary: 'Salary', advance: 'Advance', bonus: 'Bonus' } as const

export function StaffDetailScreen() {
  const { id } = useParams()
  const s = useStaffMember(id)
  const attendance = useAppStore((st) => st.attendance)
  const payments = useAppStore((st) => st.staffPayments)
  const jobs = useAppStore((st) => st.jobs)
  const markAttendance = useAppStore((st) => st.markAttendance)
  const sheet = useSheetLinkState()
  const [month, setMonth] = useState(monthKey())
  const navigate = useNavigate()
  const { deleteStaff, deleteStaffPayment } = useAppStore.getState()
  if (!s) return <NotFound back="/staff" what="employee" />

  const today = dayKey()
  const m = monthPay(s, attendance, payments, month)
  const days = daysOfMonth(month)
  const lead = new Date(days[0] + 'T12:00:00').getDay()
  const myPays = payments.filter((p) => p.staffId === s.id).sort((a, b) => b.date.localeCompare(a.date))
  const lines = jobs.filter((j) => dayKey(j.createdAt).startsWith(month)).flatMap((j) => j.labour.filter((l) => l.mechanicId === s.id))
  const shift = (n: number) => {
    const [y, mo] = month.split('-').map(Number)
    setMonth(monthKey(new Date(y!, mo! - 1 + n, 1)))
  }

  return (
    <div className="screen">
      <TopBar back="/staff" title="Employee" right={<Link to={`/staff/${s.id}/edit`} state={sheet} className="btn btn--outline btn--sm">Edit</Link>} />
      <section className="section card">
        <div className="row">
          {s.photo ? <img src={s.photo} alt="" style={{ width: 60, height: 60, borderRadius: '50%', objectFit: 'cover' }} /> : <Avatar name={s.name} size="lg" />}
          <div className="flex-1">
            <h1 className="display" style={{ fontSize: 22, fontWeight: 700 }}>{s.name}</h1>
            <div className="eyebrow">
              {s.role} · since {new Date(s.joinedAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
              {!s.active && ' · left'}
            </div>
          </div>
          <a href={telHref(s.mobile)} className="icon-btn" aria-label={`Call ${s.name}`}><Icon name="phone" /></a>
        </div>
        <dl className="dl" style={{ marginTop: 8 }}>
          <dt>Mobile</dt>
          <dd>{phone(s.mobile)}</dd>
          <dt>{s.salaryType === 'monthly' ? 'Monthly salary' : 'Daily wage'}</dt>
          <dd>{money(s.salary)}</dd>
          <dt>Weekly off</dt>
          <dd>{s.weeklyOff}</dd>
          <dt>Jobs this month</dt>
          <dd>{lines.length} · labour {money(lines.reduce((x, l) => x + l.amount, 0))}</dd>
        </dl>
      </section>

      <section aria-label="Attendance" className="section card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => shift(-1)}><Icon name="back" /></button>
          <div style={{ textAlign: 'center' }}>
            <h2 className="h2">{monthName(month)}</h2>
            <div className="eyebrow">{m.paidDays} / {m.workingDaysSoFar} days · tap a day to change</div>
          </div>
          <button type="button" className="icon-btn" aria-label="Next month" disabled={month >= monthKey()} onClick={() => shift(1)}><Icon name="chevronRight" /></button>
        </div>
        <div className="cal">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="cal__h">{d}</div>)}
          {Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}
          {days.map((d) => {
            const mark = attendance[d]?.[s.id]
            const off = isWeeklyOff(s, d)
            const future = d > today
            const cls = future ? 'up' : mark === 'p' ? (off ? 'ow' : 'p') : mark === 'h' ? 'h' : mark === 'a' ? 'a' : off ? 'off' : 'none'
            return (
              <button
                key={d}
                type="button"
                disabled={future}
                className={`cal__d cal__d--${cls}${d === today ? ' cal__d--today' : ''}`}
                aria-label={`${fmtDate(d + 'T12:00:00')}: ${mark ?? (off ? 'weekly off' : 'not marked')}`}
                onClick={() => markAttendance(d, s.id, NEXT[mark ?? 'none'])}
              >
                {Number(d.slice(8))}
              </button>
            )
          })}
        </div>
        <div className="wrap" style={{ marginTop: 12, fontSize: 12, color: 'var(--muted)', gap: 12 }}>
          <span className="row" style={{ gap: 4 }}><span className="legend-dot" style={{ background: 'var(--green)' }} />Present {m.present}</span>
          <span className="row" style={{ gap: 4 }}><span className="legend-dot" style={{ background: 'var(--amber-light)' }} />Half day {m.half}</span>
          <span className="row" style={{ gap: 4 }}><span className="legend-dot" style={{ background: 'var(--red)' }} />Absent {m.absent}</span>
          <span className="row" style={{ gap: 4 }}><span className="legend-dot" style={{ background: 'var(--blue)' }} />Off day worked {m.offWorked}</span>
        </div>
      </section>

      <section aria-label="Salary this month" className="section card">
        <div className="kv"><span className="muted">Earned for {m.paidDays} / {m.workingDays} days</span><span>{money(m.earned)}</span></div>
        {m.advances > 0 && <div className="kv"><span className="muted">Advance taken</span><span className="amt-out">− {money(m.advances)}</span></div>}
        {m.salaryPaid > 0 && <div className="kv"><span className="muted">Salary already paid</span><span className="amt-out">− {money(m.salaryPaid)}</span></div>}
        <div className="divider" />
        <div className="kv kv--strong"><span>To pay</span><span>{money(m.payable)}</span></div>
        <div className="grid-2" style={{ marginTop: 12 }}>
          <Link to={`/staff/${s.id}/pay?type=salary&month=${month}`} state={sheet} className="btn btn--primary btn--md">Pay salary</Link>
          <Link to={`/staff/${s.id}/pay?type=advance`} state={sheet} className="btn btn--outline btn--md">Give advance</Link>
        </div>
      </section>

      <section aria-label="Payment history" className="section">
        <h2 className="h2" style={{ marginBottom: 10 }}>Payments</h2>
        <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {myPays.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No payments yet.</p>}
          {myPays.map((p) => (
            <div key={p.id} className="line-row">
              <span className="flex-1">
                <span className="line-row__title">{KIND[p.kind]} · {monthName(p.month)}</span>
                <span className="line-row__sub">Paid {fmtDate(p.date)} · {p.channel === 'cash' ? 'Cash' : 'UPI / bank'}{p.note && p.note !== KIND[p.kind] ? ' · ' + p.note : ''}</span>
              </span>
              <strong>{money(p.amount)}</strong>
              <DeleteAction variant="icon" label={`Delete ${KIND[p.kind].toLowerCase()} of ${money(p.amount)}`} title={`Delete this ${KIND[p.kind].toLowerCase()}?`} onDelete={() => { deleteStaffPayment(p.id); toast('Payment deleted') }}>
                {money(p.amount)} paid on {fmtDate(p.date)} is removed from accounts, and this month's payable is worked out again.
              </DeleteAction>
            </div>
          ))}
        </div>
      </section>
      <section className="section danger-zone stack">
        <p className="eyebrow" style={{ margin: 0 }}>Has {s.name.split(' ')[0]} left? Turn off “Still working here” in Edit to keep their history instead.</p>
        <DeleteAction
          label="Delete employee"
          title={`Delete ${s.name}?`}
          onDelete={() => {
            navigate('/staff', { replace: true })
            afterNavigation(() => deleteStaff(s.id))
            toast(`${s.name} deleted`)
          }}
        >
          Their attendance and {myPays.length} salary / advance payment{myPays.length === 1 ? '' : 's'} are deleted (removed from accounts). Job cards keep the work, without their name.
        </DeleteAction>
      </section>
    </div>
  )
}
