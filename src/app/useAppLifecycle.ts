import { useEffect } from 'react'
import { createBackup, lastBackupAt } from '@/data/storage'
import { dueRecurringEntries } from '@/domain/recurring'
import { dayKey } from '@/lib/date'
import { getAppData, useAppStore } from '@/store'

/** Runs once on app start: monthly repeating entries and the daily auto backup. */
export function useAppLifecycle() {
  useEffect(() => {
    const run = () => {
      const { entries, addEntry, settings } = useAppStore.getState()
      dueRecurringEntries(entries).forEach(addEntry)
      const last = lastBackupAt()
      if (settings.autoBackup && (!last || dayKey(last) !== dayKey())) createBackup(getAppData(), 'auto')
    }
    if (useAppStore.persist.hasHydrated()) run()
    else return useAppStore.persist.onFinishHydration(run)
  }, [])
}
