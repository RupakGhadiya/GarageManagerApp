import { nowISO } from '@/lib/date'
import { plate } from '@/lib/format'
import { uid } from '@/lib/id'
import type { Car, Customer, ID } from '@/domain/types'
import type { Slice } from '../types'

export type NewCustomer = Omit<Customer, 'id' | 'createdAt'>
export type NewCar = Omit<Car, 'id' | 'createdAt'>

export interface CustomerSlice {
  addCustomer: (input: NewCustomer) => Customer
  updateCustomer: (id: ID, patch: Partial<NewCustomer>) => void
  addCar: (input: NewCar) => Car
  updateCar: (id: ID, patch: Partial<NewCar>) => void
}

export const createCustomerSlice: Slice<CustomerSlice> = (set) => ({
  addCustomer: (input) => {
    const c: Customer = { ...input, name: input.name.trim(), id: uid(), createdAt: nowISO() }
    set((s) => ({ customers: [c, ...s.customers] }))
    return c
  },
  updateCustomer: (id, patch) => set((s) => ({ customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
  addCar: (input) => {
    const car: Car = { ...input, number: plate(input.number), id: uid(), createdAt: nowISO() }
    set((s) => ({ cars: [car, ...s.cars] }))
    return car
  },
  updateCar: (id, patch) =>
    set((s) => ({
      cars: s.cars.map((c) => (c.id === id ? { ...c, ...patch, ...(patch.number ? { number: plate(patch.number) } : {}) } : c)),
    })),
})
