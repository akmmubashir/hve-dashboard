import React, { useState } from 'react'
import { CalendarX, CalendarClock, CalendarCheck, MapPin } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, StateGate, Button, Segmented, Breadcrumbs, Bar, Thumb } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { ASSETS, type AssetId } from '../../../shared/affa/data'
import { useSvcReqs, requestService, type SvcReq } from '../../../shared/affa/serviceFlow'
import { CreateJobCardModal } from '../../../shared/affa/jobFlow'

type Props = Partial<typeof args>
type F = 'all' | 'overdue' | 'soon' | 'scheduled' | 'site'

export default function W10PM(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [make, setMake] = useState<SvcReq | null>(null)
  const reqs = useSvcReqs()
  const rows = PM.map(p => { const req = reqs.find(r => r.kind === 'preventive' && r.asset === p.asset && ['waiting', 'approved', 'job'].includes(r.status)); return req ? { ...p, st: 'scheduled' as const, job: req.jobId, req } : p })
  const m = (p: Row, f: F) => f === 'all' || (f === 'site' ? p.onRent : p.st === f)
  const shown = rows.filter(p => m(p, filter))
  const n = (f: F) => rows.filter(p => m(p, f)).length

  return (
    <Shell role="wm" active="pm" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Workshop', onClick: () => ctx.navigate('W01') }, { label: 'Preventive maintenance' }]} />} title="Preventive maintenance" sub="Services fall due by engine hours or calendar, whichever comes first — on-rent units need a site visit" />
      <StateGate state={state} emptyTitle="No service plans" emptyText="Add a service plan to each vehicle in Master data.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="alert" icon={<CalendarX className="h-5 w-5" />} label="Overdue services" value={n('overdue')} basis="Oldest CR-012 · 140 h over" onClick={() => setFilter('overdue')} />
          <KpiCard tint="workshop" icon={<CalendarClock className="h-5 w-5" />} label="Due in 7 days" value={n('soon')} basis="Book before they slip" onClick={() => setFilter('soon')} />
          <KpiCard tint="finance" icon={<CalendarCheck className="h-5 w-5" />} label="Scheduled" value={n('scheduled')} basis="Job card created" onClick={() => setFilter('scheduled')} />
          <KpiCard tint="rental" icon={<MapPin className="h-5 w-5" />} label="On rent · site visit" value={n('site')} basis="Coordinate with customer" onClick={() => setFilter('site')} />
        </div>

        <Card pad={false} className="mt-6">
          <div className="p-5"><Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'overdue', label: 'Overdue' }, { value: 'soon', label: 'Due in 7 days' }, { value: 'scheduled', label: 'Scheduled' }, { value: 'site', label: 'On rent' }]} /></div>
          {filter !== 'all' && <div className="px-5"><FilterNote label={{ overdue: 'Overdue', soon: 'Due in 7 days', scheduled: 'Scheduled', site: 'On rent · site visit' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <THead cols={['Vehicle', 'Service', 'Last done', 'Meter now', 'Due', 'Status', '']} />
              <tbody>
                {shown.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-[13px] text-muted">Nothing in this state.</td></tr>}
                {shown.map(p => {
                  const pct = Math.min(130, ((p.meter - p.last) / p.every) * 100)
                  return (
                    <tr key={p.asset + p.svc} className="h-16 border-b border-line last:border-b-0">
                      <td className="px-5"><button onClick={() => ctx.navigate('V01', { focus: p.asset })} className="flex items-center gap-2 text-start hover:text-primary"><Thumb src={ASSETS[p.asset].img} size={28} /><span><b>{p.asset}</b><span className="block text-[12px] text-muted">{ASSETS[p.asset].name}</span></span></button></td>
                      <td className="px-5">{p.svc}<span className="block text-[12px] text-muted">every {p.every} h</span></td>
                      <td className="tabular px-5 text-muted">{p.last.toLocaleString()} h</td>
                      <td className="px-5"><span className="tabular">{p.meter.toLocaleString()} h</span><span className="mt-1 block w-24"><Bar value={pct} max={100} color={pct > 100 ? '#DC2626' : pct > 90 ? '#D97706' : '#16A34A'} /></span></td>
                      <td className="px-5 text-[13px]">{p.due}</td>
                      <td className="px-5"><span className="flex flex-wrap gap-1">{p.st === 'overdue' ? <Pill tone="red">Overdue</Pill> : p.st === 'soon' ? <Pill tone="amber">Due soon</Pill> : <Pill tone="green">{p.req?.status === 'waiting' ? 'Requested' : 'Scheduled'}</Pill>}{p.onRent && <Pill tone="blue" icon={<MapPin className="h-3 w-3" />}>On rent</Pill>}</span></td>
                      <td className="px-5 text-end">
                        {p.job ? <button onClick={() => ctx.navigate('W14', { focus: p.job })} className="text-[13px] font-medium text-primary hover:underline">{p.job}</button>
                          : p.req?.status === 'waiting' ? <Pill tone="amber">Waiting for Rental · {p.req.id}</Pill>
                          : p.req?.status === 'approved' ? <Button size="sm" variant="primary" onClick={() => setMake(p.req!)}>Create job card</Button>
                          : <Button size="sm" variant={p.st === 'overdue' ? 'primary' : 'secondary'} onClick={() => { const r = requestService(p.asset); ctx.toast(`${r?.id ?? 'Request'} sent to the Rental Manager and Rental Executive for ${p.asset}${p.onRent ? ' — it is on rent, so they agree the site visit' : ''}. You open the job card once they approve.`) }}>Request service</Button>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </StateGate>
      {make && <CreateJobCardModal r={make} onClose={() => setMake(null)} />}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'overdue', 'soon', 'scheduled', 'site'] },
}

type Row = { asset: AssetId; svc: string; every: number; last: number; meter: number; due: string; st: 'overdue' | 'soon' | 'scheduled'; onRent: boolean; job?: string; req?: SvcReq }

const PM: Row[] = [
  { asset: 'CR-012', svc: 'PM 500 h · slew & boom', every: 500, last: 11200, meter: 11840, due: '140 h over', st: 'overdue', onRent: false },
  { asset: 'TM-003', svc: 'PM 250 h · burner', every: 250, last: 4100, meter: 4410, due: '60 h over', st: 'overdue', onRent: false },
  { asset: 'EX-031', svc: 'PM 500 h · engine', every: 500, last: 6000, meter: 6540, due: '40 h over · hired-in', st: 'overdue', onRent: true },
  { asset: 'RR-007', svc: 'PM 250 h · drum bearings', every: 250, last: 3250, meter: 3530, due: '30 h over', st: 'overdue', onRent: true },
  { asset: 'JCB-031', svc: 'PM 250 h · hydraulics', every: 250, last: 2000, meter: 2262, due: '12 h over', st: 'overdue', onRent: false },
  { asset: 'EX-024', svc: 'PM 2000 h · undercarriage', every: 500, last: 1500, meter: 1962, due: 'in 38 h · ~4 days', st: 'soon', onRent: true },
  { asset: 'FL-008', svc: 'PM 250 h · brakes', every: 250, last: 750, meter: 990, due: 'in 10 h', st: 'soon', onRent: false, job: 'JOB-0090' },
  { asset: 'EX-024', svc: 'Annual hydraulic oil analysis', every: 2000, last: 0, meter: 1962, due: '28 Jan', st: 'scheduled', onRent: true, job: 'JOB-0092' },
]
