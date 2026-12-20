// Operator alerts: a machine going for service, or a machine to take to the workshop.
// A move waits for the operator to accept it; the operator then confirms arrival.
import { createStore, useStore, nextNo } from './store'
import { OPERATORS } from './rentalData'
import { logAct } from './activity'

export type AlertState = 'new' | 'accepted' | 'declined' | 'done'
export type OpAlert = { id: string; kind?: 'service' | 'move' | 'part'; /** For a part to collect: the request and its name. */ part?: string; partName?: string; asset: string; operator: string; site: string; msg: string; ref: string; by: string; at: string; state?: AlertState; /** Older saved alerts. */ seen?: boolean; reason?: string }
export const opAlertStore = createStore<OpAlert[]>([], 'opAlerts')
export const useOpAlerts = () => useStore(opAlertStore)
export const stateOf = (a: OpAlert): AlertState => a.state ?? (a.seen ? 'done' : 'new')

/** The operator working on a machine today, if there is one. */
export const operatorOn = (asset: string) => OPERATORS.find(o => o.machine === asset && o.status !== 'leave')

const now = () => { const d = new Date(); return `Today ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

export function sendOperatorAlert(a: { asset: string; operator: string; site: string; svc: string; ref: string; by: string; assigned: boolean }) {
  const msg = `The ${a.svc} is booked. ${a.assigned ? 'You are assigned to this machine until the service is done. ' : ''}Stop work at the end of this shift, keep the machine clear for the mechanic, and wait for the Workshop to say it is back. Do not start a new shift on it.`
  const rec: OpAlert = { id: nextNo('OPA', 1), kind: 'service', asset: a.asset, operator: a.operator, site: a.site, msg, ref: a.ref, by: a.by, at: now(), state: 'new' }
  opAlertStore.set(x => [rec, ...x])
  return rec
}
/** Ask an operator to take a machine to the workshop. The truck is arranged outside the system. */
export function sendMoveAlert(a: { asset: string; operator: string; site: string; ref: string; by: string }) {
  const msg = `Please take ${a.asset} to the workshop. The truck is arranged outside the system: go with the machine and hand it to the mechanic when it arrives. Accept the job, or say why you cannot.`
  const rec: OpAlert = { id: nextNo('OPA', 1), kind: 'move', asset: a.asset, operator: a.operator, site: a.site, msg, ref: a.ref, by: a.by, at: now(), state: 'new' }
  opAlertStore.set(x => [rec, ...x])
  return rec
}
/** Ask an operator to collect a part from the store and bring it to the mechanic. */
export function sendPartAlert(a: { asset: string; operator: string; ref: string; part: string; partName: string; qty: number; by: string }) {
  const msg = `Collect ${a.partName} × ${a.qty} from the store and bring it to the mechanic working on ${a.asset}. Confirm when you have it.`
  const rec: OpAlert = { id: nextNo('OPA', 1), kind: 'part', asset: a.asset, operator: a.operator, site: 'Sohar store', msg, ref: a.ref, part: a.part, partName: a.partName, by: a.by, at: now(), state: 'new' }
  opAlertStore.set(x => [rec, ...x])
  return rec
}
export const setAlertState = (id: string, state: AlertState, reason?: string) => opAlertStore.set(x => x.map(a => (a.id === id ? { ...a, state, reason: reason ?? a.reason } : a)))
/** The operator has read a service alert. */
export function ackOpAlert(id: string) {
  const a = opAlertStore.get().find(x => x.id === id)
  setAlertState(id, 'done')
  if (a) logAct({ kind: 'service', tone: 'blue', asset: a.asset, ref: a.ref, text: `Read the alert: ${a.asset} is going for service.`, people: [a.operator], actor: a.operator })
}
/** Alerts still needing this person: services to read, moves to accept, accepted moves to finish. */
export const pendingFor = (list: OpAlert[], name: string) => list.filter(a => a.operator === name && (stateOf(a) === 'new' || (a.kind === 'move' && stateOf(a) === 'accepted')))
export const openMove = (a: OpAlert) => a.kind === 'move' && (stateOf(a) === 'new' || stateOf(a) === 'accepted')
