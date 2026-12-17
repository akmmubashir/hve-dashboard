import React, { useState } from 'react'
import { ShoppingCart, PackageOpen, AlarmClock, Clock, Search } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Status, StateGate, Button, Segmented, Bar, Breadcrumbs, inputCls } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>
type F = 'open' | 'partial' | 'overdue' | 'approval' | 'received' | 'all'

export default function P06PurchaseOrders(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(ctx.focus?.startsWith('PO-') ? ctx.focus : 'PO-0217')
  const isOpen = (p: Po) => p.s !== 'received'
  const m = (p: Po, f: F) => f === 'all' || (f === 'open' && isOpen(p)) || p.s === f
  const shown = POS.filter(p => m(p, filter)).filter(p => !q || (p.id + p.sup + p.what).toLowerCase().includes(q.toLowerCase()))
  const n = (f: F) => POS.filter(p => m(p, f)).length
  const committed = POS.filter(isOpen).reduce((a, p) => a + p.value, 0)
  const d = POS.find(p => p.id === sel) ?? POS[0]

  return (
    <Shell role="ps" active="po" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Purchase orders' }]} />} title="Purchase orders" sub="Ordered vs received, line by line — partial deliveries stay open until every line lands" />
      <StateGate state={state} emptyTitle="No purchase orders" emptyText="Awarded quotations become purchase orders here.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<ShoppingCart className="h-5 w-5" />} label="Open purchase orders" value={n('open')} basis={`${omr(committed)} committed · Estimated`} onClick={() => setFilter('open')} />
          <KpiCard tint="alert" icon={<PackageOpen className="h-5 w-5" />} label="Partial deliveries" value={n('partial')} basis="Remaining 7 lines" onClick={() => setFilter('partial')} />
          <KpiCard tint="alert" icon={<AlarmClock className="h-5 w-5" />} label="Overdue" value={n('overdue')} basis="Past promised date" onClick={() => setFilter('overdue')} />
          <KpiCard tint="primary" icon={<Clock className="h-5 w-5" />} label="Awaiting approval" value={n('approval')} basis="Above OMR 1,000.000 → GM" onClick={() => setFilter('approval')} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card pad={false} className="min-w-0">
            <div className="flex flex-wrap items-center gap-3 p-5">
              <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'open', label: 'Open' }, { value: 'partial', label: 'Partial' }, { value: 'overdue', label: 'Overdue' }, { value: 'approval', label: 'Approval' }, { value: 'received', label: 'Received' }, { value: 'all', label: 'All' }]} />
              <div className="relative ms-auto w-full sm:w-56"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="PO, supplier, part" className={`${inputCls} ps-9`} /></div>
            </div>
            {filter !== 'all' && filter !== 'open' && <div className="px-5"><FilterNote label={{ partial: 'Partial deliveries', overdue: 'Overdue', approval: 'Awaiting approval', received: 'Received' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[14px]">
                <THead cols={['PO', 'Supplier', 'For', 'Received', 'Value', 'ETA', 'Status']} end={[4]} />
                <tbody>
                  {shown.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-[13px] text-muted">No purchase orders match.</td></tr>}
                  {shown.map(p => (
                    <tr key={p.id} onClick={() => setSel(p.id)} className={`h-14 cursor-pointer border-b border-line last:border-b-0 ${sel === p.id ? 'bg-workshop-tint/60' : 'hover:bg-page'}`}>
                      <td className="px-5 font-semibold">{p.id}</td>
                      <td className="px-5">{p.sup}<span className="block text-[12px] text-muted">{p.what}</span></td>
                      <td className="px-5">{p.job ? <button onClick={e => { e.stopPropagation(); ctx.navigate('W14', { focus: p.job }) }} className="text-primary hover:underline">{p.job}</button> : <span className="text-muted">Restock</span>}</td>
                      <td className="px-5"><span className="flex items-center gap-2"><span className="w-16"><Bar value={p.rec} max={p.ord} color={p.rec < p.ord ? '#D97706' : '#16A34A'} /></span><span className="tabular text-[12px]">{p.rec}/{p.ord}</span></span></td>
                      <td className="tabular px-5 text-end">{omr(p.value)}</td>
                      <td className="px-5 text-muted">{p.eta}</td>
                      <td className="px-5"><Status s={p.s === 'approval' ? 'pending' : p.s === 'sent' ? 'draft' : p.s} label={p.s === 'approval' ? 'Awaiting GM' : p.s === 'sent' ? 'Sent' : undefined} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Values excl. 5% VAT · OMR 3 decimals · {POS.length} POs in Jan 2027</p>
          </Card>

          <Card className="h-fit">
            <div className="flex items-start justify-between gap-2"><div><p className="text-[12px] text-muted">{d.sup}</p><h3 className="text-[16px] font-semibold">{d.id}</h3></div><Status s={d.s === 'approval' ? 'pending' : d.s === 'sent' ? 'draft' : d.s} label={d.s === 'approval' ? 'Awaiting GM' : d.s === 'sent' ? 'Sent' : undefined} /></div>
            <p className="mt-1 text-[12px] text-muted">{d.note}</p>
            <div className="mt-4 divide-y divide-line">
              {d.lines.map(l => (
                <div key={l[0]} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <span className="min-w-0">{l[0]}<span className="block text-[12px] text-muted">{omr(l[3])}</span></span>
                  <span className={`tabular font-semibold ${l[2] < l[1] ? 'text-workshop-ink' : 'text-finance-ink'}`}>{l[2]}/{l[1]}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {(d.s === 'partial' || d.s === 'sent' || d.s === 'overdue') && <Button variant="primary" className="w-full" onClick={() => ctx.navigate('P08', { focus: d.id })}>Receive goods</Button>}
              {d.s === 'overdue' && <Button className="w-full" onClick={() => ctx.toast(`Chaser sent to ${d.sup}. ${d.job ?? 'Restock'} blocker updated.`, 'info')}>Chase supplier</Button>}
              {d.grn && <Button variant="ghost" className="w-full" onClick={() => ctx.navigate('P08', { tab: 'all', focus: d.grn })}>View {d.grn}</Button>}
            </div>
          </Card>
        </div>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'open',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['open', 'partial', 'overdue', 'approval', 'received', 'all'] },
}

type Po = { id: string; sup: string; what: string; job?: string; ord: number; rec: number; value: number; eta: string; s: 'sent' | 'partial' | 'overdue' | 'approval' | 'received'; note: string; lines: [string, number, number, number][]; grn?: string }

const POS: Po[] = [
  { id: 'PO-0217', sup: 'Gulf Hydraulics LLC', what: 'Pump + seal kits', job: 'JOB-0092', ord: 3, rec: 1, value: 1640, eta: '22 Jan', s: 'partial', note: 'Pump received 19 Jan · seal kits 0/2', grn: 'GRN-0334', lines: [['Hydraulic pump Rexroth A10VO', 1, 1, 1448], ['Pump seal kit HSK-320-B', 2, 0, 96], ['Boom hose 1"', 1, 0, 96]] },
  { id: 'PO-0215', sup: 'Muscat Machinery Parts', what: 'Track tensioner spring', job: 'JOB-0087', ord: 1, rec: 0, value: 310, eta: '18 Jan', s: 'overdue', note: 'Promised 18 Jan · supplier to confirm', lines: [['Track tensioner spring TTS-320', 1, 0, 310]] },
  { id: 'PO-0209', sup: 'Oman Tyre Co.', what: 'Tyres 17.5-25 ×6', ord: 6, rec: 3, value: 2280, eta: '24 Jan', s: 'partial', note: '3 tyres received 16 Jan', grn: 'GRN-0332', lines: [['Tyre 17.5-25 L3', 6, 3, 2280]] },
  { id: 'PO-0211', sup: 'Al Mazroui Batteries', what: 'Batteries 12V 200Ah', ord: 4, rec: 2, value: 620, eta: '23 Jan', s: 'partial', note: '2 of 4 received · warranty swap pending', grn: 'GRN-0333', lines: [['Battery 12V 200Ah', 4, 2, 620]] },
  { id: 'PO-0219', sup: 'Oman Lubricants', what: 'Engine oil 208 L ×8', ord: 8, rec: 0, value: 1180, eta: '—', s: 'approval', note: 'Above OMR 1,000.000 — GM approval', lines: [['Engine oil 15W-40 208 L', 8, 0, 1180]] },
  { id: 'PO-0214', sup: 'Oman Lubricants', what: 'Grease EP2 ×10', ord: 10, rec: 0, value: 425.5, eta: '24 Jan', s: 'sent', note: 'RQ-0136 · monthly PM', lines: [['Grease EP2 18 kg', 10, 0, 425.5]] },
  { id: 'PO-0216', sup: 'Sohar Spare Parts', what: 'Filters assorted', ord: 12, rec: 0, value: 186, eta: '23 Jan', s: 'sent', note: 'Restock', lines: [['Hydraulic return filter FLT-HYD-10', 6, 0, 72], ['Engine oil filter FLT-ENG-320', 6, 0, 114]] },
  { id: 'PO-0218', sup: 'Al Batinah Industrial Supplies', what: 'V-belts and hoses', ord: 8, rec: 0, value: 214.5, eta: '25 Jan', s: 'sent', note: 'Restock', lines: [['V-belt A42', 6, 0, 54], ['Boom hose 1"', 2, 0, 160.5]] },
  { id: 'PO-0213', sup: 'National Safety Equipment', what: 'PPE kits', ord: 20, rec: 0, value: 342, eta: '26 Jan', s: 'sent', note: 'Annual PPE', lines: [['PPE kit', 20, 0, 342]] },
  { id: 'PO-0210', sup: 'Bahwan Engineering', what: 'Welding consumables', ord: 5, rec: 0, value: 268, eta: '27 Jan', s: 'sent', note: 'Workshop consumables', lines: [['Welding rods E7018', 5, 0, 268]] },
  { id: 'PO-0208', sup: 'Khimji Heavy Parts', what: 'Undercarriage rollers', ord: 4, rec: 0, value: 1590, eta: '02 Feb', s: 'sent', note: 'EX-024 PM 2000 h', lines: [['Track roller CAT 320', 4, 0, 1590]] },
  { id: 'PO-0207', sup: 'Sohar Spare Parts', what: 'Bucket teeth (JCB)', ord: 12, rec: 0, value: 384, eta: '25 Jan', s: 'sent', note: 'Low stock: 4 left', lines: [['Bucket tooth BT-3CX-STD', 12, 0, 384]] },
  { id: 'PO-0206', sup: 'Gulf Electricals', what: 'Alternator 24V', ord: 1, rec: 0, value: 176, eta: '24 Jan', s: 'sent', note: 'Replaces EX-031 missing part', lines: [['Alternator 24V 80A', 1, 0, 176]] },
  { id: 'PO-0205', sup: 'Al Hashar Tools', what: 'Workshop tools', ord: 6, rec: 0, value: 224, eta: '28 Jan', s: 'sent', note: 'Torque wrench set + jacks', lines: [['Tool set', 6, 0, 224]] },
  { id: 'PO-0212', sup: 'Oman Lubricants', what: 'Oil & filters', ord: 6, rec: 6, value: 512.25, eta: 'Received 15 Jan', s: 'received', note: 'Closed · GRN-0331', grn: 'GRN-0331', lines: [['Hydraulic oil 46 208 L', 2, 2, 380], ['Fuel filter', 4, 4, 132.25]] },
]
