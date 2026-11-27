import { useRef, useState } from 'react'
import { DeleteAction, Sheet, TopBar, dismissTopSheet } from '@/components/layout'
import { Empty, Icon, Input, toast } from '@/components/ui'
import { createBackup, deleteBackup, formatBytes, getBackupData, listBackups, parseBackupFile, serializeBackupFile, type BackupMeta } from '@/data/storage'
import type { AppData } from '@/domain/types'
import { dayKey, fmtTime, relDay } from '@/lib/date'
import { downloadText } from '@/lib/files'
import { getAppData, useAppStore } from '@/store'

const KIND = { auto: 'This phone · auto', manual: 'This phone · manual', 'before-restore': 'Saved before a restore' } as const

export function BackupScreen() {
  const replaceAll = useAppStore((s) => s.replaceAll)
  const counts = { c: useAppStore((s) => s.customers.length), j: useAppStore((s) => s.jobs.length), p: useAppStore((s) => s.parts.length) }
  const [backups, setBackups] = useState<BackupMeta[]>(listBackups)
  const [pending, setPending] = useState<{ label: string; data: AppData } | null>(null)
  const [typed, setTyped] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const last = backups[0]

  const backupNow = () => {
    createBackup(getAppData(), 'manual')
    setBackups(listBackups())
    toast('Backup saved on this phone')
  }

  const restore = () => {
    if (!pending) return
    createBackup(getAppData(), 'before-restore')
    replaceAll(pending.data)
    setBackups(listBackups())
    dismissTopSheet(() => {
      setPending(null)
      setTyped('')
    })
    toast('Backup restored')
  }

  return (
    <div className="screen">
      <TopBar back="/more" title="Backup & restore" />
      <section className="section card--dark" style={{ marginTop: 16 }}>
        <div className="row" style={{ gap: 10 }}>
          <span className="ico" style={{ background: 'var(--dark-2)', color: 'var(--green-light)' }}><Icon name="cloud" /></span>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{last ? 'Your data is safe' : 'No backup yet'}</div>
        </div>
        <div style={{ fontSize: 13, color: 'var(--dark-muted)', marginTop: 10, lineHeight: 1.5 }}>
          {last ? `Last backup ${relDay(last.at)} ${fmtTime(last.at)} · ` : ''}
          {counts.c} customers, {counts.j} job cards, {counts.p} parts. Data stays on this phone (browser storage).
        </div>
        <button type="button" className="btn btn--md" style={{ marginTop: 14, background: '#fff', color: 'var(--ink)' }} onClick={backupNow}>Backup now</button>
      </section>

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 10 }}>Saved backups · tap to restore</h2>
        <div className="stack">
          {backups.length === 0 && <Empty title="No backups yet">Tap “Backup now” to save one.</Empty>}
          {backups.map((b) => (
            <div key={b.id} className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="list-card flex-1"
                onClick={() => {
                  const data = getBackupData(b.id)
                  if (data) setPending({ label: `${relDay(b.at)}, ${fmtTime(b.at)}`, data })
                }}
              >
                <span className="ico ico--blue"><Icon name="refresh" /></span>
                <span className="flex-1">
                  <span className="list-card__title" style={{ textTransform: 'capitalize' }}>{relDay(b.at)}, {fmtTime(b.at)}</span>
                  <span className="list-card__sub">{KIND[b.kind]} · {b.counts.customers} customers · {b.counts.jobs} jobs</span>
                </span>
                <span className="eyebrow">{formatBytes(b.size)}</span>
              </button>
              <DeleteAction variant="icon" label={`Delete backup of ${relDay(b.at)} ${fmtTime(b.at)}`} title="Delete this backup?" onDelete={() => { deleteBackup(b.id); setBackups(listBackups()); toast('Backup deleted') }}>
                The backup from {relDay(b.at)}, {fmtTime(b.at)} is removed from this phone. Your current data is not touched.
              </DeleteAction>
            </div>
          ))}
        </div>
      </section>

      <section className="section stack">
        <button type="button" className="btn btn--outline btn--md" onClick={() => { downloadText(`garage-backup-${dayKey()}.json`, serializeBackupFile(getAppData()), 'application/json'); toast('Backup file downloaded') }}>
          <Icon name="download" size={18} /> Download backup file
        </button>
        <button type="button" className="btn btn--outline btn--md" onClick={() => fileRef.current?.click()}>
          <Icon name="upload" size={18} /> Restore from a file on this phone
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              setPending({ label: f.name, data: parseBackupFile(await f.text()) })
            } catch (err) {
              toast(err instanceof Error ? err.message : 'Could not read that file', 'error')
            }
          }}
        />
      </section>

      {pending && (
        <Sheet title={`Restore backup of ${pending.label}?`} fallback="/backup" onClose={() => { setPending(null); setTyped('') }} onSubmit={() => typed.trim().toUpperCase() === 'RESTORE' && restore()}>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-2)', lineHeight: 1.5 }}>
            Everything entered after this backup — bills, payments, job cards and stock changes — will be replaced. We'll first save a backup of today's data so you can undo.
          </p>
          <div className="field">
            <label htmlFor="confirm-type" className="field__label">Type RESTORE to confirm</label>
            <Input id="confirm-type" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="RESTORE" autoFocus autoCapitalize="characters" />
          </div>
          <div className="grid-2">
            <button type="button" className="btn btn--outline" onClick={() => dismissTopSheet(() => { setPending(null); setTyped('') })}>Cancel</button>
            <button type="submit" className="btn btn--danger" disabled={typed.trim().toUpperCase() !== 'RESTORE'}>Restore</button>
          </div>
        </Sheet>
      )}
    </div>
  )
}
