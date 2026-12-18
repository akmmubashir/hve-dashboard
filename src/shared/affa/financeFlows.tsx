// Finance flows that post money: write-off (F04), cash & bank entries with multi-currency (F06), intercompany entries (F07).
// Limits and switches (write-off limit, multi-currency on/off, base currency OMR) come from Policy settings (AD05).
import React, { useState } from 'react'
import { Info, Upload, CircleCheck, ArrowRightLeft } from 'lucide-react'
import { Button, Field, inputCls, Modal, Segmented } from './ui'
import { omr } from './data'
import { COMPANIES } from './finance'
import { useSettings } from './settings'
import { Select } from '../../components/ui/select'

/** Write-off. The Finance Manager's own limit is in Policy settings → Finance; above it the GM approves. */

export function WriteOffModal({ customer, items, onClose, onDone }: { customer: string; items: [string, string, number][]; onClose: () => void; onDone: (ids: string[], total: number, toGm: boolean) => void }) {
  const WRITE_OFF_LIMIT = useSettings().writeOffLimit
  const [sel, setSel] = useState<string[]>([])
  const [reason, setReason] = useState('Customer liquidated / insolvent')
  const [evidence, setEvidence] = useState(false)
  const [err, setErr] = useState('')
  const total = items.filter(i => sel.includes(i[0])).reduce((a, i) => a + i[2], 0)
  const toGm = total > WRITE_OFF_LIMIT
  const vat = Math.round((total / 1.05) * 0.05 * 1000) / 1000
  const submit = () => {
    if (!sel.length) return setErr('Pick at least one invoice.')
    if (!evidence) return setErr('Attach the evidence — collection history, legal letter or liquidation notice.')
    onDone(sel, total, toGm)
  }
  return (
    <Modal open onClose={onClose} title={`Write off · ${customer}`} sub="Removes the balance from receivables. It never deletes the invoice." width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" onClick={submit}>{toGm ? 'Send to GM' : 'Approve write-off'}</Button></>}>
      <div className="space-y-4">
        <div className="divide-y divide-line rounded-[12px] border border-line text-[13px]">
          {items.map(([id, due, v]) => (
            <label key={id} className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5">
              <input type="checkbox" checked={sel.includes(id)} onChange={() => { setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id])); setErr('') }} className="h-4 w-4 accent-primary" />
              <span className="flex-1"><b>{id}</b><span className="block text-[12px] text-muted">{due}</span></span>
              <span className="tabular">{omr(v)}</span>
            </label>
          ))}
        </div>
        <Field label="Reason" required>
          <Select value={reason} onChange={e => setReason(e.target.value)} className={inputCls}>
            {['Customer liquidated / insolvent', 'Uneconomic to collect', 'Settled dispute — agreed reduction', 'Legal advice: unrecoverable'].map(r => <option key={r}>{r}</option>)}
          </Select>
        </Field>
        <Field label="Evidence" required>
          <button onClick={() => { setEvidence(true); setErr('') }} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-3 text-[13px] ${evidence ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>
            {evidence ? <><CircleCheck className="h-4 w-4" />Collection-history.pdf · 3 reminders, 1 legal notice</> : <><Upload className="h-4 w-4" />Attach file</>}
          </button>
        </Field>
        {err && <p className="text-[12px] font-medium text-alert">{err}</p>}
        <div className="rounded-[12px] bg-page p-3 text-[13px]">
          <div className="flex justify-between"><span className="text-muted">Written off</span><span className="tabular font-semibold">{omr(total)}</span></div>
          <p className="mt-2 text-[12px] text-muted">Journal: Dr Bad-debt expense 6950 {omr(total - vat)} · Dr VAT output (relief) {omr(vat)} · Cr Receivables 1200 {omr(total)}</p>
          <p className="mt-1 text-[12px] text-muted">Approval: Finance Manager up to {omr(WRITE_OFF_LIMIT)}; above it the GM (Policy settings). {toGm ? <b className="text-ink">This one goes to the GM.</b> : null}</p>
        </div>
        <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />The customer is blocked for new rentals once approved. VAT relief on bad debt follows Oman VAT rules — to confirm with AFFA’s accountant (open question).</p>
      </div>
    </Modal>
  )
}

/** Rates to OMR as entered by Finance for the day (Policy settings: multi-currency on). */
const FX: Record<string, number> = { OMR: 1, USD: 0.3845, AED: 0.1047, INR: 0.00461 }
const ACCTS = ['Bank Muscat 0123', 'NBO 4471', 'Petty cash · Sohar', 'Petty cash · Duqm']

type Kind = 'receipt' | 'payment' | 'transfer' | 'expense'

