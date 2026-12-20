// A removed part marked "Repairable" cannot be machined in our own workshop (no lathe), so the store sends it to an outside machine shop.
// Registered by the mechanic → sent for outside repair (GM approves above the order limit) → received back → joins the part flow:
// the store dispatches it, an operator collects it, the mechanic receives it and fits it.
import { createStore, useStore, nextNo } from './store'
import { raise, useApprovals } from './approvals'
import { updateJob, mjobStore, type MJob, type Removed } from './mechanicJob'
import { settingsStore } from './settings'
import { asker, type Role } from './context'
import { logAct } from './activity'
import { logAudit } from './auditLog'
import { omr } from './data'

export type Repair = { id: string; no: string; job: string; asset: string; part: string; sup: string; cost: number; due: string; note: string; status: 'out' | 'approval' | 'back'; req?: string }
export const repairStore = createStore<Record<string, Repair>>({}, 'outsideRepairs')

/** The repairs as they stand now. One waiting for the GM becomes "out" when approved, and disappears (back to "to send") when rejected. */
export function useRepairs(): Record<string, Repair> {
  const reqs = useApprovals()
  const all = useStore(repairStore)
  const out: Record<string, Repair> = {}
  for (const [k, r] of Object.entries(all)) {
    if (r.status !== 'approval') { out[k] = r; continue }
    const st = reqs.find(x => x.id === r.req)?.status
    if (st === 'approved') out[k] = { ...r, status: 'out' }
    else if (st === 'rejected') continue
    else out[k] = r
  }
  return out
}

/** Repairable parts that mechanics have registered, with the job they came off. */
export const repairableParts = (jobs: MJob[]) => jobs.flatMap(j => j.removed.filter(r => r.cond === 'Repairable').map(r => ({ ...r, job: j.id, asset: j.asset })))

export function sendForRepair(p: Removed & { job: string; asset: string }, sup: string, cost: number, due: string, note: string, role: Role | null): string {
  const no = nextNo('RPR', 1)
  const lim = settingsStore.get().poLimit, over = cost > lim
  const r = over ? raise({ ...asker(role), type: 'Outside repair', title: `${no}: repair ${p.part} at ${sup}`, approver: 'gm', amount: cost, amountLabel: omr(cost), route: `Outside repairs above ${omr(lim)} need the GM.`, reason: note || `Repairable part from ${p.job} (${p.asset}). No lathe in our workshop.`, evidence: p.job, to: 'P10', focus: p.id, link: `repair:${no}`, approved: `Approved. ${no} goes to ${sup} for ${omr(cost)}.`, rejected: `Rejected. ${p.part} is not repaired; buy a new part instead.` }) : undefined
  repairStore.set(x => ({ ...x, [p.id]: { id: p.id, no, job: p.job, asset: p.asset, part: p.part, sup, cost, due, note, status: over ? 'approval' : 'out', req: r?.id } }))
  logAct({ kind: 'job', tone: 'blue', asset: p.asset, ref: p.job, text: `${p.part} from ${p.asset} goes to ${sup} for outside repair (${no}), back ${due}.`, people: ['Anil', 'Rajesh Kumar', 'Maryam Al Zadjali'], actor: 'Maryam Al Zadjali' })
  logAudit({ who: 'maryam', name: 'Maryam Al Zadjali', kind: 'change', action: 'Sent part for outside repair', rec: no, diff: `${sup} · ${omr(cost)}` })
  return r ? `${no} costs ${omr(cost)}, above the ${omr(lim)} limit. ${r.id} went to Nasser Al Said; the part goes out once he approves.` : `${no} sent to ${sup} for ${omr(cost)}. Receive it back when it is ready.`
}

/** The repaired part is back. It becomes a part for the job, so the store dispatches it and an operator brings it to the mechanic. */
export function receiveRepaired(id: string): string {
  const r = repairStore.get()[id]; if (!r) return ''
  const j = mjobStore.get().find(x => x.id === r.job); if (!j) return ''
  repairStore.set(x => ({ ...x, [id]: { ...r, status: 'back' } }))
  updateJob(j.id, x => ({ ...x, parts: [...x.parts, { id: nextNo('RQ', 143), part: `${r.part} (repaired)`, partNo: `RPR-${r.no.slice(4)}`, model: j.model.split(' · ')[0], serial: r.no, qty: 1, need: 'today', status: 'toStore' }] }))
  logAct({ kind: 'job', tone: 'green', asset: r.asset, ref: r.job, text: `${r.part} is back from ${r.sup}, repaired. The store dispatches it to Anil.`, people: ['Anil', 'Rajesh Kumar', 'Maryam Al Zadjali'], actor: 'Maryam Al Zadjali' })
  return `${r.part} received back from ${r.sup}. It is now in the request list: dispatch it so an operator brings it to the mechanic.`
}
