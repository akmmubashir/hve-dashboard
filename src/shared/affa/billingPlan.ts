// What Finance needs the moment a hire or a contract is confirmed: what will be billed, when, any money up front,
// and how the customer stands on credit. Rental confirms; Finance sets up the billing from this plan.
import { createStore, useStore, nextNo } from './store'
import { invoiceStore, r3, vatOf, type Inv } from './invoices'
import { logAct } from './activity'
import { logAudit } from './auditLog'
import { omr } from './data'

export type PlanKind = 'Direct hire' | 'Formal contract'
export type BillingPlan = {
  id: string; ref: string; kind: PlanKind; customer: string
  /** What is being hired, in a line. */
  summary: string; start: string
  /** How it is billed: from approved timesheets, on return, or monthly. */
  basis: string
  /** Expected rental value ex VAT. Estimated until invoiced. */
  estimate: number
  /** Charged before or at dispatch: transport and mobilization. */
  upfront: [string, number][]
  /** Refundable security deposit, held and not income. */
  deposit: number
  /** The invoices expected, and when. */
  schedule: [string, string, number][]
  creditLimit: number; creditUsed: number
  by: string
  site?: string
  /** Direct hire: the customer pays before dispatch, or after the machine is back. */
  terms?: 'upfront' | 'return'
  /** What the main invoice waits for: the return, or approved timesheets. */
  billOn?: 'return' | 'timesheets'
  status: 'new' | 'set'
  /** The draft invoice made for the money up front. */
  inv?: string
}
export const billingPlanStore = createStore<BillingPlan[]>([], 'billingPlans')
export const useBillingPlans = () => useStore(billingPlanStore)

/** Rental calls this when a direct hire is confirmed or a formal contract is created. */
export function registerBilling(p: Omit<BillingPlan, 'id' | 'status'>): BillingPlan {
  if (billingPlanStore.get().some(x => x.ref === p.ref)) return billingPlanStore.get().find(x => x.ref === p.ref)!
  const plan: BillingPlan = { ...p, id: nextNo('BP', 1), status: 'new' }
  billingPlanStore.set(x => [plan, ...x])
  logAct({ kind: 'work', asset: '', tone: 'blue', text: `${p.ref} (${p.kind.toLowerCase()}) for ${p.customer} is confirmed. Set up its billing: ${p.summary}.`, ref: p.ref, people: ['Fatma Al Lawati'], actor: p.by })
  return plan
}

/** Finance accepts the plan. Money up front becomes one draft invoice; the rest bills as the schedule says. */
export function setUpBilling(id: string): string {
  const p = billingPlanStore.get().find(x => x.id === id); if (!p || p.status === 'set') return ''
  // The deposit is refundable and is not income, so it is not invoiced. Finance records it when it arrives.
  const lines: [string, number][] = [...p.upfront, ...(p.terms === 'upfront' ? [[`Hire paid in advance · ${p.summary}`, p.estimate] as [string, number]] : [])]
  let inv: string | undefined
  if (lines.length) {
    inv = nextNo('INV-2027', 303)
    const amt = r3(lines.reduce((a, l) => a + l[1], 0))
    const made: Inv = { id: inv, c: p.customer, contract: p.ref, date: '—', due: '—', amt, s: 'draft', g: 'draft', note: `Up front · ${p.ref}`, lines }
    invoiceStore.set(x => ({ ...x, added: [made, ...x.added] }))
  }
  billingPlanStore.set(x => x.map(y => (y.id === id ? { ...y, status: 'set', inv } : y)))
  if (inv && p.terms === 'upfront') rowInvoiceStore.set(x => ({ ...x, [id]: { ...x[id], 0: inv! } }))
  logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: 'Set up billing', rec: p.ref, diff: `${p.kind} · ${p.customer}` })
  logAct({ kind: 'work', asset: '', tone: 'green', text: `Billing is set up for ${p.ref}. ${inv ? `${inv} covers the money up front.` : 'Nothing is due up front.'} The rest bills as scheduled.`, ref: p.ref, people: [p.by, 'Salim Al Harthy'], actor: 'Fatma Al Lawati' })
  const dep = p.deposit > 0 ? ` The ${omr(p.deposit)} deposit is not invoiced: record it when it arrives.` : ''
  return (inv ? `Billing set up for ${p.ref}. Draft ${inv} holds ${lines.length} up-front line${lines.length === 1 ? '' : 's'}: post it from Invoices.` : `Billing set up for ${p.ref}. Nothing is due up front.`) + dep
}
/** The machine is back. A direct hire billed on return gets its final invoice drafted now, so Finance can post it and collect. */
export function billOnReturn(asset: string): string {
  const p = billingPlanStore.get().find(x => x.kind === 'Direct hire' && x.summary.startsWith(asset) && x.billOn === 'return')
  if (!p) return ''
  if (p.status === 'new') setUpBilling(p.id)
  if (rowInvoiceStore.get()[p.id]?.[0]) {
    logAct({ kind: 'work', asset, tone: 'blue', ref: p.ref, text: `${asset} is back from ${p.customer} (${p.ref}). It was paid up front: Finance settles any difference.`, people: ['Fatma Al Lawati', p.by], actor: p.by })
    return `${p.ref} was invoiced up front. Finance settles any difference.`
  }
  const m = invoiceRow(p.id, 0)
  logAct({ kind: 'work', asset, tone: 'blue', ref: p.ref, text: `${asset} is back from ${p.customer} (${p.ref}). The final invoice is drafted: post it and collect the payment.`, people: ['Fatma Al Lawati', p.by], actor: p.by })
  return m
}

/** Invoices made from a plan's schedule: plan id → row index → invoice number. */
export const rowInvoiceStore = createStore<Record<string, Record<number, string>>>({}, 'planInvoices')

/** Finance makes a draft invoice for one scheduled row (for example Month 1). */
export function invoiceRow(planId: string, idx: number): string {
  const p = billingPlanStore.get().find(x => x.id === planId); const row = p?.schedule[idx]
  if (!p || !row || p.status !== 'set' || rowInvoiceStore.get()[planId]?.[idx]) return ''
  const inv = nextNo('INV-2027', 303)
  const made: Inv = { id: inv, c: p.customer, contract: p.ref, date: '—', due: '—', amt: r3(row[2]), s: 'draft', g: 'draft', note: `${row[0]} · ${p.ref}`, lines: [[`${row[0]} · ${row[1]}`, row[2]]] }
  invoiceStore.set(x => ({ ...x, added: [made, ...x.added] }))
  rowInvoiceStore.set(x => ({ ...x, [planId]: { ...x[planId], [idx]: inv } }))
  logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: 'Made invoice from billing plan', rec: inv, diff: `${p.ref} · ${row[0]}` })
  return `${inv} drafted for ${row[0]} of ${p.ref}: ${r3(row[2]).toFixed(3)}. Post it from Invoices.`
}
/** What a customer paying up front owes before dispatch: hire and up-front charges with VAT, plus any deposit. */
export const advanceDue = (p: BillingPlan) => { const s = p.estimate + p.upfront.reduce((a, u) => a + u[1], 0); return r3(s + vatOf(s) + p.deposit) }
export const overCredit = (p: BillingPlan) => p.creditLimit > 0 && p.creditUsed + p.estimate + vatOf(p.estimate) > p.creditLimit
