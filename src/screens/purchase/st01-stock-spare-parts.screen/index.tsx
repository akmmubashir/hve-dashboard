import React, { useState } from 'react'
import { Boxes, PackageMinus, PackageX, Lock, Search } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, StateGate, Button, Segmented, Breadcrumbs, inputCls } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>
type F = 'all' | 'low' | 'out' | 'reserved'
const THRESHOLD = 5

export default function ST01Stock(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const wm = ctx.role === 'wm'
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [q, setQ] = useState(ctx.focus && !ctx.focus.includes(' ') ? ctx.focus : '')
  const [sel, setSel] = useState('HSK-320-B')
  const m = (p: Part, f: F) => f === 'all' || (f === 'low' && p.qty <= THRESHOLD) || (f === 'out' && p.qty === 0) || (f === 'reserved' && p.res > 0)
  const shown = PARTS.filter(p => m(p, filter)).filter(p => !q || (p.no + p.name).toLowerCase().includes(q.toLowerCase()))
  const n = (f: F) => PARTS.filter(p => m(p, f)).length
  const value = PARTS.reduce((a, p) => a + p.qty * p.cost, 0)
  const d = PARTS.find(p => p.no === sel) ?? PARTS[0]

  return (
    <Shell role={wm ? 'wm' : 'ps'} active={wm ? 'parts' : 'stock'} context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: wm ? 'Workshop' : 'Purchase & store', onClick: () => ctx.navigate(wm ? 'W01' : 'P01') }, { label: wm ? 'Spare parts' : 'Stock' }]} />} title={wm ? 'Spare parts' : 'Stock'} sub={`Alert at ${THRESHOLD} remaining per part · reserved parts are held for a job card`} />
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
                      <td className={`tabular px-5 text-end font-semibold ${p.qty === 0 ? 'text-alert' : p.qty <= THRESHOLD ? 'text-workshop-ink' : ''}`}>{p.qty}</td>
                      <td className="tabular px-5 text-end text-muted">{p.res || '—'}</td>
                      <td className="tabular px-5 text-end">{omr(p.cost)}</td>
                      <td className="px-5">{p.qty === 0 ? <Pill tone="red">Out of stock</Pill> : p.qty <= THRESHOLD ? <Pill tone="amber">Low</Pill> : <Pill tone="green">OK</Pill>}</td>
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
                <Button variant="primary" className="w-full" disabled={d.qty - d.res <= 0} onClick={() => ctx.toast(`${d.name} issued to JOB-0092 — stock and job cost updated.`)}>{d.qty - d.res <= 0 ? 'Nothing issuable' : 'Issue to job card'}</Button>
              ) : (
                <Button variant="primary" className="w-full" disabled={d.qty > THRESHOLD} onClick={() => ctx.navigate('P02', { tab: 'open' })}>Raise restock requisition</Button>
              )}
              {d.qty === 0 && (d.mct > 0 || d.dqm > 0) && <Button className="w-full" onClick={() => ctx.navigate('ST05')}>Transfer from {d.mct > 0 ? 'Muscat' : 'Duqm'}</Button>}
            </div>
          </Card>
        </div>
      </StateGate>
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

type Part = { no: string; name: string; bin: string; qty: number; res: number; cost: number; mct: number; dqm: number; on?: string; job?: string }

const PARTS: Part[] = [
  { no: 'HSK-320-B', name: 'Pump seal kit', bin: 'A-12', qty: 0, res: 0, cost: 48, mct: 2, dqm: 0, on: 'PO-0217 · ETA 22 Jan', job: 'JOB-0092' },
  { no: 'RX-A10VO', name: 'Hydraulic pump Rexroth A10VO', bin: 'A-03', qty: 1, res: 1, cost: 1448, mct: 0, dqm: 0, job: 'JOB-0092' },
  { no: 'TTS-320', name: 'Track tensioner spring', bin: 'C-07', qty: 0, res: 0, cost: 310, mct: 0, dqm: 0, on: 'PO-0215 · overdue', job: 'JOB-0087' },
  { no: 'SBS-50T', name: 'Slew bearing seal', bin: 'C-11', qty: 0, res: 0, cost: 210, mct: 0, dqm: 0, job: 'JOB-0086' },
  { no: 'BAT-12-200', name: 'Battery 12V 200Ah', bin: 'E-01', qty: 6, res: 0, cost: 155, mct: 1, dqm: 0, on: 'PO-0211 · 2 to come' },
  { no: 'FLT-HYD-10', name: 'Hydraulic return filter', bin: 'B-04', qty: 2, res: 0, cost: 12, mct: 6, dqm: 1, on: 'PO-0216 · ETA 23 Jan' },
  { no: 'OIL-15W40-208', name: 'Engine oil 15W-40 (208 L)', bin: 'Oil bay', qty: 3, res: 1, cost: 147.5, mct: 2, dqm: 2 },
  { no: 'HOSE-BM-24', name: 'Boom hose 1"', bin: 'D-02', qty: 3, res: 1, cost: 80.25, mct: 0, dqm: 1, job: 'JOB-0093' },
  { no: 'BT-3CX-STD', name: 'Bucket tooth (JCB)', bin: 'C-02', qty: 4, res: 0, cost: 32, mct: 10, dqm: 0, on: 'PO-0207 · ETA 25 Jan' },
  { no: 'BRK-FL5', name: 'Brake pad set (forklift)', bin: 'B-09', qty: 7, res: 1, cost: 38, mct: 2, dqm: 0, job: 'JOB-0090' },
  { no: 'TYR-17.5-25', name: 'Tyre 17.5-25 L3', bin: 'Yard A', qty: 6, res: 0, cost: 380, mct: 2, dqm: 0 },
  { no: 'FLT-ENG-320', name: 'Engine oil filter (CAT)', bin: 'B-05', qty: 14, res: 2, cost: 19, mct: 8, dqm: 4 },
  { no: 'GRS-EP2', name: 'Grease EP2 (18 kg)', bin: 'Oil bay', qty: 22, res: 0, cost: 42.55, mct: 6, dqm: 3 },
  { no: 'VB-A42', name: 'V-belt A42', bin: 'D-08', qty: 9, res: 0, cost: 9, mct: 4, dqm: 0 },
]
