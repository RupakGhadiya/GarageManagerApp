import * as del from '@/domain/deletions'
import type { ID } from '@/domain/types'
import type { Slice } from '../types'

export interface DeletionSlice {
  deleteCustomer: (id: ID) => void
  deleteCar: (id: ID) => void
  deleteJob: (id: ID) => void
  deletePayment: (id: ID) => void
  deletePart: (id: ID) => void
  deletePurchase: (id: ID) => void
  deleteCounterSale: (id: ID) => void
  deleteSupplier: (id: ID) => void
  deleteSupplierPayment: (id: ID) => void
  deleteStaff: (id: ID) => void
  deleteStaffPayment: (id: ID) => void
}

/** All deletes go through domain/deletions so linked records stay consistent. */
export const createDeletionSlice: Slice<DeletionSlice> = (set, get) => ({
  deleteCustomer: (id) => set(del.deleteCustomer(get(), id)),
  deleteCar: (id) => set(del.deleteCar(get(), id)),
  deleteJob: (id) => set(del.deleteJobs(get(), [id])),
  deletePayment: (id) => set(del.deletePayment(get(), id)),
  deletePart: (id) => set(del.deletePart(get(), id)),
  deletePurchase: (id) => set(del.deletePurchase(get(), id)),
  deleteCounterSale: (id) => set(del.deleteCounterSale(get(), id)),
  deleteSupplier: (id) => set(del.deleteSupplier(get(), id)),
  deleteSupplierPayment: (id) => set(del.deleteSupplierPayment(get(), id)),
  deleteStaff: (id) => set(del.deleteStaff(get(), id)),
  deleteStaffPayment: (id) => set(del.deleteStaffPayment(get(), id)),
})
