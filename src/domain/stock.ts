import type { Part } from './types'

export const isLow = (p: Pick<Part, 'qty' | 'min'>): boolean => p.qty < p.min
export const marginPct = (p: Pick<Part, 'buy' | 'sell'>): number => (p.buy > 0 ? Math.round(((p.sell - p.buy) / p.buy) * 100) : 0)
export const stockValue = (parts: Part[]): number => parts.reduce((s, p) => s + Math.max(0, p.qty) * p.buy, 0)
/** Quantity that brings stock back to 2× the minimum. */
export const suggestedReorder = (p: Pick<Part, 'qty' | 'min'>): number => Math.max(0, p.min * 2 - p.qty)
/** 0–100 for the stock bar, where 2× min is full. */
export const stockBarPct = (p: Pick<Part, 'qty' | 'min'>): number =>
  Math.max(4, Math.min(100, Math.round((p.qty / Math.max(1, p.min * 2)) * 100)))
