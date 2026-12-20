import React, { useState } from 'react'
import { PackageCheck, Check, Truck, ShoppingCart, PackagePlus } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Modal, Field, inputCls, Segmented, Breadcrumbs, StateGate } from '../../../shared/affa/ui'
import { Select } from '../../../components/ui/select'
import { useAffa } from '../../../shared/affa/context'
import { useMJobs } from '../../../shared/affa/mechanicJob'
import { usePos } from '../../../shared/affa/purchase'
import { availableOperators } from '../../../shared/affa/moveFlow'
import { allPartRequests, approvePurchase, createPartPo, storeReceive, dispatchPart, PART_LABEL, PART_TONE, type PartStage } from '../../../shared/affa/partFlow'
import { omr } from '../../../shared/affa/data'
import { useStore } from '../../../shared/affa/store'
import { scrapDecidedStore, scrapMetaStore } from '../../../shared/affa/scrapFlow'
import { useRepairs, repairableParts, sendForRepair, receiveRepaired } from '../../../shared/affa/outsideRepair'

type Props = Partial<typeof args>
type F = 'todo' | 'moving' | 'done' | 'all'
type Req = ReturnType<typeof allPartRequests>[number]

const STOCK = ['Requested', 'Dispatched', 'Collected', 'Received']
const BOUGHT = ['Purchase request', 'Approved', 'Order placed', 'Store received', 'Dispatched', 'Collected', 'Received']
const REPAIRED = ['Repaired outside', 'Dispatched', 'Collected', 'Received']
const stepOf = (r: Req) => {
  if (r.partNo.startsWith('RPR-')) return { labels: REPAIRED, at: ({ toStore: 1, dispatched: 2, collected: 3, issued: 4 } as Record<string, number>)[r.stage] ?? 1 }
  const bought = !!r.po || ['purReq', 'purApproved', 'po'].includes(r.stage)
  const at: Record<PartStage, number> = bought ? { purReq: 0, purApproved: 1, po: 2, toStore: 3, dispatched: 4, collected: 5, issued: 6 } : { purReq: 0, purApproved: 0, po: 0, toStore: 0, dispatched: 1, collected: 2, issued: 3 }
  return { labels: bought ? BOUGHT : STOCK, at: at[r.stage] }
}
/** The store desk acts on these. */
const mine = (s: PartStage) => s === 'purReq' || s === 'purApproved' || s === 'po' || s === 'toStore'

