import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { TopBar, NotFound } from '@/components/layout'
import { Icon, Segmented, Switch, toast } from '@/components/ui'
import { billBreakup, jobAdvance, jobPaid } from '@/domain/billing'
import type { Job } from '@/domain/types'
import { fmtDate, fyLabel } from '@/lib/date'
import { money, money2, num, phone } from '@/lib/format'
import { useAppStore } from '@/store'
import { carTitle, useCar, useCustomer, useJob, useSettings } from '@/store/selectors'

type Doc = 'est' | 'inv'

export function BillScreen() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const job = useJob(id)
  const car = useCar(job?.carId)
  const settings = useSettings()
  const payments = useAppStore((s) => s.payments)
  const { updateJob, finaliseInvoice, setStage } = useAppStore.getState()
  const sheet = useSheetLinkState()
  const [doc, setDoc] = useState<Doc>(params.get('doc') === 'est' ? 'est' : job?.invoice ? 'inv' : 'est')

  if (!job) return <NotFound back="/jobs" what="bill" />
  const isInv = doc === 'inv'
  const b = billBreakup(job)
  const paid = jobPaid(job.id, payments)
  const advance = jobAdvance(job.id, payments)
  const balance = Math.max(0, b.total - paid)
  const nextInvNo = `${settings.invoicePrefix}/${fyLabel()}/${String(settings.nextInvoiceNo).padStart(4, '0')}`
  const docNo = isInv ? (job.invoice?.number ?? nextInvNo) : job.estimateNumber
  const docTitle = isInv ? (job.gst ? 'TAX INVOICE' : 'BILL') : 'ESTIMATE'
  const empty = job.labour.length === 0 && job.parts.length === 0

  const makeInvoice = () => {
    if (empty) {
      toast('Add work or parts before billing', 'error')
      return
    }
    const n = finaliseInvoice(job.id)
    if (job.stage !== 'delivered') setStage(job.id, 'ready')
    toast(`Invoice ${n} saved`)
  }

  const kind = isInv ? 'invoice' : 'estimate'

  return (
    <div className="screen screen--cta">
      <TopBar back={`/jobs/${job.id}`} title="Bill & estimate" right={<Link to={`/jobs/${job.id}`} className="btn btn--outline btn--sm">Job card</Link>} />

      <div className="section" style={{ marginTop: 16 }}>
        <Segmented label="Document type" value={doc} onChange={setDoc} options={[{ value: 'est', label: 'Estimate' }, { value: 'inv', label: 'Invoice' }]} />
      </div>

      <div className="section section--tight card row-between" style={{ padding: '12px 16px' }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>GST bill</div>
          <div className="eyebrow">{job.gst ? `CGST ${job.gstRate / 2}% + SGST ${job.gstRate / 2}% added` : 'Plain bill, no tax'}</div>
        </div>
        <Switch label="GST bill" checked={job.gst} onChange={(v) => updateJob(job.id, { gst: v })} />
      </div>

      <div className="section section--tight">
        <BillPaper job={job} doc={doc} docNo={docNo} docTitle={docTitle} paid={paid} advance={advance} />
        {isInv && !job.invoice && <p className="eyebrow" style={{ marginTop: 8, textAlign: 'center' }}>Preview · number {nextInvNo} is given when you save.</p>}
      </div>

      {isInv && job.invoice && (
        <section aria-label="Payment" className="section card">
          <div className="row-between">
            <div>
              <div className="eyebrow">Paid {money(paid)} of {money(b.total)}</div>
              <div className="display" style={{ fontSize: 22, fontWeight: 700, color: balance ? 'var(--red)' : 'var(--green)' }}>{balance ? `${money(balance)} due` : 'Fully paid'}</div>
            </div>
            {balance > 0 && (
              <Link to={`/payments/receive?job=${job.id}`} state={sheet} className="btn btn--dark btn--auto" style={{ height: 48 }}>
                Take payment
              </Link>
            )}
          </div>
          {job.stage !== 'delivered' && (
            <button
              type="button"
              className="btn btn--success btn--md"
              style={{ marginTop: 12 }}
              onClick={() => {
                setStage(job.id, 'delivered')
                toast(`${car?.model ?? 'Car'} delivered`)
              }}
            >
              <Icon name="check" /> Mark car as delivered
            </button>
          )}
        </section>
      )}

      <section aria-label="Share" className="section stack">
        <Link to={`/whatsapp?kind=${kind}&job=${job.id}`} state={sheet} className="btn btn--whatsapp">
          <Icon name="message" /> Send {isInv ? 'bill' : 'estimate'} on WhatsApp
        </Link>
        <div className="grid-2">
          <button type="button" className="btn btn--outline btn--md" onClick={() => window.print()}>
            <Icon name="download" /> Save PDF
          </button>
          <button type="button" className="btn btn--outline btn--md" onClick={() => window.print()}>
            <Icon name="printer" /> Print
          </button>
        </div>
        <p className="eyebrow" style={{ textAlign: 'center' }}>“Save PDF” opens print — choose “Save as PDF”.</p>
      </section>

      {isInv && !job.invoice && (
        <div className="cta-bar">
          <button type="button" className="btn btn--primary" onClick={makeInvoice}>
            Save as invoice · {money(b.total)}
          </button>
        </div>
      )}
      {!isInv && (
        <div className="cta-bar">
          <button type="button" className="btn btn--dark" onClick={() => setDoc('inv')}>
            {job.invoice ? 'View invoice' : 'Convert to invoice'}
          </button>
        </div>
      )}
    </div>
  )
}

