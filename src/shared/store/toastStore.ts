import { create } from 'zustand'
import { createId } from '@/shared/lib/utils'

export type ToastTone = 'default' | 'success' | 'warning' | 'danger'

export interface Toast {
  id: string
  message: string
  description?: string
  tone: ToastTone
  duration: number
}

interface ToastState {
  toasts: Toast[]
  push: (message: string, options?: { description?: string; tone?: ToastTone; duration?: number }) => string
  dismiss: (id: string) => void
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (message, options = {}) => {
    const id = createId('toast')
    const toast: Toast = {
      id,
      message,
      description: options.description,
      tone: options.tone ?? 'default',
      duration: options.duration ?? 3200,
    }
    set((state) => ({ toasts: [...state.toasts.slice(-2), toast] }))
    window.setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) }))
    }, toast.duration)
    return id
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
}))

export function toast(message: string, options?: { description?: string; tone?: ToastTone; duration?: number }) {
  return useToastStore.getState().push(message, options)
}
