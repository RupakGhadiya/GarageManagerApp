import { useMemo, useState } from 'react'
import { useCloseSheet } from '@/app/navigation'
import { Sheet } from '@/components/layout'
import { Empty, Icon, Textarea, toast } from '@/components/ui'
import { isOldCustomer, lastVisit } from '@/domain/accounts'
import { fmtDayMonth } from '@/lib/date'
import { fillTemplate, openWhatsApp } from '@/lib/whatsapp'
import { useAppData } from '@/store'

/** Remind customers who haven't visited in 6 months. WhatsApp opens one chat at a time. */
export function CallbackSheet() {
  const data = useAppData()
  const close = useCloseSheet('/customers')
  const people = useMemo(
    () =>
      data.customers
        .filter((c) => isOldCustomer(c, data.jobs))
        .map((c) => ({ c, car: data.cars.find((x) => x.customerId === c.id), last: lastVisit(c.id, data.jobs)! }))
        .sort((a, b) => a.last.localeCompare(b.last)),
    [data],
  )
  const [sel, setSel] = useState<Record<string, boolean>>(() => Object.fromEntries(people.map((p) => [p.c.id, true])))
  const [msg, setMsg] = useState(() => fillTemplate(data.settings.templates.callback, { garage: data.settings.garageName }))
  const [queue, setQueue] = useState<string[] | null>(null)
  const [pos, setPos] = useState(0)

  const chosen = people.filter((p) => sel[p.c.id])
  const sendOne = (i: number, ids: string[]) => {
    const p = people.find((x) => x.c.id === ids[i])!
    openWhatsApp(p.c.mobile, fillTemplate(msg, { name: p.c.name.split(' ')[0], car: p.car?.model ?? 'car' }))
    if (i + 1 >= ids.length) {
      toast(`Reminders sent to ${ids.length} customer${ids.length > 1 ? 's' : ''}`)
      close()
    } else setPos(i + 1)
  }

  const next = queue ? people.find((x) => x.c.id === queue[pos]) : undefined

  return (
    <Sheet title="Call back old customers" sub="No visit in the last 6 months" fallback="/customers">
      {people.length === 0 ? (
        <Empty title="Everyone visited recently">No customer is 6+ months overdue.</Empty>
      ) : (
        <>
          <div className="card card--flush">
            {people.map((p) => {
              const on = !!sel[p.c.id]
              return (
                <button
                  key={p.c.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  disabled={!!queue}
                  onClick={() => setSel((s) => ({ ...s, [p.c.id]: !on }))}
                  className="row"
                  style={{ width: '100%', padding: '12px 14px', border: 'none', borderBottom: '1px solid var(--line-3)', background: '#fff', textAlign: 'left', minHeight: 56 }}
                >
                  <span style={{ width: 24, height: 24, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', background: on ? 'var(--green)' : '#fff', border: `2px solid ${on ? 'var(--green)' : 'var(--line-4)'}`, color: '#fff' }}>
                    {on && <Icon name="check" size={14} stroke={3} />}
                  </span>
                  <span className="flex-1">
                    <span className="line-row__title">{p.c.name}</span>
                    <span className="line-row__sub">
                      {p.car?.model ?? 'No car'} · last visit {fmtDayMonth(p.last)}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          <div className="field">
            <label htmlFor="cb-msg" className="field__label">WhatsApp message</label>
            <Textarea id="cb-msg" rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} disabled={!!queue} />
            <span className="eyebrow" style={{ marginTop: 6 }}>{'{name}'} and {'{car}'} are filled in for each customer.</span>
          </div>
          {queue && next ? (
            <button type="button" className="btn btn--whatsapp" onClick={() => sendOne(pos, queue)}>
              <Icon name="message" /> Send to {next.c.name} ({pos + 1} of {queue.length})
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--whatsapp"
              disabled={!chosen.length}
              onClick={() => {
                const ids = chosen.map((p) => p.c.id)
                setQueue(ids)
                sendOne(0, ids)
              }}
            >
              <Icon name="message" /> Send to {chosen.length} customer{chosen.length === 1 ? '' : 's'}
            </button>
          )}
          {queue && <p className="eyebrow" style={{ textAlign: 'center' }}>WhatsApp opens one chat at a time. Come back here for the next one.</p>}
        </>
      )}
    </Sheet>
  )
}
