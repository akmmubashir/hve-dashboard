import React, { useEffect } from 'react'
import { Clock3, TriangleAlert, Gauge, MapPin, ClipboardCheck, Smartphone, Inbox, CalendarClock, ShieldCheck, ChevronRight } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Status, Button, Masked, StateGate, Bar } from '../../../shared/affa/ui'
import { THead } from '../../../shared/affa/lists'
import { useMJobs } from '../../../shared/affa/mechanicJob'
import { useAffa } from '../../../shared/affa/context'
import { IMG } from '../../../shared/affa/data'
import { DailyCheck } from '../../../shared/affa/dailyCheck'
import { readFieldEvents } from '../../../shared/affa/fieldBridge'

type Props = Partial<typeof args>

export default function OperatorHome(props: Props) {
  const { state, weekHours } = { ...args, ...props }
  const ctx = useAffa()
  const events = readFieldEvents()
  const tsSent = events.some(e => e.kind === 'timesheet')
  const issueSent = ctx.flags.issueReported || events.some(e => e.kind === 'issue')
  const tests = useMJobs().filter(j => j.operator === 'Sunil Thomas' && ['complete', 'closed'].includes(j.stage))
  const phone = (_: string) => window.open('field/', '_blank')

  useEffect(() => {
    if (ctx.focus) document.getElementById(ctx.focus)?.scrollIntoView({ block: 'start' })
  }, [ctx.focus])

  const active = ctx.focus === 'timesheets' ? 'timesheets' : ctx.focus === 'issues' ? 'issues' : 'home'

  return (
    <Shell role="op" active={active} context="AFFA Heavy Equipment · Sohar">
      <PageHeader
        title="Good morning, Sunil"
        sub="Operator · Wed 20 Jan 2027 · you see only your own assignments and submissions"
        actions={<Button icon={<Smartphone className="h-4 w-4" />} onClick={() => phone('M01 My work')}>Open field app</Button>}
      />
      <StateGate state={state} emptyTitle="No assignment today" emptyText="Your rental manager hasn’t allocated you to a machine for today. Check again after 06:30.">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            {/* Today's assignment — the thing Sunil came for */}
            <Card pad={false} className="overflow-hidden">
              <div className="grid sm:grid-cols-[260px_minmax(0,1fr)]">
                <img src={IMG.backhoe} alt="JCB-031 backhoe" className="h-48 w-full object-cover sm:h-full" />
                <div className="p-5 sm:p-6">
                  <p className="text-[13px] font-semibold text-rental">Today’s assignment</p>
                  <h2 className="mt-1 text-[26px] font-semibold leading-8 tracking-tight">JCB-031 · Backhoe JCB 3CX</h2>
                  <div className="mt-3 grid gap-x-6 gap-y-1.5 text-[14px] sm:grid-cols-2">
                    <p className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-muted" />Sohar Port Expansion</p>
                    <p className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-muted" /><span className="tabular">07:00 – 17:00</span></p>
                    <p className="text-muted">Al Batinah Contracting LLC · DH-0381</p>
                    <p className="flex items-center gap-1.5 text-muted">Hire rate <Masked label="Hire rate" /></p>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button variant="primary" icon={<Clock3 className="h-4 w-4" />} onClick={() => phone('M02 Timesheet')}>Submit hours</Button>
                    <Button variant="danger" icon={<TriangleAlert className="h-4 w-4" />} onClick={() => phone('M04 Report issue')}>Report issue</Button>
                    <Button icon={<Gauge className="h-4 w-4" />} onClick={() => phone('M02 Meter reading')}>Meter reading</Button>
                  </div>
                </div>
              </div>
            </Card>

            <DailyCheck asset="JCB-031" onReport={() => phone('M04 Report issue')} onSent={b => ctx.toast(b ? 'Check sent. The Workshop is told about ' + b + ' problem(s).' : 'Check sent. All fine.')} />

            {/* Tests after repair */}
            {tests.map(t => (
              <Card key={t.id} className={t.stage === 'closed' ? '' : 'border-primary-line bg-primary-tint'}>
                <div className="flex flex-wrap items-center gap-4">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${t.stage === 'closed' ? 'bg-finance-tint text-finance' : 'bg-card text-primary'}`}><ClipboardCheck className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1"><p className="text-[16px] font-semibold">Test {t.asset} after repair · {t.id}</p><p className="text-[13px] text-muted">{t.work}, done by Anil</p></div>
                  {t.stage === 'closed' ? <Pill tone="green" icon={<ShieldCheck className="h-3.5 w-3.5" />}>Passed, released to rental</Pill> : <Button variant="primary" onClick={() => phone('Operator test')}>Start test on phone</Button>}
                </div>
              </Card>
            ))}

            {/* Timesheets */}
            <Card pad={false} id="timesheets" className="scroll-mt-6">
              <div className="p-5 pb-3 sm:p-6 sm:pb-3"><CardHeader title="My timesheets" sub="Last 5 shifts · billing values are hidden for your role" /></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[14px]">
                  <THead cols={['Sheet', 'Date', 'Machine', 'Hours', 'Status', 'Billed value']} />
                  <tbody>
                    {SHEETS.map(s => {
                      const st = s.id === 'TS-0084' ? (tsSent ? 'pending' : 'unsynced') : s.st
                      return (
                        <tr key={s.id} className="h-12 border-b border-line last:border-b-0">
                          <td className="px-5 font-medium">{s.id}</td>
                          <td className="px-5 text-muted">{s.date}</td>
                          <td className="px-5">{s.machine}</td>
                          <td className="tabular px-5">{s.h} h</td>
                          <td className="px-5">{st === 'unsynced' ? <Status s="unsynced" label="Not sent yet" /> : st === 'disputed' ? <Pill tone="red">Disputed · customer 8 h</Pill> : <Status s={st} />}</td>
                          <td className="px-5"><Masked label="Billed value" /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Issues */}
            <Card id="issues" className="scroll-mt-6">
              <CardHeader title="Issues I reported" sub="Machine faults you raised from the field" action={<Button size="sm" onClick={() => phone('M04 Report issue')}>Report new</Button>} />
              <ul className="divide-y divide-line">
                {issueSent && (
                  <li className="flex flex-wrap items-center gap-3 py-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-alert-tint text-alert"><TriangleAlert className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">JOB-0093 · JCB-031 hydraulic hose leak</p><p className="text-[12px] text-muted">Today · Faisal assigned · machine stopped as unsafe</p></div>
                    <Pill tone="amber">In inspection</Pill>
                  </li>
                )}
                <li className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-page text-muted"><TriangleAlert className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">JOB-0078 · JCB-031 seat belt latch</p><p className="text-[12px] text-muted">12 Jan · fixed on site by Joseph</p></div>
                  <Pill tone="green">Closed</Pill>
                </li>
              </ul>
            </Card>
          </div>

          <aside className="space-y-6">
            <Card>
              <CardHeader title="Hours this week" sub="Sun 17 – Thu 21 Jan" />
              <p className="tabular text-[32px] font-semibold leading-9">{weekHours} h <span className="text-[14px] font-normal text-muted">of 50 planned</span></p>
              <div className="mt-4 space-y-2.5">
                {DAYS.map(([d, h]) => (
                  <div key={d} className="flex items-center gap-3 text-[13px]">
                    <span className="w-9 text-muted">{d}</span>
                    <span className="flex-1"><Bar value={h} max={12} color={h > 10 ? '#DC2626' : '#2563EB'} /></span>
                    <span className="tabular w-10 text-end">{h ? `${h} h` : '—'}</span>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title="On your phone" sub="AFFA Field App" />
              <div className="-mx-2 space-y-0.5">
                {FIELD.map(([code, label, Icon]) => (
                  <button key={code} onClick={() => phone(`${code} ${label}`)} className="flex w-full items-center gap-3 rounded-[10px] px-2 py-2 text-start transition-colors hover:bg-page">
                    <Icon className="h-4 w-4 text-muted" />
                    <span className="flex-1 text-[14px]">{label}</span>
                    {code === 'M06' && <span className="rounded-full bg-workshop-tint px-1.5 text-[11px] font-semibold text-workshop-ink">{tsSent ? 0 : 1}</span>}
                    <ChevronRight className="h-4 w-4 text-faint rtl:rotate-180" />
                  </button>
                ))}
              </div>
            </Card>

            <div className="flex items-start gap-2.5 rounded-[14px] bg-page px-4 py-3 text-[12px] text-muted">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Next shift: <b className="text-ink">Thu 21 Jan</b> · JCB-031 · same site. Rates, customer billing and other operators’ records are hidden for your role.</span>
            </div>
          </aside>
        </div>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  weekHours: 38.5,
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error'] },
  weekHours: { control: 'number' },
}

const SHEETS = [
  { id: 'TS-0084', date: 'Wed 20 Jan', machine: 'JCB-031', h: 10, st: 'pending' },
  { id: 'TS-0080', date: 'Tue 19 Jan', machine: 'JCB-031', h: 10, st: 'disputed' },
  { id: 'TS-0076', date: 'Mon 18 Jan', machine: 'JCB-031', h: 9.5, st: 'approved' },
  { id: 'TS-0071', date: 'Sun 17 Jan', machine: 'JCB-031', h: 9, st: 'approved' },
  { id: 'TS-0066', date: 'Thu 14 Jan', machine: 'JCB-027', h: 8, st: 'locked' },
]

const DAYS: [string, number][] = [['Sun', 9], ['Mon', 9.5], ['Tue', 10], ['Wed', 10], ['Thu', 0]]

const FIELD: [string, string, React.ComponentType<{ className?: string }>][] = [
  ['M01', 'My work', Smartphone],
  ['M02', 'Submit timesheet', Clock3],
  ['M04', 'Report issue', TriangleAlert],
  ['M06', 'Pending submissions', Inbox],
  ['QC', 'Operator QC test', ClipboardCheck],
]
