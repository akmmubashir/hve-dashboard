// Spare parts for a repair, from the mechanic's request to the mechanic holding the part.
//   In stock:     request → store dispatches it → an assigned operator collects it → the mechanic receives it.
//   Not in stock: purchase request → Purchase / Store Manager approves → purchase order → the store receives it → then the same dispatch as above.
import { updateJob, mjobStore, type MJob, type PartReq } from './mechanicJob'
import { partsStore } from './parts'
import { poStore, receiveGoods } from './purchase'
import { opAlertStore, sendPartAlert, setAlertState } from './opAlertStore'
import { nextNo } from './store'
import { logAct } from './activity'
import { logAudit } from './auditLog'
import { omr } from './data'

export type PartStage = 'toStore' | 'dispatched' | 'collected' | 'issued' | 'purReq' | 'purApproved' | 'po'
export const stageOf = (p: PartReq): PartStage => (p.status === 'ordered' ? 'po' : p.status === 'withWm' ? 'purReq' : p.status)

/** The wording is the same on the phone and in the ERP. */
export const PART_LABEL: Record<PartStage, string> = {
  purReq: 'Purchase request · with the store manager', purApproved: 'Purchase approved · order next', po: 'On order',
  toStore: 'With the store', dispatched: 'Store dispatched · operator collecting', collected: 'Collected · on its way to you', issued: 'Received',
}
export const PART_TONE: Record<PartStage, 'green' | 'amber' | 'blue'> = { purReq: 'amber', purApproved: 'amber', po: 'amber', toStore: 'blue', dispatched: 'blue', collected: 'blue', issued: 'green' }
/** Stages that are still waiting on a purchase, and stages that wait on the store or the operator. */
export const inPurchase = (p: PartReq) => ['purReq', 'purApproved', 'po'].includes(stageOf(p))
export const unfinished = (p: PartReq) => stageOf(p) !== 'issued'

const setPart = (jobId: string, id: string, patch: Partial<PartReq>) => updateJob(jobId, j => ({ ...j, parts: j.parts.map(p => (p.id === id ? { ...p, ...patch } : p)) }))
const find = (jobId: string, id: string) => { const j = mjobStore.get().find(x => x.id === jobId); return { j, p: j?.parts.find(x => x.id === id) } }

/** What the store holds that nobody has claimed. */
export const freeStock = (no: string) => { const p = partsStore.get().find(x => x.no === no); return p ? Math.max(0, p.qty - p.res) : 0 }

/** A mechanic's request. If the store has enough it goes to the store; if not it is a purchase request. */
export function newPartRequest(job: MJob, partNo: string, qty: number, serial: string, need: 'today' | 'later' = 'today'): PartReq {
  const p = partsStore.get().find(x => x.no === partNo)
  return { id: nextNo('RQ', 143), part: p?.name ?? partNo, partNo, model: job.model.split(' · ')[0], serial: serial.trim() || '—', qty, need, status: freeStock(partNo) >= qty ? 'toStore' : 'purReq' }
}
export const requestMessage = (p: PartReq) => (p.status === 'toStore' ? `${p.id} sent to the store. It has the part.` : `${p.id} is a purchase request: the store does not have enough. The Purchase / Store Manager approves it, then orders.`)

export function approvePurchase(jobId: string, id: string, by = 'Maryam Al Zadjali') {
  const { j, p } = find(jobId, id); if (!j || !p) return ''
  setPart(jobId, id, { status: 'purApproved' })
  logAct({ kind: 'job', tone: 'blue', asset: j.asset, ref: j.id, text: `${by} approved the purchase of ${p.part} × ${p.qty} for ${j.asset}.`, people: [by, 'Anil'], actor: by })
  logAudit({ who: 'maryam', name: by, kind: 'approval', action: 'Approved part purchase', rec: p.id, diff: `${p.part} × ${p.qty} · ${j.id}` })
  return `${p.id} approved. Create the purchase order next.`
}

