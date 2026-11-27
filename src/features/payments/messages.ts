import { customerBalance } from '@/domain/accounts'
import { jobPaid, jobTotal } from '@/domain/billing'
import type { AppData, Customer, Job, MessageKind } from '@/domain/types'
import { fmtDayTime } from '@/lib/date'
import { money } from '@/lib/format'
import { fillTemplate } from '@/lib/whatsapp'

export interface MessageContext {
  customer?: Customer
  job?: Job
  amount?: number
  mode?: string
  items?: string
  toName?: string
}

/** Builds the text for a WhatsApp template from live data. */
export const buildMessage = (data: AppData, kind: MessageKind, ctx: MessageContext): string => {
  const { customer, job } = ctx
  const car = job ? data.cars.find((c) => c.id === job.carId) : data.cars.find((c) => c.customerId === customer?.id)
  const total = job ? jobTotal(job) : 0
  const paid = job ? jobPaid(job.id, data.payments) : 0
  const custBal = customer ? customerBalance(customer.id, data.jobs, data.payments).balance : 0
  const vars = {
    name: ctx.toName ?? customer?.name.split(' ')[0] ?? '',
    car: car?.model ?? 'car',
    plate: car?.number ?? '',
    doc: job ? (kind === 'estimate' || !job.invoice ? (kind === 'jobOpened' ? job.number : job.estimateNumber) : job.invoice.number) : '',
    total: money(total),
    paid: money(paid),
    balance: money(job && (kind === 'invoice' || kind === 'estimate') ? Math.max(0, total - paid) : custBal),
    upi: data.settings.upiId || '[your UPI ID]',
    garage: data.settings.garageName || '[Garage name]',
    delivery: job?.promisedAt ? fmtDayTime(job.promisedAt) : 'we will call you',
    amount: money(ctx.amount ?? 0),
    mode: ctx.mode ?? '',
    items: ctx.items ?? '',
  }
  return fillTemplate(data.settings.templates[kind], vars)
}
