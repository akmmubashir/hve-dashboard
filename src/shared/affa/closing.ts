// The steps that close January 2027. Period close works on them; the finance dashboard shows how far they are.
import { createStore, useStore } from './store'
import type { ScreenKey } from './context'

export type Step = { k: string; t: string; done: boolean; who: string; whoName: string; when?: string; block?: string; to?: ScreenKey; cta?: string; amt?: number; basis?: 'Invoiced' | 'Recognized' | 'Collected' | 'Estimated' }
const STEPS: Step[] = [
  { k: 'inv', t: 'Post all approved invoices', done: true, who: 'fatma', whoName: 'Fatma Al Lawati', when: 'Done 18 Jan', amt: 18450, basis: 'Invoiced' },
  { k: 'dep', t: 'Depreciation run', done: true, who: 'fatma', whoName: 'Fatma Al Lawati', when: 'JV-2027-0598 · 15 Jan', amt: 9840, basis: 'Recognized' },
  { k: 'pay', t: 'Payroll accounting', done: true, who: 'fatma', whoName: 'Fatma Al Lawati', when: 'JV-2027-0602 · 15 Jan', amt: 21400, basis: 'Recognized' },
  { k: 'stock', t: 'Inventory valuation', done: true, who: 'maryam', whoName: 'Maryam Al Zadjali', when: 'Signed off 19 Jan' },
  { k: 'bank', t: 'Bank reconciliation', done: false, who: 'fatma', whoName: 'Fatma Al Lawati', block: '6 unreconciled lines on Bank Muscat 0123', to: 'F06', cta: 'Reconcile' },
  { k: 'ic', t: 'Intercompany matching', done: false, who: 'fatma', whoName: 'Fatma Al Lawati', block: 'JV-2027-0615 crane hire not yet confirmed by AFFA Logistics & Cranes', to: 'F07', cta: 'Open journal', amt: 1200, basis: 'Recognized' },
  { k: 'vat', t: 'VAT return review (Oman)', done: false, who: 'fatma', whoName: 'Fatma Al Lawati', block: '4 VAT exceptions on the Q4 2026 return', to: 'F09', cta: 'Review VAT' },
]
export const closeStore = createStore<string[]>([], 'closeSteps')
export function useCloseSteps(): Step[] {
  const ticked = useStore(closeStore)
  return STEPS.map(s => (ticked.includes(s.k) ? { ...s, done: true, when: 'Done 20 Jan' } : s))
}
