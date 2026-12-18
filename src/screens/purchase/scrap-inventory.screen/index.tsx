import React, { useState } from 'react'
import { Recycle, SearchCheck, Tag, HandCoins, Wrench } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, Status, StateGate, Button, Segmented, Breadcrumbs, Thumb } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { useSaved } from '../../../shared/affa/store'
import { omr, IMG } from '../../../shared/affa/data'
import { RepairablePartModal } from '../../../shared/affa/workshopFlows'

type Props = Partial<typeof args>
type F = 'all' | 'inspect' | 'sale' | 'sold' | 'reuse'

export default function S02Scrap(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const wm = ctx.role === 'wm'
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [sel, setSel] = useState('SCP-00084')
  const [classed, setClassed] = useState<Record<string, 'Scrap' | 'Reusable' | 'Repairable'>>({})
  const [repair, setRepair] = useState<Item | null>(null)
  const [routed, setRouted] = useSaved<Record<string, string>>('scrapRoute', {})
  // Hired-in machine beyond repair: the owner decides, never AFFA alone.
  const [owner, setOwner] = useState<'none' | 'asked' | 'return' | 'replace'>('none')
  const rows = ITEMS.map(i => {
    const c = classed[i.id]
    const extra = [...(c ? [`Classified ${c} · ${ctx.role === 'ps' ? 'Maryam Al Zadjali' : 'Rajesh Kumar'}`] : []), ...(routed[i.id] ? [routed[i.id]] : []), ...(i.hired && owner !== 'none' ? [OWNER_STEP[owner]] : [])]
    const base = { ...i, trail: [...i.trail, ...extra] }
    if (i.hired && (owner === 'return' || owner === 'replace')) return { ...base, st: 'reuse' as const, cls: owner === 'return' ? 'Returned to owner' : 'Owner replacing' }
    if (!c) return base
    return { ...base, st: c === 'Scrap' ? 'sale' as const : 'reuse' as const, cls: c }
  })
  const shown = rows.filter(i => filter === 'all' || i.st === filter)
  const n = (f: F) => rows.filter(i => i.st === f).length
  const d = rows.find(i => i.id === sel) ?? rows[0]
  const label = { inspect: 'Awaiting inspection', sale: 'Approved for sale', sold: 'Sold', reuse: 'Back in stock / repair' }

  return (
    <Shell role={wm ? 'wm' : 'ps'} active="scrap" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Scrap control', onClick: () => ctx.navigate('P01', { focus: 'scrap' }) }, { label: 'Scrap inventory' }]} />} title="Scrap inventory" sub="Every removed component, from job card to yard to sale — items and weight kept separate" />
      <StateGate state={state} emptyTitle="Yard is empty" emptyText="Removed components land here when a mechanic closes a task.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<SearchCheck className="h-5 w-5" />} label="Awaiting inspection" value={n('inspect')} basis="Classify within 5 days" onClick={() => setFilter('inspect')} />
          <KpiCard tint="workshop" icon={<Tag className="h-5 w-5" />} label="Approved for sale" value={n('sale')} basis="Pending GM disposal OK" onClick={() => setFilter('sale')} />
          <KpiCard tint="finance" icon={<HandCoins className="h-5 w-5" />} label="Sold" value={n('sold')} basis="Collected · journal posted" onClick={() => setFilter('sold')} />
          <KpiCard tint="neutral" icon={<Wrench className="h-5 w-5" />} label="Reuse / repair" value={n('reuse')} basis="Back to stock or bench" onClick={() => setFilter('reuse')} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card pad={false} className="min-w-0">
            <div className="p-5"><Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'inspect', label: 'Inspection' }, { value: 'sale', label: 'For sale' }, { value: 'sold', label: 'Sold' }, { value: 'reuse', label: 'Reuse' }]} /></div>
            {filter !== 'all' && <div className="px-5"><FilterNote label={label[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[14px]">
                <THead cols={['Scrap ID', 'Component', 'Source', 'Qty / weight', 'Class', 'Estimated', 'Status']} end={[5]} />
                <tbody>
                  {shown.map(i => (
                    <tr key={i.id} onClick={() => setSel(i.id)} className={`h-14 cursor-pointer border-b border-line last:border-b-0 ${sel === i.id ? 'bg-workshop-tint/60' : 'hover:bg-page'}`}>
                      <td className="px-5 font-semibold">{i.id}</td>
                      <td className="px-5"><span className="flex items-center gap-2">{i.img && <Thumb src={i.img} size={28} />}{i.c}</span></td>
                      <td className="px-5"><button onClick={e => { e.stopPropagation(); ctx.navigate('W14', { focus: i.job }) }} className="text-primary hover:underline">{i.asset} · {i.job}</button></td>
                      <td className="tabular px-5 text-muted">{i.q}</td>
                      <td className="px-5">{i.cls ? <Pill tone={i.cls === 'Scrap' ? 'red' : i.cls === 'Repairable' ? 'amber' : 'green'}>{i.cls}</Pill> : <span className="text-faint">—</span>}</td>
                      <td className="tabular px-5 text-end">{i.est ? omr(i.est) : <span className="text-faint">—</span>}</td>
                      <td className="px-5"><Status s={i.st === 'sold' ? 'approved' : i.st === 'reuse' ? 'received' : 'pending'} label={label[i.st]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Showing {rows.length} of 148 yard items · 2,940 kg in 39 weighed lots</p>
          </Card>

          <Card className="h-fit">
            {d.img && <img src={d.img} alt={d.c} className="mb-4 aspect-[4/3] w-full rounded-[12px] object-cover" />}
            <div className="flex items-start justify-between gap-2"><div><p className="text-[12px] text-muted">{d.id}</p><h3 className="text-[16px] font-semibold">{d.c}</h3></div><Status s={d.st === 'sold' ? 'approved' : d.st === 'reuse' ? 'received' : 'pending'} label={label[d.st]} /></div>
            <ol className="mt-4 space-y-2 border-s-2 border-workshop/30 ps-4 text-[13px]">
              {d.trail.map(t => <li key={t}>{t}</li>)}
            </ol>
            <dl className="mt-4 space-y-1.5 text-[13px]">
              {[['Custody', d.cust], ['Estimated recovery', d.est ? omr(d.est) : '—'], ['Actual', d.sold !== null ? omr(d.sold) : '—']].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
            <div className="mt-4 space-y-2">
              {d.st === 'inspect' && !d.hired && <>
                <Button variant="primary" className="w-full" onClick={() => { setClassed(c => ({ ...c, [d.id]: 'Scrap' })); ctx.toast(`${d.id} classified Scrap — queued for GM disposal approval.`) }}>Classify as scrap</Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => { setClassed(c => ({ ...c, [d.id]: 'Reusable' })); ctx.toast(`${d.id} ${d.c.toLowerCase()} back to stock as Used — usable on another machine.`) }}>Reusable</Button>
                  <Button onClick={() => { setClassed(c => ({ ...c, [d.id]: 'Repairable' })); setRepair(d) }}>Repairable</Button>
                </div>
              </>}
              {d.cls === 'Repairable' && !routed[d.id] && d.st === 'reuse' && <Button variant="primary" className="w-full" onClick={() => setRepair(d)}>Send for repair</Button>}
              {d.hired && owner === 'none' && <Button variant="primary" className="w-full" onClick={() => { setOwner('asked'); ctx.toast('Gulf Plant Rentals asked to confirm EX-031 is beyond repair — mechanic report and photos sent. AFFA cannot scrap a machine it does not own.', 'info') }}>Ask owner to confirm</Button>}
              {d.hired && owner === 'asked' && <>
                <p className="text-[12px] text-muted">Owner’s answer (recorded by Purchase):</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => { setOwner('return'); ctx.toast('EX-031 goes back to Gulf Plant Rentals. Hire stops today; final supplier bill goes to Payables.') }}>Take it back</Button>
                  <Button variant="primary" onClick={() => { setOwner('replace'); ctx.toast('Gulf Plant Rentals sends a replacement CAT 320 on 23 Jan. Same PO, same rate; the contracts using EX-031 get the new unit.') }}>Send replacement</Button>
                </div>
              </>}
              {d.st === 'sale' && <Button className="w-full" onClick={() => ctx.navigate('G06')}>See GM disposal approval</Button>}
              <Button variant="ghost" className="w-full" onClick={() => ctx.navigate('V01', { focus: d.asset })}>{d.asset} Vehicle 360</Button>
            </div>
          </Card>
        </div>
      </StateGate>
      {repair && <RepairablePartModal part={repair.c} onClose={() => setRepair(null)} onDone={(route, msg) => { setRouted(x => ({ ...x, [repair.id]: route === 'job' ? 'Bench repair · JOB-0096 · Joseph' : 'At Sohar Lathe Works · machining' })); setRepair(null); ctx.toast(msg) }} />}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'inspect', 'sale', 'sold', 'reuse'] },
}

type Item = { hired?: boolean; id: string; c: string; img: string; asset: string; job: string; q: string; cls: string; cust: string; est: number; sold: number | null; st: 'inspect' | 'sale' | 'sold' | 'reuse'; trail: string[] }

const ITEMS: Item[] = [
  { id: 'SCP-00084', c: 'Hydraulic pump', img: IMG.pump, asset: 'EX-024', job: 'JOB-0092', q: '1 item · 38 kg', cls: 'Scrap', cust: 'Buyer · Sohar Metals', est: 35, sold: 30, st: 'sold', trail: ['Removed by Anil · 19 Jan', 'Weighed 38 kg · Yard B', 'Classified Scrap · Rajesh Kumar', 'GM disposal OK · Nasser Al Said', 'Sold OMR 30.000 · receipt RC-0411'] },
  { id: 'SCP-00085', c: 'Boom hose', img: '', asset: 'EX-024', job: 'JOB-0092', q: '1 item · 4 kg', cls: '', cust: 'Workshop bench', est: 0, sold: null, st: 'inspect', trail: ['Removed by Anil · 19 Jan', 'Awaiting inspection · 1 day'] },
  { id: 'SCP-00086', c: 'Hydraulic hose (burst)', img: IMG.leak, asset: 'JCB-031', job: 'JOB-0093', q: '1 item · 3 kg', cls: '', cust: 'Workshop bench', est: 0, sold: null, st: 'inspect', trail: ['Removed by Faisal · today', 'Awaiting inspection'] },
  { id: 'SCP-H031', c: 'EX-031 whole machine — engine seized (hired-in)', img: IMG.excavator, asset: 'EX-031', job: 'JOB-0082', q: '1 machine', cls: '', cust: 'Sohar yard · owner Gulf Plant Rentals', est: 0, sold: null, st: 'inspect', hired: true, trail: ['Breakdown on DH-0390 · 18 Jan', 'Faisal: crankshaft damage, repair > machine value', 'Not ours to scrap — owner must confirm'] },
  { id: 'SCP-00079', c: 'Slew motor housing', img: '', asset: 'CR-012', job: 'JOB-0081', q: '1 item · 61 kg', cls: 'Scrap', cust: 'Yard B · Sohar', est: 48, sold: null, st: 'sale', trail: ['Removed by Faisal · 08 Jan', 'Classified Scrap', 'Awaiting GM disposal OK'] },
  { id: 'SCP-00081', c: 'Bucket teeth ×6', img: IMG.bucket, asset: 'JCB-031', job: 'JOB-0083', q: '6 items · 14 kg', cls: 'Scrap', cust: 'Yard B · Sohar', est: 9.5, sold: null, st: 'sale', trail: ['Removed · 11 Jan', 'Classified Scrap', 'Awaiting GM disposal OK'] },
  { id: 'SCP-00072', c: 'Tyres 17.5-25', img: '', asset: 'JCB-031', job: 'JOB-0074', q: '2 items', cls: 'Reusable', cust: 'Stores · Sohar', est: 0, sold: null, st: 'reuse', trail: ['Removed · 03 Jan', 'Classified Reusable', 'TR-0044 to Sohar main · 15 Jan'] },
  { id: 'SCP-00077', c: 'Starter motor', img: '', asset: 'TM-003', job: 'JOB-0079', q: '1 item · 9 kg', cls: 'Repairable', cust: 'Workshop bench', est: 0, sold: null, st: 'reuse', trail: ['Removed · 06 Jan', 'Classified Repairable · rewind quote OMR 45.000'] },
]

const OWNER_STEP = { none: '', asked: 'Owner asked to confirm · today', return: 'Owner: take back · hire stopped', replace: 'Owner: replacement 23 Jan' }
