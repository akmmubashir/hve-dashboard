// A tiny shared store: keeps prototype data (people, approvals, settings, job progress) alive while you move between
// screens, after a page reload, and in step with the Field App opened in another tab (same browser).
import { useCallback, useState, useSyncExternalStore } from 'react'

const PREFIX = 'affa:v1:'
const isObj = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Read a saved value; new object fields added later still get their default. */
export function loadSaved<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) return initial
    const v = JSON.parse(raw)
    return isObj(initial) && isObj(v) ? { ...initial, ...v } : (v as T)
  } catch { return initial }
}
export function save(key: string, v: unknown) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(v)) } catch { /* storage unavailable: keeps working until reload */ }
}

/** `key` saves the store in this browser. Without it the data lasts until the page is reloaded. */
export function createStore<T>(initial: T, key?: string) {
  let state = key ? loadSaved(key, initial) : initial
  const subs = new Set<() => void>()
  if (key && typeof window !== 'undefined') {
    window.addEventListener('storage', e => {
      if (e.key !== PREFIX + key || e.newValue === null) return
      state = loadSaved(key, initial)
      subs.forEach(f => f())
    })
  }
  return {
    get: () => state,
    set: (next: T | ((s: T) => T)) => {
      state = typeof next === 'function' ? (next as (s: T) => T)(state) : next
      if (key) save(key, state)
      subs.forEach(f => f())
    },
    subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } },
  }
}

export function useStore<T>(store: ReturnType<typeof createStore<T>>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

/** Like useState, but the result is still there after you leave the page or reload. */
export function useSaved<T>(key: string, initial: T): [T, (next: T | ((s: T) => T)) => void] {
  const [v, setV] = useState<T>(() => loadSaved(key, initial))
  const set = useCallback((next: T | ((s: T) => T)) => setV(old => { const n = typeof next === 'function' ? (next as (s: T) => T)(old) : next; save(key, n); return n }), [key])
  return [v, set]
}

/** Put every sample record back to how the prototype started. */
export function resetDemo() {
  try {
    Object.keys(localStorage).filter(k => k.startsWith(PREFIX) || k === 'affa-field-events').forEach(k => localStorage.removeItem(k))
    sessionStorage.removeItem('affa:role')
  } catch { /* ignore */ }
  location.hash = '#/login'
  location.reload()
}

/** Next number in a series, e.g. nextNo('EXP', 118) → EXP-0118. Survives reloads. */
export function nextNo(prefix: string, start: number, width = 4) {
  const all = loadSaved<Record<string, number>>('numbers', {})
  const n = all[prefix] ?? start
  save('numbers', { ...all, [prefix]: n + 1 })
  return `${prefix}-${String(n).padStart(width, '0')}`
}
