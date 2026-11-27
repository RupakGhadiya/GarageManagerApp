import { Link } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { TopBar } from '@/components/layout'
import { Avatar, Empty, Icon, toast } from '@/components/ui'
import { isWeeklyOff, monthPay } from '@/domain/staff'
import type { AttendanceMark } from '@/domain/types'
import { dayKey, fmtLongDay, monthKey } from '@/lib/date'
import { money } from '@/lib/format'
import { useAppStore } from '@/store'

const MARKS: { v: AttendanceMark; label: string; color: string }[] = [
  { v: 'p', label: 'Present', color: 'var(--green)' },
  { v: 'h', label: 'Half day', color: 'var(--amber)' },
  { v: 'a', label: 'Absent', color: 'var(--red)' },
]

export function StaffScreen() {
  const staff = useAppStore((s) => s.staff)
  const attendance = useAppStore((s) => s.attendance)
  const payments = useAppStore((s) => s.staffPayments)
  const markAttendance = useAppStore((s) => s.markAttendance)
  const sheet = useSheetLinkState()
  const today = dayKey()
  const month = monthKey()
  const active = staff.filter((s) => s.active)
  const present = active.filter((s) => attendance[today]?.[s.id] === 'p' || attendance[today]?.[s.id] === 'h').length
  const pays = active.map((s) => ({ s, m: monthPay(s, attendance, payments, month) }))
  const salaryTotal = pays.reduce((x, p) => x + p.m.earned, 0)
  const toPay = pays.reduce((x, p) => x + p.m.payable, 0)

  return (
    <div className="screen">
      <TopBar
        back="/more"
        title="Staff"
        right={
          <Link to="/staff/new" state={sheet} className="icon-btn icon-btn--accent" aria-label="Add employee">
            <Icon name="plus" />
          </Link>
        }
      />
      <section className="section grid-2" style={{ marginTop: 16 }}>
        <div className="card">
          <div className="eyebrow">Present today</div>
          <div className="big-num" style={{ fontSize: 34, marginTop: 6 }}>
            {present} <span style={{ fontSize: 16, color: 'var(--muted)', letterSpacing: 0 }}>/ {active.length}</span>
          </div>
        </div>
        <div className="card">
          <div className="eyebrow">Salary · this month</div>
          <div className="display" style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>{money(salaryTotal)}</div>
          <div className="eyebrow" style={{ color: 'var(--accent-deep)', fontWeight: 600 }}>{money(toPay)} still to pay</div>
        </div>
      </section>

      <section aria-label="Today's attendance" className="section">
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h2 className="h2">Attendance · {fmtLongDay().replace(/ \d{4}$/, '')}</h2>
          <span className="eyebrow">Tap to mark</span>
        </div>
        <div className="stack">
          {active.length === 0 && <Empty title="No staff yet">Add your mechanics and helpers.</Empty>}
          {pays.map(({ s, m }) => {
            const mark = attendance[today]?.[s.id]
            const off = isWeeklyOff(s, today)
            return (
              <div key={s.id} className="card" style={{ padding: 14 }}>
                <div className="row">
                  <Avatar name={s.name} size="sm" />
                  <Link to={`/staff/${s.id}`} className="flex-1" style={{ color: 'var(--ink)' }}>
                    <span className="line-row__title">
                      {s.name} <span className="muted" style={{ fontWeight: 500 }}>· details</span>
                    </span>
                    <span className="line-row__sub">
                      {s.role} · {money(s.salary)}/{s.salaryType === 'monthly' ? 'month' : 'day'}
                      {off ? ' · weekly off today' : ''}
                    </span>
                  </Link>
                </div>
                <div className="grid-3" style={{ marginTop: 12 }}>
                  {MARKS.map((x) => {
                    const on = mark === x.v
                    return (
                      <button
                        key={x.v}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          markAttendance(today, s.id, on ? undefined : x.v)
                          if (!on) toast(`${s.name.split(' ')[0]} · ${x.label}`)
                        }}
                        style={{ height: 44, borderRadius: 12, fontSize: 13, fontWeight: 600, background: on ? x.color : 'var(--bg)', color: on ? '#fff' : 'var(--muted)', border: `1px solid ${on ? x.color : 'var(--line)'}` }}
                      >
                        {x.label}
                      </button>
                    )
                  })}
                </div>
                <div className="grid-3" style={{ marginTop: 12, fontSize: 12, color: 'var(--muted)' }}>
                  <span>
                    Days <strong style={{ display: 'block', color: 'var(--ink)', fontSize: 14 }}>{m.paidDays}/{m.workingDaysSoFar}</strong>
                  </span>
                  <span>
                    Advance <strong style={{ display: 'block', color: 'var(--ink)', fontSize: 14 }}>{money(m.advances)}</strong>
                  </span>
                  <span>
                    Payable <strong style={{ display: 'block', color: 'var(--ink)', fontSize: 14 }}>{money(m.payable)}</strong>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
