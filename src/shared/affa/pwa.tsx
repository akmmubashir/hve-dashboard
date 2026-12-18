import React from 'react'
import { Download, WifiOff } from 'lucide-react'

/** Registers the service worker (production builds only — in development it would hide your changes). */
export function registerSW() {
  if (!('serviceWorker' in navigator) || !(import.meta as any).env?.PROD) return
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}

type Evt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: Evt | null = null
const subs = new Set<() => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e as Evt; subs.forEach(f => f()) })
  window.addEventListener('appinstalled', () => { deferred = null; subs.forEach(f => f()) })
}
const standalone = () => typeof matchMedia === 'function' && (matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true)

export function useInstall() {
  const [, bump] = React.useState(0)
  React.useEffect(() => { const f = () => bump(n => n + 1); subs.add(f); return () => { subs.delete(f) } }, [])
  return { canInstall: !!deferred && !standalone(), install: async () => { if (!deferred) return; await deferred.prompt(); deferred = null; bump(n => n + 1) } }
}

export function InstallButton({ className = '' }: { className?: string }) {
  const { canInstall, install } = useInstall()
  if (!canInstall) return null
  return <button onClick={install} className={className}><Download className="h-4 w-4" />Install app</button>
}

/** A thin bar when the device has no connection. */
export function OfflineBar() {
  const [on, setOn] = React.useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  React.useEffect(() => {
    const u = () => setOn(true), d = () => setOn(false)
    window.addEventListener('online', u); window.addEventListener('offline', d)
    return () => { window.removeEventListener('online', u); window.removeEventListener('offline', d) }
  }, [])
  if (on) return null
  return <div role="status" className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 bg-workshop-ink px-3 py-1.5 text-[12px] font-medium text-white"><WifiOff className="h-3.5 w-3.5" />You are offline. What you did is saved on this device.</div>
}
