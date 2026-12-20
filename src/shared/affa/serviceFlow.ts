// Service reminders and their approval. The reminder goes to the Workshop Manager, Rental Manager and Rental Executive.
// A Rental Manager or Rental Executive approves taking the machine in; only then does the Workshop Manager open the job card and pick the mechanic.
// A repair that needs a replacement machine on the hire goes to the Rental Manager and Executive only.
import { createStore, useStore, nextNo } from './store'
import { vehicleStore } from './registry'
import { settingsStore } from './settings'
import { serviceInfo } from './servicePlan'
import { boardStore, releasedStore, addJob, type BoardJob } from './jobBoard'
import { mjobStore, type MJob } from './mechanicJob'

export type SvcStatus = 'waiting' | 'approved' | 'rejected' | 'job' | 'done'
export type SvcReq = {
  id: string; kind: 'preventive' | 'replacement'; asset: string; name: string; svc: string; due: string; overdue: boolean
  onRent: boolean; where: string; status: SvcStatus
  /** The job card the request ended in (preventive), or the repair that needs a replacement. */
  jobId?: string
  decidedBy?: string; decidedRole?: 'rm' | 're'; note?: string; at: string
}
export const svcStore = createStore<SvcReq[]>([], 'svcReqs')
export const useSvcReqs = () => useStore(svcStore)

const OPEN: SvcStatus[] = ['waiting', 'approved', 'job']
const hasOpenJob = (asset: string) =>
  boardStore.get().some(j => j.asset === asset && j.col !== 'ready' && !releasedStore.get().includes(j.id)) ||
  mjobStore.get().some(j => j.asset === asset && !['closed', 'declined'].includes(j.stage))

/** Reminders are automatic: every machine that is near its service (Policy settings) and has no job card or request yet gets one. */
export function syncReminders() {
  const s = settingsStore.get()
  if (!s.ownWorkshop) return
  // A request whose job card has closed is finished.
  const jobDone = (id?: string) => !!id && (mjobStore.get().find(j => j.id === id)?.stage === 'closed' || releasedStore.get().includes(id))
  svcStore.set(list => list.map(r => (r.status === 'job' && r.kind === 'preventive' && jobDone(r.jobId) ? { ...r, status: 'done' } : r)))
  const made: SvcReq[] = []
  for (const v of vehicleStore.get()) {
    if (v.status === 'pending') continue
    const info = serviceInfo(v, s)
    if (info.state !== 'near' && info.state !== 'overdue') continue
    if (svcStore.get().some(r => r.kind === 'preventive' && r.asset === v.id)) continue
    if (hasOpenJob(v.id)) continue
    made.push({
      id: nextNo('SVC', 31), kind: 'preventive', asset: v.id, name: v.name, svc: `${v.interval} ${v.unit} service`, due: info.text.replace(/^Next service in /, 'Due in '), overdue: info.state === 'overdue',
      onRent: v.status === 'onrent', where: v.where, status: 'waiting', at: 'Today 06:00',
    })
  }
  if (made.length) svcStore.set(x => [...made, ...x])
}

/** Ask for a service by hand: from the maintenance plan, or when a hire needs a machine that is near its service. */
export function requestService(asset: string, why = 'Service booked from the plan'): SvcReq | undefined {
  const v = vehicleStore.get().find(x => x.id === asset)
  if (!v) return undefined
  const open = svcStore.get().find(r => r.kind === 'preventive' && r.asset === asset && OPEN.includes(r.status))
  if (open) return open
  const info = serviceInfo(v)
  const req: SvcReq = {
    id: nextNo('SVC', 31), kind: 'preventive', asset, name: v.name, svc: `${v.interval} ${v.unit} service`, due: info.text.replace(/^Next service in /, 'Due in ') || why, overdue: info.state === 'overdue',
    onRent: v.status === 'onrent', where: v.where, status: 'waiting', at: 'Today', note: why,
  }
  svcStore.set(x => [req, ...x.filter(r => !(r.kind === 'preventive' && r.asset === asset))])
  return req
}

/** A Rental Manager or Rental Executive decides. Either one is enough. */
export function decideService(id: string, approve: boolean, role: 'rm' | 're', who: string, note = '') {
  svcStore.set(list => list.map(r => (r.id === id && r.status === 'waiting' ? { ...r, status: approve ? 'approved' : 'rejected', decidedBy: who, decidedRole: role, note: note || r.note } : r)))
}
/** A replacement request is finished when Rental has arranged another machine for the customer. */
export const arrangeReplacement = (id: string, role: 'rm' | 're', who: string, note: string) =>
  svcStore.set(list => list.map(r => (r.id === id ? { ...r, status: 'done', decidedBy: who, decidedRole: role, note } : r)))

/** The Workshop Manager opens the job card from an approved request. It lands in Reported, ready to give to a mechanic. */
export function createJobCard(id: string, o: { prio?: 'P1' | 'P2' | 'P3'; who?: string; site?: boolean; note?: string } = {}): BoardJob | undefined {
  const r = svcStore.get().find(x => x.id === id)
  if (!r || r.status !== 'approved') return undefined
  const job = addJob({ asset: r.asset, name: r.svc, who: o.who || undefined, prio: o.prio ?? (r.overdue ? 'P2' : 'P3'), site: o.site ?? r.onRent, from: 'Service plan', note: `${r.svc}, ${r.due.toLowerCase()}. Approved by ${r.decidedBy}${o.note ? `. ${o.note}` : ''}` })
  svcStore.set(list => list.map(x => (x.id === id ? { ...x, status: 'job', jobId: job.id } : x)))
  return job
}

/** The mechanic's inspection says the machine on rent has to be replaced: Rental is asked, Workshop only follows. */
export function raiseReplacement(j: MJob) {
  const v = vehicleStore.get().find(x => x.id === j.asset)
  if (!v || svcStore.get().some(r => r.kind === 'replacement' && r.jobId === j.id && r.status === 'waiting')) return
  svcStore.set(x => [{ id: nextNo('SVC', 31), kind: 'replacement', asset: j.asset, name: v.name, svc: j.work, due: 'Needs a replacement machine', overdue: false, onRent: v.status === 'onrent', where: v.where, status: 'waiting', jobId: j.id, at: 'Today' }, ...x])
}
