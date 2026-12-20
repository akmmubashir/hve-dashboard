// History: what happened to a person's work, kept so an operator or mechanic can look back.
// Every event names the people it concerns; each person's history is the events that name them.
import { createStore, useStore, nextNo } from './store'

export type ActKind = 'move' | 'service' | 'job' | 'test' | 'work'
export type Act = { id: string; at: string; day: string; kind: ActKind; text: string; asset: string; ref?: string; people: string[]; /** Who did it. They don't get a notification about their own action. */ actor?: string; tone: 'green' | 'amber' | 'red' | 'blue' | 'grey' }

const seed = (id: string, day: string, at: string, kind: ActKind, asset: string, ref: string, text: string, people: string[], tone: Act['tone'] = 'green'): Act => ({ id, day, at, kind, asset, ref, text, people, tone })
const INITIAL: Act[] = [
  seed('ACT-S08', 'Tue 19 Jan', '17:12', 'work', 'JCB-031', 'TS-0083', 'Finished the day on JCB-031: 9.5 h (8.0 normal, 1.5 overtime). Meter 2318.0 to 2327.5 h. Timesheet TS-0083 sent to Rental.', ['Sunil Thomas']),
  seed('ACT-S09', 'Tue 19 Jan', '07:04', 'work', 'JCB-031', 'TS-0083', 'Started work on JCB-031 at 07:04. Meter 2318.0 h, check all fine.', ['Sunil Thomas'], 'blue'),
  seed('ACT-S10', 'Tue 19 Jan', '16:55', 'work', 'EX-024', 'TS-0082', 'Finished the day on EX-024: 9.0 h (8.0 normal, 1.0 overtime). Meter 4781.0 to 4790.5 h. Timesheet TS-0082 sent to Rental.', ['Mohammed Al Rashdi']),
  seed('ACT-S01', 'Mon 18 Jan', '14:20', 'test', 'JCB-031', 'JOB-0081', 'Test passed after the hydraulic hose repair. Both sign-offs in.', ['Sunil Thomas', 'Anil']),
  seed('ACT-S02', 'Mon 18 Jan', '09:05', 'job', 'JCB-031', 'JOB-0081', 'Repair finished and sent for the test.', ['Anil', 'Sunil Thomas']),
  seed('ACT-S03', 'Fri 15 Jan', '16:40', 'job', 'EX-019', 'JOB-0079', 'Replaced the swing motor seal kit. Test approved and the job closed.', ['Faisal', 'Mohammed Al Rashdi']),
  seed('ACT-S04', 'Fri 15 Jan', '11:10', 'move', 'TM-003', 'JOB-0077', 'Took TM-003 to the workshop. Arrival confirmed.', ['Joseph Mathew', 'Joseph']),
  seed('ACT-S05', 'Thu 14 Jan', '15:30', 'test', 'RR-007', 'JOB-0074', 'Test passed after the drum bearing change.', ['Ravi Shankar', 'Joseph']),
  seed('ACT-S06', 'Thu 14 Jan', '08:15', 'job', 'RR-007', 'JOB-0074', 'Drum bearing replaced. Test approved and the job closed.', ['Joseph', 'Ravi Shankar']),
  seed('ACT-S07', 'Wed 13 Jan', '13:00', 'service', 'EX-024', 'SVC-0021', 'Service alert read: 250 h service booked for EX-024.', ['Mohammed Al Rashdi'], 'blue'),
]

export const actStore = createStore<Act[]>(INITIAL, 'activity')
export const useActivity = () => useStore(actStore)

const pad = (n: number) => String(n).padStart(2, '0')
/** Record an event. It is dated today at the current time. */
export function logAct(a: Omit<Act, 'id' | 'at' | 'day'>) {
  const d = new Date()
  actStore.set(x => [{ ...a, id: nextNo('ACT', 100), day: 'Today', at: `${pad(d.getHours())}:${pad(d.getMinutes())}` }, ...x])
}
export const actFor = (list: Act[], name: string) => list.filter(a => a.people.includes(name))
