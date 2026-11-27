import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sheet } from '@/components/layout'
import { Empty, Icon, QtyStepper, toast } from '@/components/ui'
import { isLow, suggestedReorder } from '@/domain/stock'
import { money } from '@/lib/format'
import { fillTemplate, openWhatsApp } from '@/lib/whatsapp'
import { useAppStore } from '@/store'

/** Low stock grouped by supplier, with one WhatsApp order per supplier. */
export function ReorderSheet() {
  const parts = useAppStore((s) => s.parts)
  const suppliers = useAppStore((s) => s.suppliers)
  const settings = useAppStore((s) => s.settings)
  const low = parts.filter(isLow)
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(low.map((p) => [p.id, suggestedReorder(p)])))

  const groups = [...new Set(low.map((p) => p.supplierId ?? ''))].map((sid) => ({
    supplier: suppliers.find((s) => s.id === sid),
    items: low.filter((p) => (p.supplierId ?? '') === sid),
  }))

  const send = (g: (typeof groups)[number]) => {
    const lines = g.items.filter((p) => qty[p.id]! > 0)
    if (!lines.length) return toast('Set a quantity first', 'error')
    const text = fillTemplate(settings.templates.reorder, {
      name: g.supplier?.person?.split(' ')[0] ?? g.supplier?.name ?? '',
      garage: settings.garageName,
      items: lines.map((p) => `• ${p.name} (${p.code}) × ${qty[p.id]}`).join('\n'),
    })
    openWhatsApp(g.supplier?.mobile, text)
  }

  return (
    <Sheet title="Reorder low stock" sub="Suggested qty fills back to 2× minimum" fallback="/store">
      {groups.length === 0 && <Empty title="Nothing to reorder">All parts are above their minimum stock.</Empty>}
      {groups.map((g) => {
        const total = g.items.reduce((s, p) => s + p.buy * (qty[p.id] ?? 0), 0)
        const itemsParam = g.items.filter((p) => qty[p.id]! > 0).map((p) => `${p.id}:${qty[p.id]}`).join(',')
        return (
          <div key={g.supplier?.id ?? 'none'} className="card stack">
            <div className="row-between">
              <strong className="display" style={{ fontSize: 16 }}>{g.supplier?.name ?? 'No supplier set'}</strong>
              <span className="eyebrow">≈ {money(total)}</span>
            </div>
            {g.items.map((p) => (
              <div key={p.id} className="row-between" style={{ borderTop: '1px solid var(--line-3)', paddingTop: 10 }}>
                <span className="flex-1">
                  <span className="line-row__title">{p.name}</span>
                  <span className="line-row__sub" style={{ color: 'var(--red)' }}>
                    {p.qty} left · min {p.min}
                  </span>
                </span>
                <QtyStepper small value={qty[p.id] ?? 0} onChange={(v) => setQty((q) => ({ ...q, [p.id]: v }))} />
              </div>
            ))}
            <div className="grid-2">
              <button type="button" className="btn btn--whatsapp btn--md" disabled={!g.supplier} onClick={() => send(g)}>
                <Icon name="message" size={18} /> Send order
              </button>
              <Link to={`/store/stock-in?supplier=${g.supplier?.id ?? ''}&items=${itemsParam}`} replace className="btn btn--outline btn--md">
                Parts arrived
              </Link>
            </div>
          </div>
        )
      })}
    </Sheet>
  )
}
