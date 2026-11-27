import type { ComponentType } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { BottomNav } from '@/components/layout'
import { PageTransition } from './PageTransition'
import { TAB_ROOTS, type SheetState } from './navigation'
import { HomeScreen } from '@/features/home/HomeScreen'
import { JobsListScreen } from '@/features/jobs/JobsListScreen'
import { NewJobScreen } from '@/features/jobs/NewJobScreen'
import { JobCardScreen } from '@/features/jobs/JobCardScreen'
import { BillScreen } from '@/features/jobs/BillScreen'
import { AddWorkSheet } from '@/features/jobs/AddWorkSheet'
import { AddJobPartSheet } from '@/features/jobs/AddJobPartSheet'
import { ServiceRecordSheet } from '@/features/jobs/ServiceRecordSheet'
import { JobPickerSheet } from '@/features/jobs/JobPickerSheet'
import { CustomersScreen } from '@/features/customers/CustomersScreen'
import { CustomerProfileScreen } from '@/features/customers/CustomerProfileScreen'
import { CustomerFormSheet } from '@/features/customers/CustomerFormSheet'
import { CarFormSheet } from '@/features/customers/CarFormSheet'
import { CarDetailScreen } from '@/features/customers/CarDetailScreen'
import { CallbackSheet } from '@/features/customers/CallbackSheet'
import { ReceivePaymentSheet } from '@/features/payments/ReceivePaymentSheet'
import { WhatsAppSheet } from '@/features/payments/WhatsAppSheet'
import { StoreScreen } from '@/features/inventory/StoreScreen'
import { PartDetailScreen } from '@/features/inventory/PartDetailScreen'
import { PartFormSheet } from '@/features/inventory/PartFormSheet'
import { StockInScreen } from '@/features/inventory/StockInScreen'
import { CounterSaleSheet } from '@/features/inventory/CounterSaleSheet'
import { ReorderSheet } from '@/features/inventory/ReorderSheet'
import { CounterSaleDetailSheet } from '@/features/inventory/CounterSaleDetailSheet'
import { SupplierDetailScreen } from '@/features/suppliers/SupplierDetailScreen'
import { SupplierFormSheet } from '@/features/suppliers/SupplierFormSheet'
import { PaySupplierSheet } from '@/features/suppliers/PaySupplierSheet'
import { AccountsScreen } from '@/features/accounts/AccountsScreen'
import { DayBookScreen } from '@/features/accounts/DayBookScreen'
import { EntrySheet } from '@/features/accounts/EntrySheet'
import { ReportsSheet } from '@/features/accounts/ReportsSheet'
import { StaffScreen } from '@/features/staff/StaffScreen'
import { StaffDetailScreen } from '@/features/staff/StaffDetailScreen'
import { StaffFormSheet } from '@/features/staff/StaffFormSheet'
import { StaffPaymentSheet } from '@/features/staff/StaffPaymentSheet'
import { MoreScreen } from '@/features/more/MoreScreen'
import { SettingsScreen } from '@/features/more/SettingsScreen'
import { BackupScreen } from '@/features/more/BackupScreen'
import { AlertsScreen } from '@/features/more/AlertsScreen'

/** Full-page screens. */
const SCREENS: [string, ComponentType][] = [
  ['/', HomeScreen],
  ['/jobs', JobsListScreen],
  ['/jobs/new', NewJobScreen],
  ['/jobs/:id', JobCardScreen],
  ['/jobs/:id/bill', BillScreen],
  ['/customers', CustomersScreen],
  ['/customers/:id', CustomerProfileScreen],
  ['/cars/:id', CarDetailScreen],
  ['/store', StoreScreen],
  ['/store/parts/:id', PartDetailScreen],
  ['/store/stock-in', StockInScreen],
  ['/suppliers/:id', SupplierDetailScreen],
  ['/accounts', AccountsScreen],
  ['/accounts/daybook', DayBookScreen],
  ['/staff', StaffScreen],
  ['/staff/:id', StaffDetailScreen],
  ['/more', MoreScreen],
  ['/settings', SettingsScreen],
  ['/backup', BackupScreen],
  ['/alerts', AlertsScreen],
]

/**
 * Bottom sheets, each with the page shown behind it when the sheet URL is
 * opened directly (refresh / shared link). When opened from inside the app,
 * the page you came from stays behind it instead.
 */
const SHEETS: [string, ComponentType, ComponentType][] = [
  ['/jobs/pick', JobPickerSheet, HomeScreen],
  ['/jobs/:id/work', AddWorkSheet, JobCardScreen],
  ['/jobs/:id/part', AddJobPartSheet, JobCardScreen],
  ['/jobs/:id/record', ServiceRecordSheet, JobsListScreen],
  ['/customers/new', CustomerFormSheet, CustomersScreen],
  ['/customers/callback', CallbackSheet, CustomersScreen],
  ['/customers/:id/edit', CustomerFormSheet, CustomerProfileScreen],
  ['/customers/:id/cars/new', CarFormSheet, CustomerProfileScreen],
  ['/cars/:carId/edit', CarFormSheet, CustomersScreen],
  ['/payments/receive', ReceivePaymentSheet, HomeScreen],
  ['/whatsapp', WhatsAppSheet, HomeScreen],
  ['/store/parts/new', PartFormSheet, StoreScreen],
  ['/store/parts/:id/edit', PartFormSheet, PartDetailScreen],
  ['/store/counter-sale', CounterSaleSheet, StoreScreen],
  ['/store/reorder', ReorderSheet, StoreScreen],
  ['/store/sales/:id', CounterSaleDetailSheet, DayBookScreen],
  ['/suppliers/new', SupplierFormSheet, MoreScreen],
  ['/suppliers/:id/edit', SupplierFormSheet, SupplierDetailScreen],
  ['/suppliers/:id/pay', PaySupplierSheet, SupplierDetailScreen],
  ['/accounts/entry/new', EntrySheet, AccountsScreen],
  ['/accounts/entry/:id', EntrySheet, AccountsScreen],
  ['/accounts/reports', ReportsSheet, AccountsScreen],
  ['/staff/new', StaffFormSheet, StaffScreen],
  ['/staff/:id/edit', StaffFormSheet, StaffDetailScreen],
  ['/staff/:id/pay', StaffPaymentSheet, StaffDetailScreen],
]

export function AppRoutes() {
  const location = useLocation()
  const background = (location.state as SheetState | null)?.background
  const base = background ?? location

  return (
    <>
      <PageTransition location={base}>
      <Routes location={base}>
        {SCREENS.map(([path, Screen]) => (
          <Route key={path} path={path} element={<Screen />} />
        ))}
        {SHEETS.map(([path, Sheet, Parent]) => (
          <Route
            key={path}
            path={path}
            element={
              <>
                <Parent />
                <Sheet />
              </>
            }
          />
        ))}
        <Route path="*" element={<HomeScreen />} />
      </Routes>
      </PageTransition>
      {TAB_ROOTS.includes(base.pathname) && <BottomNav />}
      {background && (
        <Routes>
          {SHEETS.map(([path, Sheet]) => (
            <Route key={path} path={path} element={<Sheet />} />
          ))}
          <Route path="*" element={null} />
        </Routes>
      )}
    </>
  )
}
