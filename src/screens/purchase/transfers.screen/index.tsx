import React, { useState } from 'react'
import { ArrowLeftRight, Truck, Clock, GitMerge, ArrowRight, Plus } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, Status, StateGate, Button, Segmented, Breadcrumbs } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { useSaved } from '../../../shared/affa/store'

type Props = Partial<typeof args>
type F = 'all' | 'requested' | 'transit' | 'discrepancy' | 'received'

export default function ST05Transfers(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [approved, setApproved] = useSaved('tr0046', false)
  const rows = ROWS.map(r => (approved && r.id === 'TR-0046' ? { ...r, s: 'transit' as const, eta: 'Arrives 16:00 today' } : r))
  const shown = rows.filter(r => filter === 'all' || r.s === filter)
  const n = (s: F) => rows.filter(r => r.s === s).length

  return (
    <Shell role="ps" active="transfers" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Transfers' }]} />} title="Transfers" sub="Move stock between branches and site stores before buying new" actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => ctx.toast('New transfer: pick part, from-store and to-store.', 'info')}>New transfer</Button>} />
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
                    <td className="tabular px-5">{r.qty}</td>
                    <td className="px-5 text-[13px]">{r.job ? <button onClick={() => ctx.navigate('W14', { focus: r.job })} className="text-primary hover:underline">{r.reason}</button> : <span className="text-muted">{r.reason}</span>}</td>
                    <td className="px-5 text-muted">{r.eta}</td>
                    <td className="px-5">{r.s === 'requested' ? <Status s="pending" label="Requested" /> : r.s === 'transit' ? <Pill tone="blue" icon={<Truck className="h-3.5 w-3.5" />}>In transit</Pill> : r.s === 'discrepancy' ? <Status s="conflict" label="Discrepancy" /> : <Status s="received" />}</td>
                    <td className="px-5 text-end">
                      {r.id === 'TR-0046' && r.s === 'requested' && <Button size="sm" variant="primary" onClick={() => { setApproved(true); ctx.toast('TR-0046 released by Muscat — 2 seal kits in transit for JOB-0092.') }}>Approve</Button>}
                      {r.s === 'discrepancy' && <Button size="sm" onClick={() => ctx.toast('Discrepancy needs a count photo and Store Manager sign-off.', 'info')}>Resolve</Button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </StateGate>
    </Shell>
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

const ROWS: { id: string; part: string; from: string; to: string; qty: string; reason: string; job?: string; eta: string; s: 'requested' | 'transit' | 'discrepancy' | 'received' }[] = [
  { id: 'TR-0046', part: 'Pump seal kit HSK-320-B', from: 'Muscat', to: 'Sohar main', qty: '2', reason: 'JOB-0092 · out of stock', job: 'JOB-0092', eta: 'Requested today', s: 'requested' },
  { id: 'TR-0047', part: 'Bucket tooth BT-3CX-STD', from: 'Muscat', to: 'Sohar main', qty: '6', reason: 'Low stock (4 left)', eta: 'Requested today', s: 'requested' },
  { id: 'TR-0045', part: 'Hydraulic oil 46 (208 L)', from: 'Sohar main', to: 'Duqm site', qty: '2 drums', reason: 'CT-2027-0142 on-site fleet', eta: 'Arrives 21 Jan', s: 'transit' },
  { id: 'TR-0043', part: 'Engine oil filter (CAT)', from: 'Sohar main', to: 'Duqm site', qty: '6 sent · 4 received', reason: 'PM 500 h at site', eta: '17 Jan', s: 'discrepancy' },
  { id: 'TR-0044', part: 'Tyres 17.5-25 (SCP-00072)', from: 'Yard B', to: 'Sohar main', qty: '2', reason: 'Reusable from scrap', eta: '15 Jan', s: 'received' },
  { id: 'TR-0041', part: 'Hydraulic return filter', from: 'Muscat', to: 'Sohar main', qty: '4', reason: 'Restock', eta: '10 Jan', s: 'received' },
]
