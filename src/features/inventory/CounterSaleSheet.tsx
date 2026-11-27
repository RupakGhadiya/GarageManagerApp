import { useState } from 'react'
import { useCloseSheet } from '@/app/navigation'
import { Sheet, dismissTopSheet } from '@/components/layout'
import { Icon, OptionGrid, QtyStepper, Switch, TextField, toast } from '@/components/ui'
import type { CounterSale } from '@/domain/types'
import { escapeHtml, printHtml } from '@/lib/files'
import { fmtDate } from '@/lib/date'
import { money, money2 } from '@/lib/format'
import { openWhatsApp } from '@/lib/whatsapp'
import { useAppStore } from '@/store'
import { PartPicker } from './PartPicker'

type Mode = CounterSale['mode']

export function CounterSaleSheet() {
  const parts = useAppStore((s) => s.parts)
  const settings = useAppStore((s) => s.settings)
  const counterSale = useAppStore((s) => s.counterSale)
  const close = useCloseSheet('/store')
  const [mobile, setMobile] = useState('')
  const [lines, setLines] = useState<{ partId: string; qty: number }[]>([])
  const [gst, setGst] = useState(false)
  const [mode, setMode] = useState<Mode>('cash')
  const [picking, setPicking] = useState(false)

  const items = lines.map((l) => {
    const p = parts.find((x) => x.id === l.partId)!
    return { ...l, name: p.name, rate: p.sell, stock: p.qty }
  })
  const sub = items.reduce((s, i) => s + i.qty * i.rate, 0)
  const total = Math.round(gst ? sub * (1 + settings.defaultGstRate / 100) : sub)
  const over = items.find((i) => i.qty > i.stock)

  const save = (then: 'print' | 'whatsapp') => {
    const sold = items.filter((i) => i.qty > 0)
    if (!sold.length) return toast('Add at least one item', 'error')
    if (over) return toast(`Only ${over.stock} ${over.name} in stock`, 'error')
    if (then === 'whatsapp' && mobile.replace(/\D/g, '').length < 10) return toast('Enter the customer mobile to send on WhatsApp', 'error')
    const sale = counterSale({ customerMobile: mobile || undefined, items: sold.map(({ partId, name, qty, rate }) => ({ partId, name, qty, rate })), gst, mode })
    toast(`${sale.number} saved · ${money(sale.total)}`)
    if (then === 'whatsapp') {
      openWhatsApp(mobile, `Thank you for shopping at ${settings.garageName}.\n${sold.map((i) => `${i.name} × ${i.qty} = ${money(i.qty * i.rate)}`).join('\n')}\nTotal ${money(sale.total)} (${mode.toUpperCase()})`)
    } else {
      printHtml(
        sale.number,
        `<h1>${escapeHtml(settings.garageName)}</h1><p>${escapeHtml(settings.address)} · ${sale.number} · ${fmtDate(sale.date)}</p>
        <table><tr><th>Item</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Amount</th></tr>
        ${sold.map((i) => `<tr><td>${escapeHtml(i.name)}</td><td class="n">${i.qty}</td><td class="n">${money2(i.rate)}</td><td class="n">${money2(i.qty * i.rate)}</td></tr>`).join('')}
        ${gst ? `<tr><td colspan="3">GST ${settings.defaultGstRate}%</td><td class="n">${money2(sale.total - sub)}</td></tr>` : ''}
        <tr><th colspan="3">Total (${mode.toUpperCase()})</th><th class="n">${money2(sale.total)}</th></tr></table>`,
      )
    }
    close()
  }

  return (
    <Sheet title="Counter sale" fallback="/store">
      <TextField label="Customer mobile" hint="(blank = walk-in)" type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Optional" />
      <div className="card" style={{ paddingTop: 4, paddingBottom: 4 }}>
        {items.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No items yet.</p>}
        {items.map((it, idx) => (
          <div key={it.partId} className="line-row">
            <span className="flex-1">
              <span className="line-row__title">{it.name}</span>
              <span className="line-row__sub" style={{ color: it.qty > it.stock ? 'var(--red)' : undefined }}>
                {money(it.rate)} each · {it.stock} in stock
              </span>
            </span>
            <QtyStepper small value={it.qty} onChange={(v) => setLines((ls) => (v <= 0 ? ls.filter((_, i) => i !== idx) : ls.map((l, i) => (i === idx ? { ...l, qty: v } : l))))} />
            <strong style={{ minWidth: 56, textAlign: 'right' }}>{money(it.qty * it.rate)}</strong>
          </div>
        ))}
        <button type="button" className="link-btn" style={{ width: '100%', padding: '12px 0' }} onClick={() => setPicking(true)}>
          + Add item · search
        </button>
      </div>
      <div className="row-between">
        <span style={{ fontSize: 14, fontWeight: 600 }}>
          GST bill <span className="muted" style={{ fontWeight: 400 }}>· adds {settings.defaultGstRate}%</span>
        </span>
        <Switch label="GST bill" checked={gst} onChange={setGst} />
      </div>
      <div className="card--dark row-between" style={{ borderRadius: 16, padding: '14px 16px' }}>
        <span style={{ color: 'var(--dark-muted)' }}>Total</span>
        <span className="display" style={{ fontSize: 26, fontWeight: 700 }}>{money(total)}</span>
      </div>
      <OptionGrid cols={3} value={mode} onChange={setMode} options={[{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'card', label: 'Card' }]} />
      <div className="grid-2">
        <button type="button" className="btn btn--dark" onClick={() => save('print')}>
          <Icon name="printer" /> Save & print
        </button>
        <button type="button" className="btn btn--whatsapp" onClick={() => save('whatsapp')}>
          <Icon name="message" /> Save & WhatsApp
        </button>
      </div>
      {picking && (
        <PartPicker
          parts={parts}
          exclude={lines.map((l) => l.partId)}
          priceOf={(p) => p.sell}
          onClose={() => setPicking(false)}
          onPick={(p) => {
            setLines((ls) => [...ls, { partId: p.id, qty: 1 }])
            dismissTopSheet(() => setPicking(false))
          }}
        />
      )}
    </Sheet>
  )
}
