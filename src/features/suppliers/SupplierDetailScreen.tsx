import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { afterNavigation, useSheetLinkState } from '@/app/navigation'
import { DeleteAction, TopBar, NotFound } from '@/components/layout'
import { Badge, Icon, Segmented, toast } from '@/components/ui'
import { purchasePaid, supplierBalance } from '@/domain/accounts'
import { diffDays, fmtDate, fmtDayMonth, fyStart } from '@/lib/date'
import { money, phone } from '@/lib/format'
import { telHref } from '@/lib/whatsapp'
import { useAppStore } from '@/store'
import { useSupplier } from '@/store/selectors'

const MODE = { cash: 'Cash', upi: 'UPI', bank: 'Bank transfer', cheque: 'Cheque' } as const

export function SupplierDetailScreen() {
  const { id } = useParams()
  const supplier = useSupplier(id)
  const purchases = useAppStore((s) => s.purchases)
  const payments = useAppStore((s) => s.supplierPayments)
  const parts = useAppStore((s) => s.parts)
  const sheet = useSheetLinkState()
  const [tab, setTab] = useState<'b' | 'p'>('b')
  const navigate = useNavigate()
  const { deleteSupplier, deletePurchase, deleteSupplierPayment } = useAppStore.getState()
  if (!supplier) return <NotFound back="/more" what="supplier" />

  const bal = supplierBalance(supplier, purchases, payments, fyStart())
  const bills = purchases.filter((p) => p.supplierId === supplier.id).sort((a, b) => b.date.localeCompare(a.date))
  const pays = payments.filter((p) => p.supplierId === supplier.id).sort((a, b) => b.date.localeCompare(a.date))
  const dueIn = bal.nextDue ? diffDays(bal.nextDue) : undefined

  return (
    <div className="screen">
      <TopBar back="/more" title="Supplier" right={<Link to={`/suppliers/${supplier.id}/edit`} state={sheet} className="btn btn--outline btn--sm">Edit</Link>} />
      <section className="section card">
        <div className="row">
          <span className="ico ico--lg ico--orange"><Icon name="truck" size={22} /></span>
          <div>
            <h1 className="display" style={{ fontSize: 22, fontWeight: 700 }}>{supplier.name}</h1>
            <div className="eyebrow">{supplier.kinds.join(', ') || 'Supplier'} · since {new Date(supplier.createdAt).getFullYear()}</div>
          </div>
        </div>
        <dl className="dl" style={{ marginTop: 8 }}>
          <dt>Contact</dt>
          <dd>{[supplier.person, phone(supplier.mobile)].filter(Boolean).join(' · ')}</dd>
          <dt>GSTIN</dt>
          <dd>{supplier.gstin || '—'}</dd>
          <dt>Address</dt>
          <dd>{supplier.address || '—'}</dd>
          <dt>Credit period</dt>
          <dd>{supplier.creditDays} days</dd>
        </dl>
        <div className="grid-2" style={{ marginTop: 12 }}>
          <a href={telHref(supplier.mobile)} className="btn btn--outline btn--md"><Icon name="phone" size={18} /> Call</a>
          <Link to="/store/reorder" state={sheet} className="btn btn--whatsapp btn--md"><Icon name="message" size={18} /> Order</Link>
        </div>
      </section>

      <section className={'section section--tight card row-between ' + (bal.owed > 0 ? 'card--warn' : 'card--green')}>
        <div>
          <div className="eyebrow">You owe</div>
          <div className="display" style={{ fontSize: 26, fontWeight: 700 }}>{money(bal.owed)}</div>
          {bal.nextDue && dueIn !== undefined && (
            <div style={{ fontSize: 12, fontWeight: 600, color: dueIn < 0 ? 'var(--red)' : 'var(--accent-deep)' }}>
              {dueIn < 0 ? `Overdue since ${fmtDayMonth(bal.nextDue)}` : `Due ${fmtDayMonth(bal.nextDue)} · in ${dueIn} days`}
            </div>
          )}
        </div>
        {bal.owed > 0 && <Link to={`/suppliers/${supplier.id}/pay`} state={sheet} className="btn btn--dark btn--auto" style={{ height: 48 }}>Pay</Link>}
      </section>

      <section className="section section--tight grid-2">
        <div className="card" style={{ padding: 14 }}>
          <div className="eyebrow">Bought this year</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{money(bal.boughtThisYear)}</div>
        </div>
        <div className="card" style={{ padding: 14 }}>
          <div className="eyebrow">Paid this year</div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>{money(bal.paidThisYear)}</div>
        </div>
      </section>

      <section className="section">
        <Segmented label="History" value={tab} onChange={setTab} options={[{ value: 'b', label: 'Purchase bills' }, { value: 'p', label: 'Payments made' }]} />
        <div className="card" style={{ marginTop: 12, paddingTop: 4, paddingBottom: 4 }}>
          {tab === 'b' &&
            (bills.length ? bills.map((b) => {
              const paid = purchasePaid(b.id, payments)
              const pending = b.total - paid
              const names = b.items.map((i) => parts.find((p) => p.id === i.partId)?.name.split(' (')[0]).filter(Boolean)
              return (
                <div key={b.id} className="line-row" style={{ alignItems: 'flex-start' }}>
                  <span className="flex-1">
                    <span className="line-row__title">{b.billNo} · {b.items.length} item{b.items.length > 1 ? 's' : ''}</span>
                    <span className="line-row__sub">{fmtDate(b.date)}{pending > 0 ? ` · ${money(pending)} pending` : ''}</span>
                    <span className="line-row__sub">{names.join(', ')}</span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <strong style={{ fontSize: 14 }}>{money(b.total)}</strong>
                    <span style={{ display: 'block', marginTop: 3 }}>
                      {pending <= 0 ? <Badge tone="ready">Paid</Badge> : paid > 0 ? <Badge tone="wait">Part paid</Badge> : <Badge tone="red">Unpaid</Badge>}
                    </span>
                  </span>
                  <DeleteAction variant="icon" label={`Delete bill ${b.billNo}`} title={`Delete bill ${b.billNo}?`} onDelete={() => { deletePurchase(b.id); toast(`Bill ${b.billNo} deleted`) }}>
                    The {b.items.length} item{b.items.length > 1 ? 's' : ''} on this bill come off your stock{paid > 0 ? `, and ${money(paid)} paid against it is removed from accounts` : ''}.
                  </DeleteAction>
                </div>
              )
            }) : <p className="muted" style={{ fontSize: 13 }}>No purchases yet.</p>)}
          {tab === 'p' &&
            (pays.length ? pays.map((p) => (
              <div key={p.id} className="line-row">
                <span className="flex-1">
                  <span className="line-row__title">{MODE[p.mode]}{p.ref ? ` · ref ${p.ref}` : ''}</span>
                  <span className="line-row__sub">
                    {fmtDate(p.date)} · {p.allocations.map((a) => purchases.find((x) => x.id === a.purchaseId)?.billNo).filter(Boolean).join(', ') || 'Old balance'}
                  </span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: 14 }}>{money(p.amount)}</strong>
                  <span style={{ display: 'block', marginTop: 3 }}>{p.mode === 'cash' ? <Badge tone="wait">Cash</Badge> : <Badge tone="online">Online</Badge>}</span>
                </span>
                <DeleteAction variant="icon" label={`Delete payment of ${money(p.amount)}`} title="Delete this payment?" onDelete={() => { deleteSupplierPayment(p.id); toast('Payment deleted') }}>
                  {money(p.amount)} paid on {fmtDate(p.date)} is removed. You will owe {supplier.name} that much again.
                </DeleteAction>
              </div>
            )) : <p className="muted" style={{ fontSize: 13 }}>No payments yet.</p>)}
        </div>
      </section>
      <section className="section danger-zone">
        <DeleteAction
          label="Delete supplier"
          title={`Delete ${supplier.name}?`}
          onDelete={() => {
            navigate('/more', { replace: true })
            afterNavigation(() => deleteSupplier(supplier.id))
            toast(`${supplier.name} deleted`)
          }}
        >
          This also deletes {bills.length} purchase bill{bills.length === 1 ? '' : 's'} and {pays.length} payment{pays.length === 1 ? '' : 's'} (removed from accounts). Parts already in stock stay in the store.
        </DeleteAction>
      </section>
    </div>
  )
}
