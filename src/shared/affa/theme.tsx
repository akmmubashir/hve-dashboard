import React from 'react'
import { Moon, Sun } from 'lucide-react'

export type ThemeMode = 'light' | 'dark'
const KEY = 'affa:theme'

export function savedTheme(): ThemeMode {
  try {
    const v = localStorage.getItem(KEY)
    if (v === 'light' || v === 'dark') return v
  } catch { /* storage blocked */ }
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(m: ThemeMode) {
  document.documentElement.dataset.theme = m
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', m === 'dark' ? '#0A120E' : '#F3F8F5')
}

export function useTheme(): [ThemeMode, () => void] {
  const [mode, setMode] = React.useState<ThemeMode>(() => savedTheme())
  React.useEffect(() => { applyTheme(mode) }, [mode])
  React.useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === KEY && (e.newValue === 'light' || e.newValue === 'dark')) setMode(e.newValue) }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])
  const toggle = React.useCallback(() => {
    setMode(m => {
      const n: ThemeMode = m === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem(KEY, n) } catch { /* ignore */ }
      return n
    })
  }, [])
  return [mode, toggle]
}

/** Day / night switch. `compact` gives the round icon used in headers. */
export function ThemeToggle({ className = '', label = true }: { className?: string; label?: boolean }) {
  const [mode, toggle] = useTheme()
  const dark = mode === 'dark'
  return (
    <button
      onClick={toggle}
      aria-label={dark ? 'Switch to day mode' : 'Switch to night mode'}
      title={dark ? 'Day mode' : 'Night mode'}
      className={`flex h-10 items-center gap-2 rounded-[12px] border border-border bg-card px-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-page hover:text-ink ${className}`}
    >
      {dark ? <Sun className="h-[18px] w-[18px] text-workshop" /> : <Moon className="h-[18px] w-[18px] text-primary" />}
      {label && <span className="hidden xl:inline">{dark ? 'Day' : 'Night'}</span>}
    </button>
  )
}
