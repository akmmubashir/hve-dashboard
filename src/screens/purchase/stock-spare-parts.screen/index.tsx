import React, { useState } from 'react'
import { Boxes, PackageMinus, PackageX, Lock, Search } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, StateGate, Button, Segmented, Breadcrumbs, inputCls } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useParts, partsStore, type Part } from '../../../shared/affa/parts'
import { useSettings } from '../../../shared/affa/settings'
import { PartFormModal, RestockModal } from '../../../shared/affa/stockForms'

type Props = Partial<typeof args>
type F = 'all' | 'low' | 'out' | 'reserved'

export default function ST01Stock(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const wm = ctx.role === 'wm'
  const PARTS = useParts()
  const THRESHOLD = useSettings().lowStock
  const lvl = (p: Part) => p.level ?? THRESHOLD
  const [form, setForm] = useState<{ p?: Part } | null>(null)
  const [restock, setRestock] = useState<Part | null>(null)
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [q, setQ] = useState(ctx.focus && !ctx.focus.includes(' ') ? ctx.focus : '')
  const [sel, setSel] = useState(ctx.focus && PARTS.some(p => p.no === ctx.focus) ? ctx.focus : 'HSK-320-B')
  const m = (p: Part, f: F) => f === 'all' || (f === 'low' && p.qty <= lvl(p)) || (f === 'out' && p.qty === 0) || (f === 'reserved' && p.res > 0)
  const shown = PARTS.filter(p => m(p, filter)).filter(p => !q || (p.no + p.name).toLowerCase().includes(q.toLowerCase()))
  const n = (f: F) => PARTS.filter(p => m(p, f)).length
  const value = PARTS.reduce((a, p) => a + p.qty * p.cost, 0)
  const d = PARTS.find(p => p.no === sel) ?? PARTS[0]

  return (
    <Shell role={wm ? 'wm' : 'ps'} active={wm ? 'parts' : 'stock'} context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: wm ? 'Workshop' : 'Purchase & store', onClick: () => ctx.navigate(wm ? 'W01' : 'P01') }, { label: wm ? 'Spare parts' : 'Stock' }]} />} title={wm ? 'Spare parts' : 'Stock'} sub={`Alert at ${THRESHOLD} remaining unless a part has its own level · reserved parts are held for a job card`}
        actions={!wm && <><Button onClick={() => ctx.navigate('ST06')}>Stock count</Button><Button variant="primary" onClick={() => setForm({})}>New part</Button></>} />
      <StateGate state={state} emptyTitle="No stock items" emptyText="Parts appear once received through a GRN or imported from Focus.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<Boxes className="h-5 w-5" />} label="Stock items" value={n('all')} basis={`${omr(value)} on hand · Estimated`} onClick={() => setFilter('all')} />
          <KpiCard tint="alert" icon={<PackageMinus className="h-5 w-5" />} label={`Low stock (≤ ${THRESHOLD})`} value={n('low')} basis={`Threshold ${THRESHOLD} per part`} onClick={() => setFilter('low')} />
          <KpiCard tint="alert" icon={<PackageX className="h-5 w-5" />} label="Out of stock" value={n('out')} basis="Requisition or transfer needed" onClick={() => setFilter('out')} />
          <KpiCard tint="primary" icon={<Lock className="h-5 w-5" />} label="Reserved for jobs" value={n('reserved')} basis="Held, not issuable" onClick={() => setFilter('reserved')} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card pad={false} className="min-w-0">
            <div className="flex flex-wrap items-center gap-3 p-5">
              <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'low', label: `≤ ${THRESHOLD}` }, { value: 'out', label: 'Out' }, { value: 'reserved', label: 'Reserved' }]} />
              <div className="relative ms-auto w-full sm:w-56"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Part no. or name" className={`${inputCls} ps-9`} /></div>
            </div>
            {filter !== 'all' && <div className="px-5"><FilterNote label={{ low: `At or below ${THRESHOLD}`, out: 'Out of stock', reserved: 'Reserved for jobs' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[14px]">
                <THead cols={['Part', 'Bin', 'On hand', 'Reserved', 'Unit cost', 'Status']} end={[2, 3, 4]} />
                <tbody>
                  {shown.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-[13px] text-muted">No parts match.</td></tr>}
                  {shown.map(p => (
                    <tr key={p.no} onClick={() => setSel(p.no)} className={`h-14 cursor-pointer border-b border-line last:border-b-0 ${sel === p.no ? 'bg-workshop-tint/60' : 'hover:bg-page'}`}>
                      <td className="px-5">{p.name}<span className="block text-[12px] text-muted">{p.no}</span></td>
                      <td className="px-5 text-muted">{p.bin}</td>
                      <td className={`tabular px-5 text-end font-semibold ${p.qty === 0 ? 'text-alert' : p.qty <= lvl(p) ? 'text-workshop-ink' : ''}`}>{p.qty}</td>
                      <td className="tabular px-5 text-end text-muted">{p.res || '—'}</td>
                      <td className="tabular px-5 text-end">{omr(p.cost)}</td>
                      <td className="px-5">{p.qty === 0 ? <Pill tone="red">Out of stock</Pill> : p.qty <= lvl(p) ? <Pill tone="amber">Low</Pill> : <Pill tone="green">OK</Pill>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="h-fit">
            <p className="text-[12px] text-muted">{d.no} · {d.bin}</p>
            <h3 className="text-[16px] font-semibold">{d.name}</h3>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[['Sohar', d.qty], ['Muscat', d.mct], ['Duqm site', d.dqm]].map(([k, v]) => <div key={k as string} className="rounded-[12px] bg-page p-2.5"><p className="text-[11px] text-muted">{k}</p><p className="tabular text-[18px] font-semibold">{v}</p></div>)}
            </div>
            {d.on && <p className="mt-3 text-[13px]">On order: <button onClick={() => ctx.navigate('P06', { focus: d.on!.slice(0, 7) })} className="text-primary hover:underline">{d.on}</button></p>}
            {d.job && <p className="mt-1 text-[13px]">Needed by <button onClick={() => ctx.navigate('W14', { focus: d.job })} className="text-primary hover:underline">{d.job}</button></p>}
            <div className="mt-4 space-y-2">
              {wm ? (
                <Button variant="primary" className="w-full" disabled={d.qty - d.res <= 0} onClick={() => { partsStore.set(x => x.map(p => (p.no === d.no ? { ...p, qty: p.qty - 1 } : p))); ctx.toast(`1 × ${d.name} issued to ${d.job ?? 'JOB-0092'} — stock and job cost updated.`) }}>{d.qty - d.res <= 0 ? 'Nothing issuable' : 'Issue to job card'}</Button>
              ) : (
                <Button variant="primary" className="w-full" onClick={() => setRestock(d)}>Raise restock requisition</Button>
              )}
              {!wm && <Button className="w-full" onClick={() => setForm({ p: d })}>Edit part</Button>}
              {d.qty === 0 && (d.mct > 0 || d.dqm > 0) && <Button className="w-full" onClick={() => ctx.navigate('ST05')}>Transfer from {d.mct > 0 ? 'Muscat' : 'Duqm'}</Button>}
            </div>
          </Card>
        </div>
      </StateGate>
      {form && <PartFormModal initial={form.p} onClose={() => setForm(null)} onSaved={(p, m) => { partsStore.set(x => (x.some(y => y.no === p.no) ? x.map(y => (y.no === p.no ? p : y)) : [p, ...x])); setForm(null); setSel(p.no); ctx.toast(m) }} />}
      {restock && <RestockModal part={restock.no} onClose={() => setRestock(null)} onDone={m => { setRestock(null); ctx.toast(m); ctx.navigate('P02', { tab: 'open' }) }} />}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'low', 'out', 'reserved'] },
}
