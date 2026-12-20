/**
 * Field app → office ERP bridge.
 * The two designs render separately, so submissions are written to localStorage
 * and broadcast; any ERP screen can read or subscribe to them.
 */
export type FieldEvent =
  | { kind: 'timesheet'; id: string; asset: string; hours: number; operator: string; startMeter?: number; endMeter?: number; normal?: number; ot?: number; offline: boolean; at: string }
  | { kind: 'issue'; id: string; asset: string; faults: string[]; unsafe: boolean; offline: boolean; at: string }
  | { kind: 'qc'; id: string; asset: string; result: 'pass' | 'fail'; operator: string; at: string }
  | { kind: 'mechanic'; id: string; action: 'start' | 'pause' | 'resume' | 'complete' | 'part' | 'removed' | 'inspect' | 'transport'; detail?: string; at: string }

const KEY = 'affa-field-events'
const CHANNEL = 'affa-field'

function now() {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Muscat' })
}

export function readFieldEvents(): FieldEvent[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as FieldEvent[] } catch { return [] }
}

type DistOmit<T> = T extends unknown ? Omit<T, 'at'> : never
type Input = DistOmit<FieldEvent>

export function sendFieldEvent(e: Input) {
  const ev = { ...e, at: now() } as FieldEvent
  try {
    // Idempotent per record + kind: a retry replaces, never duplicates.
    const list = readFieldEvents().filter(x => !(x.kind === ev.kind && x.id === ev.id && (x.kind !== 'mechanic' || (ev.kind === 'mechanic' && x.action === ev.action))))
    localStorage.setItem(KEY, JSON.stringify([...list, ev]))
  } catch { /* storage unavailable: prototype keeps working in-app */ }
  try { new BroadcastChannel(CHANNEL).postMessage(ev) } catch { /* not supported */ }
}

export function onFieldEvent(cb: (e: FieldEvent) => void): () => void {
  let ch: BroadcastChannel | null = null
  try { ch = new BroadcastChannel(CHANNEL); ch.onmessage = m => cb(m.data as FieldEvent) } catch { ch = null }
  const onStorage = (s: StorageEvent) => {
    if (s.key !== KEY || !s.newValue) return
    try { const l = JSON.parse(s.newValue) as FieldEvent[]; if (!ch && l.length) cb(l[l.length - 1]) } catch { /* ignore */ }
  }
  window.addEventListener('storage', onStorage)
  return () => { ch?.close(); window.removeEventListener('storage', onStorage) }
}

export function clearFieldEvents() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}
