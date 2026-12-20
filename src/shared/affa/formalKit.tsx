// Formal rental flow (flow 8): ENQ-0418 → Q-0181 → approvals → customer acceptance → CT-2027-0151 → allocation → dispatch.
// Shared by R13 (enquiry & quote), R18 (contract & allocation), R05, R08, R14 and G04.
import React from 'react'
import { Check } from 'lucide-react'
import { type FormalStage, formalAtLeast } from './context'
import { omr } from './data'
import { settingsStore } from './settings'
import { createStore, useStore } from './store'
import { customerStore } from './registry'

/** What the customer asked for: the enquiry and the quote are the same record, so editing one edits the other. */
export type FormalNeed = { perLine?: boolean; custId: string; site: string; from: string; to: string; lines: { cls: string; qty: number; from?: string; to?: string }[]; op: string; contact: string; email: string }
const DEFAULT_NEED: FormalNeed = {
  custId: 'C-1064', site: 'Saham Bypass Km 22', from: '2027-02-01', to: '2027-04-30', op: 'affa',
  lines: [{ cls: 'Backhoe loader', qty: 1 }, { cls: 'Road roller', qty: 1 }], contact: 'Eng. Nabil Haddad', email: 'nabil.haddad@batinahcoastal.om',
}
export const formalNeedStore = createStore<FormalNeed>(DEFAULT_NEED, 'formalNeed')
// An earlier version had a separate customer-operator type. It is the same as equipment only.
if ((formalNeedStore.get().op as string) === 'customer') formalNeedStore.set(x => ({ ...x, op: 'equipment' }))
export const useFormalNeed = () => useStore(formalNeedStore)

