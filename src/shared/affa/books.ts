// The general ledger: journals added in the app, and whether January is still open for posting.
import { createStore, useStore, nextNo } from './store'

export type Jv = { id: string; date: string; text: string; src: string; s: string; lines: [string, number, string][] }
export type Saved = Jv & { req?: string; reverseOn?: string }
export type Rec = { id: string; text: string; dr: string; cr: string; amt: number; when: string; ends: string }
export const ledgerStore = createStore<{ added: Saved[]; reversed: string[]; recurring: Rec[]; ran: string[] }>({ added: [], reversed: [], recurring: [], ran: [] }, 'ledger')
export const nextJv = () => nextNo('JV-2027', 632)

/** Post a journal made by another screen (an invoice, a credit note). Returns its number. */
export function postJournal(text: string, src: string, lines: Jv['lines']) {
  const id = nextJv()
  ledgerStore.set(b => ({ ...b, added: [{ id, date: '20 Jan', text, src, s: 'locked', lines: lines.filter(l => l[1] > 0) }, ...b.added] }))
  return id
}

/** January 2027: open until the GM approves the lock. */
export const periodStore = createStore<{ locked: boolean }>({ locked: false }, 'period')
export const usePeriod = () => useStore(periodStore)
export const PERIOD_LOCKED = 'January 2027 is locked, so nothing can be posted into it. Ask to reopen it in Period close.'
/** True (and says why) when posting must stop. */
export function postingBlocked(toast: (msg: string, tone?: 'info' | 'warn' | 'success') => void) {
  if (!periodStore.get().locked) return false
  toast(PERIOD_LOCKED, 'warn')
  return true
}
