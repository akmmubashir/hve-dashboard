import React, { useEffect } from 'react'
import { Wrench, MapPin, Timer, Smartphone, PackagePlus, Recycle, Info, ChevronRight, Clock3 } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Button, Masked, StateGate, Bar } from '../../../shared/affa/ui'
import { THead } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { IMG } from '../../../shared/affa/data'
import { readFieldEvents } from '../../../shared/affa/fieldBridge'
import { useMJobs, STAGE_LABEL, STAGE_TONE } from '../../../shared/affa/mechanicJob'
import { useSettings } from '../../../shared/affa/settings'

type Props = Partial<typeof args>

export default function MechanicHome(props: Props) {
  const { state, jobStatus } = { ...args, ...props }
  const ctx = useAffa()
  const mjobs = useMJobs()
  const { ownWorkshop } = useSettings()
  const cur = mjobs.find(j => j.id === 'JOB-0092')!
  const openJob = (id = 'JOB-0092') => ctx.navigate('MC02', { focus: id })
  const events = readFieldEvents().filter(e => e.kind === 'mechanic')
  const last = events.filter(e => e.kind === 'mechanic' && ['start', 'pause', 'resume', 'complete'].includes(e.action)).pop()
  const status = last && last.kind === 'mechanic' ? ({ start: 'running', resume: 'running', pause: 'paused', complete: 'complete' } as Record<string, string>)[last.action] : jobStatus
  const partSent = ctx.flags.partRequested || events.some(e => e.kind === 'mechanic' && e.action === 'part')
  const removed = events.find(e => e.kind === 'mechanic' && e.action === 'removed')
  const removedCond = removed && removed.kind === 'mechanic' ? removed.detail?.split(' · ')[1] : undefined
  const phone = (label: string) => ctx.toast(`${label} opens in the AFFA Field App on Anil’s phone.`, 'info')

  useEffect(() => {
    if (ctx.focus) document.getElementById(ctx.focus)?.scrollIntoView({ block: 'start' })
  }, [ctx.focus])
  const active = ctx.focus === 'parts' ? 'parts' : ctx.focus === 'hours' ? 'hours' : 'home'

  const tone = status === 'running' ? 'blue' : status === 'paused' ? 'amber' : status === 'complete' ? 'green' : 'grey'
  const label = status === 'running' ? 'Working · labour timed' : status === 'paused' ? 'Paused · waiting for parts' : status === 'complete' ? 'Completed · awaiting operator QC' : 'Not started today'

  return (
    <Shell role="mech" active={active} context="AFFA Heavy Equipment · Sohar">
      <PageHeader
        title="Good morning, Anil"
        sub="Senior mechanic · on-site Duqm SEZ Phase 3 · Wed 20 Jan 2027"
        actions={<Button icon={<Smartphone className="h-4 w-4" />} onClick={() => phone('M03 Mechanic job')}>Open field app</Button>}
      />
      {!ownWorkshop && <p className="mb-6 rounded-[14px] bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink">Mechanic jobs are off — Policy settings → Workshop is set to <b>Outside repair only</b>.</p>}
      <StateGate state={ownWorkshop ? state : 'empty'} emptyTitle="No jobs assigned" emptyText="Rajesh Kumar hasn’t assigned you a job card today. New assignments appear here and on your phone.">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            {/* Current job */}
            <Card pad={false} className="overflow-hidden">
              <div className="grid sm:grid-cols-[240px_minmax(0,1fr)]">
                <img src={IMG.excavator} alt="EX-024 excavator" className="h-44 w-full object-cover sm:h-full" />
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2"><p className="text-[13px] font-semibold text-workshop-ink">Current job · JOB-0092</p><Pill tone="red">P1 · Unsafe</Pill></div>
                  <h2 className="mt-1 text-[26px] font-semibold leading-8 tracking-tight">EX-024 · Hydraulic pump & seals</h2>
                  <p className="mt-2 flex items-center gap-1.5 text-[14px]"><MapPin className="h-4 w-4 text-muted" />On-site · Duqm SEZ Phase 3</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Pill tone={STAGE_TONE[cur.stage]} icon={<Timer className="h-3.5 w-3.5" />}>{STAGE_LABEL[cur.stage]}{cur.stage === 'paused' && cur.pauseReason ? ` · ${cur.pauseReason}` : ''}</Pill>
                    <span className="flex items-center gap-2 text-[13px] text-muted"><span className="w-24"><Bar value={cur.tasks.filter(t => t.done).length} max={cur.tasks.length} color="#D97706" /></span>{cur.tasks.filter(t => t.done).length} of {cur.tasks.length} tasks</span>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button variant="primary" icon={<Wrench className="h-4 w-4" />} onClick={() => openJob()}>Open job</Button>
                    <Button icon={<Smartphone className="h-4 w-4" />} onClick={() => phone('M03 Mechanic job')}>Same job on phone</Button>
                  </div>
                  <p className="mt-4 flex items-start gap-1.5 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Completing the job doesn’t release EX-024 — Mohammed Al Rashdi runs the operator QC test.</p>
                </div>
              </div>
            </Card>

            {/* My jobs */}
            <Card pad={false}>
              <div className="p-5 pb-3 sm:p-6 sm:pb-3"><CardHeader title="My jobs" sub="Assigned to you · labour cost hidden for your role" /></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-[14px]">
                  <THead cols={['Job', 'Machine', 'Work', 'Priority', 'Status', 'Labour cost']} />
                  <tbody>
                    {mjobs.filter(j => j.stage !== 'declined').map(j => (
                      <tr key={j.id} onClick={() => openJob(j.id)} className="h-12 cursor-pointer border-b border-line last:border-b-0 hover:bg-page">
                        <td className="px-5 font-medium">{j.id}</td>
                        <td className="px-5">{j.asset}</td>
                        <td className="px-5 text-muted">{j.work}</td>
                        <td className="px-5"><Pill tone={j.p === 'P1' ? 'red' : j.p === 'P2' ? 'amber' : 'grey'}>{j.p}</Pill></td>
                        <td className="px-5"><Pill tone={STAGE_TONE[j.stage]}>{STAGE_LABEL[j.stage]}</Pill></td>
                        <td className="px-5"><Masked label="Labour cost" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Parts */}
            <Card id="parts" className="scroll-mt-6">
              <CardHeader title="Parts requests" sub="What you asked the store for" action={<Button size="sm" icon={<PackagePlus className="h-3.5 w-3.5" />} onClick={() => openJob()}>Request part</Button>} />
              <ul className="divide-y divide-line">
                {mjobs.flatMap(j => j.parts.map(p => ({ ...p, job: j.id }))).map(p => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{p.partNo} {p.part.toLowerCase()} × {p.qty}</p><p className="text-[12px] text-muted">{p.job} · {p.id} · {p.need === 'today' ? 'needed today' : 'needed in 2 days'}</p></div>
                    <span className="flex items-center gap-1.5 text-[12px] text-muted">Unit cost <Masked label="Unit cost" /></span>
                    <Pill tone={p.status === 'issued' ? 'green' : p.status === 'ordered' ? 'amber' : 'blue'}>{{ issued: 'Issued', toStore: 'With store', withWm: 'Waiting for Rajesh', ordered: 'On order' }[p.status]}</Pill>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Removed parts */}
            <Card>
              <CardHeader title="Removed parts" sub="Custody handed to the yard — scrap value hidden for your role" action={<Button size="sm" icon={<Recycle className="h-3.5 w-3.5" />} onClick={() => openJob()}>Register part</Button>} />
              <ul className="divide-y divide-line">
                <li className="flex flex-wrap items-center gap-3 py-3">
                  <img src={IMG.pump} alt="" className="h-10 w-12 rounded-[8px] object-cover" />
                  <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">Hydraulic pump (old) · 38 kg</p><p className="text-[12px] text-muted">EX-024 · {removed ? 'SCP-00084 · custody Yard B Sohar' : 'not registered yet — required before job closes'}</p></div>
                  {removed ? <Pill tone={removedCond === 'Scrap' ? 'grey' : 'green'}>{removedCond ?? 'Registered'}</Pill> : <Pill tone="amber">To register</Pill>}
                </li>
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
              <div className="mt-4 space-y-2.5">
                {DAYS.map(([d, h]) => (
                  <div key={d} className="flex items-center gap-3 text-[13px]">
                    <span className="w-9 text-muted">{d}</span>
                    <span className="flex-1"><Bar value={h} max={10} color={h > 9 ? '#DC2626' : '#D97706'} /></span>
                    <span className="tabular w-10 text-end">{h ? `${h} h` : '—'}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="On your phone" sub="AFFA Field App" />
              <div className="-mx-2 space-y-0.5">
                {FIELD.map(([code, label, Icon]) => (
                  <button key={`${code}-${label}`} onClick={() => phone(`${code} ${label}`)} className="flex w-full items-center gap-3 rounded-[10px] px-2 py-2 text-start transition-colors hover:bg-page">
                    <Icon className="h-4 w-4 text-muted" />
                    <span className="flex-1 text-[14px]">{label}</span>
                    <ChevronRight className="h-4 w-4 text-faint rtl:rotate-180" />
                  </button>
                ))}
              </div>
            </Card>

            <p className="rounded-[14px] bg-page px-4 py-3 text-[12px] text-muted">You see only job cards assigned to you. Costs, supplier prices and other mechanics’ records are hidden for your role.</p>
          </aside>
        </div>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  jobStatus: 'running',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error'] },
  jobStatus: { control: 'select', options: ['idle', 'running', 'paused', 'complete'] },
}

const JOBS = [
  { id: 'JOB-0092', machine: 'EX-024', work: 'Hydraulic pump & seals', p: 'P1', st: 'In progress' },
  { id: 'JOB-0088', machine: 'FL-008', work: 'Mast chain replacement', p: 'P3', st: 'Queued · Thu' },
]

const DAYS: [string, number][] = [['Sun', 8], ['Mon', 9], ['Tue', 9.5], ['Wed', 8.5], ['Thu', 6]]

const FIELD: [string, string, React.ComponentType<{ className?: string }>][] = [
  ['M03', 'Mechanic job · JOB-0092', Wrench],
  ['M05', 'Request a part', PackagePlus],
  ['M05', 'Register removed part', Recycle],
  ['M02', 'My timesheet', Clock3],
]
