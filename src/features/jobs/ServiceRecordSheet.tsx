import { Link, Navigate, useParams } from 'react-router-dom'
import { useSheetLinkState } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { billBreakup, jobPaid } from '@/domain/billing'
import { fmtDate } from '@/lib/date'
import { money, num } from '@/lib/format'
import { useAppStore } from '@/store'
import { staffName, useJob } from '@/store/selectors'

/** Read-only record of a past job, opened from car / customer history. */
export function ServiceRecordSheet() {
  const { id } = useParams()
  const job = useJob(id)
  const staff = useAppStore((s) => s.staff)
  const payments = useAppStore((s) => s.payments)
  const sheet = useSheetLinkState()
  if (!job) return <Navigate to="/customers" replace />
  const b = billBreakup(job)
  const paid = jobPaid(job.id, payments)
  const modes = [...new Set(payments.filter((p) => p.jobId === job.id).map((p) => p.mode.toUpperCase()))].join(' + ')
  const title = job.labour[0]?.name ?? job.complaints[0] ?? 'Service'

  return (
    <Sheet title={title} sub={[job.number, job.invoice?.number].filter(Boolean).join(' · ')} fallback={`/cars/${job.carId}`}>
      <div className="grid-3">
        {(
          [
            ['Date', fmtDate(job.createdAt)],
            ['KM', num(job.kmIn)],
            ['Mechanic', staffName(staff, job.mechanicId)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 10 }}>
            <div className="eyebrow">{k}</div>
            <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{v}</div>
          </div>
        ))}
      </div>
      <div>
        <div className="label-up">Complaint</div>
        <div style={{ fontSize: 14, marginTop: 4 }}>{job.notes || job.complaints.join(', ')}</div>
      </div>
      <div className="card" style={{ padding: 14 }}>
        {job.labour.length > 0 && <div className="label-up">Labour</div>}
        {job.labour.map((l) => (
          <div key={l.id} className="kv"><span>{l.name}</span><span>{money(l.amount)}</span></div>
        ))}
        {job.parts.length > 0 && <div className="label-up" style={{ marginTop: 8 }}>Spare parts</div>}
        {job.parts.map((p) => (
          <div key={p.id} className="kv"><span>{p.name} · {p.qty}</span><span>{money(p.qty * p.rate)}</span></div>
        ))}
        <div className="divider" />
        <div className="kv kv--strong"><span>Total {job.gst ? '(incl. GST)' : '(no GST)'}</span><span>{money(b.total)}</span></div>
      </div>
      <div className={'note ' + (paid >= b.total ? 'note--green' : 'note--red')}>
        {paid >= b.total ? `Fully paid${modes ? ' · ' + modes : ''}` : `${money(b.total - paid)} still due`}
      </div>
      <div className="grid-2">
        <Link to={`/jobs/${job.id}/bill`} className="btn btn--outline btn--md">View bill</Link>
        <Link to={`/whatsapp?kind=invoice&job=${job.id}`} state={sheet} className="btn btn--outline btn--md">Share on WhatsApp</Link>
      </div>
      <Link to={`/jobs/new?repeat=${job.id}`} className="btn btn--dark">Repeat this job as a new job card</Link>
    </Sheet>
  )
}