export function createPartPo(jobId: string, id: string, supplier: string, unit: number): string {
  const { j, p } = find(jobId, id); if (!j || !p) return ''
  const value = Math.round(unit * p.qty * 1000) / 1000
  const po = nextNo('PO', 220)
  poStore.set(x => [{ id: po, sup: supplier, what: p.part, job: j.id, value, eta: '2 days', s: 'sent', note: `${p.id} · ${j.id} · mechanic purchase request`, lines: [[`${p.part} ${p.partNo}`, p.qty, 0, value]] }, ...x])
  setPart(jobId, id, { status: 'po', po })
  logAct({ kind: 'job', tone: 'blue', asset: j.asset, ref: j.id, text: `${po} ordered from ${supplier}: ${p.part} × ${p.qty} for ${j.asset}.`, people: ['Maryam Al Zadjali', 'Anil'], actor: 'Maryam Al Zadjali' })
  logAudit({ who: 'maryam', name: 'Maryam Al Zadjali', kind: 'change', action: 'Created purchase order', rec: po, diff: `${supplier} · ${omr(value)}` })
  return `${po} sent to ${supplier} for ${omr(value)}. Count it in when it arrives.`
}

/** The store counts the part in. It is then kept for the job and waits to be dispatched. */
export function storeReceive(jobId: string, id: string): string {
  const { j, p } = find(jobId, id); if (!j || !p) return ''
  const po = poStore.get().find(x => x.id === p.po)
  const msg = po && po.lines.length === 1 ? receiveGoods(po, [p.qty]) : ''
  setPart(jobId, id, { status: 'toStore' })
  logAct({ kind: 'job', tone: 'green', asset: j.asset, ref: j.id, text: `The store received ${p.part} × ${p.qty} for ${j.asset}.`, people: ['Maryam Al Zadjali', 'Anil'], actor: 'Maryam Al Zadjali' })
  return msg || `${p.part} received in the store.`
}

/** The store sends the part and names the operator who collects it for the mechanic. */
export function dispatchPart(jobId: string, id: string, operator: string, by = 'Maryam Al Zadjali'): string {
  const { j, p } = find(jobId, id); if (!j || !p) return ''
  partsStore.set(x => x.map(y => (y.no === p.partNo ? { ...y, qty: Math.max(0, y.qty - p.qty), res: Math.max(0, y.res - p.qty) } : y)))
  setPart(jobId, id, { status: 'dispatched', collector: operator })
  sendPartAlert({ asset: j.asset, operator, ref: j.id, part: p.id, partName: p.part, qty: p.qty, by })
  logAct({ kind: 'job', tone: 'blue', asset: j.asset, ref: j.id, text: `${by} dispatched ${p.part} × ${p.qty}. ${operator} collects it for Anil.`, people: [by, operator, 'Anil'], actor: by })
  return `${p.part} dispatched. ${operator} is alerted to collect it and bring it to Anil.`
}

/** The operator has the part from the store. */
export function collectPart(alertId: string): string {
  const a = opAlertStore.get().find(x => x.id === alertId); if (!a?.part) return ''
  setAlertState(alertId, 'done')
  setPart(a.ref, a.part, { status: 'collected' })
  logAct({ kind: 'job', tone: 'blue', asset: a.asset, ref: a.ref, text: `${a.operator} collected ${a.partName} from the store for Anil.`, people: [a.operator, 'Anil'], actor: a.operator })
  return `Thank you. Take ${a.partName} to the mechanic on ${a.asset}.`
}

/** The mechanic has the part in hand. */
export function receivePart(jobId: string, id: string): string {
  const { j, p } = find(jobId, id); if (!j || !p) return ''
  setPart(jobId, id, { status: 'issued' })
  logAct({ kind: 'job', tone: 'green', asset: j.asset, ref: j.id, text: `Anil received ${p.part} × ${p.qty} for ${j.asset}.`, people: ['Anil', p.collector ?? 'Store'], actor: 'Anil' })
  return `${p.part} received.`
}

/** Every part request that is not finished, with its job, for the store desk. */
export const allPartRequests = (jobs: MJob[]) => jobs.filter(j => j.stage !== 'declined').flatMap(j => j.parts.map(p => ({ ...p, job: j.id, asset: j.asset, stage: stageOf(p) })))
