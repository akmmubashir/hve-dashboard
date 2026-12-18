// Approval rules (AD03): who approves what, up to which amount. The limits live in settings, so every screen reads the same number.
import { createStore, useStore } from './store'
import { settingsStore, setSettings, versionStore, type Settings } from './settings'
import { omr } from './data'

export type RuleKey = 'discountLimit' | 'rateLimit' | 'emergencyLimit' | 'poLimit' | 'writeOffLimit' | 'hireInLimit' | 'gmLimit'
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
