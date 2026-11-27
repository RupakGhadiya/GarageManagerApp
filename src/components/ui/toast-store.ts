import { create } from 'zustand'

interface ToastItem {
  id: number
  text: string
  tone: 'ok' | 'error'
  leaving?: boolean
}
interface ToastState {
  items: ToastItem[]
  push: (text: string, tone?: ToastItem['tone']) => void
}

export const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (text, tone = 'ok') => {
    const id = Date.now() + Math.random()
    set((s) => ({ items: [...s.items.slice(-2), { id, text, tone }] }))
    setTimeout(() => set((s) => ({ items: s.items.map((t) => (t.id === id ? { ...t, leaving: true } : t)) })), 2400)
    setTimeout(() => set((s) => ({ items: s.items.filter((t) => t.id !== id) })), 2620)
  },
}))

/** Show a short confirmation message. Callable from anywhere. */
export const toast = (text: string, tone?: ToastItem['tone']) => useToastStore.getState().push(text, tone)

