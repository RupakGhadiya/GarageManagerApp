import { dayKey, diffDays, fmtDayMonth } from '@/lib/date'
import { money } from '@/lib/format'
import { customersWithDue, isOldCustomer, supplierBalance } from './accounts'
import { isLow } from './stock'
import type { AppData } from './types'
import { fyStart } from '@/lib/date'

export type AlertKind = 'warn' | 'due' | 'ok' | 'car' | 'cloud'

export interface Alert {
  id: string
  kind: AlertKind
  title: string
  sub: string
  to: string
  group: 'Today' | 'This week'
}

/** Alerts are derived from data every time — nothing to keep in sync. */
export const buildAlerts = (data: AppData, lastBackupAt?: string): Alert[] => {
  const out: Alert[] = []
  const today = dayKey()
  const s = data.settings

  const low = data.parts.filter(isLow)
  if (s.reminders.lowStock && low.length)
    out.push({
      id: `low-${today}-${low.length}`,
      kind: 'warn',
      title: `${low.length} part${low.length > 1 ? 's' : ''} below minimum stock`,
      sub: low.map((p) => p.name).slice(0, 4).join(', '),
      to: '/store/reorder',
      group: 'Today',
    })

  for (const j of data.jobs.filter((x) => x.stage === 'ready')) {
    const car = data.cars.find((c) => c.id === j.carId)
    const cust = data.customers.find((c) => c.id === j.customerId)
    out.push({
      id: `ready-${j.id}`,
      kind: 'ok',
      title: `${car ? car.make + ' ' + car.model : 'Car'} is ready`,
      sub: `${j.number} · tell ${cust?.name ?? 'customer'}`,
      to: `/whatsapp?kind=ready&job=${j.id}`,
      group: 'Today',
    })
  }

  for (const sup of data.suppliers) {
    const b = supplierBalance(sup, data.purchases, data.supplierPayments, fyStart())
    if (b.owed > 0 && b.nextDue) {
      const d = diffDays(b.nextDue)
      if (d <= 7)
        out.push({
          id: `sup-${sup.id}-${b.nextDue.slice(0, 10)}`,
          kind: 'due',
          title: d < 0 ? `Supplier payment overdue by ${-d} days` : d === 0 ? 'Supplier payment due today' : `Supplier payment due in ${d} days`,
          sub: `${sup.name} · ${money(b.owed)} on ${fmtDayMonth(b.nextDue)}`,
          to: `/suppliers/${sup.id}/pay`,
          group: 'Today',
        })
    }
  }

  if (lastBackupAt && dayKey(lastBackupAt) === today && data.customers.length > 0)
    out.push({ id: `backup-${today}`, kind: 'cloud', title: 'Backup done', sub: 'Saved on this phone', to: '/backup', group: 'Today' })

  if (s.reminders.due)
    for (const d of customersWithDue(data))
      out.push({
        id: `due-${d.customer.id}-${d.balance}`,
        kind: 'due',
        title: `${d.customer.name} owes ${money(d.balance)}`,
        sub: d.oldestDueDays ? `${d.oldestDueDays} days old` : 'Billed today',
        to: `/customers/${d.customer.id}`,
        group: 'This week',
      })

  if (s.reminders.insurance)
    for (const car of data.cars) {
      for (const [label, date] of [['PUC', car.pucExpiry], ['Insurance', car.insuranceExpiry]] as const) {
        if (!date) continue
        const d = diffDays(date)
        if (d >= -7 && d <= 30) {
          const cust = data.customers.find((c) => c.id === car.customerId)
          out.push({
            id: `${label}-${car.id}-${date.slice(0, 10)}`,
            kind: 'car',
            title: `${label} ${d < 0 ? 'expired' : 'expiring'} for ${car.number}`,
            sub: `${car.model} · ${fmtDayMonth(date)} · ${cust?.name ?? ''}`,
            to: `/cars/${car.id}`,
            group: 'This week',
          })
        }
      }
    }

  if (s.reminders.service) {
    const old = data.customers.filter((c) => isOldCustomer(c, data.jobs))
    if (old.length)
      out.push({
        id: `old-${today}-${old.length}`,
        kind: 'car',
        title: `${old.length} car${old.length > 1 ? 's are' : ' is'} due for service`,
        sub: 'Last visit 6+ months ago',
        to: '/customers/callback',
        group: 'This week',
      })
  }
  return out
}
