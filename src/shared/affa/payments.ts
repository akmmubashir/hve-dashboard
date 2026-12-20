// One place for money received on a contract or direct hire. Finance records a payment against the contract;
// the system pays the deposit first, then the oldest posted invoices, and anything left stays "on account".
import { createStore, useStore, nextNo } from './store'
import { allInvoices, invoiceStore, patchInv, r3, vatOf, type Inv } from './invoices'
import { billingPlanStore } from './billingPlan'
import { postJournal } from './books'
import { logAct } from './activity'
import { logAudit } from './auditLog'
import { omr } from './data'

export type Pay = { id: string; ref: string; customer: string; amt: number; method: string; reference: string; date: string; by: string }
export const paymentStore = createStore<Pay[]>([], 'payments')
export const METHODS = ['Bank transfer', 'Cash', 'Cheque']

const OURS = 'Paid ·'
/** A posted invoice that still takes money, or one this module marked paid. */
const payable = (i: Inv) => ['posted', 'overdue'].includes(i.g) || (i.g === 'paid' && i.note.startsWith(OURS))
const dueOf = (i: Inv) => r3(i.amt + vatOf(i.amt))

export type Alloc = { deposit: number; depositPaid: number; invs: { id: string; due: number; paid: number }[]; onAccount: number }
/** How `total` received on `ref` is shared out: deposit first, then the oldest posted invoices. */
export function allocate(ref: string, total: number): Alloc {
  const deposit = billingPlanStore.get().find(p => p.ref === ref)?.deposit ?? 0
  let rem = r3(total)
  const depositPaid = Math.min(rem, deposit); rem = r3(rem - depositPaid)
  const invs = allInvoices().filter(i => i.contract === ref && payable(i)).sort((a, b) => a.id.localeCompare(b.id)).map(i => {
    const due = dueOf(i), paid = Math.min(rem, due); rem = r3(rem - paid)
    return { id: i.id, due, paid }
  })
  return { deposit, depositPaid, invs, onAccount: rem }
}

export const receivedOn = (ref: string) => r3(paymentStore.get().filter(p => p.ref === ref).reduce((a, p) => a + p.amt, 0))
export type PayState = Alloc & { received: number; invoiced: number; balance: number; nextDue: number; depositIn: boolean; plan?: { estimate: number } }
export function payState(ref: string): PayState {
  const received = receivedOn(ref), a = allocate(ref, received)
  const invoiced = r3(a.invs.reduce((s, i) => s + i.due, 0))
  const balance = r3(a.invs.reduce((s, i) => s + (i.due - i.paid), 0))
  const nextDue = r3(a.deposit - a.depositPaid + balance)
  return { ...a, received, invoiced, balance, nextDue, depositIn: a.deposit > 0 ? a.depositPaid >= a.deposit : true, plan: billingPlanStore.get().find(p => p.ref === ref) }
}
/** Re-reads the payments for a contract. Fully paid invoices are marked paid; part-paid ones say how much is left. */
export function syncPayments(ref: string) {
  const a = allocate(ref, receivedOn(ref)), last = paymentStore.get().filter(p => p.ref === ref).at(-1)
  for (const x of a.invs) {
    if (x.paid >= x.due && x.due > 0) patchInv(x.id, { s: 'received', g: 'paid', note: `${OURS} ${last?.method ?? 'received'} ${last?.date ?? ''}`.trim() })
    else if (x.paid > 0) patchInv(x.id, { note: `Part paid · ${omr(x.paid)} of ${omr(x.due)}` })
  }
}
export function usePayState(ref: string): PayState {
  useStore(paymentStore); useStore(invoiceStore); useStore(billingPlanStore)
  return payState(ref)
}

export function recordPayment(p: { ref: string; customer: string; amt: number; method: string; reference: string; by: string }): string {
  const before = payState(p.ref)
  const pay: Pay = { id: nextNo('RCT-2027', 1), ref: p.ref, customer: p.customer, amt: r3(p.amt), method: p.method, reference: p.reference, date: '20 Jan', by: p.by }
  paymentStore.set(x => [...x, pay])
  syncPayments(p.ref)
  const after = payState(p.ref)
  const dep = r3(after.depositPaid - before.depositPaid), rest = r3(pay.amt - dep)
  const bank = p.method === 'Cash' ? '1010 Cash' : '1000 Bank'
  const jv = postJournal(`${pay.id} ${p.customer}`, 'Receipt', [[bank, dep, '2300 Customer deposits'], [bank, rest, '1200 Receivables']])
  logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: 'Recorded payment', rec: pay.id, diff: `${omr(pay.amt)} · ${p.ref} · ${p.method} · ${jv}` })
  const plan = after.plan ? billingPlanStore.get().find(x => x.ref === p.ref) : undefined
  const depDone = !before.depositIn && after.depositIn && after.deposit > 0
  logAct({ kind: 'work', asset: '', tone: 'green', ref: p.ref, text: `${omr(pay.amt)} received from ${p.customer} on ${p.ref} (${p.method}).${depDone ? ' The deposit is in: dispatch is unlocked.' : ''}`, people: [plan?.by ?? 'Ahmed Al Balushi', 'Salim Al Harthy', 'Ahmed Al Balushi'].filter((n, i, l) => l.indexOf(n) === i), actor: 'Fatma Al Lawati' })
  const paid = after.invs.filter(i => i.paid >= i.due && i.due > 0).map(i => i.id)
  return `${pay.id}: ${omr(pay.amt)} recorded on ${p.ref}.${dep > 0 ? ` ${omr(dep)} deposit.` : ''}${paid.length ? ` Paid: ${paid.join(', ')}.` : ''}${after.onAccount > 0 ? ` ${omr(after.onAccount)} is on account.` : ''} Journal ${jv}.`
}
export const usePayments = () => useStore(paymentStore)
