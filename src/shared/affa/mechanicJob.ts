// Mechanic job progress, shared between the mechanic's screens and the Workshop Manager's job card.
import { createStore, useStore } from './store'

export type Stage = 'assigned' | 'accepted' | 'working' | 'paused' | 'complete' | 'qcFailed' | 'closed' | 'declined'
export type Task = { name: string; done: boolean; extra?: { est: number; status: 'approved' | 'waiting' } }
export type PartReq = { id: string; part: string; partNo: string; model: string; serial: string; qty: number; need: 'today' | 'later'; status: 'issued' | 'toStore' | 'withWm' | 'ordered' }
export type Removed = { part: string; kg: number; cond: 'Scrap' | 'Reusable' | 'Repairable'; id: string }
export type MJob = {
  /** Who runs the quality test after the repair. */
  operator: string
  id: string; asset: string; model: string; work: string; site: string; p: 'P1' | 'P2' | 'P3'; reportedBy: string; inspection: string
  stage: Stage; pauseReason?: string; minutes: number; tasks: Task[]; parts: PartReq[]; removed: Removed[]; afterPhotos: boolean; note: string
  qcNote?: string
}

const INITIAL: MJob[] = [
  {
    operator: 'Mohammed Al Rashdi', id: 'JOB-0092', asset: 'EX-024', model: 'Excavator CAT 320 · SN CAT0320GKTX01842', work: 'Hydraulic pump & seals', site: 'On-site · Duqm SEZ Phase 3', p: 'P1',
    reportedBy: 'Mohammed Al Rashdi · “Oil spraying from boom hose, pressure drops when lifting.”',
    inspection: 'Rajesh Kumar: main pump internal leakage; boom hose cracked. Replace pump + seal kit. Estimate 14 h.',
    stage: 'working', minutes: 17.5 * 60, afterPhotos: false, note: '',
    tasks: [{ name: 'Isolate hydraulics & drain', done: true }, { name: 'Replace boom hose', done: true }, { name: 'Replace main pump', done: false }, { name: 'Fit seal kit, refill and bleed', done: false }],
    parts: [
      { id: 'ISS-0311', part: 'Hydraulic pump (new)', partNo: 'A10VO-45', model: 'CAT 320', serial: 'R9021877', qty: 1, need: 'today', status: 'issued' },
      { id: 'RQ-0142', part: 'Pump seal kit', partNo: 'HSK-320-B', model: 'CAT 320', serial: '—', qty: 2, need: 'today', status: 'ordered' },
    ],
    removed: [],
  },
  {
    operator: 'Sunil Thomas', id: 'JOB-0088', asset: 'FL-008', model: 'Forklift 5T · Toyota 8FD50', work: 'Mast chain replacement', site: 'Sohar workshop · Bay 3', p: 'P3',
    reportedBy: 'Service due · 2,000 h check', inspection: 'Rajesh Kumar: mast chain stretched 3%. Replace both chains, adjust and lubricate. Estimate 4 h.',
    stage: 'assigned', minutes: 0, afterPhotos: false, note: '',
    tasks: [{ name: 'Lower and secure mast', done: false }, { name: 'Replace both mast chains', done: false }, { name: 'Adjust tension and lubricate', done: false }, { name: 'Load test 5T', done: false }],
    parts: [], removed: [],
  },
]

export const mjobStore = createStore<MJob[]>(INITIAL, 'mjobs')
export const useMJobs = () => useStore(mjobStore)
export const updateJob = (id: string, f: (j: MJob) => MJob) => mjobStore.set(js => js.map(j => (j.id === id ? f(j) : j)))

/** The operator's test failed: the job goes back to the mechanic with its last task open again. */
export const failTest = (id: string, note: string) => updateJob(id, j => ({ ...j, stage: 'qcFailed', qcNote: note, tasks: j.tasks.map((t, i) => (i === j.tasks.length - 1 ? { ...t, done: false } : t)) }))

export const STAGE_LABEL: Record<Stage, string> = {
  assigned: 'New · accept it', accepted: 'Accepted · not started', working: 'Working · timer running', paused: 'Paused', complete: 'Done · waiting operator QC',
  qcFailed: 'QC failed · rework', closed: 'Closed', declined: 'Returned to manager',
}
export const STAGE_TONE: Record<Stage, 'blue' | 'amber' | 'green' | 'red' | 'grey' | 'indigo'> = {
  assigned: 'indigo', accepted: 'grey', working: 'blue', paused: 'amber', complete: 'green', qcFailed: 'red', closed: 'grey', declined: 'grey',
}
export const fmtH = (m: number) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} m`
