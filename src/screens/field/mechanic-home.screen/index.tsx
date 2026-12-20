import React, { useEffect } from 'react'
import { Wrench, MapPin, Timer, Smartphone, PackagePlus, Recycle, Info, ChevronRight, Clock3, ListChecks, Package, Hourglass, UserRound } from 'lucide-react'
import { Shell } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Button, Masked, StateGate, Bar } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { IMG } from '../../../shared/affa/data'
import { vehicleStore } from '../../../shared/affa/registry'
import { useMJobs, STAGE_LABEL, STAGE_TONE, fmtH, type Stage } from '../../../shared/affa/mechanicJob'
import { useSettings } from '../../../shared/affa/settings'
import { DayBanner, StatTile, WeekChart, MECH_WEEK } from '../../../shared/affa/fieldKit'

type Props = Partial<typeof args>
const imgOf = (asset: string) => vehicleStore.get().find(v => v.id === asset)?.img ?? IMG.excavator
/** The stages a job passes through, as a strip of counts above the job list. */
const PIPE: { label: string; stages: Stage[]; tone: string }[] = [
  { label: 'New', stages: ['assigned'], tone: 'text-primary' },
  { label: 'Working', stages: ['accepted', 'working', 'qcFailed'], tone: 'text-rental' },
  { label: 'Paused', stages: ['paused'], tone: 'text-workshop' },
  { label: 'Operator test', stages: ['complete'], tone: 'text-finance' },
  { label: 'Closed', stages: ['closed'], tone: 'text-muted' },
]

