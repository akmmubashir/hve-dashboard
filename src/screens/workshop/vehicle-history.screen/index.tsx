import { fillRegister, knownCosts } from '../../../shared/affa/closedJob'
import React, { useState } from 'react'
import { History, Repeat, Wallet, Timer, Repeat2 } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, StateGate, Segmented, Breadcrumbs, Thumb, Avatar } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { omr, ASSETS, type AssetId } from '../../../shared/affa/data'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>
type F = 'all' | 'breakdown' | 'pm' | 'repeat'

export default function W08History(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [asset, setAsset] = useState<string>(ctx.focus && ctx.focus in ASSETS ? ctx.focus : 'all')
  const m = (e: Ev, f: F) => f === 'all' || (f === 'breakdown' && e.type === 'Breakdown') || (f === 'pm' && e.type === 'Preventive') || (f === 'repeat' && e.repeat)
  const shown = EVENTS.filter(e => m(e, filter) && (asset === 'all' || e.asset === asset))
  const cost = EVENTS.reduce((a, e) => a + e.parts + e.labour, 0)
  const n = (f: F) => EVENTS.filter(e => m(e, f)).length

  return (
    <Shell role="wm" active="history" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Workshop', onClick: () => ctx.navigate('W01') }, { label: 'Vehicle history' }]} />} title="Vehicle history" sub="Every repair and service across the fleet — open a vehicle for its full 360" />
      <StateGate state={state} emptyTitle="No service history" emptyText="Closed job cards appear here with their costs.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<History className="h-5 w-5" />} label="Jobs closed · 2027" value={EVENTS.length} basis="Since 01 Jan 2027" onClick={() => setFilter('all')} />
          <KpiCard tint="alert" icon={<Repeat className="h-5 w-5" />} label="Breakdowns" value={n('breakdown')} basis="Unplanned" onClick={() => setFilter('breakdown')} />
          <KpiCard tint="alert" icon={<Repeat2 className="h-5 w-5" />} label="Repeat faults" value={n('repeat')} basis="Same fault within 90 days" onClick={() => setFilter('repeat')} />
          <KpiCard tint="neutral" icon={<Wallet className="h-5 w-5" />} label="Maintenance cost" value={omr(cost)} basis="Parts + labour · Actual" onClick={() => setFilter('all')} />
        </div>

        <Card pad={false} className="mt-6">
          <div className="flex flex-wrap items-center gap-3 p-5">
            <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'breakdown', label: 'Breakdowns' }, { value: 'pm', label: 'Preventive' }, { value: 'repeat', label: 'Repeat faults' }]} />
            <Select value={asset} onChange={e => setAsset(e.target.value)} className="ms-auto h-9 rounded-[10px] border border-border bg-card px-3 text-[13px]">
              <option value="all">All vehicles</option>
              {(Object.keys(ASSETS) as AssetId[]).map(a => <option key={a} value={a}>{a} · {ASSETS[a].name}</option>)}
            </Select>
          </div>
          {(filter !== 'all' || asset !== 'all') && <div className="px-5"><FilterNote label={[filter !== 'all' && { breakdown: 'Breakdowns', pm: 'Preventive', repeat: 'Repeat faults' }[filter], asset !== 'all' && asset].filter(Boolean).join(' · ')} count={shown.length} onClear={() => { setFilter('all'); setAsset('all') }} /></div>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-[14px]">
              <THead cols={['Date', 'Vehicle', 'Job', 'Work done', 'Type', 'Mechanic', 'Downtime', 'Cost']} end={[6, 7]} />
              <tbody>
                {shown.length === 0 && <tr><td colSpan={8} className="px-5 py-10 text-center text-[13px] text-muted">No history for this filter.</td></tr>}
                {shown.map(e => (
                  <tr key={e.job} className="h-14 border-b border-line last:border-b-0">
                    <td className="px-5 text-muted">{e.date}</td>
                    <td className="px-5"><button onClick={() => ctx.navigate('V01', { focus: e.asset })} className="flex items-center gap-2 text-start hover:text-primary"><Thumb src={ASSETS[e.asset].img} size={26} /><b>{e.asset}</b></button></td>
                    <td className="px-5"><button onClick={() => ctx.navigate('W14', { focus: e.job })} className="text-primary hover:underline">{e.job}</button></td>
                    <td className="px-5"><span className="flex items-center gap-1.5">{e.work}{e.repeat && <Repeat className="h-3.5 w-3.5 text-alert" aria-label="Repeat fault" />}</span></td>
                    <td className="px-5"><Pill tone={e.type === 'Breakdown' ? 'red' : e.type === 'Preventive' ? 'green' : 'amber'}>{e.type}</Pill></td>
                    <td className="px-5"><span className="flex items-center gap-2"><Avatar who={e.who} size={22} />{e.who[0].toUpperCase() + e.who.slice(1)}</span></td>
                    <td className="tabular px-5 text-end"><span className="inline-flex items-center gap-1"><Timer className="h-3.5 w-3.5 text-faint" />{e.down} d</span></td>
                    <td className="tabular px-5 text-end">{omr(e.parts + e.labour)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-[12px] text-muted">History before 01 Jan 2027 is shown on each Vehicle 360.</p>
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
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'breakdown', 'pm', 'repeat'] },
}

type Ev = { date: string; asset: AssetId; job: string; work: string; type: 'Breakdown' | 'Preventive' | 'Inspection'; who: string; down: number; parts: number; labour: number; repeat?: boolean }

const EVENTS: Ev[] = [
  { date: '18 Jan', asset: 'JCB-031', job: 'JOB-0083', work: 'Bucket teeth replaced ×6', type: 'Preventive', who: 'faisal', down: 0.5, parts: 192, labour: 24 },
  { date: '16 Jan', asset: 'CR-012', job: 'JOB-0081', work: 'Slew motor replaced', type: 'Breakdown', who: 'faisal', down: 6, parts: 1220, labour: 168, repeat: true },
  { date: '14 Jan', asset: 'TM-003', job: 'JOB-0079', work: 'Starter motor removed', type: 'Breakdown', who: 'joseph', down: 2, parts: 0, labour: 48, repeat: true },
  { date: '12 Jan', asset: 'EX-024', job: 'JOB-0078', work: 'PM 1500 h service', type: 'Preventive', who: 'anil', down: 1, parts: 214.5, labour: 36 },
  { date: '09 Jan', asset: 'FL-008', job: 'JOB-0077', work: 'Battery warranty swap', type: 'Inspection', who: 'anil', down: 0.5, parts: 0, labour: 12 },
  { date: '07 Jan', asset: 'RR-007', job: 'JOB-0076', work: 'Drum vibration bearing', type: 'Breakdown', who: 'joseph', down: 3, parts: 386, labour: 72 },
  { date: '05 Jan', asset: 'CR-012', job: 'JOB-0075', work: 'Boom slew bearing adjust', type: 'Breakdown', who: 'faisal', down: 4, parts: 140, labour: 96, repeat: true },
  { date: '03 Jan', asset: 'JCB-031', job: 'JOB-0074', work: 'Tyres replaced ×2', type: 'Preventive', who: 'joseph', down: 0.5, parts: 760, labour: 18 },
]

// Every job listed here is closed. Register them so its job card opens from the job board too.
EVENTS.forEach(e => { knownCosts[e.job] = { parts: e.parts, labour: e.labour, down: Math.max(1, Math.round(e.down)) } })
fillRegister(EVENTS.reduce((m, e) => { (m[e.asset] ??= []).push([e.job, e.work, `Workshop · ${e.date} 2027`, 'approved']); return m }, {} as Record<string, [string, string, string, string][]>))
