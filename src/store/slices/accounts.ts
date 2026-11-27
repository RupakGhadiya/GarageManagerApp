import { nowISO } from '@/lib/date'
import { uid } from '@/lib/id'
import type { ID, LedgerEntry } from '@/domain/types'
import type { Slice } from '../types'

export type NewEntry = Omit<LedgerEntry, 'id'>

export interface AccountSlice {
  addEntry: (input: NewEntry) => LedgerEntry
  updateEntry: (id: ID, patch: Partial<NewEntry>) => void
  deleteEntry: (id: ID) => void
  closeDay: (day: string, openingCash: number, countedCash: number) => void
}

export const createAccountSlice: Slice<AccountSlice> = (set) => ({
  addEntry: (input) => {
    const e: LedgerEntry = { ...input, id: uid() }
    set((s) => ({ entries: [e, ...s.entries] }))
    return e
  },
  updateEntry: (id, patch) => set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
  deleteEntry: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
  closeDay: (day, openingCash, countedCash) =>
    set((s) => ({ dayCloses: [...s.dayCloses.filter((d) => d.day !== day), { day, openingCash, countedCash, closedAt: nowISO() }] })),
})
