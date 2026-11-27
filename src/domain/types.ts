/**
 * Domain model for the garage. Every entity is plain, serialisable data so the
 * same shapes can later be sent to / received from a backend API unchanged.
 * Money is stored in rupees as numbers; dates as ISO strings.
 */

export type ID = string
export type ISODate = string

export type PayMode = 'cash' | 'upi' | 'card' | 'split'
/** Cash vs everything else — used for the day book / cash drawer. */
export type MoneyChannel = 'cash' | 'online'

export type Fuel = 'Petrol' | 'Diesel' | 'CNG' | 'EV' | 'Hybrid'
export type FuelLevel = 'E' | '¼' | '½' | '¾' | 'F'

export interface Customer {
  id: ID
  name: string
  mobile: string
  altMobile?: string
  whatsappSame: boolean
  address?: string
  city?: string
  pin?: string
  gstin?: string
  createdAt: ISODate
}

export interface Car {
  id: ID
  customerId: ID
  number: string
  make: string
  model: string
  variant?: string
  year?: number
  fuel: Fuel
  colour?: string
  km: number
  chassisNo?: string
  engineNo?: string
  oilGrade?: string
  tyreSize?: string
  insuranceExpiry?: ISODate
  pucExpiry?: ISODate
  createdAt: ISODate
}

/** The five steps shown on the job card stepper. */
export type JobStage = 'received' | 'inspected' | 'working' | 'ready' | 'delivered'
export const JOB_STAGES: { id: JobStage; label: string }[] = [
  { id: 'received', label: 'Received' },
  { id: 'inspected', label: 'Inspected' },
  { id: 'working', label: 'Working' },
  { id: 'ready', label: 'Ready' },
  { id: 'delivered', label: 'Delivered' },
]

export interface LabourLine {
  id: ID
  name: string
  mechanicId?: ID
  hours?: number
  amount: number
  done: boolean
}

export interface PartLine {
  id: ID
  /** Store part, or undefined when bought outside the store. */
  partId?: ID
  name: string
  unit: string
  qty: number
  rate: number
}

export interface Invoice {
  number: string
  date: ISODate
}

export interface Job {
  id: ID
  number: string
  customerId: ID
  carId: ID
  stage: JobStage
  waitingParts: boolean
  kmIn: number
  fuel: FuelLevel
  promisedAt?: ISODate
  complaints: string[]
  mechanicId?: ID
  notes: string
  photos: { label: string; dataUrl: string }[]
  labour: LabourLine[]
  parts: PartLine[]
  /** Whether the bill carries GST (CGST + SGST split equally). */
  gst: boolean
  gstRate: number
  /** Estimate number is assigned when the job is opened. */
  estimateNumber: string
  /** Set once the bill is finalised as an invoice. */
  invoice?: Invoice
  createdAt: ISODate
  deliveredAt?: ISODate
}

export interface CustomerPayment {
  id: ID
  customerId: ID
  jobId?: ID
  amount: number
  mode: PayMode
  /** For split payments, how much was cash; the rest is online. */
  cashPart?: number
  ref?: string
  kind: 'advance' | 'payment'
  date: ISODate
}

export type PartCategory = 'Filters' | 'Oils' | 'Brakes' | 'Electrical' | 'Suspension' | 'Body' | 'Other'

export interface Part {
  id: ID
  name: string
  code: string
  unit: string
  category: PartCategory
  brand?: string
  buy: number
  sell: number
  gstRate: number
  hsn?: string
  qty: number
  min: number
  rack?: string
  fits?: string
  supplierId?: ID
  createdAt: ISODate
}

export type StockMoveType = 'purchase' | 'job' | 'counter' | 'adjust' | 'opening'

export interface StockMove {
  id: ID
  partId: ID
  qty: number
  type: StockMoveType
  refId?: ID
  note: string
  date: ISODate
}

export interface Supplier {
  id: ID
  name: string
  person?: string
  mobile: string
  gstin?: string
  address?: string
  kinds: string[]
  creditDays: number
  openingBalance: number
  createdAt: ISODate
}

export interface PurchaseItem {
  partId: ID
  qty: number
  rate: number
}

export interface Purchase {
  id: ID
  supplierId: ID
  billNo: string
  date: ISODate
  items: PurchaseItem[]
  gstRate: number
  total: number
  dueDate?: ISODate
  photo?: string
}

export type SupplierPayMode = 'cash' | 'upi' | 'bank' | 'cheque'

export interface SupplierPayment {
  id: ID
  supplierId: ID
  amount: number
  mode: SupplierPayMode
  ref?: string
  /** How the amount was spread across bills (purchaseId → amount). */
  allocations: { purchaseId: ID; amount: number }[]
  date: ISODate
}

export interface CounterSale {
  id: ID
  number: string
  customerMobile?: string
  items: { partId: ID; name: string; qty: number; rate: number }[]
  gst: boolean
  total: number
  mode: Exclude<PayMode, 'split'>
  date: ISODate
}

export interface LedgerEntry {
  id: ID
  kind: 'income' | 'expense'
  amount: number
  category: string
  channel: MoneyChannel
  note: string
  date: ISODate
  repeatMonthly: boolean
  photo?: string
}

export type StaffRole = 'Head mechanic' | 'Mechanic' | 'Helper' | 'Electrician' | 'Denter' | 'Painter' | 'Manager'

export interface Staff {
  id: ID
  name: string
  mobile: string
  role: StaffRole
  salaryType: 'monthly' | 'daily'
  salary: number
  joinedAt: ISODate
  weeklyOff: 'Sunday' | 'Monday' | 'Tuesday' | 'None'
  pin?: string
  photo?: string
  active: boolean
}

export type AttendanceMark = 'p' | 'h' | 'a'
/** date (YYYY-MM-DD) → staffId → mark */
export type Attendance = Record<string, Record<ID, AttendanceMark>>

export interface StaffPayment {
  id: ID
  staffId: ID
  kind: 'salary' | 'advance' | 'bonus'
  amount: number
  channel: MoneyChannel
  note: string
  /** YYYY-MM the payment belongs to. */
  month: string
  date: ISODate
}

export interface DayClose {
  /** YYYY-MM-DD */
  day: string
  openingCash: number
  countedCash: number
  closedAt: ISODate
}

export interface Settings {
  garageName: string
  phone: string
  gstin: string
  address: string
  upiId: string
  logo?: string
  invoicePrefix: string
  nextInvoiceNo: number
  nextEstimateNo: number
  nextJobNo: number
  nextCounterNo: number
  defaultGstRate: number
  terms: string
  showUpiQr: boolean
  showSignature: boolean
  reminders: { service: boolean; due: boolean; insurance: boolean; lowStock: boolean }
  language: 'en' | 'hi' | 'mr'
  autoBackup: boolean
  openingCash: number
  savedLabourRates: { name: string; amount: number }[]
  templates: Record<MessageKind, string>
}

export type MessageKind = 'invoice' | 'estimate' | 'due' | 'ready' | 'jobOpened' | 'receipt' | 'callback' | 'reorder'

/** Everything that is persisted. */
export interface AppData {
  customers: Customer[]
  cars: Car[]
  jobs: Job[]
  payments: CustomerPayment[]
  parts: Part[]
  stockMoves: StockMove[]
  suppliers: Supplier[]
  purchases: Purchase[]
  supplierPayments: SupplierPayment[]
  counterSales: CounterSale[]
  entries: LedgerEntry[]
  staff: Staff[]
  attendance: Attendance
  staffPayments: StaffPayment[]
  dayCloses: DayClose[]
  settings: Settings
  readAlerts: string[]
}
