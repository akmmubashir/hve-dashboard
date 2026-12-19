import { createStore, useStore } from './store'
import type { Role, ScreenKey } from './context'

export type Tone = 'rental' | 'finance' | 'fleet' | 'alert' | 'workshop'
export type Ev = { id: string; date: string; time: string; label: string; tone: Tone; to?: ScreenKey; opts?: Record<string, unknown>; mine?: boolean }
export type Todo = { id: string; text: string; due?: string; done: boolean; to?: ScreenKey }

export const TODAY = '2027-01-20'
export const TONE_LABEL: Record<Tone, string> = { rental: 'Rental', finance: 'Finance', fleet: 'Fleet', alert: 'Needs attention', workshop: 'Workshop' }
export const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

const e = (d: string, time: string, label: string, tone: Tone, to?: ScreenKey, opts?: Record<string, unknown>): Ev => {
  const date = d.length <= 2 ? `2027-01-${d.padStart(2, '0')}` : d
  return { id: `${date}-${time}-${label}`, date, time, label, tone, to, opts }
}

/** What is on each role's diary. Dates sit around the prototype's today, 20 Jan 2027. */
const ROLE_EVENTS: Record<Role, Ev[]> = {
  gm: [
    e('20', '09:00', 'Branch review — Sohar', 'rental', 'R01'), e('20', '11:30', 'CR-012 replacement review', 'alert', 'W09'), e('20', '14:00', 'Duqm Marine Works account call', 'finance'), e('20', '16:00', 'Period close checkpoint', 'fleet'),
    e('21', '10:00', 'Q-0177 approval follow-up', 'rental', 'G04'), e('21', '15:00', 'Fleet health review', 'fleet', 'W09'),
    e('22', '10:00', 'Fahud Station 4 contract renewal', 'rental', 'R08', { focus: 'formal' }),
    e('24', '09:30', 'Weekly operations meeting', 'rental'), e('24', '13:00', 'Insurance renewal — 6 machines', 'alert', 'G03'),
    e('25', '09:00', 'Receivables call — 11 overdue customers', 'finance', 'F04'), e('25', '14:00', 'CR-012 service due', 'alert', 'W09'),
    e('26', '11:00', 'Bank covenant check-in', 'finance', 'F06'),
    e('28', '08:30', 'VAT return due', 'alert', 'F09'), e('28', '14:00', 'Month-end close preparation', 'finance', 'F13'),
    e('2027-01-31', '12:00', 'Month end — books close', 'finance', 'F13'), e('2027-02-03', '10:00', 'Board pack to directors', 'finance', 'F12'),
  ],
  rm: [
    e('20', '09:30', 'Review enquiries with the team', 'rental', 'R05'), e('20', '15:00', 'Approve Q-0176 extension quote', 'alert', 'G04'),
    e('21', '08:00', 'Delivery: EX-031 to Sohar Freezone', 'rental', 'R14'), e('21', '11:00', 'CT-2027-0142 ends 31 Jan — plan renewal', 'alert', 'R19'),
    e('24', '09:30', 'Weekly operations meeting', 'rental'), e('25', '10:00', 'Allocation review — double bookings', 'alert', 'R10'),
    e('26', '14:00', 'Customer visit — Muscat Roads & Bridges', 'rental', 'R03'), e('28', '09:00', 'Operator rota for February', 'rental', 'R11'),
    e('2027-01-31', '17:00', 'CT-2027-0142 ends', 'alert', 'R19'), e('2027-02-01', '08:00', 'Q-0175 road roller hire starts', 'rental', 'R14'),
  ],
  re: [
    e('20', '10:00', 'Call Al Batinah Contracting — ENQ-0412', 'rental', 'R05'), e('20', '14:00', 'Send Q-0175 follow-up', 'rental', 'R05'),
    e('21', '09:00', 'Direct hire pickup — forklift, Nizwa', 'rental', 'R14'), e('21', '16:00', 'Q-0177 customer decision due', 'alert', 'R05'),
    e('24', '08:30', 'Deliver backhoe to Sohar Port', 'rental', 'R14'), e('25', '11:00', 'Meter readings for active hires', 'fleet', 'R15'),
    e('27', '15:00', 'Return inspection — EX-024', 'rental', 'R20'), e('2027-02-01', '08:00', 'Mobile crane allocation — Salalah', 'rental', 'R14'),
  ],
  wm: [
    e('20', '08:00', 'Daily job board huddle', 'workshop', 'W01'), e('20', '11:30', 'CR-012 replacement review', 'alert', 'W09'),
    e('21', '09:00', 'EX-024 hydraulic repair (JOB-0092)', 'workshop', 'W14'), e('22', '10:00', 'Parts delivery — hydraulic hoses', 'workshop', 'P08'),
    e('24', '08:30', 'Preventive service: 3 machines', 'workshop', 'W10'), e('25', '14:00', 'CR-012 service due', 'alert', 'W10'),
    e('26', '09:00', 'Mechanic rota review', 'workshop', 'W05'), e('28', '13:00', 'Insurance inspection — 6 machines', 'alert', 'G03'),
  ],
  ps: [
    e('20', '09:00', 'Review open requisitions', 'rental', 'P02'), e('20', '13:00', 'Supplier call — Gulf Hydraulics', 'finance', 'P04'),
    e('21', '10:00', 'PO-0219 emergency purchase decision', 'alert', 'P06'), e('22', '11:00', 'Goods receipt — PO-0220 (partial)', 'workshop', 'P08'),
    e('24', '09:00', 'Quotation comparison — tyres', 'finance', 'P04'), e('26', '10:00', 'Stock count — spare parts store', 'fleet', 'ST06'),
    e('27', '14:00', 'Scrap auction viewing', 'rental', 'P01'), e('2027-02-02', '09:00', 'Supplier scorecards', 'finance', 'P09'),
  ],
  fm: [
    e('20', '10:00', 'Approve INV-2027-0298 amendment', 'alert', 'F10'), e('20', '14:00', 'Duqm Marine Works account call', 'finance', 'F04'),
    e('21', '09:30', 'Billing run — queue review', 'finance', 'F02'), e('24', '11:00', 'Payroll import & overtime check', 'finance', 'F14'),
    e('25', '09:00', 'Receivables call — 11 overdue customers', 'finance', 'F04'), e('26', '11:00', 'Bank covenant check-in', 'finance', 'F06'),
    e('28', '08:30', 'VAT return due', 'alert', 'F09'), e('28', '14:00', 'Month-end close preparation', 'finance', 'F13'),
    e('2027-01-31', '12:00', 'Period close', 'finance', 'F13'), e('2027-02-03', '10:00', 'Board pack to directors', 'finance', 'F12'),
  ],
  admin: [
    e('20', '10:00', 'New user onboarding — 2 operators', 'rental', 'AD02'), e('22', '09:00', 'Review approval-rule changes', 'alert', 'AD03'),
    e('24', '14:00', 'Rate card update — cranes', 'finance', 'AD04'), e('26', '10:00', 'Audit trail review', 'fleet', 'AD06'),
    e('28', '09:00', 'Data migration re-check', 'alert', 'AD07'), e('2027-02-01', '09:00', 'Policy settings review', 'fleet', 'AD05'),
  ],
  aud: [
    e('20', '10:00', 'Entry meeting with Finance', 'fleet', 'F12'), e('21', '10:00', 'Sample testing — Q4 invoices', 'finance', 'F03'), e('25', '09:00', 'Review period-close evidence', 'finance', 'F13'),
    e('28', '14:00', 'VAT return working papers', 'alert', 'F09'), e('2027-02-04', '10:00', 'Management letter draft', 'fleet', 'F12'),
  ],
  op: [
    e('20', '06:30', 'Daily machine check — EX-024', 'workshop', 'OP01'), e('20', '07:00', 'Shift starts — Sohar Port Expansion', 'rental', 'OP01'),
    e('21', '06:30', 'Daily machine check', 'workshop', 'OP01'), e('24', '07:00', 'Move to Fahud Station 4', 'rental', 'OP01'),
    e('25', '16:00', 'Timesheet sign-off', 'finance', 'OP01', { focus: 'timesheets' }),
  ],
  mech: [
    e('20', '08:00', 'JOB-0092 EX-024 hydraulic leak', 'workshop', 'MC01'), e('21', '09:00', 'JOB-0086 CR-012 boom slew bearing', 'alert', 'MC01'),
    e('22', '10:00', 'Parts collection', 'workshop', 'MC01', { focus: 'parts' }), e('24', '08:30', 'Preventive service round', 'workshop', 'MC01'),
    e('26', '15:00', 'Hours sign-off', 'finance', 'MC01', { focus: 'hours' }),
  ],
}
export const staticEvents = (role: Role): Ev[] => ROLE_EVENTS[role] ?? []

