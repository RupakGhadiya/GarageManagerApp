import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmSheet, DeleteAction, TopBar } from '@/components/layout'
import { Field, Icon, OptionGrid, Switch, Textarea, TextField, toast } from '@/components/ui'
import { DEFAULT_TEMPLATES, MESSAGE_LABEL } from '@/domain/messages'
import type { MessageKind, Settings } from '@/domain/types'
import { fyLabel } from '@/lib/date'
import { fileToThumb } from '@/lib/files'
import { money, parseAmount } from '@/lib/format'
import { useAppStore } from '@/store'

type ProfileKey = 'garageName' | 'phone' | 'gstin' | 'address' | 'upiId'

export function SettingsScreen() {
  const settings = useAppStore((s) => s.settings)
  const { updateSettings, clearAll, deleteLabourRate } = useAppStore.getState()
  const [profile, setProfile] = useState<Pick<Settings, ProfileKey>>(() => ({ garageName: settings.garageName, phone: settings.phone, gstin: settings.gstin, address: settings.address, upiId: settings.upiId }))
  const [terms, setTerms] = useState(settings.terms)
  const [editTerms, setEditTerms] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const logoRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (location.hash === '#templates') document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const saveProfile = () => {
    updateSettings(profile)
    toast('Garage profile saved')
  }
  const prof = (k: ProfileKey) => ({ value: profile[k], onChange: (e: { target: { value: string } }) => setProfile((p) => ({ ...p, [k]: e.target.value })) })

  const toggles: { label: string; sub?: string; on: boolean; set: (v: boolean) => void }[] = [
    { label: 'Service due', sub: '6 months or 10,000 km after last visit', on: settings.reminders.service, set: (v) => updateSettings({ reminders: { ...settings.reminders, service: v } }) },
    { label: 'Payment due', sub: 'Customers with unpaid bills', on: settings.reminders.due, set: (v) => updateSettings({ reminders: { ...settings.reminders, due: v } }) },
    { label: 'Insurance & PUC', sub: '30 days before expiry', on: settings.reminders.insurance, set: (v) => updateSettings({ reminders: { ...settings.reminders, insurance: v } }) },
    { label: 'Low stock alert', sub: 'When stock goes below minimum', on: settings.reminders.lowStock, set: (v) => updateSettings({ reminders: { ...settings.reminders, lowStock: v } }) },
  ]

  return (
    <div className="screen">
      <TopBar back="/more" title="Settings" />

      <section aria-label="Garage profile" className="section card stack-14">
        <div className="row">
          <button type="button" className="photo-tile" style={{ width: 64, flex: 'none' }} onClick={() => logoRef.current?.click()} aria-label="Change logo">
            {settings.logo ? <img src={settings.logo} alt="Garage logo" /> : <><Icon name="camera" />+ Logo</>}
          </button>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Garage profile</div>
            <div className="eyebrow">Printed on every bill and estimate</div>
          </div>
        </div>
        <input ref={logoRef} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) { updateSettings({ logo: await fileToThumb(f, 240) }); toast('Logo updated') } }} />
        <TextField label="Garage name" placeholder="[Garage name]" {...prof('garageName')} />
        <div className="grid-2">
          <TextField label="Phone" type="tel" placeholder="[Phone]" {...prof('phone')} />
          <TextField label="GSTIN" placeholder="[YOUR GSTIN]" {...prof('gstin')} />
        </div>
        <TextField label="Address" placeholder="[Address line]" {...prof('address')} />
        <TextField label="UPI ID" hint="(shown on bill)" placeholder="[your UPI ID]" {...prof('upiId')} />
        <button type="button" className="btn btn--dark btn--md" onClick={saveProfile}>Save profile</button>
      </section>

      <section aria-label="Bill settings" className="section card">
        <div className="label-up" style={{ marginBottom: 6 }}>Bills</div>
        <div className="line-row">
          <span className="flex-1">
            <span className="line-row__title">Invoice number</span>
            <span className="line-row__sub">{settings.invoicePrefix}/{fyLabel()}/{String(settings.nextInvoiceNo).padStart(4, '0')} next</span>
          </span>
          <input className="input" aria-label="Next invoice number" inputMode="numeric" style={{ width: 90, height: 40 }} defaultValue={settings.nextInvoiceNo} onBlur={(e) => { const n = parseAmount(e.target.value); if (n > 0) updateSettings({ nextInvoiceNo: Math.round(n) }) }} />
        </div>
        <div style={{ padding: '12px 0', borderBottom: '1px solid var(--line-3)' }}>
          <OptionGrid legend="Default GST" cols={5} value={String(settings.defaultGstRate)} onChange={(v) => updateSettings({ defaultGstRate: Number(v) })} options={['0', '5', '12', '18', '28'].map((g) => ({ value: g, label: g + '%' }))} />
        </div>
        <div className="line-row" style={{ flexWrap: 'wrap' }}>
          <span className="flex-1">
            <span className="line-row__title">Terms on bill</span>
            {!editTerms && <span className="line-row__sub">{settings.terms}</span>}
          </span>
          <button type="button" className="link-btn" onClick={() => { if (editTerms) { updateSettings({ terms }); toast('Terms saved') } setEditTerms(!editTerms) }}>{editTerms ? 'Save' : 'Edit'}</button>
          {editTerms && <Textarea rows={3} value={terms} onChange={(e) => setTerms(e.target.value)} aria-label="Terms on bill" style={{ width: '100%', marginTop: 8 }} />}
        </div>
        {(
          [
            ['Show UPI ID on bill', 'showUpiQr'],
            ['Show signature line', 'showSignature'],
          ] as const
        ).map(([label, key]) => (
          <div key={key} className="line-row">
            <span className="flex-1 line-row__title">{label}</span>
            <Switch small label={label} checked={settings[key]} onChange={(v) => updateSettings({ [key]: v } as Partial<Settings>)} />
          </div>
        ))}
      </section>

      <section aria-label="Saved work rates" className="section card">
        <div className="label-up" style={{ marginBottom: 6 }}>Saved work rates</div>
        {settings.savedLabourRates.length === 0 && <p className="eyebrow" style={{ margin: '6px 0' }}>None yet. Tick “Save this rate for next time” when you add work to a job card.</p>}
        {settings.savedLabourRates.map((r) => (
          <div key={r.name} className="line-row">
            <span className="flex-1 line-row__title">{r.name}</span>
            <span className="line-row__amt">{money(r.amount)}</span>
            <DeleteAction variant="icon" label={`Delete saved rate ${r.name}`} title={`Delete “${r.name}”?`} onDelete={() => { deleteLabourRate(r.name); toast('Saved rate deleted') }}>
              It won't show as a quick pick any more. Job cards that already use it don't change.
            </DeleteAction>
          </div>
        ))}
      </section>

      <section aria-label="Reminders" className="section card">
        <div className="label-up" style={{ marginBottom: 6 }}>Alerts</div>
        {toggles.map((t) => (
          <div key={t.label} className="line-row">
            <span className="flex-1">
              <span className="line-row__title">{t.label}</span>
              <span className="line-row__sub">{t.sub}</span>
            </span>
            <Switch small label={t.label} checked={t.on} onChange={t.set} />
          </div>
        ))}
      </section>

      <section id="templates" aria-label="WhatsApp message templates" className="section card stack-14">
        <div>
          <div className="label-up">WhatsApp message templates</div>
          <div className="eyebrow" style={{ marginTop: 4 }}>Use {'{name} {car} {plate} {total} {paid} {balance} {upi} {garage} {doc} {delivery}'}</div>
        </div>
        {(Object.keys(MESSAGE_LABEL) as MessageKind[]).map((k) => (
          <TemplateField key={k + settings.templates[k]} kind={k} value={settings.templates[k]} onSave={(v) => updateSettings({ templates: { ...settings.templates, [k]: v } })} />
        ))}
      </section>

      <section aria-label="App" className="section card stack-14">
        <div className="label-up">App</div>
        <OptionGrid legend="Language" cols={3} value={settings.language} onChange={(v) => { updateSettings({ language: v }); if (v !== 'en') toast('Hindi & Marathi screens are coming soon') }} options={[{ value: 'en', label: 'English' }, { value: 'hi', label: 'हिंदी' }, { value: 'mr', label: 'मराठी' }]} />
        <div className="row-between">
          <span style={{ fontSize: 14, fontWeight: 600 }}>PIN lock & staff logins</span>
          <Link to="/staff" className="link-btn">Manage</Link>
        </div>
        <Field label="Opening cash in drawer">
          {(id) => <input id={id} className="input" inputMode="numeric" defaultValue={settings.openingCash} onBlur={(e) => updateSettings({ openingCash: parseAmount(e.target.value) })} />}
        </Field>
      </section>

      <section aria-label="Data" className="section card stack">
        <div className="label-up">Data on this phone</div>
        <Link to="/backup" className="btn btn--outline btn--md"><Icon name="cloud" size={18} /> Backup & restore</Link>
        <button type="button" className="btn btn--md" style={{ background: 'var(--red-bg)', color: 'var(--red)' }} onClick={() => setConfirm(true)}><Icon name="trash" size={18} /> Start fresh (delete all data)</button>
      </section>

      {confirm && (
        <ConfirmSheet
          title="Delete all data?"
          confirmLabel="Delete everything"
          danger
          onClose={() => setConfirm(false)}
          onConfirm={() => {
            clearAll()
            toast('All data deleted')
            setConfirm(false)
          }}
        >
          Customers, jobs, bills, stock, staff and accounts are deleted. Take a backup first if you may need them.
        </ConfirmSheet>
      )}
    </div>
  )
}

function TemplateField({ kind, value, onSave }: { kind: MessageKind; value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value)
  return (
    <div className="field">
      <div className="row-between">
        <label htmlFor={'tpl-' + kind} className="field__label">{MESSAGE_LABEL[kind]}</label>
        <button type="button" className="link-btn" style={{ padding: 0 }} onClick={() => { onSave(DEFAULT_TEMPLATES[kind]); toast('Template reset') }}>Reset</button>
      </div>
      <Textarea id={'tpl-' + kind} rows={4} value={v} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && (onSave(v), toast('Template saved'))} />
    </div>
  )
}
