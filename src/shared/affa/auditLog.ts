// Things people do in this session, added on top of the sample audit trail (AD06). Entries are never edited or removed.
import { createStore, useStore } from './store'

export type AuditRow = { when: string; who: string; name: string; kind: 'approval' | 'change' | 'access' | 'flag'; action: string; rec: string; diff: string }
export const auditStore = createStore<AuditRow[]>([], 'audit')
export const useAudit = () => useStore(auditStore)
export function logAudit(r: Omit<AuditRow, 'when'>) {
  const t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  auditStore.set(x => [{ when: `20 Jan ${t}`, ...r }, ...x].slice(0, 200))
}
