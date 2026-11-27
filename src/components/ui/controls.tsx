import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Icon } from './Icon'

/* ------------------------------- Field ------------------------------- */

interface FieldProps {
  label: ReactNode
  hint?: ReactNode
  error?: string
  className?: string
  children: (id: string) => ReactNode
}

/** Label + control + error. The child receives the generated id for the control. */
export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId()
  return (
    <div className={'field' + (className ? ' ' + className : '')}>
      <label htmlFor={id} className="field__label">
        {label} {hint && <span className="field__hint">{hint}</span>}
      </label>
      {children(id)}
      {error && <span className="field__error">{error}</span>}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
export const Input = ({ className, invalid, ...p }: InputProps) => (
  <input className={'input' + (invalid ? ' input--error' : '') + (className ? ' ' + className : '')} aria-invalid={invalid || undefined} {...p} />
)
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={'input' + (className ? ' ' + className : '')} {...p} />
)
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={'input' + (className ? ' ' + className : '')} {...p} />
)

/** Text field with label in one line. */
export function TextField(
  props: { label: ReactNode; hint?: ReactNode; error?: string; className?: string } & Omit<InputProps, 'id'>,
) {
  const { label, hint, error, className, ...rest } = props
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(id) => <Input id={id} invalid={!!error} {...rest} />}
    </Field>
  )
}

export function SearchInput({ label, ...p }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className="search">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="search" size={18} className="search__icon" />
      <input id={id} type="search" className="input input--search" {...p} />
    </div>
  )
}

/* ---------------------------- Choice controls ---------------------------- */

export interface Option<T extends string> {
  value: T
  label: ReactNode
  sub?: ReactNode
}

/** Grid of toggle buttons with a single selection. */
export function OptionGrid<T extends string>({
  options,
  value,
  onChange,
  cols = 3,
  legend,
  className = 'opt',
}: {
  options: Option<T>[]
  value: T | undefined
  onChange: (v: T) => void
  cols?: number
  legend?: ReactNode
  className?: string
}) {
  return (
    <fieldset>
      {legend && <legend>{legend}</legend>}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 8 }}>
        {options.map((o) => (
          <button key={o.value} type="button" className={className} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
            {o.label}
            {o.sub && <span className="opt__sub">{o.sub}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Wrapping pills; single or multi select. */
export function ChipSelect<T extends string>({
  options,
  selected,
  onToggle,
  legend,
  soft,
}: {
  options: Option<T>[]
  selected: T[]
  onToggle: (v: T) => void
  legend?: ReactNode
  soft?: boolean
}) {
  return (
    <fieldset>
      {legend && <legend>{legend}</legend>}
      <div className="wrap">
        {options.map((o) => (
          <button key={o.value} type="button" className={'chip' + (soft ? ' chip--soft' : '')} aria-pressed={selected.includes(o.value)} onClick={() => onToggle(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Horizontal filter tabs (pills). */
export function FilterTabs<T extends string>({ options, value, onChange, label }: { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="scroll-x">
      {options.map((o) => (
        <button key={o.value} role="tab" type="button" className="chip" aria-selected={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** iOS-style segmented control. */
export function Segmented<T extends string>({ options, value, onChange, label, small }: { options: Option<T>[]; value: T; onChange: (v: T) => void; label: string; small?: boolean }) {
  return (
    <div role="tablist" aria-label={label} className={'seg' + (small ? ' seg--sm' : '')}>
      <span
        className="seg__thumb"
        aria-hidden="true"
        style={{
          width: `calc((100% - 8px - ${(options.length - 1) * 4}px) / ${options.length})`,
          transform: `translateX(calc(${Math.max(0, options.findIndex((o) => o.value === value))} * (100% + 4px)))`,
        }}
      />
      {options.map((o) => (
        <button key={o.value} role="tab" type="button" className="seg__btn" aria-selected={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label, small }: { checked: boolean; onChange: (v: boolean) => void; label: string; small?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={'switch' + (small ? ' switch--sm' : '')} onClick={() => onChange(!checked)}>
      <span className="switch__knob" />
    </button>
  )
}

export function QtyStepper({ value, onChange, min = 0, step = 1, small, label = 'quantity' }: { value: number; onChange: (v: number) => void; min?: number; step?: number; small?: boolean; label?: string }) {
  return (
    <div className={'qty' + (small ? ' qty--sm' : '')}>
      <button type="button" className="qty__btn" aria-label={`Less ${label}`} onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))}>
        −
      </button>
      <span className="qty__val" aria-live="polite">
        {value}
      </span>
      <button type="button" className="qty__btn" aria-label={`More ${label}`} onClick={() => onChange(+(value + step).toFixed(2))}>
        +
      </button>
    </div>
  )
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  )
}
