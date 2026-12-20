// Role permissions: who can view, create, edit, delete, approve and export in each area.
// Only the administrator's changes are stored; everything else follows the defaults below, so nothing changes until someone edits.
import { createStore, useStore } from './store'
import type { Role, ScreenKey } from './context'

export const PERM_ROLES: Role[] = ['gm', 'rm', 're', 'wm', 'ps', 'fm', 'admin', 'aud']
export const ACTIONS = [
  { id: 'view', label: 'View' }, { id: 'create', label: 'Create' }, { id: 'edit', label: 'Edit' },
  { id: 'delete', label: 'Delete' }, { id: 'approve', label: 'Approve' }, { id: 'export', label: 'Export' },
] as const
export type Action = (typeof ACTIONS)[number]['id']

export const MODULES = [
  { id: 'fleet', label: 'Fleet & vehicles', sub: 'Fleet, Vehicle 360, companies & branches' },
  { id: 'rental', label: 'Rental & customers', sub: 'Quotes, contracts, dispatch, returns, meter readings, customers' },
  { id: 'workshop', label: 'Workshop', sub: 'Job board, job cards, maintenance, mechanics' },
  { id: 'purchase', label: 'Purchase & store', sub: 'Requisitions, orders, goods received, stock, scrap' },
  { id: 'finance', label: 'Finance', sub: 'Invoices, receivables, payables, cash, ledger, budgets, profitability' },
  { id: 'approvals', label: 'Approvals', sub: 'The approvals inbox' },
  { id: 'users', label: 'Users & roles', sub: 'Users, roles and these permissions' },
  { id: 'policy', label: 'Policy & approval rules', sub: 'Policy settings and who approves what' },
  { id: 'master', label: 'Master data & rates', sub: 'Rate cards, charge types, lists' },
  { id: 'audit', label: 'Audit & migration', sub: 'Audit trail and data migration status' },
] as const
export type ModuleId = (typeof MODULES)[number]['id']

/** Which area a screen belongs to. Screens not listed (dashboards, field apps) are not controlled here. */
export function moduleOf(key: ScreenKey): ModuleId | null {
  if (['G03', 'V01', 'G02'].includes(key)) return 'fleet'
  if (key === 'G04') return 'approvals'
  if (key === 'AD02') return 'users'
  if (key === 'AD03' || key === 'AD05') return 'policy'
  if (key === 'AD04') return 'master'
  if (key === 'AD06' || key === 'AD07') return 'audit'
  if (key.startsWith('R') || key === 'CU01') return 'rental'
  if (key.startsWith('W') && key !== 'W09') return 'workshop'
  if (key.startsWith('P') || key.startsWith('ST') || key === 'S02') return 'purchase'
  if ((key.startsWith('F') && key !== 'FP01') || key === 'G07') return 'finance'
  return null
}

const SCREENS: Record<ModuleId, ScreenKey[]> = {
  fleet: ['G03', 'V01', 'G02'], rental: ['R01', 'R03', 'R14', 'R20'], workshop: ['W01', 'W03'], purchase: ['P01', 'ST01'],
  finance: ['F01', 'F03'], approvals: ['G04'], users: ['AD02'], policy: ['AD03', 'AD05'], master: ['AD04'], audit: ['AD06', 'AD07'],
}

// Defaults for the other five actions (view is worked out from who can open the screen today). One letter each: C E D A X.
const D: Record<ModuleId, Partial<Record<Role, string>>> = {
  fleet: { gm: 'CEAX', rm: 'X', wm: 'E', fm: 'X', admin: 'CEDX' },
  rental: { gm: 'AX', rm: 'CEDAX', re: 'CED', fm: 'X' },
  workshop: { gm: 'AX', wm: 'CEDAX', ps: '', fm: '' },
  purchase: { gm: 'AX', rm: 'CED', re: 'CED', wm: 'CED', ps: 'CEDAX', fm: 'X' },
  finance: { gm: 'AX', fm: 'CEDAX' },
  approvals: { gm: 'A', rm: 'A', wm: 'A', ps: 'A', fm: 'A' },
  users: { admin: 'CEDX' },
  policy: { gm: 'A', admin: 'E' },
  master: { admin: 'CEDX' },
  audit: { admin: 'X', aud: 'X' },
}
const LETTER: Record<string, Action> = { C: 'create', E: 'edit', D: 'delete', A: 'approve', X: 'export' }

let baseCan: (role: Role, key: ScreenKey) => boolean = () => true
/** context.tsx hands in the original screen rule so the view default matches what the app did before. */
export const setBaseCan = (f: typeof baseCan) => { baseCan = f }

export const permStore = createStore<Record<string, boolean>>({}, 'permissions')
export const usePerms = () => useStore(permStore)
const k = (r: Role, m: ModuleId, a: Action) => `${r}:${m}:${a}`

export function defaultCan(role: Role, m: ModuleId, a: Action): boolean {
  if (a === 'view') return SCREENS[m].some(s => baseCan(role, s))
  return (D[m][role] ?? '').split('').some(c => LETTER[c] === a)
}
/** Cells that stay on so the administrator can never lock themselves out. */
export const isLocked = (role: Role, m: ModuleId, a: Action) => role === 'admin' && (m === 'users' || m === 'policy') && (a === 'view' || a === 'edit')
export function can(role: Role, m: ModuleId, a: Action, st: Record<string, boolean> = permStore.get()): boolean {
  if (isLocked(role, m, a)) return true
  const o = st[k(role, m, a)]
  const v = o === undefined ? defaultCan(role, m, a) : o
  // Nothing can be done in an area the role cannot even view.
  if (a !== 'view' && !(st[k(role, m, 'view')] ?? defaultCan(role, m, 'view'))) return false
  return v
}
export const isChanged = (role: Role, m: ModuleId, a: Action, st = permStore.get()) => k(role, m, a) in st && st[k(role, m, a)] !== defaultCan(role, m, a)
export function setCan(role: Role, m: ModuleId, a: Action, on: boolean) {
  if (isLocked(role, m, a)) return
  permStore.set(s => {
    const n = { ...s }
    if (on === defaultCan(role, m, a)) delete n[k(role, m, a)]
    else n[k(role, m, a)] = on
    return n
  })
}
export const resetRole = (role: Role) => permStore.set(s => Object.fromEntries(Object.entries(s).filter(([x]) => !x.startsWith(role + ':'))))
export const changedCount = (role: Role, st = permStore.get()) => Object.keys(st).filter(x => x.startsWith(role + ':') && st[x] !== defaultCan(role, x.split(':')[1] as ModuleId, x.split(':')[2] as Action)).length

/** The screen-opening rule: the original rule, then the view permission set here. */
export function viewAllowed(role: Role, key: ScreenKey): boolean {
  const m = moduleOf(key)
  return !m || can(role, m, 'view')
}
