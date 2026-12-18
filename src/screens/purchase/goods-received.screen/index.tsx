import React, { useState } from 'react'
import { PackageCheck, Package, AlarmClock, Truck } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Status, StateGate, Button, Segmented, Breadcrumbs, Pill } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { useSaved } from '../../../shared/affa/store'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>
type F = 'all' | 'received' | 'partial' | 'overdue' | 'due'

export default function P08GoodsReceived(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [got, setGot] = useSaved('grn0335', false)
  const rows = ROWS.map(r => (got && r.po === 'PO-0217' ? { ...r, id: 'GRN-0335', s: 'partial' as const, rec: 'Seal kits 2/2 · hose 0/1', date: 'Today 10:20' } : r))
  const shown = rows.filter(r => filter === 'all' || r.s === filter)
  const n = (s: F) => rows.filter(r => r.s === s).length

  return (
    <Shell role="ps" active="grn" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Goods received' }]} />} title="Goods received" sub="Count what arrived against the PO — shortfalls stay open, never silently closed" />
      <StateGate state={state} emptyTitle="Nothing received yet" emptyText="Goods received notes appear when the store counts a delivery.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="finance" icon={<PackageCheck className="h-5 w-5" />} label="Received in full" value={n('received')} basis="This month" onClick={() => setFilter('received')} />
          <KpiCard tint="workshop" icon={<Package className="h-5 w-5" />} label="Partial" value={n('partial')} basis="Remaining 7 lines" onClick={() => setFilter('partial')} />
          <KpiCard tint="alert" icon={<AlarmClock className="h-5 w-5" />} label="Overdue" value={n('overdue')} basis="Nothing arrived by ETA" onClick={() => setFilter('overdue')} />
          <KpiCard tint="primary" icon={<Truck className="h-5 w-5" />} label="Due this week" value={n('due')} basis="Expected deliveries" onClick={() => setFilter('due')} />
        </div>

        {!got && (
          <Card className="mt-6 border-[#FED7AA]">
            <CardHeader title="Arriving now · PO-0217 Gulf Hydraulics LLC" sub="Delivery note DN-77821 · for JOB-0092 · EX-024" action={<Pill tone="red">Blocks CT-2027-0142</Pill>} />
            <div className="grid gap-3 sm:grid-cols-3">
              {[['Pump seal kit HSK-320-B', '2 ordered', '2 counted'], ['Boom hose 1"', '1 ordered', '0 counted'], ['Hydraulic pump A10VO', 'Received 19 Jan', 'GRN-0334']].map(l => (
                <div key={l[0]} className="rounded-[12px] bg-page p-3 text-[13px]"><p className="font-medium">{l[0]}</p><p className="text-muted">{l[1]} · <b className="text-ink">{l[2]}</b></p></div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12px] text-muted">Hose short by 1 — PO stays Partial and the shortfall is chased.</p>
              <Button variant="primary" onClick={() => { setGot(true); ctx.toast('GRN-0335 posted: seal kits 2/2 to bin A-12, reserved for JOB-0092. Hose 0/1 stays open.') }}>Post GRN-0335</Button>
            </div>
          </Card>
        )}

        <Card pad={false} className="mt-6">
          <div className="flex flex-wrap items-center gap-3 p-5">
            <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'received', label: 'Received' }, { value: 'partial', label: 'Partial' }, { value: 'overdue', label: 'Overdue' }, { value: 'due', label: 'Due this week' }]} />
          </div>
          {filter !== 'all' && <div className="px-5"><FilterNote label={{ received: 'Received', partial: 'Partial', overdue: 'Overdue', due: 'Due this week' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[14px]">
              <THead cols={['GRN', 'PO', 'Supplier', 'Received', 'Value', 'Date', 'Status']} end={[4]} />
              <tbody>
                {shown.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-[13px] text-muted">No receipts match.</td></tr>}
                {shown.map(r => (
                  <tr key={r.po + r.id} className="h-14 border-b border-line last:border-b-0">
                    <td className="px-5 font-semibold">{r.id}</td>
                    <td className="px-5"><button onClick={() => ctx.navigate('P06', { focus: r.po })} className="text-primary hover:underline">{r.po}</button></td>
                    <td className="px-5">{r.sup}</td>
                    <td className="px-5 text-muted">{r.rec}</td>
                    <td className="tabular px-5 text-end">{r.value === null ? <span className="text-faint">—</span> : omr(r.value)}</td>
                    <td className="px-5 text-muted">{r.date}</td>
                    <td className="px-5">{r.s === 'due' ? <Status s="draft" label="Expected" /> : <Status s={r.s} />}</td>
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
  filter: { control: 'select', options: ['all', 'received', 'partial', 'overdue', 'due'] },
}

const ROWS: { id: string; po: string; sup: string; rec: string; value: number | null; date: string; s: 'received' | 'partial' | 'overdue' | 'due' }[] = [
  { id: 'GRN-0334', po: 'PO-0217', sup: 'Gulf Hydraulics LLC', rec: 'Pump 1/1 · seal kits 0/2 · hose 0/1', value: 1448, date: '19 Jan', s: 'partial' },
  { id: 'GRN-0333', po: 'PO-0211', sup: 'Al Mazroui Batteries', rec: '2 of 4 batteries', value: 310, date: '17 Jan', s: 'partial' },
  { id: 'GRN-0332', po: 'PO-0209', sup: 'Oman Tyre Co.', rec: '3 of 6 tyres', value: 1140, date: '16 Jan', s: 'partial' },
  { id: 'GRN-0331', po: 'PO-0212', sup: 'Oman Lubricants', rec: '6 of 6 lines', value: 512.25, date: '15 Jan', s: 'received' },
  { id: 'GRN-0329', po: 'PO-0204', sup: 'Sohar Spare Parts', rec: '12 of 12', value: 298, date: '11 Jan', s: 'received' },
  { id: 'GRN-0327', po: 'PO-0203', sup: 'Gulf Hydraulics LLC', rec: '3 of 3', value: 744.5, date: '08 Jan', s: 'received' },
  { id: '—', po: 'PO-0215', sup: 'Muscat Machinery Parts', rec: '0 of 1 · due 18 Jan', value: null, date: '2 days late', s: 'overdue' },
  { id: '—', po: 'PO-0216', sup: 'Sohar Spare Parts', rec: '12 lines expected', value: null, date: 'ETA 23 Jan', s: 'due' },
  { id: '—', po: 'PO-0214', sup: 'Oman Lubricants', rec: '10 expected', value: null, date: 'ETA 24 Jan', s: 'due' },
  { id: '—', po: 'PO-0207', sup: 'Sohar Spare Parts', rec: '12 expected', value: null, date: 'ETA 25 Jan', s: 'due' },
]
