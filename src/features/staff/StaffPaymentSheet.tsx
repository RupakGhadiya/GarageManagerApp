import { useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { OptionGrid, Segmented, TextField, toast } from '@/components/ui'
import { monthPay } from '@/domain/staff'
import type { MoneyChannel, StaffPayment } from '@/domain/types'
import { monthKey, monthName } from '@/lib/date'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'
import { useStaffMember } from '@/store/selectors'

type Kind = StaffPayment['kind']

export function StaffPaymentSheet() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const s = useStaffMember(id)
  const attendance = useAppStore((st) => st.attendance)
  const payments = useAppStore((st) => st.staffPayments)
  const payStaff = useAppStore((st) => st.payStaff)
  const close = useCloseSheet(`/staff/${id}`)
  const month = params.get('month') ?? monthKey()
  const m = s ? monthPay(s, attendance, payments, month) : undefined
  const defaults = (k: Kind) => (k === 'salary' ? String(m?.payable ?? 0) : k === 'advance' ? '1000' : '2000')
  const [kind, setKind] = useState<Kind>((params.get('type') as Kind) || 'salary')
  const [amount, setAmount] = useState(() => defaults(kind))
  const [note, setNote] = useState('')
  const [channel, setChannel] = useState<MoneyChannel>('cash')
  if (!s || !m) return <Navigate to="/staff" replace />

  const pick = (k: Kind) => {
    setKind(k)
    setAmount(defaults(k))
  }
  const amt = parseAmount(amount)
  const label = kind === 'salary' ? 'Pay salary' : kind === 'advance' ? 'Give advance' : 'Pay bonus'

  const submit = () => {
    if (amt <= 0) return toast('Enter the amount', 'error')
    payStaff({ staffId: s.id, kind, amount: amt, channel, note: note.trim() || (kind === 'salary' ? `${monthName(month)} salary` : kind === 'advance' ? 'Advance' : 'Bonus'), month })
    toast(`${money(amt)} paid to ${s.name.split(' ')[0]}`)
    close()
  }

  return (
    <Sheet title={`Pay ${s.name}`} sub={`${s.role} · ${money(s.salary)} / ${s.salaryType === 'monthly' ? 'month' : 'day'}`} fallback={`/staff/${s.id}`} onSubmit={submit}>
      <Segmented small label="Payment type" value={kind} onChange={pick} options={[{ value: 'salary', label: 'Salary' }, { value: 'advance', label: 'Advance' }, { value: 'bonus', label: 'Bonus' }]} />
      {kind === 'salary' && (
        <div className="card" style={{ padding: 14 }}>
          <div className="kv"><span className="muted">Month</span><span>{monthName(month)}</span></div>
          <div className="kv"><span className="muted">Days worked</span><span>{m.paidDays} of {m.workingDays}</span></div>
          <div className="kv"><span className="muted">Earned</span><span>{money(m.earned)}</span></div>
          {m.advances > 0 && <div className="kv"><span className="muted">Less advance</span><span className="amt-out">− {money(m.advances)}</span></div>}
          {m.salaryPaid > 0 && <div className="kv"><span className="muted">Already paid</span><span className="amt-out">− {money(m.salaryPaid)}</span></div>}
          <div className="divider" />
          <div className="kv kv--strong"><span>Balance</span><span>{money(m.payable)}</span></div>
        </div>
      )}
      {kind === 'advance' && <div className="note note--warn">Already taken this month: {money(m.advances)}. This will be cut from the {monthName(month)} salary.</div>}
      <div className="field">
        <label htmlFor="sp-amt" className="field__label">Amount</label>
        <input id="sp-amt" className="input input--big" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <TextField label="Note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === 'advance' ? 'e.g. Family function' : 'Optional'} />
      <OptionGrid cols={2} value={channel} onChange={setChannel} options={[{ value: 'cash', label: 'Cash' }, { value: 'online', label: 'UPI / bank' }]} />
      <button type="submit" className="btn btn--primary">{label} · {money(amt)}</button>
    </Sheet>
  )
}
