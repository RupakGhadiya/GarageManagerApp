import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { useToastStore } from './toast-store'

export function ToastHost() {
  const items = useToastStore((s) => s.items)
  return createPortal(
    <div className="toast-wrap" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={'toast' + (t.tone === 'error' ? ' toast--error' : '') + (t.leaving ? ' toast--leaving' : '')}>
          <Icon name={t.tone === 'error' ? 'warn' : 'check'} size={18} />
          {t.text}
        </div>
      ))}
    </div>,
    document.getElementById('toast-root') ?? document.body,
  )
}
