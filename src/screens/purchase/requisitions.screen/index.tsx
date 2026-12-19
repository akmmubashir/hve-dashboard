import React, { useState } from 'react'
import { FileSearch, Flame, Clock, CheckCheck, ShoppingCart, Plus, Search } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, Status, StateGate, Button, Segmented, Avatar, Breadcrumbs, inputCls } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useConfirm } from '../../../shared/affa/confirm'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { reqStore, RestockModal, EmergencyModal, type PReq as Req } from '../../../shared/affa/stockForms'
import { useStore, createStore } from '../../../shared/affa/store'
import { useApprovals } from '../../../shared/affa/approvals'
import { useSettings } from '../../../shared/affa/settings'
import { awardStore } from '../../../shared/affa/purchase'

type Props = Partial<typeof args>
const reqApproved = createStore<string[]>([], 'reqApproved')
type F = 'open' | 'blocking' | 'pending' | 'ordered' | 'all'

export default function P02Requisitions(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const { ask, node: confirmNode } = useConfirm()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string>('RQ-0139')
  const approved = useStore(reqApproved)
  const st = useSettings()
  const awards = Object.values(useStore(awardStore))
  const apr = useApprovals()
  const [modal, setModal] = useState<'restock' | 'emergency' | null>(null)
  // Emergency purchases follow their own approval request.
  const mine: Req[] = useStore(reqStore).map(r => { const a = r.req && apr.find(x => x.id === r.req); return a ? { ...r, s: a.status === 'waiting' ? 'pending' : a.status === 'approved' ? 'received' : 'rejected', sl: a.status === 'waiting' ? 'Waiting · emergency' : a.status === 'approved' ? 'Approved · buy today' : 'Not approved' } : r })
  const rows: Req[] = [...mine, ...(ctx.flags.partRequested ? [NEW_REQ] : []), ...REQS].map(r => { const a = awards.find(x => x.req === r.id); return a ? { ...r, s: 'received', sl: a.po, po: a.po } : approved.includes(r.id) ? { ...r, s: 'approved', sl: 'Approved · to quote' } : r })
  const isOpen = (r: Req) => r.s === 'pending' || r.s === 'approved'
  const match = (r: Req) => filter === 'all' || (filter === 'open' && isOpen(r)) || (filter === 'blocking' && r.block && isOpen(r)) || (filter === 'pending' && r.s === 'pending') || (filter === 'ordered' && r.s === 'received')
  const shown = rows.filter(match).filter(r => !q || (r.id + r.part + r.job).toLowerCase().includes(q.toLowerCase()))
  const count = (f: F) => rows.filter(r => f === 'open' ? isOpen(r) : f === 'blocking' ? r.block && isOpen(r) : f === 'pending' ? r.s === 'pending' : r.s === 'received').length
  const d = rows.find(r => r.id === sel) ?? rows[0]

  return (
    <Shell role="ps" active="requisitions" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Requisitions' }]} />}
        title="Requisitions"
        sub="Every request is tied to a job card or a restock — parts blocking a contract are bought first"
        actions={<><Button icon={<Flame className="h-4 w-4" />} onClick={() => setModal('emergency')}>Emergency purchase</Button><Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setModal('restock')}>Restock requisition</Button></>}
      />
      <ContextBar items={[{ label: 'Store', value: 'Sohar main + Yard B' }, { label: 'Period', value: 'Jan 2027' }]} />
      <StateGate state={state} emptyTitle="No requisitions" emptyText="Mechanics raise requisitions from a job card when a part is out of stock.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<FileSearch className="h-5 w-5" />} label="Open" value={count('open')} basis="Pending approval or to quote" onClick={() => setFilter('open')} />
          <KpiCard tint="alert" icon={<Flame className="h-5 w-5" />} label="Blocks a contract" value={count('blocking')} basis="Buy today" onClick={() => setFilter('blocking')} />
          <KpiCard tint="primary" icon={<Clock className="h-5 w-5" />} label="Awaiting approval" value={count('pending')} basis={`Emergency limit ${omr(st.emergencyLimit)}`} onClick={() => setFilter('pending')} />
          <KpiCard tint="finance" icon={<ShoppingCart className="h-5 w-5" />} label="Converted to PO" value={count('ordered')} basis="This month" onClick={() => setFilter('ordered')} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card pad={false} className="min-w-0">
            <div className="flex flex-wrap items-center gap-3 p-5">
              <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'open', label: 'Open' }, { value: 'blocking', label: 'Blocks contract' }, { value: 'pending', label: 'Awaiting approval' }, { value: 'ordered', label: 'Ordered' }, { value: 'all', label: 'All' }]} />
              <div className="relative ms-auto w-full sm:w-60"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Req., part or job" className={`${inputCls} ps-9`} /></div>
            </div>
            {filter !== 'all' && filter !== 'open' && <div className="px-5"><FilterNote label={LABEL[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[14px]">
                <THead cols={['Req.', 'Part', 'Job / vehicle', 'Requested by', 'Qty · on hand', 'Need by', 'Status']} />
                <tbody>
                  {shown.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-[13px] text-muted">No requisitions match this filter.</td></tr>}
                  {shown.map(r => (
                    <tr key={r.id} onClick={() => setSel(r.id)} className={`h-14 cursor-pointer border-b border-line last:border-b-0 ${sel === r.id ? 'bg-workshop-tint/60' : r.isNew ? 'bg-primary-tint/50' : 'hover:bg-page'}`}>
                      <td className="px-5 font-semibold">{r.id}</td>
                      <td className="px-5">{r.part}<span className="block text-[12px] text-muted">{r.no}</span></td>
                      <td className="px-5">{r.job.startsWith('JOB') ? <button onClick={e => { e.stopPropagation(); ctx.navigate('W14', { focus: r.job.slice(0, 8) }) }} className="text-primary hover:underline">{r.job}</button> : <span className="text-muted">{r.job}</span>}</td>
                      <td className="px-5"><span className="flex items-center gap-2"><Avatar who={r.who} size={24} />{r.who[0].toUpperCase() + r.who.slice(1)}</span></td>
                      <td className="tabular px-5 text-muted">{r.qty}</td>
                      <td className="px-5"><span className="flex flex-wrap gap-1"><Pill tone={r.urg === 'Today' ? 'red' : r.urg === 'Routine' ? 'grey' : 'amber'}>{r.urg}</Pill>{r.block && <Pill tone="red" icon={<Flame className="h-3 w-3" />}>Blocks contract</Pill>}</span></td>
                      <td className="px-5"><Status s={r.s} label={r.sl} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {d && (
            <Card className="h-fit">
              <div className="flex items-start justify-between gap-2"><div><p className="text-[12px] text-muted">{d.id}</p><h3 className="text-[16px] font-semibold">{d.part}</h3></div><Status s={d.s} label={d.sl} /></div>
              <dl className="mt-4 space-y-2 text-[13px]">
                {[['Part no.', d.no], ['For', d.job], ['Quantity', d.qty], ['Estimated value', omr(d.est)], ['Reason', d.reason]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-end font-medium">{v}</dd></div>)}
              </dl>
              <div className="mt-5 space-y-2">
                {d.s === 'pending' && d.req && <p className="rounded-[12px] bg-workshop-tint px-3 py-2.5 text-[13px] text-workshop-ink">{d.req} is waiting for approval.</p>}
                {d.s === 'pending' && !d.req && <Button variant="primary" className="w-full" icon={<CheckCheck className="h-4 w-4" />} onClick={() => ask({ title: `Approve ${d.id}?`, text: 'Quotes will be requested from suppliers next. The approval is recorded against your name.', confirmLabel: 'Approve requisition', onConfirm: () => { reqApproved.set(a => [...a, d.id]); ctx.toast(`${d.id} approved — request quotes from suppliers next.`) } })}>Approve requisition</Button>}
                {d.s === 'approved' && <Button variant="primary" className="w-full" onClick={() => ctx.navigate('P04', { focus: d.id })}>Compare quotes</Button>}
                {d.po && <Button className="w-full" onClick={() => ctx.navigate('P06', { focus: d.po })}>Open {d.po}</Button>}
                <Button variant="ghost" className="w-full" onClick={() => ctx.navigate('ST01', { focus: d.no })}>Check stock in other stores</Button>
              </div>
            </Card>
          )}
        </div>
      </StateGate>
      {modal === 'restock' && <RestockModal onClose={() => setModal(null)} onDone={m => { setModal(null); ctx.toast(m) }} />}
      {modal === 'emergency' && <EmergencyModal onClose={() => setModal(null)} onDone={m => { setModal(null); ctx.toast(m, 'info') }} />}
    {confirmNode}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'open',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['open', 'blocking', 'pending', 'ordered', 'all'] },
}

const LABEL: Record<F, string> = { open: 'Open', blocking: 'Blocks a contract', pending: 'Awaiting approval', ordered: 'Converted to PO', all: 'All' }

const NEW_REQ: Req = { id: 'RQ-0142', part: 'Pump seal kit', no: 'HSK-320-B', job: 'JOB-0092 · EX-024', who: 'anil', qty: '2 · 0 on hand', urg: 'Today', block: true, s: 'pending', est: 96, reason: 'Out of stock — raised from job card', isNew: true }

const REQS: Req[] = [
  { id: 'RQ-0139', part: 'Slew bearing seal', no: 'SBS-50T', job: 'JOB-0086 · CR-012', who: 'faisal', qty: '1 · 0 on hand', urg: 'In 2 days', block: false, s: 'approved', sl: 'Approved · to quote', est: 210, reason: 'Repeat fault ×3 — replacement review open' },
  { id: 'RQ-0137', part: 'Track tensioner spring', no: 'TTS-320', job: 'JOB-0087 · EX-031', who: 'joseph', qty: '1 · 0 on hand', urg: 'In 2 days', block: true, s: 'approved', sl: 'Approved · PO overdue', est: 310, reason: 'Hired-in unit, owner informed', po: 'PO-0215' },
  { id: 'RQ-0133', part: 'Engine oil 15W-40 (208 L)', no: 'OIL-15W40-208', job: 'Restock · Sohar', who: 'rajesh', qty: '4 · 3 on hand', urg: 'Routine', block: false, s: 'pending', est: 1180, reason: 'Bulk restock — below threshold 5' },
  { id: 'RQ-0136', part: 'Grease EP2 (18 kg)', no: 'GRS-EP2', job: 'Restock · Sohar', who: 'rajesh', qty: '10 · 22 on hand', urg: 'Routine', block: false, s: 'received', sl: 'PO-0214', est: 425.5, reason: 'Monthly PM consumption', po: 'PO-0214' },
  { id: 'RQ-0134', part: 'Hydraulic pump Rexroth A10VO', no: 'RX-A10VO', job: 'JOB-0092 · EX-024', who: 'anil', qty: '1 · 0 on hand', urg: 'Today', block: true, s: 'received', sl: 'PO-0217', est: 1448, reason: 'Main pump internal leakage', po: 'PO-0217' },
  { id: 'RQ-0128', part: 'Hydraulic return filter', no: 'FLT-HYD-10', job: 'Restock · Sohar', who: 'rajesh', qty: '6 · 8 on hand', urg: 'Routine', block: false, s: 'rejected', sl: 'Rejected · duplicate', est: 72, reason: 'Duplicate of RQ-0126' },
]
