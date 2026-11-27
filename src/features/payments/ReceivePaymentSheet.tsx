import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { Avatar, Check, Empty, OptionGrid, SearchInput, TextField, toast } from '@/components/ui'
import { customerBalance, oldestUnpaidJob } from '@/domain/accounts'
import { jobPaid, jobTotal } from '@/domain/billing'
import type { PayMode } from '@/domain/types'
import { money, parseAmount } from '@/lib/format'
import { openWhatsApp } from '@/lib/whatsapp'
import { getAppData, useAppData, useAppStore } from '@/store'
import { buildMessage } from './messages'

const MODES: { value: PayMode; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'split', label: 'Split' },
]

/** /payments/receive?job=… | ?customer=… | (none → pick a customer) */
export function ReceivePaymentSheet() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const data = useAppData()
  const receivePayment = useAppStore((s) => s.receivePayment)
  const jobParam = data.jobs.find((j) => j.id === params.get('job'))
  const customer = data.customers.find((c) => c.id === (jobParam?.customerId ?? params.get('customer')))
  const close = useCloseSheet(customer ? `/customers/${customer.id}` : '/')

  if (!customer) return <CustomerPicker onPick={(id) => setParams({ customer: id }, { replace: true, state: location.state })} />
  return <PaymentForm key={customer.id + (jobParam?.id ?? '')} customerId={customer.id} jobId={jobParam?.id} onDone={close} receive={receivePayment} data={data} />
}

