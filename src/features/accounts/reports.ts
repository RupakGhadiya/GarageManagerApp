/** Report builders: each returns a plain table that can go to CSV, PDF or WhatsApp. */
import { customersWithDue, eventsBetween, moneyEvents, purchasePending, salesRegister, supplierBalance, totals } from '@/domain/accounts'
import { isLow } from '@/domain/stock'
import { monthPay } from '@/domain/staff'
import type { AppData } from '@/domain/types'
import { fmtDate, fyStart, monthKey } from '@/lib/date'

export interface Report {
  title: string
  columns: string[]
  /** Indexes of numeric columns (right aligned). */
  numeric: number[]
  rows: (string | number)[][]
  summary: string
}

export interface Period {
  from: Date
  to: Date
  label: string
}

export const REPORTS = [
  ['pl', 'Profit & loss', 'Income, expense and profit'],
  ['gst', 'GST summary', 'Output GST, input credit'],
  ['sales', 'Sales register', 'Every bill with GST split'],
  ['purchase', 'Purchase register', 'Every supplier bill'],
  ['cdues', 'Customer dues', 'Who owes you and since when'],
  ['sdues', 'Supplier dues', 'Who you owe and due dates'],
  ['stock', 'Stock report', 'Stock, value and low items'],
  ['salary', 'Salary & attendance', 'Days, advances, paid'],
] as const
export type ReportId = (typeof REPORTS)[number][0]

const r2 = (n: number) => Math.round(n * 100) / 100
const inPeriod = (iso: string, p: Period) => iso >= p.from.toISOString() && iso < p.to.toISOString()

export const buildReport = (id: ReportId, data: AppData, p: Period): Report => {
  const name = REPORTS.find((r) => r[0] === id)![1]
  const title = `${name} · ${p.label}`
  switch (id) {
    case 'pl': {
      const ev = eventsBetween(moneyEvents(data), p.from, p.to)
      const t = totals(ev)
      const by = new Map<string, { in: number; out: number }>()
      ev.forEach((e) => {
        const x = by.get(e.category) ?? { in: 0, out: 0 }
        if (e.direction === 'in') x.in += e.amount
        else x.out += e.amount
        by.set(e.category, x)
      })
      const rows: (string | number)[][] = [...by.entries()].map(([c, v]) => [c, r2(v.in), r2(v.out)])
      rows.push(['Total', r2(t.income), r2(t.expense)], ['Net profit', r2(t.profit), ''])
      return { title, columns: ['Category', 'Income', 'Expense'], numeric: [1, 2], rows, summary: `Income ₹${t.income}, expense ₹${t.expense}, profit ₹${t.profit}` }
    }
    case 'gst': {
      const sales = salesRegister(data).filter((s) => s.job.gst && inPeriod(s.job.invoice!.date, p))
      const out = sales.reduce((s, x) => s + x.gstTotal, 0)
      const counter = data.counterSales.filter((c) => c.gst && inPeriod(c.date, p)).reduce((s, c) => s + (c.total - c.total / (1 + data.settings.defaultGstRate / 100)), 0)
      const purchases = data.purchases.filter((x) => inPeriod(x.date, p))
      const input = purchases.reduce((s, x) => s + (x.total - x.total / (1 + x.gstRate / 100)), 0)
      const rows = [
        ['Output GST · job bills', r2(out)],
        ['Output GST · counter sales', r2(counter)],
        ['Input credit · purchases', r2(input)],
        ['Net GST payable', r2(out + counter - input)],
      ]
      return { title, columns: ['Head', 'Amount'], numeric: [1], rows, summary: `Net GST payable ₹${r2(out + counter - input)}` }
    }
    case 'sales': {
      const rows = salesRegister(data)
        .filter((s) => inPeriod(s.job.invoice!.date, p))
        .map((s) => [s.job.invoice!.number, fmtDate(s.job.invoice!.date), s.customer?.name ?? '', s.subtotal, s.cgst, s.sgst, s.total])
      const sum = rows.reduce((s, r) => s + Number(r[6]), 0)
      return { title, columns: ['Invoice', 'Date', 'Customer', 'Taxable', 'CGST', 'SGST', 'Total'], numeric: [3, 4, 5, 6], rows, summary: `${rows.length} bills, total ₹${sum}` }
    }
    case 'purchase': {
      const rows = data.purchases
        .filter((x) => inPeriod(x.date, p))
        .map((x) => [x.billNo, fmtDate(x.date), data.suppliers.find((s) => s.id === x.supplierId)?.name ?? '', x.gstRate + '%', x.total, purchasePending(x, data.supplierPayments)])
      const sum = rows.reduce((s, r) => s + Number(r[4]), 0)
      return { title, columns: ['Bill no.', 'Date', 'Supplier', 'GST', 'Total', 'Pending'], numeric: [4, 5], rows, summary: `${rows.length} purchase bills, total ₹${sum}` }
    }
    case 'cdues': {
      const rows = customersWithDue(data).map((d) => [d.customer.name, d.customer.mobile, d.oldestDueDays, d.balance])
      const sum = rows.reduce((s, r) => s + Number(r[3]), 0)
      return { title: `${name} · as of today`, columns: ['Customer', 'Mobile', 'Days', 'Due'], numeric: [2, 3], rows, summary: `₹${sum} due from ${rows.length} customers` }
    }
    case 'sdues': {
      const rows = data.suppliers
        .map((s) => ({ s, b: supplierBalance(s, data.purchases, data.supplierPayments, fyStart()) }))
        .filter((x) => x.b.owed > 0)
        .map(({ s, b }) => [s.name, s.mobile, b.nextDue ? fmtDate(b.nextDue) : '—', b.owed])
      const sum = rows.reduce((s, r) => s + Number(r[3]), 0)
      return { title: `${name} · as of today`, columns: ['Supplier', 'Mobile', 'Next due', 'You owe'], numeric: [3], rows, summary: `You owe ₹${sum} to ${rows.length} suppliers` }
    }
    case 'stock': {
      const rows = data.parts.map((x) => [x.name, x.code, x.qty, x.min, x.buy, r2(x.qty * x.buy), isLow(x) ? 'LOW' : ''])
      const sum = rows.reduce((s, r) => s + Number(r[5]), 0)
      return { title: `${name} · as of today`, columns: ['Part', 'Code', 'Qty', 'Min', 'Buy', 'Value', ''], numeric: [2, 3, 4, 5], rows, summary: `${rows.length} parts, stock value ₹${r2(sum)}` }
    }
    case 'salary': {
      const month = monthKey(new Date(p.to.getTime() - 1))
      const rows = data.staff.map((s) => {
        const m = monthPay(s, data.attendance, data.staffPayments, month)
        return [s.name, s.role, `${m.paidDays}/${m.workingDaysSoFar}`, m.earned, m.advances, m.salaryPaid, m.payable]
      })
      return { title: `${name} · ${month}`, columns: ['Name', 'Role', 'Days', 'Earned', 'Advance', 'Paid', 'Payable'], numeric: [3, 4, 5, 6], rows, summary: `${rows.length} staff` }
    }
  }
}

export const reportToHtml = (r: Report, esc: (s: string) => string): string =>
  `<h1>${esc(r.title)}</h1><p>${esc(r.summary)}</p><table><tr>${r.columns.map((c, i) => `<th class="${r.numeric.includes(i) ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr>${r.rows
    .map((row) => `<tr>${row.map((v, i) => `<td class="${r.numeric.includes(i) ? 'n' : ''}">${esc(typeof v === 'number' ? v.toLocaleString('en-IN') : v)}</td>`).join('')}</tr>`)
    .join('')}</table>`
