/** Opens WhatsApp (app or web) with a prefilled message. */
export const openWhatsApp = (mobile: string | undefined, text: string): void => {
  const digits = (mobile ?? '').replace(/\D/g, '')
  const to = digits.length === 10 ? '91' + digits : digits
  const url = `https://wa.me/${to}?text=${encodeURIComponent(text)}`
  window.open(url, '_blank', 'noopener')
}

/** Fills {name}-style placeholders. */
export const fillTemplate = (tpl: string, vars: Record<string, string | number | undefined>): string =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`))

export const telHref = (mobile: string): string => 'tel:+91' + mobile.replace(/\D/g, '').slice(-10)
