// What an approved request changes on the record that asked for it. `link` names the record: kind:id:value.
import type { Req } from './approvals'
import { customerStore, vehicleStore } from './registry'
import { partsStore } from './parts'
import { applyRule, applyRoute, type RuleKey } from './rules'
import { periodStore, postJournal } from './books'
import { closeLoss } from './purchase'
import { dhExtStore } from './rentalStores'
import { postCredit } from './invoices'
import { budgetStore } from './financeStores'

export function applyApproval(r: Req) {
  if (r.id === 'RQ-FM-0054') { customerStore.set(x => x.map(c => (c.id === 'C-1045' ? { ...c, credit: 'watch' as const } : c))); return }
  const [kind, id, value, extra] = (r.link ?? '').split(':')
  if (kind === 'rule') applyRule(id as RuleKey, Number(value), extra, r.reason)
  if (kind === 'route') { const [f, a] = value.split('|'); applyRoute(decodeURIComponent(id), f, a, extra, r.reason) }
  if (kind === 'cn') postCredit(id)
  if (kind === 'trloss') { closeLoss(id); postJournal(`${id} stock lost in transfer`, 'Stock loss', [['6900 Other expenses', Number(value), '1300 Spare parts stock']]) }
  if (kind === 'dhext') dhExtStore.set({ days: Number(value) })
  if (kind === 'lock') periodStore.set({ locked: true })
  if (kind === 'unlock') periodStore.set({ locked: false })
  if (kind === 'budget') budgetStore.set(x => ({ ...x, [id]: (x[id] ?? 0) + Number(value), [extra]: (x[extra] ?? 0) - Number(value) }))
  if (kind === 'limit') customerStore.set(x => x.map(c => (c.id === id ? { ...c, limit: Number(value), limitAsked: undefined } : c)))
  if (kind === 'issue') partsStore.set(x => x.map(p => (p.no === id ? { ...p, qty: Math.max(0, p.qty - Number(value)) } : p)))
  if (kind === 'sell') vehicleStore.set(x => x.map(v => (v.id === id ? { ...v, status: 'pending', where: 'For sale · approved by the GM' } : v)))
  if (kind === 'count') {
    const diff = JSON.parse(decodeURIComponent(value)) as Record<string, number>
    partsStore.set(x => x.map(p => (p.no in diff ? { ...p, qty: diff[p.no] } : p)))
  }
}
