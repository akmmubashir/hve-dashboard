import React, { useState } from 'react'
import { ShoppingCart, PackageOpen, AlarmClock, Clock, Search } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Status, StateGate, Button, Segmented, Bar, Breadcrumbs, inputCls } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { usePos, ordered, got, canReceive, type Po } from '../../../shared/affa/purchase'
import { useSettings } from '../../../shared/affa/settings'
import { useSuppliers } from '../../../shared/affa/registry'
import { askContact } from '../../../shared/affa/actions'

type Props = Partial<typeof args>
type F = 'open' | 'partial' | 'overdue' | 'approval' | 'received' | 'all'

export default function P06PurchaseOrders(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(ctx.focus?.startsWith('PO-') ? ctx.focus : 'PO-0217')
  const POS = usePos(), suppliers = useSuppliers()
  const { poLimit } = useSettings()
  const isOpen = (p: Po) => p.s !== 'received' && p.s !== 'cancelled'
  const m = (p: Po, f: F) => f === 'all' || (f === 'open' && isOpen(p)) || p.s === f
  const shown = POS.filter(p => m(p, filter)).filter(p => !q || (p.id + p.sup + p.what).toLowerCase().includes(q.toLowerCase()))
  const n = (f: F) => POS.filter(p => m(p, f)).length
  const committed = POS.filter(isOpen).reduce((a, p) => a + p.value, 0)
  const d = POS.find(p => p.id === sel) ?? POS[0]

  return (
    <Shell role="ps" active="po" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Purchase orders' }]} />} title="Purchase orders" sub="Ordered vs received, line by line — partial deliveries stay open until every line lands" />
      <StateGate state={state} emptyTitle="No purchase orders" emptyText="Awarded quotations become purchase orders here.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<ShoppingCart className="h-5 w-5" />} label="Open purchase orders" value={n('open')} basis={`${omr(committed)} committed · Estimated`} onClick={() => setFilter('open')} />
          <KpiCard tint="alert" icon={<PackageOpen className="h-5 w-5" />} label="Partial deliveries" value={n('partial')} basis={`${POS.filter(p => p.s === 'partial').reduce((a, p) => a + ordered(p) - got(p), 0)} items still to come`} onClick={() => setFilter('partial')} />
          <KpiCard tint="alert" icon={<AlarmClock className="h-5 w-5" />} label="Overdue" value={n('overdue')} basis="Past promised date" onClick={() => setFilter('overdue')} />
          <KpiCard tint="primary" icon={<Clock className="h-5 w-5" />} label="Awaiting approval" value={n('approval')} basis={`Above ${omr(poLimit)} → GM`} onClick={() => setFilter('approval')} />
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
                      <td className="px-5"><span className="flex items-center gap-2"><span className="w-16"><Bar value={got(p)} max={ordered(p)} color={got(p) < ordered(p) ? '#D97706' : '#16A34A'} /></span><span className="tabular text-[12px]">{got(p)}/{ordered(p)}</span></span></td>
                      <td className="tabular px-5 text-end">{omr(p.value)}</td>
                      <td className="px-5 text-muted">{p.eta}</td>
                      <td className="px-5"><Status {...look(p)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Values excl. 5% VAT · OMR 3 decimals · {POS.length} POs in Jan 2027</p>
          </Card>

          <Card className="h-fit">
            <div className="flex items-start justify-between gap-2"><div><p className="text-[12px] text-muted">{d.sup}</p><h3 className="text-[16px] font-semibold">{d.id}</h3></div><Status {...look(d)} /></div>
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
              {canReceive(d) && <Button variant="primary" className="w-full" onClick={() => ctx.navigate('P08', { focus: d.id })}>Receive goods</Button>}
              {d.s === 'overdue' && <Button className="w-full" onClick={() => askContact({ id: d.id, name: d.sup, phone: suppliers.find(s => s.name === d.sup)?.phone, about: `${d.id} · ${d.what} · ${d.note}` })}>Chase supplier</Button>}
              {d.grn && <Button variant="ghost" className="w-full" onClick={() => ctx.navigate('P08', { tab: 'all', focus: d.grn })}>View {d.grn}</Button>}
            </div>
          </Card>
        </div>
      </StateGate>
    </Shell>
  )
}

const look = (p: Po) => ({ s: p.s === 'approval' ? 'pending' : p.s === 'sent' ? 'draft' : p.s === 'cancelled' ? 'rejected' : p.s, label: p.s === 'approval' ? 'Awaiting GM' : p.s === 'sent' ? 'Sent' : p.s === 'cancelled' ? 'Cancelled' : undefined })

export const args = {
  state: 'ready',
  filter: 'open',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['open', 'partial', 'overdue', 'approval', 'received', 'all'] },
}
