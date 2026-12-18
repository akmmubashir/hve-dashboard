// Store forms: new or edited part, restock requisition, emergency local purchase.
import React, { useState } from 'react'
import { Info } from 'lucide-react'
import { Button, Field, inputCls, Modal } from './ui'
import { useAffa, asker } from './context'
import { omr } from './data'
import { createStore, nextNo } from './store'
import { partsStore, useParts, type Part } from './parts'
import { useSettings } from './settings'
import { raise, APPROVER_NAME } from './approvals'
import { Attach } from './registry'
import { Select } from '../../components/ui/select'

/** A purchase requisition as listed in P02. `req` is the approval request of an emergency purchase. */
export type PReq = { id: string; part: string; no: string; job: string; who: string; qty: string; urg: string; block: boolean; s: string; sl?: string; est: number; reason: string; po?: string; isNew?: boolean; req?: string }
export const reqStore = createStore<PReq[]>([], 'requisitions')

export function PartFormModal({ initial, onClose, onSaved }: { initial?: Part; onClose: () => void; onSaved: (p: Part, msg: string) => void }) {
  const st = useSettings()
  const parts = useParts()
  const [f, setF] = useState({ no: initial?.no ?? '', name: initial?.name ?? '', bin: initial?.bin ?? '', cost: initial ? String(initial.cost) : '', qty: initial ? String(initial.qty) : '0', level: initial?.level !== undefined ? String(initial.level) : '' })
  const [tried, setTried] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const dup = !initial && parts.find(p => p.no.toLowerCase() === f.no.trim().toLowerCase())
  const errs = {
    no: !f.no.trim() ? 'Enter the part number.' : dup ? `Already in stock as ${dup.name}.` : undefined,
    name: !f.name.trim() ? 'Enter the part name.' : undefined,
    bin: !f.bin.trim() ? 'Say where it is kept.' : undefined,
    cost: !(Number(f.cost) > 0) ? 'Enter the unit cost.' : undefined,
    qty: f.qty === '' || Number(f.qty) < 0 ? 'Enter 0 or more.' : undefined,
  }
  const E = (k: keyof typeof errs) => (tried ? errs[k] : undefined)
  const save = () => {
    setTried(true)
    if (Object.values(errs).some(Boolean)) return
    const p: Part = { ...(initial ?? { res: 0, mct: 0, dqm: 0, isNew: true }), no: f.no.trim(), name: f.name.trim(), bin: f.bin.trim(), cost: Number(f.cost), qty: initial ? initial.qty : Number(f.qty), level: f.level === '' ? undefined : Number(f.level) } as Part
    onSaved(p, initial ? `${p.no} updated.` : `${p.no} added in ${p.bin} with ${p.qty} on hand.`)
  }
  return (
    <Modal open onClose={onClose} title={initial ? `Edit ${initial.no}` : 'New part'} sub={initial ? 'Quantity changes only through receipts, issues, transfers and stock counts' : 'Sohar main store'} width={600}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{initial ? 'Save changes' : 'Add part'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Part number" required error={E('no')}><input value={f.no} disabled={!!initial} onChange={set('no')} className={inputCls} /></Field>
        <Field label="Part name" required error={E('name')}><input value={f.name} onChange={set('name')} className={inputCls} /></Field>
        <Field label="Bin" required error={E('bin')}><input value={f.bin} onChange={set('bin')} placeholder="e.g. A-12" className={inputCls} /></Field>
        <Field label="Unit cost (OMR)" required error={E('cost')}><input value={f.cost} onChange={set('cost')} inputMode="decimal" className={inputCls} /></Field>
        <Field label={initial ? 'On hand' : 'Opening quantity'} error={E('qty')}><input value={f.qty} disabled={!!initial} onChange={set('qty')} inputMode="numeric" className={inputCls} /></Field>
        <Field label="Alert at" hint={`Empty = company default, ${st.lowStock}`}><input value={f.level} onChange={set('level')} inputMode="numeric" className={inputCls} /></Field>
      </div>
    </Modal>
  )
}

/** Restock requisition, not tied to a job. */
export function RestockModal({ part, onClose, onDone }: { part?: string; onClose: () => void; onDone: (msg: string) => void }) {
  const st = useSettings()
  const parts = useParts()
  const [no, setNo] = useState(part ?? parts.find(p => p.qty <= (p.level ?? st.lowStock))?.no ?? parts[0].no)
  const [qty, setQty] = useState('5')
  const [tried, setTried] = useState(false)
  const p = parts.find(x => x.no === no)!
  const n = Number(qty)
  const save = () => {
    setTried(true)
    if (!(n > 0)) return
    const id = nextNo('RQ', 143)
    reqStore.set(x => [{ id, part: p.name, no: p.no, job: 'Restock · Sohar', who: 'maryam', qty: `${n} · ${p.qty} on hand`, urg: 'Routine', block: false, s: 'pending', est: n * p.cost, reason: `Restock — alert at ${p.level ?? st.lowStock}`, isNew: true }, ...x])
    onDone(`${id} raised: ${n} × ${p.name}, about ${omr(n * p.cost)}. It waits for approval, then goes to quotes.`)
  }
  return (
    <Modal open onClose={onClose} title="Restock requisition" sub="For the store, not for one job" width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Raise requisition</Button></>}>
      <div className="space-y-4">
        <Field label="Part" required><Select value={no} onChange={e => setNo(e.target.value)} className={inputCls}>{parts.map(x => <option key={x.no} value={x.no}>{x.no} · {x.name} · {x.qty} on hand</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Quantity" required error={tried && !(n > 0) ? 'Enter how many.' : undefined}><input value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
          <Field label="Estimated value"><p className="tabular flex h-10 items-center text-[14px] font-medium">{omr((n || 0) * p.cost)}</p></Field>
        </div>
        {p.on && <p className="flex gap-2 text-[12px] text-workshop-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Already on order: {p.on}</p>}
        {(p.mct > 0 || p.dqm > 0) && <p className="flex gap-2 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Other stores have some: Muscat {p.mct}, Duqm {p.dqm}. A transfer may be faster.</p>}
      </div>
    </Modal>
  )
}

/** Buy from a local shop today because a job is blocked. Who approves depends on the amount. */
export function EmergencyModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const ctx = useAffa()
  const st = useSettings()
  const [part, setPart] = useState('')
  const [job, setJob] = useState('JOB-0087 · EX-031')
  const [shop, setShop] = useState('')
  const [amount, setAmount] = useState('')
  const [why, setWhy] = useState('')
  const [quote, setQuote] = useState(false)
  const [tried, setTried] = useState(false)
  const n = Number(amount)
  const toGm = n > st.emergencyLimit
  const save = () => {
    setTried(true)
    if (!part.trim() || !shop.trim() || !(n > 0) || !why.trim() || !quote) return
    const r = raise({ ...asker(ctx.role), type: 'Emergency purchase', title: `${part.trim()} from ${shop.trim()}, ${omr(n)}`, approver: toGm ? 'gm' : 'wm', amount: n, amountLabel: omr(n), route: `Emergency purchases up to ${omr(st.emergencyLimit)} go to the Workshop Manager; above it, the GM (Policy settings).`, reason: why.trim(), evidence: `${job} · shop quote`, to: 'P02', tab: 'all', approved: `Approved. Buy ${part.trim()} today against ${job.split(' ')[0]}; the supplier invoice is matched in Payables.`, rejected: 'Rejected. Use the normal quote and purchase order route.' })
    const id = nextNo('RQ', 143)
    reqStore.set(x => [{ id, part: part.trim(), no: 'Local purchase', job, who: 'maryam', qty: '1 · 0 on hand', urg: 'Today', block: true, s: 'pending', est: n, reason: why.trim(), isNew: true, req: r.id }, ...x])
    onDone(`${id} sent to ${APPROVER_NAME[r.approver]} as ${r.id}. Don’t buy before it is approved.`)
  }
  const need = (ok: unknown, t: string) => (tried && !ok ? t : undefined)
  return (
    <Modal open onClose={onClose} title="Emergency local purchase" sub="Only when a job is blocked and a normal order is too slow" width={600}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Send to {toGm ? 'GM' : 'Workshop Manager'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Part" required error={need(part.trim(), 'What do you need?')}><input value={part} onChange={e => setPart(e.target.value)} className={inputCls} /></Field>
        <Field label="Blocked job" required><Select value={job} onChange={e => setJob(e.target.value)} className={inputCls}>{['JOB-0087 · EX-031', 'JOB-0092 · EX-024', 'JOB-0086 · CR-012'].map(x => <option key={x}>{x}</option>)}</Select></Field>
        <Field label="Shop" required error={need(shop.trim(), 'Who sells it?')}><input value={shop} onChange={e => setShop(e.target.value)} className={inputCls} /></Field>
        <Field label="Amount (OMR)" required error={need(n > 0, 'Enter the price.')}><input value={amount} onChange={e => setAmount(e.target.value)} inputMode="decimal" className={inputCls} /></Field>
        <div className="sm:col-span-2"><Field label="Why it can’t wait" required error={need(why.trim(), 'The approver needs a reason.')}><input value={why} onChange={e => setWhy(e.target.value)} className={inputCls} /></Field></div>
        <div className="sm:col-span-2"><Field label="Shop quote" required error={need(quote, 'Attach the quote or a photo of it.')}><Attach on={quote} onClick={() => setQuote(true)} label="Attach quote" done="quote.jpg attached" /></Field></div>
      </div>
    </Modal>
  )
}
