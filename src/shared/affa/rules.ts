// Approval rules (AD03): who approves what, up to which amount. The limits live in settings, so every screen reads the same number.
import { createStore, useStore } from './store'
import { settingsStore, setSettings, versionStore, type Settings } from './settings'
import { omr } from './data'

export type RuleKey = 'discountLimit' | 'rateLimit' | 'emergencyLimit' | 'poLimit' | 'writeOffLimit' | 'hireInLimit' | 'gmLimit' | 'expenseLimit' | 'creditNoteLimit' | 'creditRaiseLimit' | 'stockAdjLimit' | 'penaltyWaiverLimit' | 'depositWaiverPct' | 'salvageLimit'
export type Rule = { name: string; route: [string, string]; key?: RuleKey; first: string; above: string; unit: 'omr' | 'pct'; fixed?: string; open: string[]; v: number }

/** `open` are the sample requests of that kind on the GM's desk. */
export const RULES: Rule[] = [
  { name: 'Invoice discount', key: 'discountLimit', route: ['Finance Manager', 'GM'], first: 'FM', above: 'GM', unit: 'omr', open: ['INV-2027-0298'], v: 3 },
  { name: 'Rate below minimum', key: 'rateLimit', route: ['Rental Manager', 'GM'], first: 'RM', above: 'GM', unit: 'pct', open: ['Q-0177'], v: 2 },
  { name: 'Emergency purchase', key: 'emergencyLimit', route: ['Workshop Manager', 'GM'], first: 'WM', above: 'GM', unit: 'omr', open: ['PO-0219'], v: 2 },
  { name: 'Purchase order', key: 'poLimit', route: ['Purchase / Store', 'GM'], first: 'Purchase', above: 'GM', unit: 'omr', open: [], v: 1 },
  { name: 'Scrap disposal', route: ['Store Manager', 'GM'], first: '', above: 'GM', unit: 'omr', fixed: 'Any amount needs GM', open: ['SCR-0031'], v: 1 },
  { name: 'Write-off', key: 'writeOffLimit', route: ['Finance Manager', 'GM'], first: 'FM', above: 'GM', unit: 'omr', open: ['WO-0044'], v: 2 },
  { name: 'Hire-in agreement', key: 'hireInLimit', route: ['Rental Manager', 'GM'], first: 'RM', above: 'GM', unit: 'omr', open: ['HI-0019'], v: 1 },
  { name: 'Credit note', key: 'creditNoteLimit', route: ['Finance Manager', 'GM'], first: 'FM', above: 'GM', unit: 'omr', open: [], v: 1 },
  { name: 'Customer credit limit increase', key: 'creditRaiseLimit', route: ['Finance Manager', 'GM'], first: 'FM', above: 'GM', unit: 'omr', open: [], v: 1 },
  { name: 'Expense claim', key: 'expenseLimit', route: ['Finance Manager', 'GM'], first: 'FM', above: 'GM', unit: 'omr', open: [], v: 1 },
  { name: 'Stock count adjustment', key: 'stockAdjLimit', route: ['Store Manager', 'GM'], first: 'Store', above: 'GM', unit: 'omr', open: [], v: 1 },
  { name: 'Cancellation penalty waiver', key: 'penaltyWaiverLimit', route: ['Rental Manager', 'GM'], first: 'RM', above: 'GM', unit: 'omr', open: [], v: 1 },
  { name: 'Deposit waiver', key: 'depositWaiverPct', route: ['Rental Manager', 'GM'], first: 'RM', above: 'GM', unit: 'pct', open: [], v: 1 },
  { name: 'Scrap sale below book value', key: 'salvageLimit', route: ['Purchase / Store', 'GM'], first: 'Purchase', above: 'GM', unit: 'omr', open: [], v: 1 },
  { name: 'Vehicle sale', route: ['Finance Manager', 'GM'], first: '', above: 'GM', unit: 'omr', fixed: 'Any amount needs GM', open: [], v: 1 },
  { name: 'Reopening a closed period', route: ['Finance Manager', 'GM'], first: '', above: 'GM', unit: 'omr', fixed: 'Always needs GM', open: [], v: 1 },
  { name: 'Capital purchase', key: 'gmLimit', route: ['GM', 'Board'], first: 'GM', above: 'Board', unit: 'omr', open: ['CAPEX-0012'], v: 1 },
]
export const showLimit = (r: Rule, v: number) => (r.unit === 'pct' ? `${v}%` : omr(v))
export const limitText = (r: Rule, st: Settings) => (r.key ? `${r.first} up to ${showLimit(r, st[r.key])} · ${r.above} above` : r.fixed!)

