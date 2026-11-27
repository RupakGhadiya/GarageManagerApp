import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import { buildSeed } from '@/data/seed'
import { DATA_KEY, DATA_VERSION } from '@/data/storage'
import type { AppData } from '@/domain/types'
import { createAccountSlice } from './slices/accounts'
import { createCustomerSlice } from './slices/customers'
import { createInventorySlice } from './slices/inventory'
import { createJobSlice } from './slices/jobs'
import { createStaffSlice } from './slices/staff'
import { createSupplierSlice } from './slices/suppliers'
import { createSystemSlice } from './slices/system'
import type { AppStore } from './types'

const DATA_KEYS = Object.keys(buildSeed()) as (keyof AppData)[]

export const pickData = (s: AppStore): AppData =>
  Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]])) as unknown as AppData

export const useAppStore = create<AppStore>()(
  persist(
    (...a) => ({
      ...buildSeed(),
      ...createCustomerSlice(...a),
      ...createJobSlice(...a),
      ...createInventorySlice(...a),
      ...createSupplierSlice(...a),
      ...createAccountSlice(...a),
      ...createStaffSlice(...a),
      ...createSystemSlice(...a),
    }),
    {
      name: DATA_KEY,
      version: DATA_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: pickData,
      // Keep new settings keys added in later versions.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppData>
        return { ...current, ...p, settings: { ...current.settings, ...(p.settings ?? {}) } }
      },
    },
  ),
)

/** All persisted data, re-rendering only when some collection changes. */
export const useAppData = (): AppData => useAppStore(useShallow(pickData))

export const getAppData = (): AppData => pickData(useAppStore.getState())

export type { AppStore }
