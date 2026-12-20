// The rental team's daily tasks: shared by My work and the Focus Point.
import type { ScreenKey, NavOpts, FormalStage } from './context'

export type Task = { id: string; time: string; title: string; meta: string; action: string; to: ScreenKey; opts?: NavOpts; overdue?: boolean; flag?: string }

export const NEW_DH_TASK: Task = { id: 't-dh-0391', time: '09:00', title: 'Book transport for DH-0391 · EX-024 to Sohar Port Expansion', meta: 'Al Batinah Contracting LLC · starts 21 Jan · hourly', action: 'Plan dispatch', to: 'R14', opts: { focus: 'today' } }

/** Flow 8: the next step on formal rental Q-0181, whatever stage it has reached. */
export function formalTask(stage: FormalStage): Task | null {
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

export const TASKS: Task[] = [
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