/** Standard monthly rate card (OMR) and overtime per hour, by machine type. */
export const RATE_CARD: Record<string, { rate: number; ot: number; label: string }> = {
  Excavator: { rate: 2400, ot: 10, label: 'Excavator 20T' },
  'Mobile crane': { rate: 4200, ot: 18, label: 'Mobile crane 50T' },
  'Backhoe loader': { rate: 1350, ot: 7.5, label: 'Backhoe loader (JCB 3CX class)' },
  'Road roller': { rate: 1050, ot: 6, label: 'Road roller 10T' },
  Forklift: { rate: 900, ot: 5, label: 'Forklift 5T' },
  'Tar machine': { rate: 1600, ot: 8, label: 'Tar machine' },
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${String(d).padStart(2, '0')} ${MON[m - 1]} ${y}` }
export const monthsBetween = (from: string, to: string) => Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86400000 / 30))

export const FORMAL = {
  enquiry: 'ENQ-0418',
  quote: 'Q-0181',
  contract: 'CT-2027-0151',
  customer: 'Batinah Coastal Road JV',
  customerId: 'C-1064',
  contact: 'Eng. Nabil Haddad',
  email: 'nabil.haddad@batinahcoastal.om',
  site: 'Saham Bypass Km 22',
  from: '01 Feb 2027',
  to: '30 Apr 2027',
  months: 3,
  exec: 'Ahmed Al Balushi',
  creditLimit: 20000,
  creditUsed: 1450,
}

export type QuoteLine = { id: string; from: string; to: string; months: number; cls: string; withOp: string; rate: number; ot: number; free: number; total: number; note: string }
/** Quote lines built from the need: one per machine. Kept in place so every screen that imports it sees the change. */
export const LINES: QuoteLine[] = []
export let TRANSPORT = 0
const OPLABEL: Record<string, string> = { affa: 'with AAFA operator', hired: 'with hired operator', equipment: 'equipment only' }

/** Which formal rental we are on: 0 is Q-0181 / CT-2027-0151, each new one adds 1. */
export const formalSeq = createStore<{ n: number; max?: number }>({ n: 0, max: 0 }, 'formalSeq')
export type FormalDone = { quote: string; contract: string; enquiry: string; customer: string; site: string; need: string; from: string; to: string; value: number; stage: 'contract' | 'allocated' | 'lost'; exec: string; enquiryRef?: string }
/** Every formal rental that has finished (contract made or lost), kept in localStorage. */
export const formalArchive = createStore<FormalDone[]>([], 'formalArchive')
export const BLANK_NEED: FormalNeed = { custId: '', site: '', from: '2027-02-01', to: '2027-04-30', op: 'affa', lines: [{ cls: 'Backhoe loader', qty: 1 }], contact: '', email: '' }
const pad = (n: number) => String(n).padStart(4, '0')

function sync() {
  const n = formalNeedStore.get(), c = customerStore.get().find(x => x.id === n.custId), q = formalSeq.get().n
  Object.assign(FORMAL, {
    enquiry: `ENQ-${pad(418 + q)}`, quote: `Q-${pad(181 + q)}`, contract: `CT-2027-${pad(151 + q)}`,
    customerId: n.custId, customer: c?.name ?? '', site: n.site, contact: n.contact, email: n.email,
    from: longDate(n.lines.map(l => (n.perLine ? l.from ?? n.from : n.from)).reduce((a, b) => (a < b ? a : b), n.from)), to: longDate(n.lines.map(l => (n.perLine ? l.to ?? n.to : n.to)).reduce((a, b) => (a > b ? a : b), n.to)), months: monthsBetween(n.lines.map(l => (n.perLine ? l.from ?? n.from : n.from)).reduce((a, b) => (a < b ? a : b), n.from), n.lines.map(l => (n.perLine ? l.to ?? n.to : n.to)).reduce((a, b) => (a > b ? a : b), n.to)),
    creditLimit: !c || n.custId === 'C-1064' ? 20000 : c.limit, creditUsed: !c || n.custId === 'C-1064' ? 1450 : Math.max(0, c.overdue),
  })
  LINES.length = 0
  let i = 0
  for (const l of n.lines) for (let k = 0; k < l.qty; k++) {
    const r = RATE_CARD[l.cls] ?? { rate: 1000, ot: 6, label: l.cls }
    const lf = n.perLine ? l.from ?? n.from : n.from, lt = n.perLine ? l.to ?? n.to : n.to
    LINES.push({ id: `L${++i}`, from: lf, to: lt, months: monthsBetween(lf, lt), cls: r.label, withOp: OPLABEL[n.op] ?? '', rate: r.rate, ot: r.ot, free: 0, total: 0, note: '' })
  }
  TRANSPORT = LINES.length * 2 * 60
}
formalNeedStore.subscribe(sync); customerStore.subscribe(sync); formalSeq.subscribe(sync); sync()

/** The class a quote line belongs to, for allocation and availability. */
export const lineClass = (l: QuoteLine) => Object.keys(RATE_CARD).find(k => RATE_CARD[k].label === l.cls) ?? l.cls

/** RM approves every formal quote; a discount above the RM’s limit also needs the GM (AD03 “Rate below minimum”). */
export const rmLimit = () => settingsStore.get().rateLimit

export function quoteTotals(discount: number) {
  const rental = LINES.reduce((a, l) => a + l.rate * l.months, 0)
  const disc = Math.round(rental * discount * 10) / 1000
  const sub = rental - disc + TRANSPORT
  const vat = Math.round(sub * 50) / 1000
  return { rental, disc, sub, vat, total: sub + vat }
}

export function approvalRoute(discount: number) {
  return discount > rmLimit() ? ['Rental Manager', 'GM'] : ['Rental Manager']
}

export const STAGE_LABEL: Record<FormalStage, string> = {
  none: 'Not started', lost: 'Lost', draft: 'Quote draft', rejected: 'Returned for changes', withRm: 'With Rental Manager', withGm: 'With GM',
  approved: 'Approved — not sent', sent: 'Sent to customer', accepted: 'Accepted by customer', contract: 'Contract created', allocated: 'Allocated — ready to dispatch',
}

const STEPS: { label: string; reached: FormalStage }[] = [
  { label: 'Enquiry', reached: 'none' },
  { label: 'Quote', reached: 'draft' },
  { label: 'Approval', reached: 'withRm' },
  { label: 'Customer acceptance', reached: 'sent' },
  { label: 'Contract', reached: 'accepted' },
  { label: 'Allocation', reached: 'contract' },
  { label: 'Dispatch', reached: 'allocated' },
]
const DONE_AT: FormalStage[] = ['draft', 'withRm', 'approved', 'accepted', 'contract', 'allocated', 'allocated']

/** The seven steps of a formal rental. Done steps are green; the current one is indigo. */
export function FormalStepper({ stage }: { stage: FormalStage }) {
  return (
    <ol className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-2 rounded-[16px] border border-line bg-card px-4 py-3 text-[13px]">
      {STEPS.map((s, i) => {
        const done = formalAtLeast(stage, DONE_AT[i]) && !(i === 6) && !(i === 2 && stage === 'rejected')
        const current = !done && formalAtLeast(stage, s.reached)
        return (
          <li key={s.label} className="flex items-center gap-2">
            {i > 0 && <span className="h-px w-4 bg-line sm:w-6" />}
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[12px] font-semibold ${done ? 'bg-finance text-white' : current ? 'bg-primary text-white' : 'bg-page text-faint'}`}>
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={done ? 'text-ink' : current ? 'font-semibold text-ink' : 'text-faint'}>{s.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** One line of a quote or contract, with its 3-month value. */
export function LineRow({ l }: { l: QuoteLine }) {
  return (
    <div className="flex items-start justify-between gap-3 text-[13px]">
      <div className="min-w-0"><p className="font-medium">{l.cls} · {l.withOp}</p><p className="text-[12px] text-muted">{l.months} month{l.months === 1 ? '' : 's'} × {omr(l.rate)} · {longDate(l.from).slice(0, 6)} – {longDate(l.to).slice(0, 6)} · min 8 h/day, 26 days/month · OT {omr(l.ot)}/h</p></div>
      <span className="tabular shrink-0 font-medium">{omr(l.rate * l.months, { bare: true })}</span>
    </div>
  )
}

/** The units and operators picked at allocation, by quote line. Dispatch and the order list read it. */
export const formalAllocStore = createStore<{ unit: Record<string, string>; op: Record<string, string>; opName: Record<string, string> }>({ unit: {}, op: {}, opName: {} }, 'formalAlloc')
export const DEFAULT_ALLOC = { L1: { unit: 'JCB-036', op: 'jmathew', opName: 'Joseph Mathew' }, L2: { unit: 'RR-007', op: 'ravi', opName: 'Ravi Shankar' } } as Record<string, { unit: string; op: string; opName: string }>
export const needText = () => formalNeedStore.get().lines.map(l => `${l.qty} × ${l.cls}`).join(' + ')

/** A quote that is still being worked on, set aside so a new enquiry can start. Opening it again swaps it back in. */
export type Parked = { n: number; quote: string; enquiry: string; need: FormalNeed; stage: FormalStage; discount: number; alloc: { unit: Record<string, string>; op: Record<string, string>; opName: Record<string, string> } }
export const formalParked = createStore<Parked[]>([], 'formalParked')
const inFlight = (stage: FormalStage) => !['none', 'lost'].includes(stage) && !formalAtLeast(stage, 'contract')
function setAside(stage: FormalStage, discount: number) {
  const q = formalSeq.get().n
  formalParked.set(x => [...x.filter(p => p.n !== q), { n: q, quote: FORMAL.quote, enquiry: FORMAL.enquiry, need: formalNeedStore.get(), stage, discount, alloc: formalAllocStore.get() }])
}
const fileAway = (stage: FormalStage, discount: number, exec: string) => {
  const t = quoteTotals(discount)
  formalArchive.set(x => [...x, { quote: FORMAL.quote, contract: FORMAL.contract, enquiry: FORMAL.enquiry, customer: FORMAL.customer, site: FORMAL.site, need: needText(), from: FORMAL.from, to: FORMAL.to, value: t.sub, stage: stage === 'lost' ? 'lost' : stage === 'allocated' ? 'allocated' : 'contract', exec: FORMAL.exec || exec }])
}

/**
 * Start the next formal rental. A finished or lost one is filed in the archive; one still being worked on is set aside
 * (and can be reopened from Enquiries). A blank draft with no customer is simply replaced. Numbers always move on.
 */
export function beginFormal(stage: FormalStage, discount: number, exec: string, prefill?: Partial<FormalNeed>): 'ok' {
  const done = stage === 'lost' || formalAtLeast(stage, 'contract')
  if (done) fileAway(stage, discount, exec)
  else if (inFlight(stage) && (stage !== 'draft' || formalNeedStore.get().custId)) setAside(stage, discount)
  if (done || inFlight(stage)) {
    formalAllocStore.set({ unit: {}, op: {}, opName: {} })
    formalSeq.set(s => { const nx = Math.max(s.max ?? 0, s.n) + 1; return { n: nx, max: nx } })
  }
  formalNeedStore.set({ ...BLANK_NEED, ...prefill })
  return 'ok'
}

/** Bring a set-aside quote back as the current one. Returns the stage and discount to put back in the flags. */
export function reopenFormal(quote: string, stage: FormalStage, discount: number, exec: string): { stage: FormalStage; discount: number } | null {
  const p = formalParked.get().find(x => x.quote === quote)
  if (!p) return null
  if (stage === 'lost' || formalAtLeast(stage, 'contract')) fileAway(stage, discount, exec)
  else if (inFlight(stage) && (stage !== 'draft' || formalNeedStore.get().custId)) setAside(stage, discount)
  formalParked.set(x => x.filter(y => y.n !== p.n))
  formalAllocStore.set(p.alloc)
  formalNeedStore.set(p.need)
  formalSeq.set(s => ({ ...s, n: p.n }))
  return { stage: p.stage, discount: p.discount }
}
