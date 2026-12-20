import React from 'react'
import { OperatorAlertBanner } from '../../../shared/affa/operatorAlert'
import { Clock3, TriangleAlert, Gauge, MapPin, ClipboardCheck, Smartphone, Inbox, CalendarClock, ShieldCheck, ChevronRight, FileClock, UserRound } from 'lucide-react'
import { Shell } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Button, Masked, StateGate } from '../../../shared/affa/ui'
import { useMJobs } from '../../../shared/affa/mechanicJob'
import { useAffa } from '../../../shared/affa/context'
import { IMG } from '../../../shared/affa/data'
import { DailyCheck, CHECKS, TODAY, checkStore } from '../../../shared/affa/dailyCheck'
import { readFieldEvents } from '../../../shared/affa/fieldBridge'
import { useStore } from '../../../shared/affa/store'
import { tsStore } from '../../../shared/affa/rentalStores'
import { DayBanner, StatTile, FlowSteps, WeekChart, OP_WEEK } from '../../../shared/affa/fieldKit'

type Props = Partial<typeof args>

/** OP01 · Operator home: today's machine, what to do about it, and the operator's own hours and reports. */
export default function OperatorHome(props: Props) {
  const { state, weekHours } = { ...args, ...props }
  const ctx = useAffa()
  const events = readFieldEvents()
  const check = useStore(checkStore)
  const tsSent = events.some(e => e.kind === 'timesheet')
  const decided = useStore(tsStore)['TS-0084']
  const issueSent = ctx.flags.issueReported || events.some(e => e.kind === 'issue')
  const tests = useMJobs().filter(j => j.operator === 'Sunil Thomas' && ['complete', 'closed'].includes(j.stage))
  const waitingTests = tests.filter(t => t.stage === 'complete' && !t.sign?.operator)
  const phone = (_: string) => window.open('field/', '_blank')

  const mine = check.day === TODAY && check.asset === 'JCB-031' ? check : null
  const marked = mine ? CHECKS.filter(c => mine.marks[c]).length : 0
  const bad = mine ? CHECKS.filter(c => mine.marks[c] === 'bad').length : 0
  const checkDone = !!mine?.sent

  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' })

  return (
    <Shell role="op" active="home" context="AFFA Heavy Equipment · Sohar">
      <DayBanner
        eyebrow="Operator · Sohar"
        title="Good morning, Sunil"
        sub="Wed 20 Jan 2027 · you see only your own assignments and submissions"
        chips={[{ icon: <MapPin className="h-3.5 w-3.5" />, label: 'Sohar Port Expansion' }, { icon: <Clock3 className="h-3.5 w-3.5" />, label: 'Shift 07:00 – 17:00' }]}
        actions={<Button icon={<Smartphone className="h-4 w-4" />} onClick={() => phone('M01 My work')}>Open field app</Button>}
      />

      <OperatorAlertBanner name="Sunil Thomas" />
      <StateGate state={state} emptyTitle="No assignment today" emptyText="Your rental manager hasn’t allocated you to a machine for today. Check again after 06:30.">
        <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatTile tone={checkDone ? (bad ? 'amber' : 'green') : 'amber'} icon={<ClipboardCheck className="h-5 w-5" />} label="Start-of-day check" value={checkDone ? 'Done' : `${marked} of ${CHECKS.length}`} sub={checkDone ? (bad ? `${bad} problem${bad > 1 ? 's' : ''} reported` : 'All fine') : 'Not sent yet'} onClick={() => jump('daily-check')} />
          <StatTile tone="blue" icon={<Clock3 className="h-5 w-5" />} label="Hours this week" value={`${weekHours} h`} sub="of 50 planned" onClick={() => jump('week')} />
          <StatTile tone={tsSent || decided ? 'green' : 'amber'} icon={<FileClock className="h-5 w-5" />} label="Today’s timesheet" value={decided === 'approved' ? 'Approved' : tsSent ? 'Sent' : 'Not sent'} sub={decided === 'approved' ? 'TS-0084 · locked by Rental' : tsSent ? 'TS-0084 · waiting for approval' : 'TS-0084 · from the phone'} onClick={() => ctx.navigate('OP02')} />
          <StatTile tone={issueSent ? 'red' : 'primary'} icon={<TriangleAlert className="h-5 w-5" />} label="Open issues" value={issueSent ? 1 : 0} sub={issueSent ? 'JOB-0093 in inspection' : 'Nothing reported today'} onClick={() => ctx.navigate('OP03')} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            {/* A repaired machine waits for this operator's test: the one thing that blocks other people */}
            {tests.map(t => (
              <Card key={t.id} className={t.stage === 'closed' || t.sign?.operator ? '' : 'border-primary-line bg-primary-tint'}>
                <div className="flex flex-wrap items-center gap-4">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${t.stage === 'closed' ? 'bg-finance-tint text-finance' : 'bg-card text-primary'}`}><ClipboardCheck className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1"><p className="text-[16px] font-semibold">Test {t.asset} after repair · {t.id}</p><p className="text-[13px] text-muted">{t.work}, done by Anil{t.stage === 'complete' ? ` · ${t.asset} stays blocked until you and Rajesh Kumar both sign` : ''}</p></div>
                  {t.stage === 'closed' ? <Pill tone="green" icon={<ShieldCheck className="h-3.5 w-3.5" />}>Approved by you and the Workshop Manager</Pill> : t.sign?.operator ? <Pill tone="amber">You signed · waiting for Rajesh Kumar</Pill> : <Button variant="primary" onClick={() => phone('Operator test')}>Start test on phone</Button>}
                </div>
              </Card>
            ))}

            {/* Today's assignment — the thing Sunil came for */}
            <Card pad={false} className="@container overflow-hidden">
              <div className="grid @xl:grid-cols-[280px_minmax(0,1fr)]">
                <div className="relative">
                  <img src={IMG.backhoe} alt="JCB-031 backhoe" className="h-52 w-full object-cover @xl:h-full" />
                  <span className="absolute start-3 top-3 rounded-full bg-black/55 px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-sm">On hire · DH-0381</span>
                </div>
                <div className="p-5 @xl:p-6">
                  <p className="text-[13px] font-semibold text-rental">Today’s assignment</p>
                  <h2 className="mt-1 text-[24px] font-semibold leading-8 tracking-tight">JCB-031 · Backhoe JCB 3CX</h2>
                  <div className="mt-3 grid gap-x-6 gap-y-1.5 text-[14px] @lg:grid-cols-2">
                    <p className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-muted" />Sohar Port Expansion</p>
                    <p className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-muted" /><span className="tabular">07:00 – 17:00</span></p>
                    <p className="text-muted">Al Batinah Contracting LLC</p>
                    <p className="flex items-center gap-1.5 text-muted">Hire rate <Masked label="Hire rate" /></p>
                  </div>
                  <div className="mt-5 border-t border-line pt-4">
                    <FlowSteps steps={[{ label: 'Check machine', done: checkDone }, { label: 'Work the shift', done: checkDone && tsSent }, { label: 'Send hours', done: tsSent }, { label: 'Rental approves', done: decided === 'approved' }]} />
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button variant="primary" icon={<Clock3 className="h-4 w-4" />} onClick={() => phone('M02 Timesheet')}>Submit hours</Button>
                    <Button variant="danger" icon={<TriangleAlert className="h-4 w-4" />} onClick={() => phone('M04 Report issue')}>Report issue</Button>
                    <Button icon={<Gauge className="h-4 w-4" />} onClick={() => phone('M02 Meter reading')}>Meter reading</Button>
                  </div>
                </div>
              </div>
            </Card>

            <div id="daily-check" className="scroll-mt-6">
              <DailyCheck asset="JCB-031" onReport={() => phone('M04 Report issue')} onSent={b => ctx.toast(b ? 'Check sent with ' + b + ' problem(s). Report the issue so the Workshop can look.' : 'Check sent. All fine.')} />
            </div>
          </div>

          <aside className="space-y-6">
            <Card id="week" className="scroll-mt-6">
              <CardHeader title="Hours this week" sub="Sun 17 – Thu 21 Jan" />
              <p className="tabular text-[32px] font-semibold leading-9">{weekHours} h <span className="text-[14px] font-normal text-muted">of 50 planned</span></p>
              <div className="mt-5"><WeekChart days={OP_WEEK} max={12} limit={10} color="#2563EB" /></div>
              <p className="mt-3 text-[12px] text-muted">Red column: more than 10 h in a day needs your manager’s OK.</p>
            </Card>

            <Card>
              <div className="flex items-center gap-3 rounded-[14px] bg-page p-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-card text-rental"><CalendarClock className="h-5 w-5" /></span>
                <div className="min-w-0 text-[13px]"><p className="font-semibold">Next shift · Thu 21 Jan</p><p className="text-muted">JCB-031 · same site</p></div>
              </div>
              <p className="mt-3 text-[12px] text-muted">Rates, customer billing and other operators’ records are hidden for your role.</p>
            </Card>

            <Card>
              <CardHeader title="On your phone" sub="AFFA Field App" />
              <div className="grid grid-cols-2 gap-2">
                {FIELD.map(([code, label, Icon]) => (
                  <button key={code} onClick={() => phone(`${code} ${label}`)} className="relative flex flex-col items-start gap-2 rounded-[14px] border border-line bg-page p-3 text-start transition-colors hover:border-primary hover:bg-primary-tint">
                    <Icon className="h-5 w-5 text-primary" />
                    <span className="text-[13px] font-medium leading-4">{label}</span>
                    {code === 'M06' && <span className="tabular absolute end-2.5 top-2.5 rounded-full bg-workshop-tint px-1.5 text-[11px] font-semibold text-workshop-ink">3</span>}
                    <ChevronRight className="absolute bottom-3 end-2.5 h-4 w-4 text-faint rtl:rotate-180" />
                  </button>
                ))}
              </div>
            </Card>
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

const FIELD: [string, string, React.ComponentType<{ className?: string }>][] = [
  ['M01', 'My work', Smartphone],
  ['M02', 'Submit timesheet', Clock3],
  ['M04', 'Report issue', TriangleAlert],
  ['M06', 'Sent & pending', Inbox],
  ['QC', 'Test after repair', ClipboardCheck],
  ['ME', 'My account', UserRound],
]
