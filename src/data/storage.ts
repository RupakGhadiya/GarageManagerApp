/**
 * Local persistence. Everything goes through this module so it can be swapped
 * for an API-backed repository later without touching screens or the store.
 */
import type { AppData } from '@/domain/types'

export const DATA_KEY = 'garage-manager:data'
const BACKUPS_KEY = 'garage-manager:backups'
export const DATA_VERSION = 2
const MAX_BACKUPS = 8

export interface BackupMeta {
  id: string
  at: string
  kind: 'auto' | 'manual' | 'before-restore'
  size: number
  counts: { customers: number; jobs: number; parts: number }
}
interface StoredBackup extends BackupMeta {
  data: AppData
}

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export const listBackups = (): BackupMeta[] =>
  read<StoredBackup[]>(BACKUPS_KEY, []).map(({ data: _data, ...meta }) => meta)

/** Remove every saved backup (used when moving off the old demo data). */
export const clearBackups = (): void => localStorage.removeItem(BACKUPS_KEY)

export const lastBackupAt = (): string | undefined => listBackups()[0]?.at

export const createBackup = (data: AppData, kind: BackupMeta['kind']): BackupMeta => {
  const json = JSON.stringify(data)
  const entry: StoredBackup = {
    id: Date.now().toString(36),
    at: new Date().toISOString(),
    kind,
    size: json.length,
    counts: { customers: data.customers.length, jobs: data.jobs.length, parts: data.parts.length },
    data,
  }
  const all = [entry, ...read<StoredBackup[]>(BACKUPS_KEY, [])].slice(0, MAX_BACKUPS)
  try {
    localStorage.setItem(BACKUPS_KEY, JSON.stringify(all))
  } catch {
    // Storage full: keep only the newest two.
    localStorage.setItem(BACKUPS_KEY, JSON.stringify(all.slice(0, 2)))
  }
  const { data: _d, ...meta } = entry
  return meta
}

export const deleteBackup = (id: string): void =>
  localStorage.setItem(BACKUPS_KEY, JSON.stringify(read<StoredBackup[]>(BACKUPS_KEY, []).filter((b) => b.id !== id)))

export const getBackupData = (id: string): AppData | undefined => read<StoredBackup[]>(BACKUPS_KEY, []).find((b) => b.id === id)?.data

/** File format for "export backup" / "restore from file". */
export const serializeBackupFile = (data: AppData): string =>
  JSON.stringify({ app: 'garage-manager', version: DATA_VERSION, exportedAt: new Date().toISOString(), data }, null, 2)

export const parseBackupFile = (text: string): AppData => {
  const obj = JSON.parse(text) as { app?: string; data?: AppData }
  if (obj.app !== 'garage-manager' || !obj.data || !Array.isArray(obj.data.customers)) throw new Error('This is not a Garage Manager backup file.')
  return obj.data
}

export const formatBytes = (n: number): string => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB')