/** P10 · Part requests: the store and the Purchase / Store Manager handle what mechanics ask for. */
export default function P10PartRequests(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const store = ctx.role !== 'wm'
  useStore(scrapDecidedStore); useStore(scrapMetaStore)
  const jobs = useMJobs()
  const reqs = allPartRequests(jobs)
  const repairs = useRepairs()
  const rep = repairableParts(jobs)
  const [sendRep, setSendRep] = useState<(typeof rep)[number] | null>(null)
  const [filter, setFilter] = useState<F>(ctx.focus ? 'all' : 'todo')
  const [dispatch, setDispatch] = useState<Req | null>(null)
  const [order, setOrder] = useState<Req | null>(null)
  const shown = reqs.filter(r => (filter === 'all' ? true : filter === 'todo' ? mine(r.stage) : filter === 'moving' ? r.stage === 'dispatched' || r.stage === 'collected' : r.stage === 'issued'))
  const n = (f: F) => reqs.filter(r => (f === 'todo' ? mine(r.stage) : f === 'moving' ? r.stage === 'dispatched' || r.stage === 'collected' : r.stage === 'issued')).length

  return (
    <Shell role={ctx.role === 'wm' ? 'wm' : 'ps'} active="partreq" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Part requests' }]} />} title="Part requests" sub="In stock: dispatch it and an operator brings it to the mechanic. Not in stock: approve the purchase, order it, receive it, then dispatch it." />
      <StateGate state={state} emptyTitle="No part requests" emptyText="Parts mechanics ask for appear here.">
        <div className="mb-4"><Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'todo', label: `Needs the store ${n('todo')}` }, { value: 'moving', label: `With an operator ${n('moving')}` }, { value: 'done', label: `Received ${n('done')}` }, { value: 'all', label: 'All' }]} /></div>
        {shown.length === 0 && <Card><p className="py-8 text-center text-[13px] text-muted">Nothing here.</p></Card>}
        <div className="space-y-3">
          {shown.map(r => {
            const st = stepOf(r)
            return (
              <Card key={r.id} className={ctx.focus === r.id ? 'ring-2 ring-primary' : ''}>
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">{r.part} × {r.qty}</p>
                    <p className="text-[12px] text-muted">{r.id} · {r.partNo.startsWith('RPR-') ? `repair ${r.serial}` : r.partNo} · {r.job} · {r.asset} · {r.need === 'today' ? 'needed today' : 'needed in 2 days'}{r.po ? ` · ${r.po}` : ''}{r.collector ? ` · operator ${r.collector}` : ''}</p>
                  </div>
                  <Pill tone={PART_TONE[r.stage]}>{PART_LABEL[r.stage]}</Pill>
                </div>
                <ol className="mt-3 flex flex-wrap gap-x-1 gap-y-1.5 text-[12px]">
                  {st.labels.map((l, i) => <li key={l} className={`rounded-full px-2.5 py-0.5 ${i < st.at ? 'bg-finance-tint text-finance-ink' : i === st.at ? 'bg-primary text-white' : 'bg-page text-muted'}`}>{i < st.at ? '✓ ' : ''}{l}</li>)}
                </ol>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!store && mine(r.stage) && <p className="text-[12px] text-muted">With the store. The Purchase / Store Manager handles it.</p>}
                  {store && r.stage === 'purReq' && <Button size="sm" variant="primary" icon={<Check className="h-3.5 w-3.5" />} onClick={() => ctx.toast(approvePurchase(r.job, r.id))}>Approve purchase</Button>}
                  {store && r.stage === 'purApproved' && <Button size="sm" variant="primary" icon={<ShoppingCart className="h-3.5 w-3.5" />} onClick={() => setOrder(r)}>Create purchase order</Button>}
                  {store && r.stage === 'po' && <Button size="sm" variant="primary" icon={<PackageCheck className="h-3.5 w-3.5" />} onClick={() => ctx.toast(storeReceive(r.job, r.id))}>Store received it</Button>}
                  {store && r.stage === 'toStore' && <Button size="sm" variant="primary" icon={<Truck className="h-3.5 w-3.5" />} onClick={() => setDispatch(r)}>Dispatch · assign an operator</Button>}
                  {(r.stage === 'dispatched' || r.stage === 'collected') && <span className="text-[12px] text-muted">{r.stage === 'dispatched' ? `Waiting for ${r.collector} to collect it.` : `${r.collector} has it. Waiting for the mechanic to confirm.`}</span>}
                </div>
              </Card>
            )
          })}
        </div>
        <Card className="mt-6">
          <h3 className="text-[15px] font-semibold">Outside repair · lathe / machine shop</h3>
          <p className="mb-3 text-[12px] text-muted">We have no lathe. A part the mechanic registers as Repairable goes to an outside shop and comes back into the part flow above. Over the order limit the GM approves first.</p>
          {rep.length === 0 && <p className="py-4 text-center text-[13px] text-muted">No repairable parts waiting.</p>}
          <ul className="divide-y divide-line">
            {rep.map(p => {
              const r = repairs[p.id]
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium">{p.part} · {p.kg} kg</p>
                    <p className="text-[12px] text-muted">{p.id} · {p.job} · {p.asset}{r ? ` · ${r.no} · ${r.sup} · ${omr(r.cost)} · back ${r.due}` : ''}</p>
                  </div>
                  <Pill tone={!r ? 'amber' : r.status === 'back' ? 'green' : 'blue'}>{!r ? 'To send for repair' : r.status === 'approval' ? 'Waiting for the GM' : r.status === 'out' ? 'At the machine shop' : 'Back · in the request list'}</Pill>
                  {!r && <Button size="sm" variant="primary" icon={<Truck className="h-3.5 w-3.5" />} onClick={() => setSendRep(p)}>Send for outside repair</Button>}
                  {r?.status === 'out' && <Button size="sm" variant="primary" icon={<PackageCheck className="h-3.5 w-3.5" />} onClick={() => ctx.toast(receiveRepaired(p.id, ctx.role))}>Received back, repaired</Button>}
                  {p.desc && <p className="basis-full text-[12px] text-muted">Mechanic: {p.desc}</p>}
                </li>
              )
            })}
          </ul>
        </Card>
      </StateGate>
      {sendRep && <RepairModal p={sendRep} onClose={() => setSendRep(null)} onDone={m => { setSendRep(null); ctx.toast(m) }} />}
      {dispatch && <DispatchModal r={dispatch} onClose={() => setDispatch(null)} onDone={m => { setDispatch(null); ctx.toast(m) }} />}
      {order && <OrderModal r={order} onClose={() => setOrder(null)} onDone={m => { setOrder(null); ctx.toast(m) }} />}
    </Shell>
  )
}