/** A limit approved today for a later date. */
export type Scheduled = { key: RuleKey; value: number; date: string }
export const ruleSchedule = createStore<Scheduled[]>([], 'ruleSchedule')
/** Version number and start date of rules changed here. */
export const ruleVersions = createStore<Record<string, { v: number; since: string }>>({}, 'ruleVersions')
export const useRuleVersions = () => useStore(ruleVersions)
export const TODAY = '20 Jan 2027'

/** The GM approved a new limit: use it now, or keep it for its start date. */
export function applyRule(key: RuleKey, value: number, date: string, reason: string) {
  const r = RULES.find(x => x.key === key)!
  const now = date === TODAY
  const old = settingsStore.get()[key]
  versionStore.set(x => [{ v: x[0].v + 1, date, what: `${r.name} limit ${showLimit(r, old)} → ${showLimit(r, value)}`, by: 'Huda Al Kindi · approved Nasser Al Said', reason }, ...x])
  if (now) { setSettings({ [key]: value }); ruleVersions.set(x => ({ ...x, [r.name]: { v: (x[r.name]?.v ?? r.v) + 1, since: date } })); ruleSchedule.set(x => x.filter(s => s.key !== key)) }
  else ruleSchedule.set(x => [{ key, value, date }, ...x.filter(s => s.key !== key)])
}

/** What a role may approve alone, as written on screen. */
export function roleLimit(role: string, st: Settings = settingsStore.get()): string {
  switch (role) {
    case 'gm': return omr(st.gmLimit)
    case 'rm': return `Rate −${st.rateLimit}%`
    case 'wm': return omr(st.emergencyLimit)
    case 'ps': return omr(st.poLimit)
    case 'fm': return omr(st.discountLimit)
    default: return '—'
  }
}

/** Who may be named in a route, and the short name used in limit text. */
export const ROUTE_ROLES: [string, string][] = [
  ['Rental Executive', 'RE'], ['Rental Manager', 'RM'], ['Workshop Manager', 'WM'], ['Purchase / Store', 'Purchase'],
  ['Store Manager', 'Store'], ['Finance Manager', 'FM'], ['GM', 'GM'], ['Board', 'Board'],
]
const abbr = (n: string) => ROUTE_ROLES.find(r => r[0] === n)?.[1] ?? n
/** Routes changed here (approved by the GM); a rule with no entry keeps the route it was written with. */
export const routeStore = createStore<Record<string, [string, string]>>({}, 'ruleRoutes')
export const useRoutes = () => useStore(routeStore)
export const withRoute = (r: Rule, o: Record<string, [string, string]>): Rule => {
  const x = o[r.name]
  return x ? { ...r, route: x, first: r.key ? abbr(x[0]) : r.first, above: abbr(x[1]) } : r
}
export function applyRoute(name: string, first: string, above: string, date: string, reason: string) {
  const r = RULES.find(x => x.name === name)!
  const old = routeStore.get()[name] ?? r.route
  versionStore.set(x => [{ v: x[0].v + 1, date, what: `${name} route ${old.join(' → ')} → ${first} → ${above}`, by: 'Huda Al Kindi · approved Nasser Al Said', reason }, ...x])
  routeStore.set(x => ({ ...x, [name]: [first, above] }))
  ruleVersions.set(x => ({ ...x, [name]: { v: (x[name]?.v ?? r.v) + 1, since: date } }))
}