const t = (id: string, text: string, due: string | undefined, to?: ScreenKey): Todo => ({ id, text, due, done: false, to })
const SEED_TODOS: Record<Role, Todo[]> = {
  gm: [t('g1', 'Approve the INV-2027-0298 amendment', '2027-01-20', 'G04'), t('g2', 'Decide Q-0177 rate below minimum', '2027-01-21', 'G04'), t('g3', 'Review insurance renewal quotes', '2027-01-24', 'G03'), t('g4', 'Sign off the month-end close', '2027-01-31', 'F13')],
  rm: [t('r1', 'Reply to Muscat Roads & Bridges on Q-0175', '2027-01-20', 'R05'), t('r2', 'Confirm operators for the Salalah crane job', '2027-01-22', 'R11'), t('r3', 'Renew or close CT-2027-0142', '2027-01-29', 'R19')],
  re: [t('e1', 'Call back ENQ-0412 customer', '2027-01-20', 'R05'), t('e2', 'Prepare the formal quote for ENQ-0409', '2027-01-22', 'R13'), t('e3', 'Chase the signed direct hire form', '2027-01-25', 'R08')],
  wm: [t('w1', 'Assign a mechanic to JOB-0092', '2027-01-20', 'W01'), t('w2', 'Check the hydraulic hoses delivery', '2027-01-22', 'P08'), t('w3', 'Plan the CR-012 service', '2027-01-25', 'W10')],
  ps: [t('p1', 'Compare tyre quotations', '2027-01-21', 'P04'), t('p2', 'Receive the PO-0220 balance', '2027-01-27', 'P08'), t('p3', 'Count the spare-parts store', '2027-01-26', 'ST06')],
  fm: [t('f1', 'Post the draft invoice for Duqm Marine Works', '2027-01-20', 'F03'), t('f2', 'Run payroll approval', '2027-01-24', 'F14'), t('f3', 'File the VAT return', '2027-01-28', 'F09')],
  admin: [t('a1', 'Create accounts for new operators', '2027-01-20', 'AD02'), t('a2', 'Review role permissions', '2027-01-26', 'AD02'), t('a3', 'Re-run the migration check', '2027-01-28', 'AD07')],
  aud: [t('u1', 'Request supporting files for a sample of 25 invoices', '2027-01-21', 'F03'), t('u2', 'Confirm bank statements agree to the ledger', '2027-01-26', 'F06')],
  op: [t('o1', 'Complete the daily machine check', '2027-01-20', 'OP01'), t('o2', 'Report any leaks or damage', undefined, 'OP01')],
  mech: [t('m1', 'Finish JOB-0092 and log hours', '2027-01-21', 'MC01'), t('m2', 'Request parts for JOB-0086', '2027-01-22', 'MC01')],
}

/** Events a person added themselves, and their own to-do list, kept per role. */
export const calMine = createStore<Record<string, Ev[]>>({}, 'calMine')
export const useCalMine = () => useStore(calMine)
export const calTodos = createStore<Record<string, Todo[]>>({}, 'calTodos')
export const useCalTodos = () => useStore(calTodos)
export const todosOf = (all: Record<string, Todo[]>, role: Role): Todo[] => all[role] ?? SEED_TODOS[role] ?? []
export const setTodos = (role: Role, f: (x: Todo[]) => Todo[]) => calTodos.set(all => ({ ...all, [role]: f(todosOf(all, role)) }))
export const eventsOf = (role: Role, mine: Record<string, Ev[]>): Ev[] => [...staticEvents(role), ...(mine[role] ?? []).map(x => ({ ...x, mine: true }))]
export const addMine = (role: Role, ev: Omit<Ev, 'id' | 'mine'>) => calMine.set(m => ({ ...m, [role]: [...(m[role] ?? []), { ...ev, id: `m${Date.now()}${Math.random().toString(36).slice(2, 6)}`, mine: true }] }))
export const removeMine = (role: Role, id: string) => calMine.set(m => ({ ...m, [role]: (m[role] ?? []).filter(x => x.id !== id) }))
