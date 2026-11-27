import { nowISO } from '@/lib/date'
import { uid } from '@/lib/id'
import type { AttendanceMark, ID, Staff, StaffPayment } from '@/domain/types'
import type { Slice } from '../types'

export type NewStaff = Omit<Staff, 'id'>

export interface StaffSlice {
  addStaff: (input: NewStaff) => Staff
  updateStaff: (id: ID, patch: Partial<NewStaff>) => void
  markAttendance: (day: string, staffId: ID, mark: AttendanceMark | undefined) => void
  payStaff: (input: Omit<StaffPayment, 'id' | 'date'>) => StaffPayment
}

export const createStaffSlice: Slice<StaffSlice> = (set) => ({
  addStaff: (input) => {
    const s: Staff = { ...input, id: uid() }
    set((st) => ({ staff: [...st.staff, s] }))
    return s
  },
  updateStaff: (id, patch) => set((st) => ({ staff: st.staff.map((s) => (s.id === id ? { ...s, ...patch } : s)) })),
  markAttendance: (day, staffId, mark) =>
    set((st) => {
      const d = { ...(st.attendance[day] ?? {}) }
      if (mark) d[staffId] = mark
      else delete d[staffId]
      return { attendance: { ...st.attendance, [day]: d } }
    }),
  payStaff: (input) => {
    const p: StaffPayment = { ...input, id: uid(), date: nowISO() }
    set((st) => ({ staffPayments: [p, ...st.staffPayments] }))
    return p
  },
})
