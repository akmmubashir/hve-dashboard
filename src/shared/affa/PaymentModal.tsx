import React, { useState } from 'react'
import { Banknote } from 'lucide-react'
import { Modal, Field, Button, inputCls } from './ui'
import { Select } from '../../components/ui/select'
import { useAffa, asker } from './context'
import { postingBlocked } from './books'
import { omr } from './data'
import { allocate, usePayState, recordPayment, METHODS } from './payments'
import { r3 } from './invoices'

/** One form to record money received on a contract or direct hire. It shows what the payment will cover before saving. */
export function PaymentModal({ contract, customer, onClose }: { contract: string; customer: string; onClose: () => void }) {
  const ctx = useAffa()
  const s = usePayState(contract)
  const [amt, setAmt] = useState(s.nextDue > 0 ? String(s.nextDue) : '')
  const [method, setMethod] = useState(METHODS[0])
  const [reference, setReference] = useState('')
  const [tried, setTried] = useState(false)
  const n = r3(Number(amt) || 0)
  const a = allocate(contract, r3(s.received + n))
  const covers = [
    ...(a.depositPaid > s.depositPaid ? [`Deposit ${omr(r3(a.depositPaid - s.depositPaid))}`] : []),
    ...a.invs.map((i, k) => ({ id: i.id, add: r3(i.paid - (s.invs[k]?.paid ?? 0)), full: i.paid >= i.due })).filter(x => x.add > 0).map(x => `${x.id} ${omr(x.add)}${x.full ? ' (paid in full)' : ' (part)'}`),
    ...(a.onAccount > s.onAccount ? [`On account ${omr(r3(a.onAccount - s.onAccount))}`] : []),
  ]
  const err = !(n > 0) ? 'Enter the amount received.' : !reference.trim() ? 'Add the transfer or cheque reference.' : ''
  const save = () => {
    setTried(true)
    if (err || postingBlocked(ctx.toast)) return
    const me = asker(ctx.role)
    const m = recordPayment({ ref: contract, customer, amt: n, method, reference: reference.trim(), by: me.by })
    onClose(); ctx.toast(m)
  }
  return (
    <Modal open onClose={onClose} title="Record payment" sub={`${contract} · ${customer}`} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="success" icon={<Banknote className="h-4 w-4" />} onClick={save}>Record payment</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-center text-[12px]">
          {[['Deposit', s.deposit ? `${omr(s.depositPaid)} / ${omr(s.deposit)}` : 'None'], ['Invoiced', omr(s.invoiced)], ['Balance', omr(r3(s.nextDue))]].map(([k, v]) => <div key={k} className="rounded-[10px] bg-page p-2"><p className="text-muted">{k}</p><p className="tabular font-semibold">{v}</p></div>)}
        </div>
        <Field label="Amount received (OMR)" required error={tried && !(n > 0) ? 'Enter the amount received.' : undefined}><input type="number" min={0} value={amt} onChange={e => setAmt(e.target.value)} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Method"><Select value={method} onChange={e => setMethod(e.target.value)} className={inputCls}>{METHODS.map(m => <option key={m} value={m}>{m}</option>)}</Select></Field>
          <Field label="Reference" required error={tried && n > 0 && !reference.trim() ? 'Add the reference.' : undefined}><input value={reference} onChange={e => setReference(e.target.value)} className={inputCls} placeholder="Transfer or cheque no." /></Field>
        </div>
        <div className="rounded-[12px] border border-line p-3 text-[13px]">
          <p className="mb-1 text-[12px] font-semibold text-muted">This payment covers</p>
          {covers.length ? <ul className="space-y-0.5">{covers.map(c => <li key={c}>{c}</li>)}</ul> : <p className="text-muted">Nothing yet. The deposit comes first, then the oldest posted invoice.</p>}
          {s.invs.length === 0 && s.deposit === 0 && <p className="mt-2 text-[12px] text-muted">No posted invoice yet, so this is held on account until one is posted.</p>}
        </div>
      </div>
    </Modal>
  )
}

/** A short money summary for a contract or direct hire. Finance and the GM can record a payment from it; everyone else just sees where it stands. */
export function PayStrip({ contract, customer }: { contract: string; customer: string }) {
  const ctx = useAffa()
  const s = usePayState(contract)
  const [open, setOpen] = useState(false)
  const can = ctx.role === 'fm' || ctx.role === 'gm'
  const waiting = !s.plan
  return (
    <div className="rounded-[14px] border border-line bg-card p-4 text-[13px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">Payments</p>
        <span className="text-[12px] text-muted">{waiting ? 'Finance has not set up billing yet' : s.deposit > 0 && !s.depositIn ? 'Deposit not received' : s.balance > 0 ? `${omr(s.balance)} due` : 'Nothing due'}</span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
        {[['Deposit', s.deposit ? `${omr(s.depositPaid)} of ${omr(s.deposit)}` : '—'], ['Invoiced', omr(s.invoiced)], ['Received', omr(s.received)], ['On account', omr(s.onAccount)]].map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="tabular font-medium">{v}</dd></div>)}
      </dl>
      {can && <Button size="sm" variant="success" className="mt-3" icon={<Banknote className="h-3.5 w-3.5" />} onClick={() => setOpen(true)}>Record payment</Button>}
      {open && <PaymentModal contract={contract} customer={customer} onClose={() => setOpen(false)} />}
    </div>
  )
}
