import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { afterNavigation, useSheetLinkState } from '@/app/navigation'
import { DeleteAction, TopBar, NotFound } from '@/components/layout'
import { Avatar, Icon, Plate, Segmented, toast } from '@/components/ui'
import { customerBalance } from '@/domain/accounts'
import { customerImpact, describeImpact } from '@/domain/deletions'
import { jobChip, jobTotal } from '@/domain/billing'
import { addDays, fmtDate } from '@/lib/date'
import { money, num, phone } from '@/lib/format'
import { telHref } from '@/lib/whatsapp'
import { useAppData, useAppStore } from '@/store'
import { carTitle, staffName, useCustomer } from '@/store/selectors'

const MODE = { cash: 'Cash', upi: 'UPI', card: 'Card', split: 'Split' } as const

export function CustomerProfileScreen() {
  const { id } = useParams()
  const customer = useCustomer(id)
  const data = useAppData()
  const sheet = useSheetLinkState()
  const [tab, setTab] = useState<'svc' | 'pay'>('svc')
  const navigate = useNavigate()
  const { deleteCustomer, deletePayment } = useAppStore.getState()
  if (!customer) return <NotFound back="/customers" what="customer" />

  const cars = data.cars.filter((c) => c.customerId === customer.id)
  const jobs = data.jobs.filter((j) => j.customerId === customer.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const pays = data.payments.filter((p) => p.customerId === customer.id).sort((a, b) => b.date.localeCompare(a.date))
  const bal = customerBalance(customer.id, data.jobs, data.payments)
  const lastJob = jobs[0]
  const nextService = lastJob ? { km: lastJob.kmIn + 10000, date: addDays(new Date(lastJob.createdAt), 182).toISOString() } : undefined
  const since = new Date(customer.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

  return (
    <div className="screen">
      <TopBar
        back="/customers"
        title="Customer"
        right={
          <Link to={`/customers/${customer.id}/edit`} state={sheet} className="btn btn--outline btn--sm">
            Edit
          </Link>
        }
      />
      <section className="section card">
        <div className="row">
          <Avatar name={customer.name} size="lg" />
          <div className="flex-1">
            <h1 className="display" style={{ fontSize: 22, fontWeight: 700 }}>{customer.name}</h1>
            <div className="eyebrow">
              Customer since {since} · {jobs.length} visit{jobs.length === 1 ? '' : 's'}
            </div>
          </div>
        </div>
        <div className="stack" style={{ gap: 8, marginTop: 14, fontSize: 14 }}>
          <span className="row" style={{ gap: 10 }}>
            <Icon name="phone" size={16} className="muted" />
            {phone(customer.mobile)}
            {customer.altMobile && <span className="muted">· {phone(customer.altMobile)}</span>}
          </span>
          {(customer.address || customer.city) && (
            <span className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
              <Icon name="pin" size={16} className="muted" />
              {[customer.address, customer.city, customer.pin].filter(Boolean).join(', ')}
            </span>
          )}
        </div>
        <div className="grid-2" style={{ marginTop: 14 }}>
          <a href={telHref(customer.mobile)} className="btn btn--outline btn--md">
            <Icon name="phone" size={18} /> Call
          </a>
          <Link to={`/whatsapp?customer=${customer.id}&kind=${bal.balance > 0 ? 'due' : 'callback'}`} state={sheet} className="btn btn--whatsapp btn--md">
            <Icon name="message" size={18} /> WhatsApp
          </Link>
        </div>
      </section>

      <section className={'section section--tight card row-between ' + (bal.balance > 0 ? 'card--red' : 'card--green')}>
        <div>
          <div className="eyebrow" style={{ color: bal.balance > 0 ? 'var(--red-deep)' : 'var(--green-deep)' }}>
            {bal.balance > 0 ? 'Balance due' : bal.advanceHeld > 0 ? 'Advance held' : 'All paid'}
          </div>
          <div className="display" style={{ fontSize: 26, fontWeight: 700, color: bal.balance > 0 ? 'var(--red)' : 'var(--green)' }}>
            {money(bal.balance > 0 ? bal.balance : bal.advanceHeld)}
          </div>
          <div className="eyebrow">
            Total billed {money(bal.billed)} · Paid {money(bal.paid)}
          </div>
        </div>
        {bal.balance > 0 && (
          <Link to={`/payments/receive?customer=${customer.id}`} state={sheet} className="btn btn--dark btn--auto" style={{ height: 48 }}>
            Collect
          </Link>
        )}
      </section>

      <section className="section">
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h2 className="h2">Cars · {cars.length}</h2>
          <Link to={`/customers/${customer.id}/cars/new`} state={sheet} style={{ fontSize: 13, fontWeight: 600 }}>
            + Add car
          </Link>
        </div>
        <div className="stack">
          {cars.map((c) => (
            <Link key={c.id} to={`/cars/${c.id}`} className="list-card">
              <span className="ico ico--lg ico--blue">
                <Icon name="car" size={22} />
              </span>
              <span className="flex-1">
                <span className="list-card__title">{carTitle(c)}</span>
                <span className="list-card__sub">{[c.year, c.fuel, c.colour].filter(Boolean).join(' · ')}</span>
              </span>
              <span style={{ textAlign: 'right' }}>
                <Plate>{c.number}</Plate>
                <span className="row" style={{ gap: 4, fontSize: 12, color: 'var(--muted)', marginTop: 6, justifyContent: 'flex-end' }}>
                  <Icon name="gauge" size={13} />
                  {num(c.km)} km
                </span>
              </span>
            </Link>
          ))}
          {cars.length === 0 && (
            <Link to={`/customers/${customer.id}/cars/new`} state={sheet} className="dashed-btn">
              + Add the first car
            </Link>
          )}
        </div>
        {nextService && (
          <div className="note note--warn row" style={{ marginTop: 10, gap: 8 }}>
            <Icon name="calendar" size={16} />
            Next service due at {num(nextService.km)} km or {fmtDate(nextService.date)}
          </div>
        )}
      </section>

      <section className="section">
        <Segmented
          label="History"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'svc', label: 'Service history' },
            { value: 'pay', label: 'Payments' },
          ]}
        />
        <div className="card" style={{ marginTop: 12, paddingTop: 4, paddingBottom: 4 }}>
          {tab === 'svc' &&
            (jobs.length ? (
              jobs.map((j, i) => {
                const chip = jobChip(j)
                const car = data.cars.find((c) => c.id === j.carId)
                return (
                  <Link key={j.id} to={chip === 'done' ? `/jobs/${j.id}/record` : `/jobs/${j.id}`} state={chip === 'done' ? sheet : undefined} className="line-row" style={{ alignItems: 'flex-start' }}>
                    <span className={'timeline-dot' + (i === 0 ? ' timeline-dot--on' : '')} />
                    <span className="flex-1">
                      <span className="row-between">
                        <span className="line-row__title">
                          {j.number} · {j.labour[0]?.name ?? j.complaints[0] ?? 'Service'}
                        </span>
                        <span className="line-row__amt">{money(jobTotal(j))}</span>
                      </span>
                      <span className="line-row__sub">
                        {fmtDate(j.createdAt)} · {car?.model} · {num(j.kmIn)} km · {chip === 'done' ? staffName(data.staff, j.mechanicId) : 'In progress'}
                      </span>
                    </span>
                  </Link>
                )
              })
            ) : (
              <p className="muted" style={{ fontSize: 13, padding: '8px 0' }}>No visits yet.</p>
            ))}
          {tab === 'pay' &&
            (pays.length ? (
              pays.map((p, i) => {
                const j = data.jobs.find((x) => x.id === p.jobId)
                return (
                  <div key={p.id} className="line-row" style={{ alignItems: 'flex-start' }}>
                    <Link to={j ? `/jobs/${j.id}/bill` : `/customers/${customer.id}`} className="row flex-1" style={{ alignItems: 'flex-start', color: 'var(--ink)' }}>
                    <span className={'timeline-dot' + (i === 0 ? ' timeline-dot--on' : '')} />
                    <span className="flex-1">
                      <span className="row-between">
                        <span className="line-row__title">
                          {p.kind === 'advance' ? 'Advance' : 'Payment'} · {MODE[p.mode]}
                        </span>
                        <span className="line-row__amt amt-in">{money(p.amount)}</span>
                      </span>
                      <span className="line-row__sub">
                        {fmtDate(p.date)} · {j?.invoice?.number ?? j?.number ?? ''}
                        {p.ref ? ` · Ref ${p.ref}` : ''}
                      </span>
                    </span>
                    </Link>
                    <DeleteAction variant="icon" label={`Delete payment of ${money(p.amount)}`} title="Delete this payment?" onDelete={() => { deletePayment(p.id); toast('Payment deleted') }}>
                      {money(p.amount)} received on {fmtDate(p.date)} will be removed. The bill will show as unpaid by that amount, and the day book and accounts change too.
                    </DeleteAction>
                  </div>
                )
              })
            ) : (
              <p className="muted" style={{ fontSize: 13, padding: '8px 0' }}>No payments yet.</p>
            ))}
        </div>
      </section>
      <section className="section danger-zone">
        <DeleteAction
          label="Delete customer"
          title={`Delete ${customer.name}?`}
          onDelete={() => {
            navigate('/customers', { replace: true })
            afterNavigation(() => deleteCustomer(customer.id))
            toast(`${customer.name} deleted`)
          }}
        >
          {(() => {
            const what = describeImpact(customerImpact(data, customer.id), money)
            return what ? `This also deletes ${what}. Payments drop out of accounts; store parts on open job cards go back to stock.` : 'Nothing else is linked to this customer.'
          })()}
        </DeleteAction>
      </section>
    </div>
  )
}
