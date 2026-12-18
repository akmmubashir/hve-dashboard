// Usage waiting to be invoiced. The billing queue, the finance dashboard and Rental's exceptions page read the same list.
import { createStore, useStore, nextNo } from './store'
import type { Flags } from './context'
import { invoiceStore, r3, type Inv } from './invoices'

export type Sheet = { id: string; c: string; a: string; date: string; h: number; rate: number; group: 'ready' | 'flagged' | 'awaiting' | 'schedule'; flag: string; isNew?: boolean; sent?: boolean }
const SHEETS: Sheet[] = [
  { id: 'TS-0084', c: 'Al Batinah Contracting LLC', a: 'JCB-031', date: '19 Jan', h: 9.5, rate: 16, group: 'awaiting', flag: 'Awaiting Rental Manager approval' },
  { id: 'TS-0077', c: 'Al Wusta Infra Co', a: 'FL-008', date: '15 Jan', h: 24, rate: 16, group: 'ready', flag: 'Approved 15 Jan · ready' },
  { id: 'TS-0086', c: 'Al Batinah Contracting LLC', a: 'EX-031', date: '18 Jan', h: 10, rate: 16, group: 'ready', flag: 'Approved 19 Jan · ready' },
  { id: 'TS-0088', c: 'Muscat Roads & Bridges', a: 'TM-003', date: '18 Jan', h: 12, rate: 18, group: 'ready', flag: 'Approved 19 Jan · ready' },
  { id: 'TS-0081', c: 'Muscat Roads & Bridges', a: 'RR-007', date: '14 Jan', h: 16, rate: 16, group: 'flagged', flag: 'Missing customer signature' },
  { id: 'TS-0083', c: 'Sohar Industrial Builders', a: 'EX-031', date: '16 Jan', h: 8, rate: 16, group: 'flagged', flag: 'Possible duplicate of TS-0082' },
  { id: 'TS-0091', c: 'Al Wusta Infra Co', a: 'RR-007', date: '19 Jan', h: 10, rate: 16, group: 'flagged', flag: 'Disputed: operator 10 h vs customer 8 h' },
  { id: 'TS-0085', c: 'Al Batinah Contracting LLC', a: 'JCB-031', date: '20 Jan', h: 8, rate: 16, group: 'awaiting', flag: 'Awaiting Rental Manager approval' },
  { id: 'TS-0079', c: 'Duqm Marine Works', a: 'EX-024', date: '17 Jan', h: 9, rate: 0, group: 'schedule', flag: 'Monthly contract · billed 31 Jan' },
]
export const billedStore = createStore<string[]>([], 'billed')
/** Flagged sheets Finance sent back, and the ones Rental has fixed since. */
export const sheetFixStore = createStore<Record<string, { s: 'asked' | 'fixed'; note: string }>>({}, 'sheetFix')

/** Sheets not on an invoice yet, with Rental's latest answer. */
export function useSheets(fl: Flags): Sheet[] {
  const billed = useStore(billedStore), fix = useStore(sheetFixStore)
  return SHEETS.filter(s => !billed.includes(s.id)).map(s => {
    if (s.id === 'TS-0084' && fl.timesheetApproved) return { ...s, group: 'ready', flag: 'New · approved and locked by Salim Al Harthy', isNew: true }
    const f = fix[s.id]
    return f?.s === 'fixed' ? { ...s, group: 'ready', flag: `Fixed by Rental · ${f.note}`, isNew: true } : f ? { ...s, sent: true, flag: `${s.flag} · with Rental` } : s
  })
}
export const billedHours = (ids: string[]) => SHEETS.filter(s => ids.includes(s.id)).reduce((a, s) => ({ h: a.h + s.h, v: a.v + s.h * s.rate }), { h: 0, v: 0 })

/** One draft invoice per customer. Returns the numbers made. */
export function buildInvoices(sheets: Sheet[]): string[] {
  const made: Inv[] = [...new Set(sheets.map(s => s.c))].map(c => {
    const own = sheets.filter(s => s.c === c)
    return { id: nextNo('INV-2027', 303), c, contract: own.map(s => s.id).join(', '), date: '—', due: '—', amt: r3(own.reduce((a, s) => a + s.h * s.rate, 0)), s: 'draft', g: 'draft', note: `${own.length} approved timesheet${own.length === 1 ? '' : 's'}`, lines: own.map(s => [`${s.a} · ${s.date} · ${s.h} h × ${s.rate.toFixed(3)}`, r3(s.h * s.rate)]) }
  })
  invoiceStore.set(x => ({ ...x, added: [...made, ...x.added] }))
  billedStore.set(b => [...b, ...sheets.map(s => s.id)])
  return made.map(m => m.id)
}
