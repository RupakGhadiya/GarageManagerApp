/** Download a text file (CSV, JSON) from the browser. */
export const downloadText = (filename: string, text: string, mime = 'text/plain'): void => {
  const blob = new Blob([text], { type: mime + ';charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const csvCell = (v: unknown): string => {
  const s = v === undefined || v === null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const toCSV = (rows: (string | number | undefined)[][]): string => '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\n')

/** Open a print window with a simple HTML document (used for PDF reports). */
export const printHtml = (title: string, bodyHtml: string): void => {
  const w = window.open('', '_blank')
  if (!w) return
  w.document.write(`<!doctype html><html><head><title>${title}</title><style>
    body{font-family:Inter,system-ui,sans-serif;color:#12161C;padding:24px;font-size:13px}
    h1{font-size:20px;margin:0 0 4px}p{color:#5B6472;margin:0 0 16px}
    table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #E4E7EC}
    th{background:#F4F5F7}td.n,th.n{text-align:right}
  </style></head><body>${bodyHtml}<script>window.onload=()=>{window.print()}</script></body></html>`)
  w.document.close()
}

export const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Read an image file and shrink it to a small JPEG data URL so it fits in local storage. */
export const fileToThumb = (file: File, max = 480): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.7))
    }
    img.onerror = reject
    img.src = url
  })

export const readFileText = (file: File): Promise<string> => file.text()
