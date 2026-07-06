import { createContext, useContext, useState, type ReactNode } from 'react'

// 주요 액션 후 토스트 (REQ-CM-05)
interface ToastState {
  show: (message: string) => void
}

const ToastContext = createContext<ToastState | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)

  const show = (message: string) => {
    setMsg(message)
    window.setTimeout(() => setMsg(null), 2200)
  }

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {msg && (
        <div
          role="status"
          className="fixed left-1/2 bottom-24 z-50 -translate-x-1/2 rounded-xl bg-ink/92 px-4 py-2.5 text-sm font-medium text-card shadow-lg"
          style={{ animation: 'omi-toast .25s ease-out' }}
        >
          {msg}
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast(): ToastState {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
