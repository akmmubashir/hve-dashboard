import React, { useState } from 'react'
import { useConfirm } from '../../../shared/affa/confirm'
import { Phone, FileText, Send, Clock3, Undo2, Gauge, Check, ChevronRight, Plus, Inbox, TriangleAlert } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Button, Segmented, StateGate, IconChip } from '../../../shared/affa/ui'
import { useAffa, type ScreenKey, type NavOpts, type FormalStage } from '../../../shared/affa/context'

type Props = Partial<typeof args>

export default function R04MyWork(props: Props) {
  const { state, show } = { ...args, ...props }
  const ctx = useAffa()
  const { ask, node: confirmNode } = useConfirm()
  const [view, setView] = useState<'open' | 'done'>(show as 'open' | 'done')
  const [done, setDone] = useState<string[]>(['t-dispatch-jcb'])

  const formal = formalTask(ctx.flags.formalStage)
  const tasks: Task[] = [
    ...(formal ? [formal] : []),
    ...(ctx.flags.directHireConfirmed ? [NEW_DH_TASK] : []),
    ...TASKS,
  ]
  const open = tasks.filter(t => !done.includes(t.id))
  const finished = tasks.filter(t => done.includes(t.id))
  const overdue = open.filter(t => t.overdue).length
  const list = view === 'open' ? open : finished
  const go = (to: ScreenKey, opts?: NavOpts) => ctx.navigate(to, opts)
  const toggle = (id: string) => setDone(d => (d.includes(id) ? d.filter(x => x !== id) : [...d, id]))

  return (
    <Shell role="re" active="mywork" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title="Good morning, Ahmed"
        sub={<>Wednesday 20 Jan 2027 · <b className="text-ink">{open.length} things today</b>{overdue > 0 && <>, <span className="font-semibold text-alert">{overdue} overdue</span></>}</>}
        actions={<>
          <Button icon={<Inbox className="h-4 w-4" />} onClick={() => go('R05', { focus: 'Enquiry' })}>Log enquiry</Button>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => go('R16')}>New direct hire</Button>
        </>}
      />

      <StateGate state={state} emptyTitle="Nothing on your plate" emptyText="No follow-ups, dispatches, timesheets, returns or readings are due for your customers today.">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
          <Card pad={false} className="min-w-0">
            <div className="flex flex-wrap items-center gap-3 px-6 pb-2 pt-6">
              <div className="me-auto">
                <h3 className="text-[16px] font-semibold">Today</h3>
                <p className="mt-0.5 text-[12px] text-muted">Overdue first, then by time. Tick off what you have handled.</p>
              </div>
              <Segmented size="sm" value={view} onChange={setView} options={[{ value: 'open', label: `To do · ${open.length}` }, { value: 'done', label: `Done · ${finished.length}` }]} />
            </div>
            <ul className="px-3 pb-3">
              {list.length === 0 && (
                <li className="m-3 rounded-[12px] border border-dashed border-border p-8 text-center text-[13px] text-muted">
                  {view === 'open' ? 'All done for today.' : 'Nothing ticked off yet.'}
                </li>
              )}
              {list.map(t => {
                const isDone = done.includes(t.id)
                return (
                  <li key={t.id} className="group flex items-start gap-3 rounded-[12px] px-3 py-3.5 sm:gap-4">
                    <button
                      onClick={() => ask({ title: isDone ? 'Reopen this task?' : 'Mark this task as done?', text: <><b className="text-ink">{t.title}</b><br />{isDone ? 'It goes back to your to-do list.' : 'It moves to Done. You can reopen it later.'}</>, confirmLabel: isDone ? 'Reopen' : 'Mark as done', onConfirm: () => toggle(t.id) })}
                      aria-label={isDone ? `Reopen ${t.title}` : `Mark ${t.title} done`}
                      className={`mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors duration-150 ${isDone ? 'border-rental bg-rental text-white' : 'border-border bg-card hover:border-rental'}`}
                    >
                      {isDone && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <span className={`tabular w-12 shrink-0 pt-0.5 text-[13px] font-semibold ${t.overdue && !isDone ? 'text-alert' : 'text-muted'}`}>{t.time}</span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[14px] font-medium leading-5 ${isDone ? 'text-muted line-through' : 'text-ink'}`}>{t.title}</p>
                      <p className="mt-0.5 text-[12px] leading-5 text-muted">{t.meta}</p>
                      {t.flag && !isDone && <p className="mt-1.5"><Pill tone={t.overdue ? 'red' : 'amber'} icon={<TriangleAlert className="h-3 w-3" />}>{t.flag}</Pill></p>}
                    </div>
                    {!isDone && (
                      <Button size="sm" className="mt-0.5 hidden sm:inline-flex" onClick={() => go(t.to, t.opts)}>
                        {t.action}<ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                      </Button>
                    )}
                    {!isDone && (
                      <button onClick={() => go(t.to, t.opts)} aria-label={t.action} className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-page sm:hidden">
                        <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>

          <div className="flex min-w-0 flex-col gap-6">
            <Card pad={false}>
              <div className="px-5 pb-1 pt-5">
                <h3 className="text-[16px] font-semibold">Your queues</h3>
                <p className="mt-0.5 text-[12px] text-muted">Each opens the list, already filtered</p>
              </div>
              <ul className="divide-y divide-line px-2 pb-2">
                {QUEUES.map(q => (
                  <li key={q.key}>
                    <button onClick={() => go(q.to, q.opts)} className="group flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-start transition-colors duration-150 hover:bg-page">
                      <IconChip tone="rental" size={34}><q.Icon className="h-4 w-4" /></IconChip>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-medium">{q.label}</span>
                        <span className={`block truncate text-[12px] ${q.warn ? 'text-alert' : 'text-muted'}`}>{q.sub}</span>
                      </span>
                      <span className="tabular text-[20px] font-semibold text-rental">{q.count}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-faint rtl:rotate-180" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>

            <Card>
              <CardHeader title="Ending soon" sub="Your contracts — extend or plan the return" onViewAll={() => go('R08', { focus: 'expiring' })} />
              <ul className="divide-y divide-line">
                {ENDING.map(e => (
                  <li key={e.id}>
                    <button onClick={() => go(e.id.startsWith('CT-2027-0142') ? 'R19' : 'R08', { focus: e.id })} className="flex w-full items-start justify-between gap-3 py-3 text-start">
                      <span className="min-w-0">
                        <span className="block text-[14px] font-semibold">{e.id}</span>
                        <span className="block truncate text-[12px] text-muted">{e.customer} · {e.assets}</span>
                      </span>
                      <Pill tone={e.today ? 'red' : 'blue'}>{e.ends}</Pill>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </StateGate>
    {confirmNode}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  show: 'open',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  show: { control: 'radio', options: ['open', 'done'] },
}

type Task = { id: string; time: string; title: string; meta: string; action: string; to: ScreenKey; opts?: NavOpts; overdue?: boolean; flag?: string }

const NEW_DH_TASK: Task = { id: 't-dh-0391', time: '09:00', title: 'Book transport for DH-0391 · EX-024 to Sohar Port Expansion', meta: 'Al Batinah Contracting LLC · starts 21 Jan · hourly', action: 'Plan dispatch', to: 'R14', opts: { focus: 'today' } }

/** Flow 8: the next step on formal rental Q-0181, whatever stage it has reached. */
function formalTask(stage: FormalStage): Task | null {
  const base = { id: 't-q-0181', time: 'Now', meta: 'Q-0181 · Batinah Coastal Road JV · backhoe + road roller, 01 Feb – 30 Apr' }
  switch (stage) {
    case 'draft': return { ...base, title: 'Finish quote Q-0181 and send it for approval', action: 'Open quote', to: 'R13' }
    case 'rejected': return { ...base, title: 'Q-0181 returned by the GM — revise the discount', action: 'Revise quote', to: 'R13', flag: 'Returned for changes', overdue: true }
    case 'withRm': case 'withGm': return { ...base, title: `Q-0181 waiting on ${stage === 'withRm' ? 'Salim Al Harthy (RM)' : 'Nasser Al Said (GM)'}`, action: 'See quote', to: 'R13' }
    case 'approved': return { ...base, title: 'Q-0181 approved — send it to Eng. Nabil Haddad', action: 'Send quote', to: 'R13' }
    case 'sent': return { ...base, title: 'Chase acceptance of Q-0181 (valid to 27 Jan)', action: 'Record answer', to: 'R13' }
    case 'accepted': return { ...base, title: 'Create contract from accepted Q-0181', action: 'Create contract', to: 'R18' }
    case 'contract': return { ...base, title: 'Assign vehicles and operators on CT-2027-0151', action: 'Allocate', to: 'R18', flag: 'JCB-031 no longer free' }
    default: return null
  }
}

const TASKS: Task[] = [
  { id: 't-enq-0412', time: '18 Jan', title: 'Send quote to Al Batinah Contracting — backhoe, 27–28 Jan', meta: 'ENQ-0412 · WhatsApp from Eng. Hamed Al Saadi · Sohar Port Expansion', action: 'Write quote', to: 'R05', opts: { focus: 'overdue' }, overdue: true, flag: 'Follow-up 2 days late' },
  { id: 't-ts-0091', time: '19 Jan', title: 'Resolve TS-0091 — operator says 10 h, meter shows 8.5 h', meta: 'Khalid Al Hinai · EX-031 · DH-0390 · Al Batinah Contracting LLC', action: 'Open dispute', to: 'R12', opts: { focus: 'disputed' }, overdue: true, flag: 'Blocks DH-0390 billing' },
  { id: 't-dispatch-jcb', time: '06:30', title: 'Dispatch JCB-031 to Sohar Port Expansion', meta: 'DH-0389 · Low-bed LB-04 · driver Saeed · operator Sunil Thomas', action: 'Open dispatch', to: 'R14', opts: { focus: 'today' } },
  { id: 't-dispatch-ex', time: '07:00', title: 'Dispatch EX-031 to Sohar Freezone Block C', meta: 'Q-0177 · Sohar Industrial Builders · Low-bed LB-02 · Khalid Al Hinai', action: 'See why', to: 'R14', opts: { focus: 'blocked' }, flag: 'Blocked — quote awaiting RM approval' },
  { id: 't-chase-ts', time: '10:00', title: 'Chase 3 missing timesheets', meta: 'Mohammed Al Rashdi · EX-024 · 20 Jan  ·  Khalid Al Hinai · EX-031 · 19–20 Jan', action: 'Chase', to: 'R12', opts: { focus: 'missing' } },
  { id: 't-q-0177', time: '14:00', title: 'Call Sohar Industrial Builders about Q-0177', meta: 'Excavator 20T + operator · 21–23 Jan · OMR 1,140.000 · below floor rate', action: 'Open quote', to: 'R05', opts: { focus: 'Awaiting approval' } },
  { id: 't-ret-tm', time: '15:00', title: 'Collect TM-003 from Sohar Port Expansion', meta: 'DH-0381 ends today · Al Batinah Contracting LLC · collection booked', action: 'Open return', to: 'R20', opts: { focus: 'today' } },
  { id: 't-ret-fl', time: '15:00', title: 'Collect FL-008 from Sohar Freezone Block C', meta: 'CT-2027-0131 ends today · Sohar Industrial Builders · awaiting pickup', action: 'Open return', to: 'R20', opts: { focus: 'today' }, flag: 'Customer on credit hold · OMR 2,310 overdue' },
  { id: 't-meter-rr', time: 'Thu', title: 'Meter reading for RR-007 at Duqm SEZ Phase 3', meta: 'CT-2027-0142 · every 3 days · last 4,795 h on 18 Jan · photo needed', action: 'Record', to: 'R15', opts: { focus: 'due' } },
]

const QUEUES: { key: string; label: string; sub: string; count: number; warn?: boolean; to: ScreenKey; opts?: NavOpts; Icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'follow', label: 'Follow-ups', sub: '1 overdue · Q-0177 due 14:00', count: 2, warn: true, to: 'R05', opts: { focus: 'overdue' }, Icon: Phone },
  { key: 'quotes', label: 'Quotes to send', sub: 'ENQ-0412 · ENQ-0409', count: 2, to: 'R05', opts: { focus: 'Enquiry' }, Icon: FileText },
  { key: 'dispatch', label: 'Dispatches today', sub: '1 blocked · EX-031', count: 2, warn: true, to: 'R14', opts: { focus: 'today' }, Icon: Send },
  { key: 'ts', label: 'Timesheets to chase', sub: '3 missing · 1 disputed', count: 4, warn: true, to: 'R12', opts: { focus: 'missing' }, Icon: Clock3 },
  { key: 'returns', label: 'Returns due', sub: '2 today · 2 more this week', count: 2, to: 'R20', opts: { focus: 'today' }, Icon: Undo2 },
  { key: 'meter', label: 'Meter readings due', sub: 'RR-007 · TM-003 · 1 overdue', count: 2, to: 'R15', opts: { focus: 'due' }, Icon: Gauge },
]

const ENDING = [
  { id: 'DH-0381', customer: 'Al Batinah Contracting LLC', assets: 'TM-003', ends: 'Today', today: true },
  { id: 'CT-2027-0131', customer: 'Sohar Industrial Builders', assets: 'FL-008', ends: 'Today', today: true },
  { id: 'CT-2027-0142', customer: 'Duqm Marine Works', assets: 'EX-024, RR-007', ends: '31 Jan', today: false },
]

