// Mechanic job progress, shared between the mechanic's screens and the Workshop Manager's job card.
import { createStore, useStore } from './store'
import { logAct } from './activity'
import { raiseReplacement } from './serviceFlow'

/**
 * One job card from assignment to approval:
 * assigned → accepted → inspecting → (on site, or transport to the workshop) → working ⇄ paused → complete (fixed, being tested) → closed (approved).
 * A rejected test goes back to inspecting. `qcFailed` is the old name for that and is no longer set.
 */
export type Stage = 'assigned' | 'accepted' | 'inspecting' | 'transport' | 'working' | 'paused' | 'complete' | 'qcFailed' | 'closed' | 'declined'
/** What the mechanic found when inspecting, and where the repair will happen. */
export type InspectionResult = { where: 'onsite' | 'workshop'; findings: string; estH: number; replacement: boolean }
/** requested: waiting for an operator · offered: an operator was asked · transit: accepted, on the way · arrived. */
export type Transport = 'requested' | 'offered' | 'transit' | 'arrived'
/** The test after the repair needs two names: the operator who runs it and the Workshop Manager. */
export type Signoff = { operator?: string; wm?: string }
export type Task = { name: string; done: boolean; extra?: { est: number; status: 'approved' | 'waiting' } }
export type PartReq = { id: string; part: string; partNo: string; model: string; serial: string; qty: number; need: 'today' | 'later'; /**
   * In stock: toStore (the store has the request) → dispatched (store sent it with an operator) → collected (the operator has it) → issued (the mechanic has it).
   * Not in stock: purReq (with the Purchase / Store Manager) → purApproved → po (order placed) → the store receives it → toStore and on as above.
   * `ordered` and `withWm` are older saved values; stageOf() reads them as po and purReq.
   */
  status: 'issued' | 'toStore' | 'dispatched' | 'collected' | 'purReq' | 'purApproved' | 'po' | 'ordered' | 'withWm'
  /** The operator who collects it from the store and brings it to the mechanic. */
  collector?: string
  /** The purchase order it was bought on. */
  po?: string }
export type Removed = { part: string; kg: number; cond: 'Scrap' | 'Reusable' | 'Repairable'; id: string }
export type MJob = {
  /** Who runs the quality test after the repair. */
  operator: string
  id: string; asset: string; model: string; work: string; site: string; p: 'P1' | 'P2' | 'P3'; reportedBy: string; inspection: string
  stage: Stage; pauseReason?: string; minutes: number; tasks: Task[]; parts: PartReq[]; removed: Removed[]; afterPhotos: boolean; note: string
  qcNote?: string
  /** A breakdown reported by an operator, or a service due on the plan. */
  source?: 'breakdown' | 'preventive'
  result?: InspectionResult
  transport?: Transport
  /** The operator who takes the machine to the workshop. The truck itself is arranged outside the system. */
  mover?: string
  /** Why the last operator could not take it, so it can be assigned again. */
  moveNote?: string
  sign?: Signoff
}

const INITIAL: MJob[] = [
  {
    source: 'breakdown', operator: 'Mohammed Al Rashdi', id: 'JOB-0092', asset: 'EX-024', model: 'Excavator CAT 320 · SN CAT0320GKTX01842', work: 'Hydraulic pump & seals', site: 'On-site · Duqm SEZ Phase 3', p: 'P1',
    reportedBy: 'Mohammed Al Rashdi · “Oil spraying from boom hose, pressure drops when lifting.”',
    inspection: 'Rajesh Kumar: main pump internal leakage; boom hose cracked. Replace pump + seal kit. Estimate 14 h.',
    stage: 'working', minutes: 17.5 * 60, afterPhotos: false, note: '',
    tasks: [{ name: 'Isolate hydraulics & drain', done: true }, { name: 'Replace boom hose', done: true }, { name: 'Replace main pump', done: false }, { name: 'Fit seal kit, refill and bleed', done: false }],
    parts: [
      { id: 'ISS-0311', part: 'Hydraulic pump (new)', partNo: 'A10VO-45', model: 'CAT 320', serial: 'R9021877', qty: 1, need: 'today', status: 'issued' },
      { id: 'RQ-0142', part: 'Pump seal kit', partNo: 'HSK-320-B', model: 'CAT 320', serial: '—', qty: 2, need: 'today', status: 'po', po: 'PO-0217' },
    ],
    removed: [],
  },
  {
    source: 'preventive', operator: 'Sunil Thomas', id: 'JOB-0088', asset: 'FL-008', model: 'Forklift 5T · Toyota 8FD50', work: 'Mast chain replacement', site: 'Sohar workshop · Bay 3', p: 'P3',
    reportedBy: 'Service due · 2,000 h check', inspection: 'Rajesh Kumar: mast chain stretched 3%. Replace both chains, adjust and lubricate. Estimate 4 h.',
    stage: 'assigned', minutes: 0, afterPhotos: false, note: '',
    tasks: [{ name: 'Lower and secure mast', done: false }, { name: 'Replace both mast chains', done: false }, { name: 'Adjust tension and lubricate', done: false }, { name: 'Load test 5T', done: false }],
    parts: [], removed: [],
  },
]

