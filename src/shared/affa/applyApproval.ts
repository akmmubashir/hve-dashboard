// What an approved request changes on the record that asked for it. `link` names the record: kind:id:value.
import type { Req } from './approvals'
import { customerStore, vehicleStore } from './registry'
import { partsStore } from './parts'

export function applyApproval(r: Req) {
  if (r.id === 'RQ-FM-0054') { customerStore.set(x => x.map(c => (c.id === 'C-1045' ? { ...c, credit: 'watch' as const } : c))); return }
  const [kind, id, value] = (r.link ?? '').split(':')
  if (kind === 'limit') customerStore.set(x => x.map(c => (c.id === id ? { ...c, limit: Number(value), limitAsked: undefined } : c)))
  if (kind === 'issue') partsStore.set(x => x.map(p => (p.no === id ? { ...p, qty: Math.max(0, p.qty - Number(value)) } : p)))
  if (kind === 'sell') vehicleStore.set(x => x.map(v => (v.id === id ? { ...v, status: 'pending', where: 'For sale · approved by the GM' } : v)))
  if (kind === 'count') {
    const diff = JSON.parse(decodeURIComponent(value)) as Record<string, number>
    partsStore.set(x => x.map(p => (p.no in diff ? { ...p, qty: diff[p.no] } : p)))
  }
}
