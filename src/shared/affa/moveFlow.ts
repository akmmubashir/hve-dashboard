// Moving a machine to the workshop: assign an available operator, the operator accepts (or cannot),
// the move is under way, and the operator confirms it arrived. The truck and driver are outside the system.
import { opAlertStore, sendMoveAlert, setAlertState, operatorOn, openMove, stateOf } from './opAlertStore'
import { updateJob, mjobStore, type MJob } from './mechanicJob'
import { logAct } from './activity'
import { OPERATORS } from './rentalData'

const MECH = 'Anil'

export type MoverOption = { name: string; note: string; usual?: boolean }
/** Operators who can take a machine in: the one already on it, then those free or on standby. People on leave, on another machine, or already carrying a move are left out. */
export function availableOperators(asset: string): MoverOption[] {
  const busy = new Set(opAlertStore.get().filter(openMove).map(a => a.operator))
  const usual = operatorOn(asset)
  const out: MoverOption[] = []
  if (usual && !busy.has(usual.name)) out.push({ name: usual.name, note: `Operator on ${asset}`, usual: true })
  for (const o of OPERATORS) {
    if (o.name === usual?.name || busy.has(o.name)) continue
    if (o.status === 'available') out.push({ name: o.name, note: `Available · ${o.site}` })
    else if (o.status === 'standby') out.push({ name: o.name, note: `On standby · ${o.site}` })
  }
  return out
}

export function offerMove(j: MJob, operator: string, by: string) {
  updateJob(j.id, x => ({ ...x, transport: 'offered', mover: operator, moveNote: undefined }))
  sendMoveAlert({ asset: j.asset, operator, site: j.site.startsWith('Moving') ? 'From site' : j.site, ref: j.id, by })
  logAct({ kind: 'move', asset: j.asset, ref: j.id, text: `${by} asked ${operator} to take ${j.asset} to the workshop.`, people: [operator, by, MECH], actor: by, tone: 'blue' })
}

/** The operator accepts or says why they cannot. A refusal puts the move back to be assigned again. */
export function respondMove(alertId: string, accept: boolean, reason = ''): string {
  const a = opAlertStore.get().find(x => x.id === alertId)
  if (!a) return ''
  if (accept) {
    updateJob(a.ref, x => ({ ...x, transport: 'transit', mover: a.operator, moveNote: undefined }))
    setAlertState(a.id, 'accepted')
    logAct({ kind: 'move', asset: a.asset, ref: a.ref, text: `${a.operator} accepted the move of ${a.asset} to the workshop.`, people: [a.operator, a.by, MECH], actor: a.operator, tone: 'green' })
    return `Accepted. Take ${a.asset} to the workshop and confirm when you arrive.`
  }
  const why = reason.trim() || 'not available'
  updateJob(a.ref, x => ({ ...x, transport: 'requested', mover: undefined, moveNote: `${a.operator} can’t take it: ${why}` }))
  setAlertState(a.id, 'declined', why)
  logAct({ kind: 'move', asset: a.asset, ref: a.ref, text: `${a.operator} could not take ${a.asset} to the workshop: ${why}.`, people: [a.operator, a.by, MECH], actor: a.operator, tone: 'red' })
  return `${a.by} is told. They will ask someone else.`
}

/** The machine is at the workshop (confirmed by the operator, the Workshop Manager or the mechanic). Closes the operator's alert. */
export function arrivedAtWorkshop(jobId: string, by: string): void {
  const j = mjobStore.get().find(x => x.id === jobId)
  if (!j) return
  updateJob(jobId, x => ({ ...x, transport: 'arrived', stage: 'accepted', site: 'Sohar workshop · Bay 2' }))
  const open = opAlertStore.get().filter(a => a.ref === jobId && openMove(a))
  open.forEach(a => setAlertState(a.id, 'done'))
  const mover = j.mover ?? open[0]?.operator
  logAct({ kind: 'move', asset: j.asset, ref: jobId, text: `${j.asset} arrived at the workshop${mover ? ` with ${mover}` : ''}. Confirmed by ${by}.`, people: [...(mover ? [mover] : []), MECH, by], actor: by, tone: 'green' })
}

/** The assigner takes the move back from an operator who has not accepted yet, to choose someone else. */
export function withdrawMove(j: MJob, by: string) {
  opAlertStore.get().filter(a => a.ref === j.id && stateOf(a) === 'new' && a.kind === 'move').forEach(a => setAlertState(a.id, 'declined', 'Withdrawn'))
  updateJob(j.id, x => ({ ...x, transport: 'requested', mover: undefined, moveNote: undefined }))
  logAct({ kind: 'move', asset: j.asset, ref: j.id, text: `${by} took the move of ${j.asset} back from ${j.mover}.`, people: [...(j.mover ? [j.mover] : []), by], actor: by, tone: 'grey' })
}
