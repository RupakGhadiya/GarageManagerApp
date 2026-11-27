/**
 * The starting state for a brand-new garage: no records, sensible settings.
 */
import { DEFAULT_TEMPLATES } from '@/domain/messages'
import type { AppData, Settings } from '@/domain/types'

export const defaultSettings = (): Settings => ({
  garageName: '',
  phone: '',
  gstin: '',
  address: '',
  upiId: '',
  invoicePrefix: 'INV',
  nextInvoiceNo: 1,
  nextEstimateNo: 1,
  nextJobNo: 1,
  nextCounterNo: 1,
  defaultGstRate: 18,
  terms: 'Thank you for your visit. Warranty on parts as per manufacturer.',
  showUpiQr: true,
  showSignature: false,
  reminders: { service: true, due: true, insurance: true, lowStock: true },
  language: 'en',
  autoBackup: true,
  openingCash: 0,
  savedLabourRates: [],
  templates: { ...DEFAULT_TEMPLATES },
})

export const emptyData = (): AppData => ({
  customers: [],
  cars: [],
  jobs: [],
  payments: [],
  parts: [],
  stockMoves: [],
  suppliers: [],
  purchases: [],
  supplierPayments: [],
  counterSales: [],
  entries: [],
  staff: [],
  attendance: {},
  staffPayments: [],
  dayCloses: [],
  settings: defaultSettings(),
  readAlerts: [],
})
