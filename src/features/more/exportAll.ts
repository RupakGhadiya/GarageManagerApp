import { customerBalance } from '@/domain/accounts'
import { jobTotal } from '@/domain/billing'
import type { AppData } from '@/domain/types'
import { dayKey, fmtDate } from '@/lib/date'
import { downloadText, toCSV } from '@/lib/files'

/** One CSV that opens in Excel, with a block per table. */
export const exportAllCsv = (d: AppData): void => {
  const rows: (string | number | undefined)[][] = []
  const block = (title: string, head: string[], body: (string | number | undefined)[][]) => {
    rows.push([title.toUpperCase()], head, ...body, [])
  }
  block('Customers', ['Name', 'Mobile', 'City', 'GSTIN', 'Balance due'], d.customers.map((c) => [c.name, c.mobile, c.city, c.gstin, customerBalance(c.id, d.jobs, d.payments).balance]))
  block('Cars', ['Number', 'Make', 'Model', 'Year', 'Fuel', 'KM', 'Owner'], d.cars.map((c) => [c.number, c.make, c.model, c.year, c.fuel, c.km, d.customers.find((x) => x.id === c.customerId)?.name]))
  block('Job cards', ['Job', 'Date', 'Car', 'Customer', 'Status', 'Invoice', 'Total'], d.jobs.map((j) => [j.number, fmtDate(j.createdAt), d.cars.find((c) => c.id === j.carId)?.number, d.customers.find((c) => c.id === j.customerId)?.name, j.stage, j.invoice?.number, jobTotal(j)]))
  block('Payments received', ['Date', 'Customer', 'Amount', 'Mode', 'Ref'], d.payments.map((p) => [fmtDate(p.date), d.customers.find((c) => c.id === p.customerId)?.name, p.amount, p.mode, p.ref]))
  block('Parts', ['Name', 'Code', 'Qty', 'Min', 'Buy', 'Sell', 'GST %'], d.parts.map((p) => [p.name, p.code, p.qty, p.min, p.buy, p.sell, p.gstRate]))
  block('Suppliers', ['Name', 'Mobile', 'GSTIN', 'Credit days'], d.suppliers.map((s) => [s.name, s.mobile, s.gstin, s.creditDays]))
  block('Purchases', ['Bill', 'Date', 'Supplier', 'Total'], d.purchases.map((p) => [p.billNo, fmtDate(p.date), d.suppliers.find((s) => s.id === p.supplierId)?.name, p.total]))
  block('Income & expense', ['Date', 'Type', 'Category', 'Amount', 'Mode', 'Note'], d.entries.map((e) => [fmtDate(e.date), e.kind, e.category, e.amount, e.channel, e.note]))
  block('Staff', ['Name', 'Mobile', 'Role', 'Salary', 'Type'], d.staff.map((s) => [s.name, s.mobile, s.role, s.salary, s.salaryType]))
  downloadText(`garage-data-${dayKey()}.csv`, toCSV(rows), 'text/csv')
}