export const mjobStore = createStore<MJob[]>(INITIAL, 'mjobs')
export const useMJobs = () => useStore(mjobStore)
/** Job milestones, as the mechanic's history shows them. */
const MILESTONE: Partial<Record<Stage, (j: MJob) => { text: string; tone: 'green' | 'amber' | 'red' | 'blue' | 'grey'; kind: 'job' | 'test'; people: string[] }>> = {
  accepted: j => ({ kind: 'job', tone: 'blue', text: j.transport === 'arrived' ? `${j.asset} is at the workshop. Ready to repair.` : `Accepted ${j.id}: ${j.work}.`, people: ['Anil'] }),
  inspecting: j => ({ kind: 'job', tone: j.qcNote ? 'red' : 'amber', text: j.qcNote ? `Test rejected on ${j.asset}: ${j.qcNote}` : `Started inspecting ${j.asset}.`, people: j.qcNote ? ['Anil', j.operator] : ['Anil'] }),
  transport: j => ({ kind: 'job', tone: 'amber', text: `Inspection done on ${j.asset}: it must be repaired in the workshop.`, people: ['Anil'] }),
  working: j => ({ kind: 'job', tone: 'blue', text: `Started the repair on ${j.asset}: ${j.work}.`, people: ['Anil'] }),
  complete: j => ({ kind: 'job', tone: 'green', text: `Repair finished on ${j.asset}. Sent for the test.`, people: ['Anil', j.operator] }),
  closed: j => ({ kind: 'test', tone: 'green', text: `Job closed: ${j.id} · ${j.asset} · ${j.work}. Test approved, the machine is ready.`, people: ['Anil', j.operator, 'Salim Al Harthy', 'Ahmed Al Balushi'] }),
}
export const updateJob = (id: string, f: (j: MJob) => MJob) => {
  const before = mjobStore.get().find(j => j.id === id)
  mjobStore.set(js => js.map(j => (j.id === id ? f(j) : j)))
  const after = mjobStore.get().find(j => j.id === id)
  if (before && after && before.stage !== after.stage) {
    const m = MILESTONE[after.stage]?.(after)
    if (m) logAct({ kind: m.kind, tone: m.tone, text: m.text, asset: after.asset, ref: after.id, people: m.people, actor: after.stage === 'closed' ? undefined : 'Anil' })
  }
}

/** The test after the repair failed (by the operator or the Workshop Manager): the job goes back to inspection, with its last task open again. */
export const failTest = (id: string, note: string) => updateJob(id, j => ({ ...j, stage: 'inspecting', qcNote: note, sign: undefined, transport: undefined, tasks: j.tasks.map((t, i) => (i === j.tasks.length - 1 ? { ...t, done: false } : t)) }))

/** The mechanic starts looking at the machine. */
export const startInspection = (id: string) => updateJob(id, j => ({ ...j, stage: 'inspecting' }))
/**
 * The mechanic records the result. On site the work can start; for the workshop the machine has to be moved first.
 * Returns the stage the job is now in.
 */
