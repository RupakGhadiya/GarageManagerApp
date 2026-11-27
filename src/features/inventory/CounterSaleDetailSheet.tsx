import { useParams } from 'react-router-dom'
import { useCloseSheet } from '@/app/navigation'
import { DeleteAction, Sheet } from '@/components/layout'
import { toast } from '@/components/ui'
import { fmtDate, fmtTime } from '@/lib/date'
import { money } from '@/lib/format'
import { useAppStore } from '@/store'

/** /store/sales/:id — one counter sale, with delete. */
export function CounterSaleDetailSheet() {
  const { id } = useParams()
  const sale = useAppStore((s) => s.counterSales.find((x) => x.id === id))
  const deleteCounterSale = useAppStore((s) => s.deleteCounterSale)
  const close = useCloseSheet('/accounts/daybook')
  if (!sale) return null
  const sub = sale.items.reduce((s, i) => s + i.qty * i.rate, 0)

  return (
    <Sheet title={`Counter sale ${sale.number}`} sub={`${fmtDate(sale.date)} · ${fmtTime(sale.date)} · ${sale.mode.toUpperCase()}${sale.customerMobile ? ' · ' + sale.customerMobile : ''}`} fallback="/accounts/daybook">
      <div className="card" style={{ padding: 14 }}>
        {sale.items.map((i) => (
          <div key={i.partId} className="kv">
            <span>{i.name} × {i.qty}</span>
            <span>{money(i.qty * i.rate)}</span>
          </div>
        ))}
        {sale.gst && <div className="kv"><span className="muted">GST</span><span>{money(sale.total - sub)}</span></div>}
        <div className="divider" />
        <div className="kv kv--strong"><span>Total</span><span>{money(sale.total)}</span></div>
      </div>
      <DeleteAction
        label="Delete sale"
        title={`Delete ${sale.number}?`}
        onDelete={() => {
          deleteCounterSale(sale.id)
          toast(`${sale.number} deleted · items back in stock`)
          close()
        }}
      >
        {money(sale.total)} is removed from accounts and the items go back to stock.
      </DeleteAction>
    </Sheet>
  )
}