/** The printable bill. */
export function BillPaper({ job, doc, docNo, docTitle, paid, advance }: { job: Job; doc: Doc; docNo: string; docTitle: string; paid: number; advance: number }) {
  const settings = useSettings()
  const car = useCar(job.carId)
  const customer = useCustomer(job.customerId)
  const b = billBreakup(job)
  const isInv = doc === 'inv'
  const date = isInv && job.invoice ? job.invoice.date : job.createdAt
  const toPay = isInv ? Math.max(0, b.total - paid) : b.total
  return (
    <article aria-label="Bill preview" className="bill print-area">
      <div className="bill__head">
        <div>
          <div className="bill__garage">{settings.garageName || '[Garage name]'}</div>
          <div className="bill__meta">
            {settings.address || '[Address line]'} · {settings.phone ? phone(settings.phone) : '[Phone]'}
          </div>
          {job.gst && <div className="bill__meta">GSTIN {settings.gstin || '[YOUR GSTIN]'}</div>}
        </div>
        <div className="bill__doc">
          <div className="bill__doctitle">{docTitle}</div>
          <div className="bill__meta">{docNo}</div>
          <div className="bill__meta">{fmtDate(date)}</div>
        </div>
      </div>
      <div className="bill__parties">
        <div>
          <div className="label-up">Bill to</div>
          <div style={{ fontWeight: 600, marginTop: 4 }}>{customer?.name}</div>
          <div className="bill__meta">{phone(customer?.mobile ?? '')}</div>
          {customer?.gstin && <div className="bill__meta">GSTIN {customer.gstin}</div>}
        </div>
        <div>
          <div className="label-up">Vehicle</div>
          <div style={{ fontWeight: 600, marginTop: 4 }}>{car?.number}</div>
          <div className="bill__meta">
            {carTitle(car)} · {num(job.kmIn)} km
          </div>
        </div>
      </div>
      <div className="bill__line label-up" style={{ paddingTop: 10 }}>
        <span>Item</span>
        <span>Amount</span>
      </div>
      {job.labour.length > 0 && <div className="bill__section">Labour</div>}
      {job.labour.map((l) => (
        <div key={l.id} className="bill__line">
          <span>{l.name}</span>
          <span>{money2(l.amount)}</span>
        </div>
      ))}
      {job.parts.length > 0 && <div className="bill__section">Spare parts</div>}
      {job.parts.map((p) => (
        <div key={p.id} className="bill__line">
          <span>
            {p.name} · {p.qty}
            {p.unit === 'Piece' || p.unit === 'Set' ? '' : ' ' + p.unit}
          </span>
          <span>{money2(p.qty * p.rate)}</span>
        </div>
      ))}
      {job.labour.length === 0 && job.parts.length === 0 && <div className="bill__line muted">No items yet</div>}
      <div className="bill__line" style={{ borderTop: '1px solid var(--line-3)', marginTop: 8, paddingTop: 8, fontWeight: 600 }}>
        <span>Subtotal</span>
        <span>{money2(b.subtotal)}</span>
      </div>
      {job.gst && (
        <>
          <div className="bill__line">
            <span>CGST {job.gstRate / 2}%</span>
            <span>{money2(b.cgst)}</span>
          </div>
          <div className="bill__line">
            <span>SGST {job.gstRate / 2}%</span>
            <span>{money2(b.sgst)}</span>
          </div>
        </>
      )}
      {isInv && paid > 0 && (
        <div className="bill__line" style={{ color: 'var(--green)' }}>
          <span>{advance === paid ? 'Advance paid' : 'Paid'}</span>
          <span>− {money2(paid)}</span>
        </div>
      )}
      <div className="bill__total">
        <span>{isInv ? 'Balance to pay' : 'Estimated total'}</span>
        <span className="display" style={{ fontSize: 22 }}>{money(toPay)}</span>
      </div>
      {isInv && settings.showUpiQr && settings.upiId && toPay > 0 && <div className="bill__foot">Pay by UPI: {settings.upiId}</div>}
      <div className="bill__foot">{isInv ? settings.terms : 'Estimate valid for 7 days. Final bill may change after inspection.'}</div>
      {settings.showSignature && <div className="bill__foot" style={{ marginTop: 28, textAlign: 'right' }}>Authorised signature ____________</div>}
    </article>
  )
}
