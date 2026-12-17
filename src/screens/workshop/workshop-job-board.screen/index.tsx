import React, { useState } from 'react'
import { Wrench, ClipboardList, Users, PackageX, CalendarX, Recycle, Ban, MapPin, Warehouse, UserRoundCog, Flame, Repeat, Filter, TriangleAlert, Plus } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Pill, Avatar, Bar, StateGate, Button, Segmented, Thumb } from '../../../shared/affa/ui'
import { NewJobCardModal } from '../../../shared/affa/workshopFlows'
import { useAffa } from '../../../shared/affa/context'
import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

type Job = { id: string; asset: string; name: string; who?: string; ext?: string; age: number; prio: 'P1' | 'P2' | 'P3'; site: boolean; blocker?: string; isNew?: boolean }

export default function W01Workshop(props: Props) {
  const { state, blockedOnly } = { ...args, ...props }
  const ctx = useAffa()
  const [newJob, setNewJob] = useState(false)
  const [filter, setFilter] = useState<'all' | 'blocked'>(blockedOnly ? 'blocked' : 'all')
  const qc = ctx.flags.qcPassed
  const [inspected, setInspected] = useState(false)
  const job93: Job = inspected
    ? { id: 'JOB-0093', asset: 'JCB-031', name: 'Hydraulic hose — inspected, P1', who: 'faisal', age: 0, prio: 'P1', site: true, isNew: true }
    : { id: 'JOB-0093', asset: 'JCB-031', name: 'Hydraulic hose — reported from mobile', age: 0, prio: 'P1', site: true, isNew: true, blocker: 'Unsafe — not inspected' }

  const cols: { key: string; title: string; jobs: Job[] }[] = [
    { key: 'insp', title: 'Inspection', jobs: [
      ...(inspected ? [] : [job93]),
      { id: 'JOB-0090', asset: 'FL-008', name: 'Brake check (service due)', age: 1, prio: 'P3', site: false },
    ] },
    { key: 'asg', title: 'Assigned', jobs: [...(inspected ? [job93] : []), { id: 'JOB-0089', asset: 'TM-003', name: 'Burner ignition fault', who: 'joseph', age: 2, prio: 'P2', site: false }] },
    { key: 'rep', title: 'In repair', jobs: [
      { id: 'JOB-0086', asset: 'CR-012', name: 'Boom slew bearing (repeat)', who: 'faisal', age: 9, prio: 'P1', site: false, blocker: 'Repeat fault ×3' },
      { id: 'JOB-0091', asset: 'RR-007', name: 'Small oil leak at site', ext: 'Al Duqm Mech. Services', age: 1, prio: 'P3', site: true },
    ] },
    { key: 'parts', title: 'Waiting parts', jobs: [
      ...(qc ? [] : [{ id: 'JOB-0092', asset: 'EX-024', name: 'Hydraulic pump & seals', who: 'anil', age: 8, prio: 'P1' as const, site: true, blocker: 'PO-0217 ETA 2 days' }]),
      { id: 'JOB-0087', asset: 'EX-031', name: 'Track tensioner', who: 'joseph', age: 5, prio: 'P2', site: false, blocker: 'Supplier confirm' },
    ] },
    { key: 'qc', title: 'Quality check (operator)', jobs: [{ id: 'JOB-0084', asset: 'JCB-027', name: 'Gearbox service', who: 'faisal', age: 3, prio: 'P2', site: false, blocker: 'Waiting operator test' }] },
    { key: 'ready', title: 'Ready to release', jobs: qc ? [{ id: 'JOB-0092', asset: 'EX-024', name: 'QC passed · Mohammed Al Rashdi', who: 'anil', age: 8, prio: 'P1', site: true }] : [] },
  ]
  const shown = cols.map(c => ({ ...c, jobs: filter === 'blocked' ? c.jobs.filter(j => j.blocker) : c.jobs }))

  return (
    <Shell role="wm" active="dashboard" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Workshop" sub="Rajesh Kumar · what is blocked and why, then who is free" actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setNewJob(true)}>New job card</Button>} />
      <ContextBar items={[{ label: 'Company', value: 'AFFA Heavy Equipment LLC' }, { label: 'Branch', value: 'Sohar + on-site' }, { label: 'Period', value: 'Today · 20 Jan 2027' }]} />

      <StateGate state={state}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
          <KpiCard tint="workshop" icon={<Wrench className="h-5 w-5" />} label="In workshop" value={qc ? '17' : '18'} basis="Incl. 5 on-site repairs" onClick={() => setFilter('all')} />
          <KpiCard tint="workshop" icon={<ClipboardList className="h-5 w-5" />} label="Active job cards" value="24" basis="P1: 4 · P2: 11 · P3: 9" onClick={() => setFilter('all')} />
          <KpiCard tint="finance" icon={<Users className="h-5 w-5" />} label="Mechanics available" value="8 / 12" basis="2 external today" onClick={() => ctx.navigate('W05', { tab: 'available' })} />
          <KpiCard tint="alert" icon={<PackageX className="h-5 w-5" />} label="Waiting for parts" value="6" basis="2 block active contracts" onClick={() => setFilter('blocked')} />
          <KpiCard tint="alert" icon={<CalendarX className="h-5 w-5" />} label="Overdue services" value="5" basis="Oldest CR-012 · 140 h over" onClick={() => ctx.navigate('W10', { tab: 'overdue' })} />
          <KpiCard tint="fleet" icon={<Recycle className="h-5 w-5" />} label="Scrap items" value="148" basis="8 pending disposal · 2.9 t" onClick={() => ctx.navigate('P01', { focus: 'scrap' })} />
        </div>

        <Card className="mt-6" pad={false}>
          <div className="flex flex-wrap items-center gap-3 p-6 pb-4">
            <div className="me-auto">
              <h3 className="text-[16px] font-semibold">Job board</h3>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted"><TriangleAlert className="h-3.5 w-3.5 text-alert" /><b className="text-ink">6 jobs blocked:</b> 3 parts · 1 supplier · 1 operator QC · 1 not yet inspected</p>
            </div>
            <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All jobs' }, { value: 'blocked', label: 'Blocked only' }]} />
            <Button size="sm" icon={<Filter className="h-3.5 w-3.5" />} onClick={() => ctx.navigate('W03')}>Mechanic · Vehicle · Priority</Button>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto px-6 pb-6">
            {shown.map(c => (
              <div key={c.key} className="flex w-[260px] shrink-0 flex-col rounded-[14px] bg-page p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <p className="text-[13px] font-semibold">{c.title}</p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold">{c.jobs.length}</span>
                </div>
                <div className="space-y-2.5">
                  {c.jobs.length === 0 && <p className="rounded-[12px] border border-dashed border-border p-4 text-center text-[12px] text-muted">No jobs here</p>}
                  {c.jobs.map(j => (
                    <div key={j.id} className="relative">
                    <button onClick={() => j.id === 'JOB-0093' && !inspected ? ctx.toast('JOB-0093 from Sunil Thomas (M04): hose burst, marked Unsafe, 2 photos. Inspect before assigning.', 'warn') : ctx.navigate('W14', { focus: j.id })} className={`w-full rounded-[12px] border bg-white p-3 text-start shadow-sm transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-md ${j.isNew ? 'border-[#C7D2FE] ring-2 ring-primary/15' : 'border-line'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0"><p className="text-[14px] font-semibold">{j.asset}</p><p className="text-[11px] text-muted">{j.id}</p></div>
                        <Pill tone={j.prio === 'P1' ? 'red' : j.prio === 'P2' ? 'amber' : 'grey'}>{j.prio}</Pill>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-5">{j.name}</p>
                      {j.blocker && <p className="mt-2"><Pill tone="red" icon={<Ban className="h-3 w-3" />}>{j.blocker}</Pill></p>}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {j.site ? <Pill tone="blue" icon={<MapPin className="h-3 w-3" />}>On-site</Pill> : <Pill tone="slate" icon={<Warehouse className="h-3 w-3" />}>Workshop</Pill>}
                        {j.ext && <Pill tone="violet" icon={<UserRoundCog className="h-3 w-3" />}>External</Pill>}
                        {j.isNew && <Pill tone="indigo">New · mobile</Pill>}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5 text-[12px] text-muted">
                        {j.who ? <span className="flex items-center gap-1.5"><Avatar who={j.who} size={22} />{j.who[0].toUpperCase() + j.who.slice(1)}</span> : j.ext ? <span className="truncate">{j.ext}</span> : <span>Unassigned</span>}
                        <span className="tabular">{j.age === 0 ? 'Today' : `${j.age} d`}</span>
                      </div>
                    </button>
                    {j.id === 'JOB-0093' && !inspected && (
                      <Button size="sm" variant="primary" className="mt-1.5 w-full" onClick={() => { setInspected(true); ctx.toast('JOB-0093 inspected: P1, on-site, assigned Faisal. JCB-031 stays Unsafe until operator QC.') }}>Inspect & assign Faisal</Button>
                    )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Card>
            <CardHeader title="Mechanic workload" sub="Planned hours today of 9 h shift" />
            <div className="space-y-3.5">
              {MECHS.map(m => (
                <div key={m.who} className="flex items-center gap-3">
                  <Avatar who={m.who} name={m.name} color={m.color} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex justify-between text-[13px]"><span className="font-medium">{m.name}</span><span className="tabular text-muted">{m.h} h · {m.jobs} jobs</span></div>
                    <Bar value={m.h} max={9} color={m.h > 8 ? '#DC2626' : '#D97706'} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Parts wait queue" sub="Blocking active contracts first" onViewAll={() => ctx.navigate('P01')} />
            <div className="divide-y divide-line">
              {PARTS.map(p => (
                <button key={p.part} onClick={() => ctx.navigate('P01')} className="block w-full py-3 text-start">
                  <div className="flex items-start justify-between gap-2"><p className="text-[14px] font-medium">{p.part}</p><span className="tabular shrink-0 text-[12px] text-muted">need by {p.need}</span></div>
                  <p className="text-[12px] text-muted">{p.job} · {p.asset} · {p.po}</p>
                  {p.blocks && <Pill tone="red" className="mt-1.5" icon={<Flame className="h-3 w-3" />}>Blocks active contract</Pill>}
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Fleet health" sub="This year · cost per operating hour" onViewAll={() => ctx.navigate('V01')} />
            <div className="divide-y divide-line">
              {HEALTH.map(h => (
                <button key={h.id} onClick={() => ctx.navigate('V01', { focus: h.id })} className="flex w-full items-center gap-3 py-2.5 text-start">
                  <Thumb src={h.img} size={32} />
                  <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-[14px] font-semibold">{h.id}{h.repeat && <Repeat className="h-3.5 w-3.5 text-alert" aria-label="Repeat fault" />}</p><p className="text-[12px] text-muted">{h.age} · {h.rep} repairs · {h.down} d down</p></div>
                  <span className={`tabular text-[13px] font-semibold ${h.cph > 5 ? 'text-alert' : ''}`}>{omr(h.cph)}/h</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </StateGate>
      {newJob && <NewJobCardModal onClose={() => setNewJob(false)} onDone={m => { setNewJob(false); ctx.toast(m) }} />}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  blockedOnly: false,
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  blockedOnly: { control: 'boolean' },
}

const MECHS = [
  { who: 'anil', name: 'Anil', h: 8.5, jobs: 3, color: undefined },
  { who: 'faisal', name: 'Faisal', h: 7, jobs: 2, color: undefined },
  { who: 'joseph', name: 'Joseph', h: 9.5, jobs: 3, color: undefined },
  { who: 'ext', name: 'Al Duqm Mech. Services', h: 3, jobs: 1, color: '#7C3AED' },
]

const PARTS = [
  { part: 'Hydraulic pump seal kit', job: 'JOB-0092', asset: 'EX-024', po: 'Out of stock', need: 'Today', blocks: true },
  { part: 'Hydraulic pump (Rexroth A10VO)', job: 'JOB-0092', asset: 'EX-024', po: 'PO-0217 · ETA 22 Jan', need: '22 Jan', blocks: true },
  { part: 'Track tensioner spring', job: 'JOB-0087', asset: 'EX-031', po: 'PO-0215 · supplier to confirm', need: '24 Jan', blocks: false },
]

const HEALTH = [
  { id: 'CR-012', img: IMG.crane, age: '10 yrs', rep: 9, down: 31, cph: 7.42, repeat: true },
  { id: 'TM-003', img: IMG.tar, age: '7 yrs', rep: 6, down: 12, cph: 5.1, repeat: true },
  { id: 'EX-024', img: IMG.excavator, age: '4 yrs', rep: 3, down: 6, cph: 2.35, repeat: false },
  { id: 'FL-008', img: IMG.forklift, age: '2 yrs', rep: 1, down: 1, cph: 0.9, repeat: false },
]
