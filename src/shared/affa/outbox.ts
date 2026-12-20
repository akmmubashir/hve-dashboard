// What the phone sends to the office. Without a connection it waits here and goes out by itself when the signal is back.
import { createStore } from './store'
import { sendFieldEvent } from './fieldBridge'
import { addJob, boardStore } from './jobBoard'

export type Report =
  | { kind: 'issue'; job: string; asset: string; faults: string[]; note: string; unsafe: boolean; by: string }
  | { kind: 'timesheet'; id: string; asset: string; hours: number; operator: string; startMeter?: number; endMeter?: number; normal?: number; ot?: number }
export const outbox = createStore<Report[]>([], 'phoneOutbox')

/** Hands one report to the office and returns its record number there. */
function deliver(r: Report): string {
  if (r.kind === 'timesheet') { sendFieldEvent({ ...r, offline: false }); return r.id }
  let id = r.job
  // Sunil's JCB-031 report is already on the board as a sample; any other report opens a new job card.
  if (id === 'JOB-0093' && boardStore.get().some(x => x.id === id)) boardStore.set(x => x.map(y => (y.id === id ? { ...y, note: `${r.faults.join(', ')}. ${r.note}` } : y)))
  else id = addJob({ asset: r.asset, name: `${r.faults.join(', ')}, reported from mobile`, prio: r.unsafe ? 'P1' : 'P2', site: true, isNew: true, from: r.by, note: r.note, blocker: r.unsafe ? 'Unsafe — not inspected' : 'Not inspected' }, { unsafe: r.unsafe }).id
  sendFieldEvent({ kind: 'issue', id, asset: r.asset, faults: r.faults, unsafe: r.unsafe, offline: false })
  return id
}
/** Sends now, or keeps the report on the phone. Returns the office number once it is sent. */
export function submitReport(r: Report, online: boolean): string | undefined {
  if (online) return deliver(r)
  outbox.set(x => [...x, r])
  return undefined
}
export function flushOutbox(): string[] {
  const waiting = outbox.get()
  if (waiting.length) outbox.set([])
  return waiting.map(deliver)
}
