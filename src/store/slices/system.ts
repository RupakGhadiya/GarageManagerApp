import { buildSeed } from '@/data/seed'
import type { AppData, Settings } from '@/domain/types'
import type { Slice } from '../types'

export interface SystemSlice {
  updateSettings: (patch: Partial<Settings>) => void
  saveLabourRate: (name: string, amount: number) => void
  markAlertsRead: (ids: string[]) => void
  /** Replace everything (used by restore). */
  replaceAll: (data: AppData) => void
  resetDemo: () => void
  clearAll: () => void
}

export const createSystemSlice: Slice<SystemSlice> = (set) => ({
  updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  saveLabourRate: (name, amount) =>
    set((s) => {
      const rates = s.settings.savedLabourRates.filter((r) => r.name.toLowerCase() !== name.trim().toLowerCase())
      return { settings: { ...s.settings, savedLabourRates: [{ name: name.trim(), amount }, ...rates] } }
    }),
  markAlertsRead: (ids) => set((s) => ({ readAlerts: [...new Set([...s.readAlerts, ...ids])].slice(-300) })),
  replaceAll: (data) => set({ ...buildSeed(), ...data }),
  resetDemo: () => set(buildSeed()),
  clearAll: () => {
    const seed = buildSeed()
    set({
      customers: [], cars: [], jobs: [], payments: [], parts: [], stockMoves: [], suppliers: [], purchases: [],
      supplierPayments: [], counterSales: [], entries: [], staff: [], attendance: {}, staffPayments: [], dayCloses: [],
      readAlerts: [], settings: seed.settings,
    })
  },
})
