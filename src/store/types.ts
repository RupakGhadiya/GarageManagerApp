import type { StateCreator } from 'zustand'
import type { AppData } from '@/domain/types'
import type { CustomerSlice } from './slices/customers'
import type { JobSlice } from './slices/jobs'
import type { InventorySlice } from './slices/inventory'
import type { SupplierSlice } from './slices/suppliers'
import type { AccountSlice } from './slices/accounts'
import type { StaffSlice } from './slices/staff'
import type { SystemSlice } from './slices/system'
import type { DeletionSlice } from './slices/deletions'

export type AppStore = AppData & CustomerSlice & JobSlice & InventorySlice & SupplierSlice & AccountSlice & StaffSlice & SystemSlice & DeletionSlice

export type Slice<T> = StateCreator<AppStore, [['zustand/persist', unknown]], [], T>