export function submitInspection(id: string, r: InspectionResult): Stage {
  const stage: Stage = r.where === 'workshop' ? 'transport' : 'accepted'
  updateJob(id, j => ({
    ...j, stage, result: r, transport: r.where === 'workshop' ? 'requested' : undefined, qcNote: undefined,
    inspection: `${j.result ? 'Re-inspection' : 'Inspection'}: ${r.findings.trim().replace(/[.\s]+$/, '')}. ${r.where === 'workshop' ? 'Move to the workshop.' : 'Repair on site.'} Estimate ${r.estH} h.${r.replacement ? ' Needs a replacement machine for the hire.' : ''}`,
    site: r.where === 'workshop' ? 'Moving to Sohar workshop' : j.site.startsWith('On-site') ? j.site : 'On-site',
  }))
  if (r.replacement) { const j = mjobStore.get().find(x => x.id === id); if (j) raiseReplacement(j) }
  return stage
}
/** The Workshop Manager gave an operator the move (the truck is outside the system), then the machine reached the workshop. */
export const setTransport = (id: string, t: Transport, mover?: string) => updateJob(id, j => (t === 'arrived' ? { ...j, transport: t, stage: 'accepted', site: 'Sohar workshop · Bay 2' } : { ...j, transport: t, mover: mover ?? j.mover }))
/** Who runs the test: the Workshop Manager can pick someone else when the usual operator isn't available. */
export const setTestOperator = (id: string, name: string) => updateJob(id, j => ({ ...j, operator: name, sign: { ...j.sign, operator: undefined } }))
/** One of the two sign-offs. The job is approved (closed) when both are in. Returns true when it closed. */
export function signTest(id: string, who: 'operator' | 'wm', name: string): boolean {
  let closed = false
  updateJob(id, j => {
    const sign = { ...j.sign, [who]: name }
    closed = !!sign.operator && !!sign.wm
    return { ...j, sign, stage: closed ? 'closed' : j.stage, qcNote: undefined }
  })
  const j = mjobStore.get().find(x => x.id === id)
  if (j && who === 'operator') logAct({ kind: 'test', tone: 'green', asset: j.asset, ref: j.id, text: `${name} signed the test of ${j.asset}.${closed ? ' Both sign-offs are in.' : ''}`, people: [name, 'Anil'], actor: name })
  return closed
}
/** Which of the two sign-offs are still missing. */
export const signWaiting = (j: MJob): string[] => [!j.sign?.operator && `operator ${j.operator}`, !j.sign?.wm && 'Workshop Manager'].filter(Boolean) as string[]

export const STAGE_LABEL: Record<Stage, string> = {
  assigned: 'New · accept it', accepted: 'Accepted · not started', inspecting: 'Inspecting', transport: 'Moving to workshop', working: 'Working · timer running', paused: 'Paused',
  complete: 'Fixed · being tested', qcFailed: 'Test rejected · inspect again', closed: 'Approved', declined: 'Returned to manager',
}
export const STAGE_TONE: Record<Stage, 'blue' | 'amber' | 'green' | 'red' | 'grey' | 'indigo'> = {
  assigned: 'indigo', accepted: 'grey', inspecting: 'amber', transport: 'amber', working: 'blue', paused: 'amber', complete: 'green', qcFailed: 'red', closed: 'grey', declined: 'grey',
}
export const fmtH = (m: number) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} m`

/** The steps of one job card, for the progress strip on every screen (the first step not done is the current one). */
export function jobSteps(j: Pick<MJob, 'stage' | 'result' | 'source'>): { label: string; done: boolean }[] {
  const order = ['assigned', 'accepted', 'inspecting', 'transport', 'working', 'paused', 'complete', 'closed']
  const at = j.stage === 'qcFailed' ? 2 : order.indexOf(j.stage)
  const inspected = !!j.result || at >= 4
  const placed = j.result?.where === 'workshop' ? at >= 4 || (at === 1 && !!j.result) : !!j.result || at >= 4
  return [
    { label: j.source === 'preventive' ? 'Service due' : 'Reported', done: true },
    { label: 'Assigned', done: at >= 0 },
    { label: 'Inspected', done: inspected },
    { label: j.result?.where === 'workshop' ? 'At workshop' : j.result?.where === 'onsite' ? 'On site' : 'Site or workshop', done: inspected && placed },
    { label: 'Repaired', done: at >= 6 },
    { label: 'Tested', done: at >= 7 },
    { label: 'Approved', done: at >= 7 },
  ]
}