function DispatchModal({ r, onClose, onDone }: { r: Req; onClose: () => void; onDone: (m: string) => void }) {
  const ops = availableOperators(r.asset)
  const [op, setOp] = useState(ops[0]?.name ?? '')
  return (
    <Modal open onClose={onClose} title="Dispatch the part" sub={`${r.part} × ${r.qty} · ${r.job} · ${r.asset}`} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!op} onClick={() => onDone(dispatchPart(r.job, r.id, op))}>Dispatch</Button></>}>
      <Field label="Operator who collects it" required hint="They get an alert on the phone, collect it from the store and bring it to the mechanic">
        <Select value={op} onChange={e => setOp(e.target.value)} className={inputCls}>{ops.map(o => <option key={o.name} value={o.name}>{o.name} · {o.note}</option>)}</Select>
      </Field>
      {ops.length === 0 && <p className="mt-3 text-[13px] text-alert">No operator is free right now.</p>}
    </Modal>
  )
}

function RepairModal({ p, onClose, onDone }: { p: ReturnType<typeof repairableParts>[number]; onClose: () => void; onDone: (m: string) => void }) {
  const ctx = useAffa()
  const [sup, setSup] = useState('')
  const [cost, setCost] = useState('')
  const [due, setDue] = useState('in 3 days')
  const [note, setNote] = useState('')
  const c = Number(cost)
  return (
    <Modal open onClose={onClose} title="Send for outside repair" sub={`${p.part} · ${p.job} · ${p.asset}`} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<Truck className="h-4 w-4" />} disabled={!sup.trim() || !(c > 0)} onClick={() => onDone(sendForRepair(p, sup.trim(), c, due, note.trim(), ctx.role))}>Send</Button></>}>
      <div className="space-y-4">
        <Field label="Machine shop / lathe" required><input value={sup} onChange={e => setSup(e.target.value)} className={inputCls} placeholder="e.g. Sohar Precision Lathe Works" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Quoted repair cost (OMR)" required><input type="number" min={0} value={cost} onChange={e => setCost(e.target.value)} className={inputCls} /></Field>
          <Field label="Back"><Select value={due} onChange={e => setDue(e.target.value)} className={inputCls}>{['tomorrow', 'in 3 days', 'in a week', 'in 2 weeks'].map(x => <option key={x} value={x}>{x}</option>)}</Select></Field>
        </div>
        <Field label="What needs doing" hint="e.g. re-bore and fit a new bush"><input value={note} onChange={e => setNote(e.target.value)} className={inputCls} /></Field>
        <p className="text-[12px] text-muted">If the repair costs more than about two thirds of a new part, buy a new one instead.</p>
      </div>
    </Modal>
  )
}

function OrderModal({ r, onClose, onDone }: { r: Req; onClose: () => void; onDone: (m: string) => void }) {
  const sups = Array.from(new Set(usePos().map(p => p.sup)))
  const [sup, setSup] = useState(sups[0] ?? '')
  const [unit, setUnit] = useState('')
  const u = Number(unit)
  return (
    <Modal open onClose={onClose} title="Create the purchase order" sub={`${r.part} × ${r.qty} · for ${r.job} · ${r.asset}`} width={480}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<PackagePlus className="h-4 w-4" />} disabled={!sup || !(u > 0)} onClick={() => onDone(createPartPo(r.job, r.id, sup, u))}>Create order</Button></>}>
      <div className="space-y-4">
        <Field label="Supplier" required><Select value={sup} onChange={e => setSup(e.target.value)} className={inputCls}>{sups.map(s => <option key={s} value={s}>{s}</option>)}</Select></Field>
        <Field label="Price per unit (OMR)" required><input type="number" min={0} value={unit} onChange={e => setUnit(e.target.value)} className={inputCls} placeholder="e.g. 48.000" /></Field>
        {u > 0 && <p className="text-[13px] text-muted">Order total {omr(u * r.qty)}</p>}
      </div>
    </Modal>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'empty', 'loading', 'error'] } }
