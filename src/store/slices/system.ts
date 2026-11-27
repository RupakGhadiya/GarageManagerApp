import { emptyData } from '@/data/initial'
import type { AppData, Settings } from '@/domain/types'
import type { Slice } from '../types'

export interface SystemSlice {
  updateSettings: (patch: Partial<Settings>) => void
  saveLabourRate: (name: string, amount: number) => void
  deleteLabourRate: (name: string) => void
  markAlertsRead: (ids: string[]) => void
  /** Replace everything (used by restore). */
  replaceAll: (data: AppData) => void
  clearAll: () => void
}

export const createSystemSlice: Slice<SystemSlice> = (set) => ({
  updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  saveLabourRate: (name, amount) =>
    set((s) => {
      const rates = s.settings.savedLabourRates.filter((r) => r.name.toLowerCase() !== name.trim().toLowerCase())
      return { settings: { ...s.settings, savedLabourRates: [{ name: name.trim(), amount }, ...rates] } }
    }),
  deleteLabourRate: (name) => set((s) => ({ settings: { ...s.settings, savedLabourRates: s.settings.savedLabourRates.filter((r) => r.name !== name) } })),
  markAlertsRead: (ids) => set((s) => ({ readAlerts: [...new Set([...s.readAlerts, ...ids])].slice(-300) })),
  replaceAll: (data) => set({ ...emptyData(), ...data, settings: { ...emptyData().settings, ...data.settings } }),
  clearAll: () => set(emptyData()),
})
