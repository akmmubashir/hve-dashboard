// Formal rental flow (flow 8): ENQ-0418 → Q-0181 → approvals → customer acceptance → CT-2027-0151 → allocation → dispatch.
// Shared by R13 (enquiry & quote), R18 (contract & allocation), R05, R08, R14 and G04.
import React from 'react'
import { Check } from 'lucide-react'
import { type FormalStage, formalAtLeast } from './context'
import { omr } from './data'
import { settingsStore } from './settings'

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

export type QuoteLine = { id: string; cls: string; withOp: string; rate: number; ot: number; free: number; total: number; note: string }

export const LINES: QuoteLine[] = [
  { id: 'L1', cls: 'Backhoe loader (JCB 3CX class)', withOp: 'with AFFA operator', rate: 1350, ot: 7.5, free: 2, total: 4, note: 'JCB-031 free from 27 Jan · JCB-036 free (Muscat)' },
  { id: 'L2', cls: 'Road roller 10T', withOp: 'with AFFA operator', rate: 1050, ot: 6, free: 1, total: 2, note: 'RR-007 free from 25 Jan' },
]

/** Transport: low-bed both ways for each machine. */
export const TRANSPORT = LINES.length * 2 * 60

/** RM approves every formal quote; a discount above the RM’s limit also needs the GM (AD03 “Rate below minimum”). */
export const rmLimit = () => settingsStore.get().rateLimit

export function quoteTotals(discount: number) {
  const rental = LINES.reduce((a, l) => a + l.rate * FORMAL.months, 0)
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
    <ol className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-2 rounded-[16px] border border-line bg-white px-4 py-3 text-[13px]">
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
      <div className="min-w-0"><p className="font-medium">{l.cls} · {l.withOp}</p><p className="text-[12px] text-muted">{FORMAL.months} months × {omr(l.rate)} · min 8 h/day, 26 days/month · OT {omr(l.ot)}/h</p></div>
      <span className="tabular shrink-0 font-medium">{omr(l.rate * FORMAL.months, { bare: true })}</span>
    </div>
  )
}
