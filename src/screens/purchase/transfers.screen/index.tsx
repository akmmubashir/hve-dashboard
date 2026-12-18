import React, { useState } from 'react'
import { ArrowLeftRight, Truck, Clock, GitMerge, ArrowRight, Plus } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, Status, StateGate, Button, Segmented, Breadcrumbs, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa, asker } from '../../../shared/affa/context'
import { useStore, nextNo } from '../../../shared/affa/store'
import { useParts } from '../../../shared/affa/parts'
import { omr } from '../../../shared/affa/data'
import { raise, useApprovals } from '../../../shared/affa/approvals'
import { logAudit } from '../../../shared/affa/auditLog'
import { Attach } from '../../../shared/affa/registry'
import { transferStore, patchTransfer, freeAt, moveStock, STORES, type Transfer } from '../../../shared/affa/purchase'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>
type F = 'all' | 'requested' | 'transit' | 'discrepancy' | 'received'

export default function ST05Transfers(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const rows = useStore(transferStore), parts = useParts(), reqs = useApprovals()
  const [modal, setModal] = useState<{ k: 'new' } | { k: 'receive' | 'resolve'; t: Transfer } | null>(null)
  const release = (r: Transfer) => {
    const p = parts.find(x => x.no === r.no)
    if (p && freeAt(p, r.from) < r.n) { ctx.toast(`${r.from} has only ${freeAt(p, r.from)} free. ${r.id} can’t be released for ${r.n}.`, 'warn'); return }
    moveStock(r.no, r.from, -r.n)
    patchTransfer(r.id, { s: 'transit', eta: 'Sent 20 Jan' })
    logAudit({ ...audit, action: 'Released transfer', rec: r.id, diff: `${r.n} × ${r.part} from ${r.from}` })
    ctx.toast(`${r.id} released: ${r.n} × ${r.part} left ${r.from}. Count them in at ${r.to}.`)
  }
  const shown = rows.filter(r => filter === 'all' || r.s === filter)
  const n = (s: F) => rows.filter(r => r.s === s).length

  return (
    <Shell role="ps" active="transfers" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Transfers' }]} />} title="Transfers" sub="Move stock between branches and site stores before buying new" actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setModal({ k: 'new' })}>New transfer</Button>} />
      <StateGate state={state} emptyTitle="No transfers" emptyText="Transfers between Sohar, Muscat, Duqm and Yard B appear here.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<Clock className="h-5 w-5" />} label="Awaiting approval" value={n('requested')} basis="From-store must release" onClick={() => setFilter('requested')} />
          <KpiCard tint="primary" icon={<Truck className="h-5 w-5" />} label="In transit" value={n('transit')} basis="Not yet received" onClick={() => setFilter('transit')} />
          <KpiCard tint="alert" icon={<GitMerge className="h-5 w-5" />} label="Discrepancies" value={n('discrepancy')} basis="Sent ≠ received" onClick={() => setFilter('discrepancy')} />
          <KpiCard tint="finance" icon={<ArrowLeftRight className="h-5 w-5" />} label="Completed" value={n('received')} basis="This month" onClick={() => setFilter('received')} />
        </div>

        <Card pad={false} className="mt-6">
          <div className="p-5"><Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'requested', label: 'Requested' }, { value: 'transit', label: 'In transit' }, { value: 'discrepancy', label: 'Discrepancy' }, { value: 'received', label: 'Received' }]} /></div>
          {filter !== 'all' && <div className="px-5"><FilterNote label={{ requested: 'Awaiting approval', transit: 'In transit', discrepancy: 'Discrepancies', received: 'Completed' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-[14px]">
              <THead cols={['Transfer', 'Part', 'Route', 'Qty', 'Reason', 'When', 'Status', '']} />
              <tbody>
                {shown.length === 0 && <tr><td colSpan={8} className="px-5 py-10 text-center text-[13px] text-muted">No transfers match.</td></tr>}
                {shown.map(r => (
                  <tr key={r.id} className="h-14 border-b border-line last:border-b-0">
                    <td className="px-5 font-semibold">{r.id}</td>
                    <td className="px-5">{r.part}</td>
                    <td className="px-5"><span className="flex items-center gap-1.5 text-[13px]">{r.from}<ArrowRight className="h-3.5 w-3.5 text-faint rtl:rotate-180" />{r.to}</span></td>
                    <td className="tabular px-5">{r.n}{r.got !== undefined && r.got !== r.n ? ` sent · ${r.got} received` : ''}</td>
                    <td className="px-5 text-[13px]">{r.job ? <button onClick={() => ctx.navigate('W14', { focus: r.job })} className="text-primary hover:underline">{r.reason}</button> : <span className="text-muted">{r.reason}</span>}</td>
                    <td className="px-5 text-muted">{r.eta}{r.note && <span className="block text-[12px]">{r.note}</span>}</td>
                    <td className="px-5">{r.s === 'requested' ? <Status s="pending" label="Requested" /> : r.s === 'transit' ? <Pill tone="blue" icon={<Truck className="h-3.5 w-3.5" />}>In transit</Pill> : r.s === 'discrepancy' ? <Status s="conflict" label="Discrepancy" /> : <Status s="received" />}</td>
                    <td className="px-5 text-end">
                      {r.s === 'requested' && <Button size="sm" variant="primary" onClick={() => release(r)}>Release</Button>}
                      {r.s === 'transit' && <Button size="sm" onClick={() => setModal({ k: 'receive', t: r })}>Receive</Button>}
                      {r.s === 'discrepancy' && (reqs.some(q => q.id === r.req && q.status === 'waiting') ? <span className="text-[12px] text-muted">Loss with Finance</span> : <Button size="sm" onClick={() => setModal({ k: 'resolve', t: r })}>Resolve</Button>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </StateGate>
      {modal?.k === 'new' && <NewTransfer onClose={() => setModal(null)} />}
      {modal?.k === 'receive' && <CountIn t={modal.t} onClose={() => setModal(null)} />}
      {modal?.k === 'resolve' && <Resolve t={modal.t} onClose={() => setModal(null)} />}
    </Shell>
  )
}

const audit = { who: 'maryam', name: 'Maryam Al Zadjali', kind: 'change' as const }
const NAMES = Object.keys(STORES)

function NewTransfer({ onClose }: { onClose: () => void }) {
  const ctx = useAffa()
  const parts = useParts()
  const [no, setNo] = useState(parts[0].no), [from, setFrom] = useState('Muscat'), [to, setTo] = useState('Sohar main')
  const [qty, setQty] = useState(''), [why, setWhy] = useState(''), [tried, setTried] = useState(false)
  const p = parts.find(x => x.no === no)!, free = freeAt(p, from), n = Number(qty)
  const errs = { qty: !(Number.isInteger(n) && n > 0) ? 'Enter a whole number.' : n > free ? `${from} has ${free} free.` : undefined, to: from === to ? 'Pick a different store.' : undefined, why: !why.trim() ? 'Say what it is for.' : undefined }
  const save = () => {
    setTried(true)
    if (Object.values(errs).some(Boolean)) return
    const id = nextNo('TR', 48)
    transferStore.set(x => [{ id, part: `${p.name} ${p.no}`, no, from, to, n, reason: why.trim(), eta: 'Requested today', s: 'requested' }, ...x])
    logAudit({ ...audit, action: 'Asked for a transfer', rec: id, diff: `${n} × ${p.no} ${from} → ${to}` })
    onClose(); ctx.toast(`${id} asks ${from} for ${n} × ${p.name}. Stock moves when it is released.`)
  }
  return (
    <Modal open onClose={onClose} title="New transfer" sub="Ask another store for a part before buying it" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Ask for transfer</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Part" required><Select value={no} onChange={e => setNo(e.target.value)} className={inputCls}>{parts.map(x => <option key={x.no} value={x.no}>{x.name} · {x.no}</option>)}</Select></Field></div>
        <Field label="From" required hint={`${free} free there`}><Select value={from} onChange={e => setFrom(e.target.value)} className={inputCls}>{NAMES.map(s => <option key={s}>{s}</option>)}</Select></Field>
        <Field label="To" required error={tried ? errs.to : undefined}><Select value={to} onChange={e => setTo(e.target.value)} className={inputCls}>{NAMES.map(s => <option key={s}>{s}</option>)}</Select></Field>
        <Field label="Quantity" required error={tried ? errs.qty : undefined}><input value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
        <Field label="Reason" required error={tried ? errs.why : undefined}><input value={why} onChange={e => setWhy(e.target.value)} placeholder="e.g. Low stock" className={inputCls} /></Field>
      </div>
    </Modal>
  )
}

function CountIn({ t, onClose }: { t: Transfer; onClose: () => void }) {
  const ctx = useAffa()
  const [qty, setQty] = useState(''), [tried, setTried] = useState(false)
  const n = Number(qty), bad = qty === '' || !Number.isInteger(n) || n < 0 ? 'Enter how many arrived.' : n > t.n ? `Only ${t.n} were sent.` : undefined
  const save = () => {
    setTried(true)
    if (bad) return
    moveStock(t.no, t.to, n)
    patchTransfer(t.id, n === t.n ? { s: 'received', got: n, eta: '20 Jan' } : { s: 'discrepancy', got: n, eta: '20 Jan' })
    logAudit({ ...audit, action: 'Received transfer', rec: t.id, diff: `${n} of ${t.n} at ${t.to}` })
    onClose(); ctx.toast(n === t.n ? `${t.id} complete. ${n} added to ${t.to}.` : `${t.id}: ${n} added to ${t.to}, ${t.n - n} missing. Resolve the difference.`, n === t.n ? 'success' : 'warn')
  }
  return (
    <Modal open onClose={onClose} title={`Receive ${t.id}`} sub={`${t.part} · ${t.n} sent from ${t.from}`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Count in</Button></>}>
      <Field label={`Counted at ${t.to}`} required error={tried ? bad : undefined}><input value={qty} onChange={e => setQty(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
    </Modal>
  )
}

function Resolve({ t, onClose }: { t: Transfer; onClose: () => void }) {
  const ctx = useAffa()
  const cost = useParts().find(p => p.no === t.no)?.cost ?? 0
  const miss = t.n - (t.got ?? 0), value = miss * cost
  const [how, setHow] = useState<'found' | 'lost'>('found'), [photo, setPhoto] = useState(false), [why, setWhy] = useState(''), [tried, setTried] = useState(false)
  const save = () => {
    setTried(true)
    if (!photo || !why.trim()) return
    if (how === 'found') {
      moveStock(t.no, t.to, miss)
      patchTransfer(t.id, { s: 'received', got: t.n, eta: '20 Jan', note: `${miss} found: ${why.trim()}` })
      logAudit({ ...audit, action: 'Resolved transfer', rec: t.id, diff: `${miss} found` })
      onClose(); ctx.toast(`${t.id} complete. ${miss} added to ${t.to}.`); return
    }
    const r = raise({ ...asker(ctx.role), type: 'Stock loss', title: `${t.id}: ${miss} × ${t.part} lost in transfer`, approver: 'fm', amount: value, amountLabel: omr(value), route: 'Finance approves stock that has to be written off.', reason: why.trim(), evidence: 'Transfers', to: 'ST05', link: `trloss:${t.id}:${value}`, approved: `Approved. ${omr(value)} of stock is written off and ${t.id} is closed.`, rejected: `Rejected. Keep looking; ${t.id} stays open.` })
    patchTransfer(t.id, { req: r.id })
    onClose(); ctx.toast(`${r.id} sent to Fatma Al Lawati. ${t.id} stays open until it is approved.`, 'info')
  }
  return (
    <Modal open onClose={onClose} title={`Resolve ${t.id}`} sub={`${t.n} sent, ${t.got} received · ${miss} missing${value ? `, worth ${omr(value)}` : ''}`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{how === 'found' ? 'Add and close' : 'Send to Finance'}</Button></>}>
      <div className="space-y-4">
        <Field label="Outcome"><Segmented size="sm" value={how} onChange={setHow} options={[{ value: 'found', label: 'Found' }, { value: 'lost', label: 'Lost' }]} /></Field>
        <Field label="Count photo" required error={tried && !photo ? 'Attach the count photo.' : undefined}><Attach on={photo} onClick={() => setPhoto(p => !p)} label="Attach count photo" done="Count photo attached" /></Field>
        <Field label="What happened" required error={tried && !why.trim() ? 'Explain the difference.' : undefined}><input value={why} onChange={e => setWhy(e.target.value)} className={inputCls} /></Field>
      </div>
    </Modal>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'requested', 'transit', 'discrepancy', 'received'] },
}