/** Record a receipt, payment, cash↔bank transfer or petty-cash expense. Foreign-currency receipts post the exchange difference. */
export function CashEntryModal({ initial = 'receipt', onClose, onDone }: { initial?: Kind; onClose: () => void; onDone: (msg: string) => void }) {
  const [kind, setKind] = useState<Kind>(initial)
  const multi = useSettings().multiCurrency
  const [cur, setCur] = useState(multi ? 'USD' : 'OMR')
  const [amount, setAmount] = useState({ receipt: multi ? '8330' : '3200', payment: '940.500', transfer: '300', expense: '18.500' }[initial])
  const [rate, setRate] = useState(multi ? String(FX.USD) : '1')
  const [from, setFrom] = useState(ACCTS[2])
  const [to, setTo] = useState(ACCTS[0])
  const [receipt, setReceipt] = useState(false)
  const [err, setErr] = useState('')
  const n = Number(amount) || 0
  const r = Number(rate) || 0
  const omrAmt = Math.round(n * r * 1000) / 1000
  const invoice = 3200
  const fxDiff = Math.round((omrAmt - invoice) * 1000) / 1000

  const pickCur = (c: string) => { setCur(c); setRate(String(FX[c])); setAmount(c === 'OMR' ? '3200' : c === 'USD' ? '8330' : c === 'AED' ? '30560' : '694200') }
  const submit = () => {
    if (n <= 0) return setErr('Enter an amount.')
    if (kind === 'transfer' && from === to) return setErr('Pick two different accounts.')
    if (kind === 'expense' && !receipt) return setErr('Attach the receipt photo.')
    if (kind === 'receipt') onDone(cur === 'OMR' ? `Receipt ${omr(n)} from Duqm Marine Works allocated to INV-2026-1201.` : `Receipt ${cur} ${n.toLocaleString('en-US')} at ${r} = ${omr(omrAmt)} allocated to INV-2026-1201. Exchange ${fxDiff >= 0 ? 'gain' : 'loss'} ${omr(Math.abs(fxDiff))} posted to 7910.`)
    else if (kind === 'payment') onDone(`Payment ${omr(n)} to Al Maha Tyres from ${from} drafted — needs a second approver before it leaves the bank.`)
    else if (kind === 'transfer') onDone(`Transfer ${omr(n)} from ${from} to ${to} recorded. Both balances update; no profit or loss.`)
    else onDone(`Petty-cash expense ${omr(n)} recorded against ${from}, receipt attached. Goes to the branch manager to approve.`)
  }

  return (
    <Modal open onClose={onClose} title="New cash & bank entry" sub="AFFA Heavy Equipment LLC · base currency OMR" width={640}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="success" onClick={submit}>Record</Button></>}>
      <div className="space-y-4">
        <Segmented size="sm" value={kind} onChange={v => { setKind(v); setErr(''); if (v !== 'receipt') pickCur('OMR'); if (v === 'expense') setAmount('18.500'); if (v === 'transfer') setAmount('300') }} options={[{ value: 'receipt', label: 'Receipt' }, { value: 'payment', label: 'Payment' }, { value: 'transfer', label: 'Cash ↔ bank' }, { value: 'expense', label: 'Petty-cash expense' }]} />

        {kind === 'receipt' && <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Customer"><input defaultValue="Duqm Marine Works" className={inputCls} /></Field>
            <Field label="Into"><Select value={to} onChange={e => setTo(e.target.value)} className={inputCls}>{ACCTS.map(a => <option key={a}>{a}</option>)}</Select></Field>
          </div>
          <div>
            <p className="mb-1.5 text-[12px] font-medium text-muted">Currency received {!multi && <span className="text-faint">· other currencies are off in Policy settings</span>}</p>
            <Segmented size="sm" value={cur} onChange={pickCur} options={Object.keys(FX).filter(c => multi || c === 'OMR').map(c => ({ value: c, label: c }))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Amount (${cur})`}><input value={amount} onChange={e => setAmount(e.target.value)} className={inputCls} /></Field>
            {cur !== 'OMR' && <Field label={`Rate · OMR per ${cur}`} hint="Bank rate on the value date"><input value={rate} onChange={e => setRate(e.target.value)} className={inputCls} /></Field>}
          </div>
          <div className="rounded-[12px] bg-page p-3 text-[13px]">
            <div className="flex justify-between"><span className="text-muted">Received in OMR</span><span className="tabular font-semibold">{omr(omrAmt)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Allocated to INV-2026-1201</span><span className="tabular">{omr(invoice)}</span></div>
            {cur !== 'OMR' && <div className="flex justify-between"><span className="text-muted">Exchange {fxDiff >= 0 ? 'gain' : 'loss'} → 7910</span><span className="tabular">{omr(fxDiff, { sign: true })}</span></div>}
            {cur === 'OMR' && omrAmt !== invoice && <p className="mt-1 text-[12px] text-muted">{omrAmt > invoice ? 'The extra is held on account for the customer.' : 'The rest of the invoice stays open.'}</p>}
          </div>
        </>}

        {(kind === 'payment' || kind === 'expense' || kind === 'transfer') && (
          <div className="grid gap-4 sm:grid-cols-2">
            {kind === 'payment' && <Field label="Supplier"><input defaultValue="Al Maha Tyres" className={inputCls} /></Field>}
            {kind === 'expense' && <Field label="What for"><Select className={inputCls}>{['Fuel top-up (AFFA cost)', 'Small parts — local shop', 'Site transport', 'Staff meals'].map(o => <option key={o}>{o}</option>)}</Select></Field>}
            <Field label={kind === 'transfer' ? 'From' : 'Paid from'}><Select value={from} onChange={e => setFrom(e.target.value)} className={inputCls}>{ACCTS.map(a => <option key={a}>{a}</option>)}</Select></Field>
            {kind === 'transfer' && <Field label="To"><Select value={to} onChange={e => setTo(e.target.value)} className={inputCls}>{ACCTS.map(a => <option key={a}>{a}</option>)}</Select></Field>}
            <Field label="Amount (OMR)"><input value={amount} onChange={e => setAmount(e.target.value)} className={inputCls} /></Field>
            {kind === 'expense' && (
              <Field label="Receipt" required>
                <button onClick={() => { setReceipt(true); setErr('') }} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${receipt ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{receipt ? <><CircleCheck className="h-4 w-4" />receipt-0119.jpg</> : <><Upload className="h-4 w-4" />Photo of receipt</>}</button>
              </Field>
            )}
          </div>
        )}
        {err && <p className="text-[12px] font-medium text-alert">{err}</p>}
      </div>
    </Modal>
  )
}

const IC_TYPES = {
  hire: { label: 'Equipment hire between companies', dr1: 'Intercompany receivable 1450', cr1: 'Rental revenue — intercompany 4150', dr2: 'Equipment hire cost 5150', cr2: 'Intercompany payable 2450' },
  recharge: { label: 'Shared cost recharge', dr1: 'Intercompany receivable 1450', cr1: 'Shared cost recovery 6990', dr2: 'Admin cost recharge 6100', cr2: 'Intercompany payable 2450' },
  loan: { label: 'Short-term funding', dr1: 'Intercompany loan receivable 1460', cr1: 'Bank Muscat 0123', dr2: 'Bank — AFFA L&C', cr2: 'Intercompany loan payable 2460' },
} as const

/** One entry creates matching journals in both companies, so they agree and are eliminated on consolidation. */
export function IntercompanyModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [type, setType] = useState<keyof typeof IC_TYPES>('hire')
  const [amount, setAmount] = useState('1850')
  const [fromCo, setFromCo] = useState(COMPANIES[0])
  const toCo = COMPANIES.find(c => c !== fromCo)!
  const t = IC_TYPES[type]
  const n = Number(amount) || 0
  return (
    <Modal open onClose={onClose} title="Intercompany entry" sub="Posts in both companies at once. Each company keeps its own books and audit log." width={680}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="success" disabled={n <= 0} onClick={() => onDone(`IC-2027-0014 drafted: ${omr(n)} ${fromCo} → ${toCo}. Two matching journals wait for a second approver; they cancel out in the consolidated view.`)}>Create both journals</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type"><Select value={type} onChange={e => setType(e.target.value as keyof typeof IC_TYPES)} className={inputCls}>{Object.entries(IC_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select></Field>
          <Field label="Amount (OMR)"><input value={amount} onChange={e => setAmount(e.target.value)} className={inputCls} /></Field>
          <Field label="Charging company"><Select value={fromCo} onChange={e => setFromCo(e.target.value)} className={inputCls}>{COMPANIES.map(c => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Other company"><input value={toCo} disabled className={inputCls} /></Field>
        </div>
        {type === 'hire' && <p className="text-[12px] text-muted">Example: CR-012 crane lent to AFFA Logistics & Cranes for the Salalah job, 1–20 Jan.</p>}
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          {[[fromCo, t.dr1, t.cr1], [toCo, t.dr2, t.cr2]].map(([co, dr, cr], i) => (
            <React.Fragment key={co}>
              {i === 1 && <ArrowRightLeft className="mx-auto h-5 w-5 text-faint" />}
              <div className="rounded-[12px] border border-line p-3 text-[12px]">
                <p className="mb-1.5 font-semibold text-ink">{co}</p>
                <p className="flex justify-between gap-2"><span>Dr {dr}</span><span className="tabular">{omr(n, { bare: true })}</span></p>
                <p className="flex justify-between gap-2 text-muted"><span>Cr {cr}</span><span className="tabular">{omr(n, { bare: true })}</span></p>
              </div>
            </React.Fragment>
          ))}
        </div>
        <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Whether the two companies need fully separate books under Omani law is an open question for AFFA’s auditor. This entry works either way.</p>
      </div>
    </Modal>
  )
}
