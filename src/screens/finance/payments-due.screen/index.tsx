import React, { useState } from 'react'
import { Banknote, Lock, Check } from 'lucide-react'
import { Card, Button, Pill } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useBillingPlans, type BillingPlan } from '../../../shared/affa/billingPlan'
import { usePayState, usePayments } from '../../../shared/affa/payments'
import { PaymentModal } from '../../../shared/affa/PaymentModal'
import { FinFrame, Fig, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

/** F16 · Payments due: every contract and direct hire, what is owed, what has arrived, and one button to record a payment. */
export default function F16PaymentsDue(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const plans = useBillingPlans()
  const pays = usePayments()
  const [pay, setPay] = useState<BillingPlan | null>(null)
  const recent = [...pays].reverse().slice(0, 8)
  return (
    <FinFrame active="paydue" crumb="Payments due" title="Payments due" sub="Money owed and received on each contract and direct hire. Record a payment here or on the contract." state={state}>
      <Card className="mb-6">
        <h3 className="text-[15px] font-semibold">Contracts and direct hires</h3>
        <p className="mb-3 text-[12px] text-muted">A payment pays the deposit first, then the oldest posted invoice. Anything left stays on account.</p>
        {plans.length === 0 && <p className="py-6 text-center text-[13px] text-muted">Nothing yet. A confirmed contract or direct hire appears here.</p>}
        <ul className="space-y-3">
          {plans.map(p => <Row key={p.id} p={p} onPay={() => setPay(p)} onOpen={() => ctx.navigate('F02')} />)}
        </ul>
      </Card>
      <Card>
        <h3 className="mb-2 text-[15px] font-semibold">Recent payments</h3>
        {recent.length === 0 ? <p className="text-[13px] text-muted">No payments recorded yet.</p> : (
          <ul className="divide-y divide-line text-[14px]">{recent.map(r => <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"><span className="min-w-0 flex-1"><span className="block">{r.customer} · {r.ref}</span><span className="block text-[12px] text-muted">{r.id} · {r.method} · {r.reference} · {r.date} · {r.by}</span></span><span className="tabular font-medium">{omr(r.amt)}</span></li>)}</ul>
        )}
      </Card>
      {pay && <PaymentModal contract={pay.ref} customer={pay.customer} onClose={() => setPay(null)} />}
    </FinFrame>
  )
}

function Row({ p, onPay, onOpen }: { p: BillingPlan; onPay: () => void; onOpen: () => void }) {
  const s = usePayState(p.ref)
  const waiting = p.status === 'new'
  return (
    <li className="rounded-[14px] border border-line p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0"><p className="text-[14px] font-semibold">{p.ref} · {p.customer}</p><p className="text-[12px] text-muted">{p.kind} · {p.summary}</p></div>
        <span className="flex flex-wrap gap-1.5">
          {waiting ? <Pill tone="amber">Billing not set up</Pill> : s.balance <= 0 && s.depositIn ? <Pill tone="green" icon={<Check className="h-3 w-3" />}>Nothing due</Pill> : <Pill tone="red">Due {omr(s.nextDue)}</Pill>}
          {s.deposit > 0 && (s.depositIn ? <Pill tone="green">Deposit in</Pill> : <Pill tone="amber" icon={<Lock className="h-3 w-3" />}>Deposit waiting</Pill>)}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[13px] sm:grid-cols-4">
        {[['Deposit', s.deposit ? `${omr(s.depositPaid)} of ${omr(s.deposit)}` : '—'], ['Invoiced (incl. VAT)', omr(s.invoiced)], ['Received', omr(s.received)], ['On account', omr(s.onAccount)]].map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="tabular font-medium">{v}</dd></div>)}
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="primary" icon={<Banknote className="h-3.5 w-3.5" />} onClick={onPay}>Record payment</Button>
        {waiting && <Button size="sm" onClick={onOpen}>Set up billing first</Button>}
      </div>
    </li>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: STATE_OPTIONS } }
