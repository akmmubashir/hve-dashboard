import React, { useState } from 'react'
import { PackageCheck, Package, AlarmClock, Truck } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Status, StateGate, Button, Segmented, Breadcrumbs, Pill } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { useStore } from '../../../shared/affa/store'
import { usePos, grnStore, canReceive, ordered, got as gotOf, receiveGoods, nextGrn, ReceiveModal, type Grn, type Po } from '../../../shared/affa/purchase'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>
type F = 'all' | 'received' | 'partial' | 'overdue' | 'due'

export default function P08GoodsReceived(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const pos = usePos()
  const [rec, setRec] = useState<Po | null>(() => (ctx.focus?.startsWith('PO-') ? pos.find(p => p.id === ctx.focus && canReceive(p)) ?? null : null))
  const arriving = pos.find(p => p.id === 'PO-0217' && p.lines[1][2] === 0)
  // Receipts, plus orders sent to a supplier with nothing received yet.
  const rows: Grn[] = [...useStore(grnStore), ...pos.filter(p => canReceive(p) && gotOf(p) === 0).map(p => ({ id: '—', po: p.id, sup: p.sup, rec: `${ordered(p)} expected`, value: null, date: p.s === 'overdue' ? `Due ${p.eta} · late` : `ETA ${p.eta}`, s: (p.s === 'overdue' ? 'overdue' : 'due') as Grn['s'] }))]
  const shown = rows.filter(r => filter === 'all' || r.s === filter)
  const n = (s: F) => rows.filter(r => r.s === s).length

  return (
    <Shell role="ps" active="grn" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Goods received' }]} />} title="Goods received" sub="Count what arrived against the PO — shortfalls stay open, never silently closed" />
      <StateGate state={state} emptyTitle="Nothing received yet" emptyText="Goods received notes appear when the store counts a delivery.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="finance" icon={<PackageCheck className="h-5 w-5" />} label="Received in full" value={n('received')} basis="This month" onClick={() => setFilter('received')} />
          <KpiCard tint="workshop" icon={<Package className="h-5 w-5" />} label="Partial" value={n('partial')} basis="Some lines still to come" onClick={() => setFilter('partial')} />
          <KpiCard tint="alert" icon={<AlarmClock className="h-5 w-5" />} label="Overdue" value={n('overdue')} basis="Nothing arrived by ETA" onClick={() => setFilter('overdue')} />
          <KpiCard tint="primary" icon={<Truck className="h-5 w-5" />} label="Expected" value={n('due')} basis="Sent to supplier" onClick={() => setFilter('due')} />
        </div>

        {arriving && (
          <Card className="mt-6 border-workshop-line">
            <CardHeader title="Arriving now · PO-0217 Gulf Hydraulics LLC" sub="Delivery note DN-77821 · for JOB-0092 · EX-024" action={<Pill tone="red">Blocks CT-2027-0142</Pill>} />
            <div className="grid gap-3 sm:grid-cols-3">
              {[['Pump seal kit HSK-320-B', '2 ordered', '2 counted'], ['Boom hose 1"', '1 ordered', '0 counted'], ['Hydraulic pump A10VO', 'Received 19 Jan', 'GRN-0334']].map(l => (
                <div key={l[0]} className="rounded-[12px] bg-page p-3 text-[13px]"><p className="font-medium">{l[0]}</p><p className="text-muted">{l[1]} · <b className="text-ink">{l[2]}</b></p></div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12px] text-muted">Hose short by 1 — PO stays Partial and the shortfall is chased.</p>
              <Button variant="primary" onClick={() => ctx.toast(receiveGoods(arriving, [0, 2, 0]))}>Post {nextGrn()}</Button>
            </div>
          </Card>
        )}

        <Card pad={false} className="mt-6">
          <div className="flex flex-wrap items-center gap-3 p-5">
            <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'received', label: 'Received' }, { value: 'partial', label: 'Partial' }, { value: 'overdue', label: 'Overdue' }, { value: 'due', label: 'Expected' }]} />
          </div>
          {filter !== 'all' && <div className="px-5"><FilterNote label={{ received: 'Received', partial: 'Partial', overdue: 'Overdue', due: 'Expected' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[14px]">
              <THead cols={['GRN', 'PO', 'Supplier', 'Received', 'Value', 'Date', 'Status', '']} end={[4]} />
              <tbody>
                {shown.length === 0 && <tr><td colSpan={8} className="px-5 py-10 text-center text-[13px] text-muted">No receipts match.</td></tr>}
                {shown.map(r => (
                  <tr key={r.po + r.id} className="h-14 border-b border-line last:border-b-0">
                    <td className="px-5 font-semibold">{r.id}</td>
                    <td className="px-5"><button onClick={() => ctx.navigate('P06', { focus: r.po })} className="text-primary hover:underline">{r.po}</button></td>
                    <td className="px-5">{r.sup}</td>
                    <td className="px-5 text-muted">{r.rec}</td>
                    <td className="tabular px-5 text-end">{r.value === null ? <span className="text-faint">—</span> : omr(r.value)}</td>
                    <td className="px-5 text-muted">{r.date}</td>
                    <td className="px-5">{r.s === 'due' ? <Status s="draft" label="Expected" /> : <Status s={r.s} />}</td>
                    <td className="px-5 text-end">{(() => { const p = pos.find(x => x.id === r.po); return p && canReceive(p) && (r.id === '—' || p.grn === r.id) ? <Button size="sm" onClick={() => setRec(p)}>Receive</Button> : null })()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </StateGate>
      {rec && <ReceiveModal po={rec} onClose={() => setRec(null)} />}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'received', 'partial', 'overdue', 'due'] },
}
