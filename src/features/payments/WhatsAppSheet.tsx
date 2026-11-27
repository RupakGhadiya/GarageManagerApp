import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { Icon, OptionGrid, Textarea, TextField, toast } from '@/components/ui'
import { MESSAGE_LABEL } from '@/domain/messages'
import type { MessageKind } from '@/domain/types'
import { fmtTime, nowISO } from '@/lib/date'
import { phone } from '@/lib/format'
import { openWhatsApp } from '@/lib/whatsapp'
import { useAppData } from '@/store'
import { buildMessage } from './messages'

/** /whatsapp?kind=invoice&job=… or ?customer=…&kind=due */
export function WhatsAppSheet() {
  const [params] = useSearchParams()
  const data = useAppData()
  const job = data.jobs.find((j) => j.id === params.get('job'))
  const customer = data.customers.find((c) => c.id === (job?.customerId ?? params.get('customer')))
  const fallback = job ? `/jobs/${job.id}` : customer ? `/customers/${customer.id}` : '/'
  const close = useCloseSheet(fallback)

  const kinds: MessageKind[] = job ? [...(job.invoice ? (['invoice'] as const) : []), 'estimate', 'jobOpened', 'ready', 'due'] : ['due', 'callback']
  const initial = (params.get('kind') as MessageKind) || kinds[0]!
  const [kind, setKind] = useState<MessageKind>(kinds.includes(initial) ? initial : kinds[0]!)
  const [to, setTo] = useState(customer?.mobile ?? '')
  const [text, setText] = useState(() => buildMessage(data, kind, { customer, job }))

  const pick = (k: MessageKind) => {
    setKind(k)
    setText(buildMessage(data, k, { customer, job }))
  }

  const send = () => {
    if (to.replace(/\D/g, '').length < 10) {
      toast('Enter a valid mobile no.', 'error')
      return
    }
    openWhatsApp(to, text)
    toast('Opening WhatsApp…')
    close()
  }

  const hasPdf = kind === 'invoice' || kind === 'estimate'

  return (
    <Sheet title="Send on WhatsApp" sub={customer ? `${customer.name} · ${phone(customer.mobile)}` : undefined} fallback={fallback} onSubmit={send}>
      <TextField label="To (mobile no.)" type="tel" value={to} onChange={(e) => setTo(e.target.value)} />
      <OptionGrid legend="Message type" cols={2} value={kind} onChange={pick} options={kinds.map((k) => ({ value: k, label: MESSAGE_LABEL[k] }))} />
      <div className="wa-screen">
        {hasPdf && job && (
          <div className="wa-pdf">
            <span className="ico ico--sm ico--red" style={{ fontSize: 11, fontWeight: 700 }}>PDF</span>
            <span className="flex-1" style={{ fontSize: 13 }}>
              <strong>{(kind === 'invoice' ? job.invoice?.number : job.estimateNumber)?.replace(/\//g, '-')}.pdf</strong>
              <span className="eyebrow" style={{ display: 'block' }}>Attach after “Save PDF” on the bill</span>
            </span>
          </div>
        )}
        <div className="wa-bubble" style={{ width: '100%' }}>
          <label htmlFor="wa-text" className="sr-only">Message</label>
          <Textarea id="wa-text" rows={6} value={text} onChange={(e) => setText(e.target.value)} style={{ background: 'transparent', border: 'none', padding: 0, minHeight: 120 }} />
          <div style={{ textAlign: 'right', fontSize: 11, color: '#5b6472' }}>{fmtTime(nowISO())}</div>
        </div>
      </div>
      <button type="submit" className="btn btn--whatsapp">
        <Icon name="message" /> Open WhatsApp & send
      </button>
      <Link to="/settings#templates" replace className="link-btn" style={{ textAlign: 'center' }}>
        Edit message templates
      </Link>
    </Sheet>
  )
}
