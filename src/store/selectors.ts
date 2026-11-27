import { useMemo } from 'react'
import { moneyEvents } from '@/domain/accounts'
import type { Car, ID } from '@/domain/types'
import { useAppData, useAppStore } from './index'

export const useCustomer = (id?: ID) => useAppStore((s) => s.customers.find((c) => c.id === id))
export const useCar = (id?: ID) => useAppStore((s) => s.cars.find((c) => c.id === id))
export const useJob = (id?: ID) => useAppStore((s) => s.jobs.find((j) => j.id === id))
export const usePart = (id?: ID) => useAppStore((s) => s.parts.find((p) => p.id === id))
export const useSupplier = (id?: ID) => useAppStore((s) => s.suppliers.find((p) => p.id === id))
export const useStaffMember = (id?: ID) => useAppStore((s) => s.staff.find((p) => p.id === id))
export const useSettings = () => useAppStore((s) => s.settings)

/** Every money movement, recomputed only when data changes. */
export const useMoneyEvents = () => {
  const data = useAppData()
  return useMemo(() => moneyEvents(data), [data])
}

export const carTitle = (car?: Pick<Car, 'make' | 'model' | 'variant'>) =>
  car ? [car.make, car.model, car.variant].filter(Boolean).join(' ') : 'Unknown car'

export const staffName = (staff: { id: ID; name: string }[], id?: ID) => staff.find((s) => s.id === id)?.name.split(' ')[0] ?? '—'