function PaymentForm({ customerId, jobId, onDone, receive, data }: { customerId: string; jobId?: string; onDone: () => void; receive: ReturnType<typeof useAppStore.getState>['receivePayment']; data: ReturnType<typeof useAppData> }) {
  const customer = data.customers.find((c) => c.id === customerId)!
  const bal = customerBalance(customerId, data.jobs, data.payments)
  const job = data.jobs.find((j) => j.id === jobId) ?? oldestUnpaidJob(customerId, data.jobs, data.payments)
  const isAdvance = !!job && !job.invoice
  const due = job && jobId ? Math.max(0, jobTotal(job) - jobPaid(job.id, data.payments)) : bal.balance
  const [amount, setAmount] = useState(due ? String(due) : '')
  const [mode, setMode] = useState<PayMode>('upi')
  const [cashPart, setCashPart] = useState('')
  const [ref, setRef] = useState('')
  const [sendReceipt, setSendReceipt] = useState(true)
  const amt = parseAmount(amount)
  const left = due - amt
  const quick = [due, 5000, 2000, 1000].filter((v, i) => v > 0 && (i === 0 || v < due)).slice(0, 3)

  const save = () => {
    if (amt <= 0) {
      toast('Enter the amount received', 'error')
      return
    }
    const cash = mode === 'split' ? Math.min(amt, parseAmount(cashPart)) : undefined
    const base = { customerId, mode, ref: ref || undefined }
    if (jobId || isAdvance || !job) {
      // Specific job (or nothing billed yet): one payment.
      receive({ ...base, jobId: job?.id, amount: amt, cashPart: cash, kind: isAdvance ? 'advance' : 'payment' })
    } else {
      // Customer-level: settle invoices oldest first.
      let leftAmt = amt
      let leftCash = cash ?? 0
      const unpaid = data.jobs
        .filter((j) => j.customerId === customerId && j.invoice)
        .sort((a, b) => a.invoice!.date.localeCompare(b.invoice!.date))
        .map((j) => ({ j, pending: jobTotal(j) - jobPaid(j.id, data.payments) }))
        .filter((x) => x.pending > 0)
      for (const u of unpaid) {
        if (leftAmt <= 0) break
        const a = Math.min(leftAmt, u.pending)
        const c = mode === 'split' ? Math.min(leftCash, a) : undefined
        receive({ ...base, jobId: u.j.id, amount: a, cashPart: c, kind: 'payment' })
        leftAmt -= a
        leftCash -= c ?? 0
      }
      if (leftAmt > 0) receive({ ...base, amount: leftAmt, cashPart: mode === 'split' ? Math.max(0, leftCash) : undefined, kind: 'payment' })
    }
    toast(`${money(amt)} received from ${customer.name}`)
    if (sendReceipt) {
      const fresh = getAppData()
      openWhatsApp(customer.mobile, buildMessage(fresh, 'receipt', { customer, amount: amt, mode: MODES.find((m) => m.value === mode)!.label }))
    }
    onDone()
  }

  return (
    <Sheet title={isAdvance ? 'Take advance' : 'Receive payment'} sub={`${customer.name}${job ? ' · ' + (job.invoice?.number ?? job.number) : ''}`} fallback={`/customers/${customerId}`} onSubmit={save}>
      <div className="card card--red row-between" style={{ padding: '12px 16px' }}>
        <span style={{ fontSize: 14, color: 'var(--red-deep)', fontWeight: 600 }}>{isAdvance ? 'Estimate balance' : 'Balance due'}</span>
        <strong className="display" style={{ fontSize: 22, color: 'var(--red)' }}>{money(due)}</strong>
      </div>
      <div className="field">
        <label htmlFor="rp-amt" className="field__label">Amount received *</label>
        <input id="rp-amt" className="input input--big" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="₹0" />
        {quick.length > 0 && (
          <div className="wrap" style={{ marginTop: 8 }}>
            {quick.map((v, i) => (
              <button key={v} type="button" className="chip" style={{ height: 36 }} onClick={() => setAmount(String(v))}>
                {i === 0 ? `Full ${money(v)}` : money(v)}
              </button>
            ))}
          </div>
        )}
      </div>
      <OptionGrid legend="Paid by" cols={4} value={mode} onChange={setMode} options={MODES} />
      {mode === 'split' && (
        <div className="grid-2">
          <TextField label="Cash part" inputMode="numeric" value={cashPart} onChange={(e) => setCashPart(e.target.value)} placeholder="₹0" />
          <TextField label="UPI part" value={money(Math.max(0, amt - parseAmount(cashPart)))} readOnly />
        </div>
      )}
      {(mode === 'upi' || mode === 'card') && <TextField label="UPI / transaction ref." hint="(optional)" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Last 4–6 digits" />}
      {amt > 0 && <div className={'note ' + (left > 0 ? 'note--red' : 'note--green')}>{left > 0 ? `${money(left)} will stay as due` : left < 0 ? `${money(-left)} extra will be kept as advance` : isAdvance ? 'Estimate fully paid' : 'Bill fully paid'}</div>}
      <button type="submit" className="btn btn--primary">Save payment</button>
      <Check checked={sendReceipt} onChange={setSendReceipt}>Send receipt on WhatsApp</Check>
    </Sheet>
  )
}

function CustomerPicker({ onPick }: { onPick: (id: string) => void }) {
  const data = useAppData()
  const [q, setQ] = useState('')
  const rows = data.customers
    .map((c) => ({ c, bal: customerBalance(c.id, data.jobs, data.payments).balance }))
    .filter(({ c }) => !q || (c.name + c.mobile).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.bal - a.bal)
  return (
    <Sheet title="Take payment" sub="Who is paying?" fallback="/">
      <SearchInput label="Search customers" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or mobile no." />
      <div className="stack">
        {rows.length === 0 && <Empty title="No customer found" />}
        {rows.map(({ c, bal }) => (
          <button key={c.id} type="button" className="list-card" onClick={() => onPick(c.id)}>
            <span className="flex-1 row">
              <Avatar name={c.name} size="sm" />
              <span>
                <span className="list-card__title">{c.name}</span>
                <span className="list-card__sub">{c.mobile}</span>
              </span>
            </span>
            {bal > 0 ? <strong style={{ color: 'var(--red)' }}>{money(bal)}</strong> : <span className="eyebrow">No due</span>}
          </button>
        ))}
      </div>
    </Sheet>
  )
}
