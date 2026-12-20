import { HeroCard, FigureCard } from '../../../shared/affa/hero'
import React, { useState } from 'react'
import { Wrench, ClipboardList, Users, PackageX, CalendarX, Recycle, Ban, MapPin, Warehouse, UserRoundCog, Flame, Repeat, Filter, TriangleAlert, Plus } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Pill, Avatar, Bar, StateGate, Button, Segmented, Thumb } from '../../../shared/affa/ui'
import { NewJobCardModal, VENDORS } from '../../../shared/affa/workshopFlows'
import { useAffa } from '../../../shared/affa/context'
import { useSettings } from '../../../shared/affa/settings'
import { useBoard, sortBlockedFirst, JobCard, nameOf, type BoardJob } from '../../../shared/affa/jobBoard'
import { JobOpener } from '../../../shared/affa/jobSheet'

import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function W01Workshop(props: Props) {
  const { state, blockedOnly } = { ...args, ...props }
  const ctx = useAffa()
  const [newJob, setNewJob] = useState(false)
  const [filter, setFilter] = useState<'all' | 'blocked'>(blockedOnly ? 'blocked' : 'all')
  const qc = ctx.flags.qcPassed
  const { ownWorkshop } = useSettings()
  const [sel, setSel] = useState<BoardJob | null>(null)
  const { cols, all, blocked } = useBoard()
  const prio = (p: string) => all.filter(j => j.prio === p).length
  const inCol = (k: string) => cols.find(c => c.key === k)!.jobs
  const why = [[inCol('parts').length, 'waiting for parts'], [inCol('qc').length, 'waiting for test sign-off'], [inCol('move').length, 'waiting for transport'], [inCol('insp').filter(j => j.blocker).length, 'not given to a mechanic']].filter(x => x[0]).map(x => x.join(' ')).join(' · ')

  // Outside repair only: every job sits with an outside workshop and the manager records its status.
  const placed = ownWorkshop ? cols : cols.map(c => ({ ...c, title: c.key === 'asg' ? 'Sent out' : c.title, jobs: c.jobs.map((j, i) => ({ ...j, who: undefined, ext: j.ext ?? VENDORS[(i + c.key.length) % VENDORS.length] })) }))
  const shown = placed.map(c => ({ ...c, jobs: sortBlockedFirst(filter === 'blocked' ? c.jobs.filter(j => j.blocker) : c.jobs) }))
  const perVendor = VENDORS.map(v => ({ v, n: placed.flatMap(c => c.jobs).filter(j => j.ext === v).length })).filter(x => x.n)

  return (
    <Shell role="wm" active="dashboard" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Workshop" sub={ownWorkshop ? 'Rajesh Kumar · what is blocked and why, then who is free' : 'Rajesh Kumar · machines at outside workshops, and what each one waits for'} actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setNewJob(true)}>New job card</Button>} />
      <ContextBar items={[{ label: 'Company', value: 'AFFA Heavy Equipment LLC' }, { label: 'Branch', value: 'Sohar + on-site' }, { label: 'Period', value: 'Today · 20 Jan 2027' }]} />

      <StateGate state={state}>
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          <HeroCard title="Machines in the workshop" sub="Last 8 weeks · tap a week" value="18" note="Includes 5 on-site repairs" labels={['W48', 'W49', 'W50', 'W51', 'W52', 'W1', 'W2', 'W3']} data={[14, 16, 15, 19, 17, 20, 19, 18]} onOpen={() => ctx.navigate('W03')} />
          <FigureCard title="Waiting for you" value="5 of 9" note="Jobs blocked: parts, operator tests, or not inspected" action="Open the job board" onAction={() => ctx.navigate('W03')} tone="workshop" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
          <KpiCard tint="workshop" icon={<Wrench className="h-5 w-5" />} label="In workshop" value={qc ? '17' : '18'} basis="Incl. 5 on-site repairs" onClick={() => setFilter('all')} />
          <KpiCard tint="workshop" icon={<ClipboardList className="h-5 w-5" />} label="Active job cards" value={`${all.length}`} basis={`P1: ${prio('P1')} · P2: ${prio('P2')} · P3: ${prio('P3')}`} onClick={() => setFilter('all')} />
          {ownWorkshop ? <KpiCard tint="finance" icon={<Users className="h-5 w-5" />} label="Mechanics available" value="8 / 12" basis="2 external today" onClick={() => ctx.navigate('W05', { tab: 'available' })} />
            : <KpiCard tint="finance" icon={<UserRoundCog className="h-5 w-5" />} label="Outside workshops" value={`${perVendor.length}`} basis={`${perVendor.reduce((a, x) => a + x.n, 0)} machines with them`} onClick={() => ctx.navigate('W03')} />}
          <KpiCard tint="alert" icon={<PackageX className="h-5 w-5" />} label="Waiting for parts" value={`${inCol('parts').length}`} basis="Sohar + on-site" onClick={() => setFilter('blocked')} />
          <KpiCard tint="alert" icon={<CalendarX className="h-5 w-5" />} label="Overdue services" value="5" basis="Oldest CR-012 · 140 h over" onClick={() => ctx.navigate('W10', { tab: 'overdue' })} />
          <KpiCard tint="fleet" icon={<Recycle className="h-5 w-5" />} label="Scrap items" value="148" basis="8 pending disposal · 2.9 t" onClick={() => ctx.navigate('P01', { focus: 'scrap' })} />
        </div>

        <Card className="mt-6" pad={false}>
          <div className="flex flex-wrap items-center gap-3 p-6 pb-4">
            <div className="me-auto">
              <h3 className="text-[16px] font-semibold">Job board</h3>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted"><TriangleAlert className="h-3.5 w-3.5 text-alert" /><b className="text-ink">{blocked} of {all.length} jobs blocked:</b> {why}</p>
            </div>
            <Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All jobs' }, { value: 'blocked', label: 'Blocked only' }]} />
            <Button size="sm" icon={<Filter className="h-3.5 w-3.5" />} onClick={() => ctx.navigate('W03')}>{ownWorkshop ? 'Mechanic · Vehicle · Priority' : 'Update status'}</Button>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto px-6 pb-6">
            {shown.map(c => (
              <div key={c.key} className="flex w-[260px] shrink-0 flex-col rounded-[14px] bg-page p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <p className="text-[13px] font-semibold">{c.title}</p>
                  <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold">{c.jobs.length}</span>
                </div>
                <div className="space-y-2.5">
                  {c.jobs.length === 0 && <p className="rounded-[12px] border border-dashed border-border p-4 text-center text-[12px] text-muted">No jobs here</p>}
                  {c.jobs.map(j => (
                    <JobCard key={j.id} j={j} onOpen={() => setSel(j)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Card>
            <CardHeader title={ownWorkshop ? 'Mechanic workload' : 'Outside workshops'} sub={ownWorkshop ? 'Planned hours today of 9 h shift' : 'Machines each one has now'} />
            <div className="space-y-3.5">
              {!ownWorkshop && perVendor.map(x => <button key={x.v} onClick={() => ctx.navigate('W03')} className="flex w-full items-center gap-3 rounded-[10px] text-start hover:bg-page"><Avatar name={x.v} color="#7C3AED" size={30} /><span className="min-w-0 flex-1 truncate text-[13px] font-medium">{x.v}</span><span className="tabular text-[13px] text-muted">{x.n} machine{x.n === 1 ? '' : 's'}</span></button>)}
              {ownWorkshop && MECHS.map(m => (
                <div key={m.who} className="flex items-center gap-3">
                  <Avatar who={m.who} name={m.name} color={m.color} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex justify-between text-[13px]"><span className="font-medium">{m.name}</span><span className="tabular text-muted">{m.h} h · {all.filter(j => j.who === m.who).length} jobs</span></div>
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
            <CardHeader title="Fleet health" sub="This year · cost per operating hour" onViewAll={() => ctx.navigate('W09')} />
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
      {sel && <JobOpener key={sel.id} job={sel} onClose={() => setSel(null)} />}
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
