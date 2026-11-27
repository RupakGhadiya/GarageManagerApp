import { useState } from 'react'
import { Sheet } from '@/components/layout'
import { Field, Icon, Input, OptionGrid, toast } from '@/components/ui'
import { dayKey, fmtDate, fyLabel, fyStart, monthName } from '@/lib/date'
import { downloadText, escapeHtml, printHtml, toCSV } from '@/lib/files'
import { openWhatsApp } from '@/lib/whatsapp'
import { getAppData } from '@/store'
import { buildReport, REPORTS, reportToHtml, type Period, type ReportId } from './reports'

type P = 'this' | 'last' | 'fy' | 'custom'

const periodOf = (p: P, from: string, to: string): Period => {
  const now = new Date()
  if (p === 'this') {
    const f = new Date(now.getFullYear(), now.getMonth(), 1)
    return { from: f, to: new Date(now.getFullYear(), now.getMonth() + 1, 1), label: monthName(dayKey(f).slice(0, 7)) }
  }
  if (p === 'last') {
    const f = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    return { from: f, to: new Date(now.getFullYear(), now.getMonth(), 1), label: monthName(dayKey(f).slice(0, 7)) }
  }
  if (p === 'fy') {
    const f = fyStart()
    return { from: f, to: new Date(f.getFullYear() + 1, 3, 1), label: `FY ${fyLabel()}` }
  }
  const f = new Date(from + 'T00:00:00')
  const t = new Date(to + 'T00:00:00')
  t.setDate(t.getDate() + 1)
  return { from: f, to: t, label: `${fmtDate(f.toISOString())} – ${fmtDate(to + 'T12:00:00')}` }
}

export function ReportsSheet() {
  const [r, setR] = useState<ReportId>('pl')
  const [p, setP] = useState<P>('this')
  const [from, setFrom] = useState(dayKey(new Date(new Date().getFullYear(), new Date().getMonth(), 1)))
  const [to, setTo] = useState(dayKey())

  const build = () => buildReport(r, getAppData(), periodOf(p, from, to))
  const fileName = (ext: string) => `${build().title.replace(/[^\w]+/g, '-').toLowerCase()}.${ext}`

  return (
    <Sheet title="Reports" fallback="/accounts">
      <div role="radiogroup" aria-label="Report" className="card card--flush">
        {REPORTS.map(([id, name, sub]) => {
          const on = id === r
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={() => setR(id)} className="row" style={{ width: '100%', padding: '10px 14px', border: 'none', borderBottom: '1px solid var(--line-3)', textAlign: 'left', minHeight: 52, background: on ? 'var(--accent-soft)' : '#fff' }}>
              <span style={{ width: 20, height: 20, borderRadius: '50%', flex: 'none', border: on ? '6px solid var(--accent)' : '2px solid var(--line-4)' }} />
              <span className="flex-1">
                <span className="line-row__title">{name}</span>
                <span className="line-row__sub">{sub}</span>
              </span>
            </button>
          )
        })}
      </div>
      <OptionGrid legend="Period" cols={4} value={p} onChange={setP} options={[{ value: 'this', label: 'This month' }, { value: 'last', label: 'Last month' }, { value: 'fy', label: 'This FY' }, { value: 'custom', label: 'Custom' }]} />
      {p === 'custom' && (
        <div className="grid-2">
          <Field label="From">{(id) => <Input id={id} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
          <Field label="To">{(id) => <Input id={id} type="date" value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
        </div>
      )}
      <div className="grid-2">
        <button type="button" className="btn btn--dark btn--md" onClick={() => { const rep = build(); printHtml(rep.title, reportToHtml(rep, escapeHtml)) }}>
          <Icon name="download" size={18} /> Download PDF
        </button>
        <button
          type="button"
          className="btn btn--outline btn--md"
          onClick={() => {
            const rep = build()
            downloadText(fileName('csv'), toCSV([[rep.title], rep.columns, ...rep.rows]), 'text/csv')
            toast('Excel (CSV) file downloaded')
          }}
        >
          <Icon name="sheet" size={18} /> Download Excel
        </button>
      </div>
      <button
        type="button"
        className="btn btn--whatsapp btn--md"
        onClick={() => {
          const rep = build()
          const lines = rep.rows.slice(0, 25).map((row) => row.filter((v) => v !== '').join(' · '))
          openWhatsApp(undefined, `${rep.title}\n${rep.summary}\n\n${lines.join('\n')}`)
        }}
      >
        <Icon name="message" size={18} /> Send to my accountant on WhatsApp
      </button>
    </Sheet>
  )
}