/** MC01 · Mechanic home: the current job, the queue behind it, and the parts and hours that go with them. */
export default function MechanicHome(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const mjobs = useMJobs()
  const { ownWorkshop, opQc } = useSettings()
  const mine = mjobs.filter(j => j.stage !== 'declined')
  const live = mjobs.filter(j => !['declined', 'closed'].includes(j.stage))
  const cur = live.find(j => j.stage === 'working') ?? live[0]
  const openJob = (id = cur?.id ?? 'JOB-0092') => ctx.navigate('MC02', { focus: id })
  const gone = mjobs.flatMap(j => j.removed.map(r => ({ ...r, job: j.id, asset: j.asset })))
  const allParts = mjobs.flatMap(j => j.parts.map(p => ({ ...p, job: j.id })))
  const partsWaiting = allParts.filter(p => p.status !== 'issued').length
  const tasks = live.flatMap(j => j.tasks)
  const phone = (_: string) => window.open('field/', '_blank')
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' })

  useEffect(() => {
    if (ctx.focus) document.getElementById(ctx.focus)?.scrollIntoView({ block: 'start' })
  }, [ctx.focus])
  const active = ctx.focus === 'parts' ? 'parts' : ctx.focus === 'hours' ? 'hours' : 'home'

  return (
    <Shell role="mech" active={active} context="AFFA Heavy Equipment · Sohar">
      <DayBanner
        eyebrow="Senior mechanic · Sohar"
        title="Good morning, Anil"
        sub="Wed 20 Jan 2027 · you see only job cards assigned to you"
        chips={[{ icon: <MapPin className="h-3.5 w-3.5" />, label: 'On-site · Duqm SEZ Phase 3' }, { icon: <Clock3 className="h-3.5 w-3.5" />, label: '8.5 h planned of a 9 h shift' }]}
        actions={<Button icon={<Smartphone className="h-4 w-4" />} onClick={() => phone('M03 Mechanic job')}>Open field app</Button>}
      />
      {!ownWorkshop && <p className="mb-6 rounded-[14px] bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink">Mechanic jobs are off — Policy settings → Workshop is set to <b>Outside repair only</b>.</p>}
      <StateGate state={ownWorkshop && cur ? state : 'empty'} emptyTitle="No jobs assigned" emptyText="Rajesh Kumar hasn’t assigned you a job card today. New assignments appear here and on your phone.">
        {cur && <>
          <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatTile tone="blue" icon={<Wrench className="h-5 w-5" />} label="Open jobs" value={live.length} sub={cur ? `Now: ${cur.id} · ${cur.asset}` : '—'} onClick={() => jump('jobs')} />
            <StatTile tone="green" icon={<ListChecks className="h-5 w-5" />} label="Tasks done" value={`${tasks.filter(t => t.done).length} of ${tasks.length}`} sub="across your open jobs" onClick={() => jump('jobs')} />
            <StatTile tone={partsWaiting ? 'amber' : 'primary'} icon={<Package className="h-5 w-5" />} label="Parts waiting" value={partsWaiting} sub={partsWaiting ? 'not fitted yet' : 'everything is with you'} onClick={() => jump('parts')} />
            <StatTile tone="primary" icon={<Hourglass className="h-5 w-5" />} label="Hours this week" value="41 h" sub="from job timers" onClick={() => jump('hours')} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-6">
              {/* Current job */}
              <Card pad={false} className="@container overflow-hidden">
                <div className="grid @xl:grid-cols-[260px_minmax(0,1fr)]">
                  <div className="relative">
                    <img src={imgOf(cur.asset)} alt={cur.asset} className="h-48 w-full object-cover @xl:h-full" />
                    <span className={`absolute start-3 top-3 rounded-full px-3 py-1 text-[12px] font-bold text-white backdrop-blur-sm ${cur.p === 'P1' ? 'bg-alert/90' : 'bg-black/55'}`}>{cur.p === 'P1' ? 'P1 · urgent' : cur.p}</span>
                  </div>
                  <div className="p-5 @xl:p-6">
                    <p className="text-[13px] font-semibold text-workshop-ink">Current job · {cur.id}</p>
                    <h2 className="mt-1 text-[24px] font-semibold leading-8 tracking-tight">{cur.asset} · {cur.work}</h2>
                    <p className="mt-2 flex items-center gap-1.5 text-[14px]"><MapPin className="h-4 w-4 text-muted" />{cur.site}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Pill tone={STAGE_TONE[cur.stage]} icon={<Timer className="h-3.5 w-3.5" />}>{STAGE_LABEL[cur.stage]}{cur.stage === 'paused' && cur.pauseReason ? ` · ${cur.pauseReason}` : ''}</Pill>
                      <span className="tabular text-[15px] font-semibold">{fmtH(cur.minutes)}</span>
                    </div>
                    <div className="mt-4 flex items-center gap-3 text-[13px] text-muted"><span className="w-40"><Bar value={cur.tasks.filter(t => t.done).length} max={cur.tasks.length} color="#D97706" h={8} /></span>{cur.tasks.filter(t => t.done).length} of {cur.tasks.length} tasks</div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Button variant="primary" icon={<Wrench className="h-4 w-4" />} onClick={() => openJob()}>Open job</Button>
                      <Button icon={<Smartphone className="h-4 w-4" />} onClick={() => phone('M03 Mechanic job')}>Same job on phone</Button>
                    </div>
                    <p className="mt-4 flex items-start gap-1.5 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{opQc ? `Completing the job doesn’t release ${cur.asset}: ${cur.operator} tests it first.` : `Completing the job releases ${cur.asset}.`}</p>
                  </div>
                </div>
              </Card>

              {/* My jobs */}
              <Card id="jobs" className="scroll-mt-6">
                <CardHeader title="My jobs" sub="Assigned to you · labour cost hidden for your role" />
                <div className="mb-4 grid grid-cols-5 gap-2">
                  {PIPE.map(p => (
                    <div key={p.label} className="rounded-[12px] bg-page px-2 py-2.5 text-center">
                      <p className={`tabular text-[20px] font-semibold leading-6 ${p.tone}`}>{mine.filter(j => p.stages.includes(j.stage)).length}</p>
                      <p className="text-[11px] leading-4 text-muted">{p.label}</p>
                    </div>
                  ))}
                </div>
                <ul className="space-y-2.5">
                  {mine.map(j => {
                    const done = j.tasks.filter(t => t.done).length
                    return (
                      <li key={j.id}>
                        <button onClick={() => openJob(j.id)} className="flex w-full items-center gap-4 rounded-[16px] border border-line bg-card p-3 text-start transition-colors hover:border-primary hover:bg-primary-tint/40">
                          <img src={imgOf(j.asset)} alt="" className="h-16 w-20 shrink-0 rounded-[12px] object-cover" />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2"><b className="text-[15px]">{j.id} · {j.asset}</b><Pill tone={j.p === 'P1' ? 'red' : j.p === 'P2' ? 'amber' : 'grey'}>{j.p}</Pill></span>
                            <span className="mt-0.5 block truncate text-[14px] text-muted">{j.work}</span>
                            <span className="mt-2 flex items-center gap-3"><span className="w-28"><Bar value={done} max={j.tasks.length} color="#D97706" /></span><span className="text-[12px] text-muted">{done}/{j.tasks.length} tasks</span><span className="flex items-center gap-1 text-[12px] text-muted">Labour <Masked label="Labour cost" /></span></span>
                          </span>
                          <Pill tone={STAGE_TONE[j.stage]}>{STAGE_LABEL[j.stage]}</Pill>
                          <ChevronRight className="h-4 w-4 shrink-0 text-faint rtl:rotate-180" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </Card>

              {/* Parts */}
              <Card id="parts" className="scroll-mt-6">
                <CardHeader title="Parts requests" sub="What you asked the store for" action={<Button size="sm" icon={<PackagePlus className="h-3.5 w-3.5" />} onClick={() => openJob()}>Request part</Button>} />
                {allParts.length === 0 ? <p className="text-[13px] text-muted">No parts requested.</p> : (
                  <ul className="divide-y divide-line">
                    {allParts.map(p => (
                      <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                        <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{p.partNo} {p.part.toLowerCase()} × {p.qty}</p><p className="text-[12px] text-muted">{p.job} · {p.id} · {p.need === 'today' ? 'needed today' : 'needed in 2 days'}</p></div>
                        <span className="flex items-center gap-1.5 text-[12px] text-muted">Unit cost <Masked label="Unit cost" /></span>
                        <Pill tone={p.status === 'issued' ? 'green' : p.status === 'ordered' ? 'amber' : 'blue'}>{{ issued: 'Issued', toStore: 'With store', withWm: 'Waiting for Rajesh', ordered: 'On order' }[p.status]}</Pill>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {/* Removed parts */}
              <Card>
                <CardHeader title="Removed parts" sub="Custody handed to the yard — scrap value hidden for your role" action={<Button size="sm" icon={<Recycle className="h-3.5 w-3.5" />} onClick={() => openJob()}>Register part</Button>} />
                <ul className="divide-y divide-line">
                  {gone.map(r => (
                    <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="grid h-10 w-12 place-items-center rounded-[8px] bg-page text-muted"><Recycle className="h-4 w-4" /></span>
                      <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{r.part} · {r.kg} kg</p><p className="text-[12px] text-muted">{r.asset} · {r.id} · handed to Yard B Sohar</p></div>
                      <Pill tone="grey">{r.cond}</Pill>
                    </li>
                  ))}
                  {live.some(j => j.id === 'JOB-0092') && !gone.some(r => r.job === 'JOB-0092') && <li className="flex flex-wrap items-center gap-3 py-3"><img src={IMG.pump} alt="" className="h-10 w-12 rounded-[8px] object-cover" /><div className="min-w-0 flex-1"><p className="text-[14px] font-medium">Hydraulic pump (old)</p><p className="text-[12px] text-muted">EX-024 · register it before the job can close</p></div><Pill tone="amber">To register</Pill></li>}
                  <li className="flex flex-wrap items-center gap-3 py-3">
                    <span className="grid h-10 w-12 place-items-center rounded-[8px] bg-page text-muted"><Wrench className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">Mast chain (worn) · FL-008</p><p className="text-[12px] text-muted">JOB-0081 · SCP-00079 · 14 Jan</p></div>
                    <Pill tone="grey">Scrap</Pill>
                  </li>
                </ul>
              </Card>
            </div>

            <aside className="space-y-6">
              <Card id="hours" className="scroll-mt-6">
                <CardHeader title="My hours" sub="Labour logged from job timers" />
                <p className="tabular text-[32px] font-semibold leading-9">41 h <span className="text-[14px] font-normal text-muted">this week</span></p>
                <p className="mt-1 text-[13px] text-muted">Today 8.5 h planned of a 9 h shift</p>
                <div className="mt-5"><WeekChart days={MECH_WEEK} max={10} limit={9} color="#D97706" /></div>
                <p className="mt-3 text-[12px] text-muted">Thursday is planned, not logged yet.</p>
              </Card>

              <Card>
                <CardHeader title="On your phone" sub="AFFA Field App" />
                <div className="grid grid-cols-2 gap-2">
                  {FIELD.map(([code, label, Icon]) => (
                    <button key={`${code}-${label}`} onClick={() => phone(`${code} ${label}`)} className="relative flex flex-col items-start gap-2 rounded-[14px] border border-line bg-page p-3 text-start transition-colors hover:border-primary hover:bg-primary-tint">
                      <Icon className="h-5 w-5 text-primary" />
                      <span className="text-[13px] font-medium leading-4">{label}</span>
                      <ChevronRight className="absolute bottom-3 end-2.5 h-4 w-4 text-faint rtl:rotate-180" />
                    </button>
                  ))}
                </div>
              </Card>

              <p className="rounded-[14px] bg-page px-4 py-3 text-[12px] text-muted">You see only job cards assigned to you. Costs, supplier prices and other mechanics’ records are hidden for your role.</p>
            </aside>
          </div>
        </>}
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error'] },
}

const FIELD: [string, string, React.ComponentType<{ className?: string }>][] = [
  ['M03', 'My jobs', Wrench],
  ['M05', 'Request a part', PackagePlus],
  ['M05', 'Removed parts', Recycle],
  ['HRS', 'My hours', Clock3],
  ['ME', 'My account', UserRound],
]
