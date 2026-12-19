// Makes the company / branch picker in the top bar change the data, not just a label.
// Lists are filtered by branch; headline figures are rescaled by the share the chosen scope represents.
import { useAffa } from './context'
import { homeScope, scopeFactor, scopeLabel, LC, type Scope } from './scope'

const CITY_BRANCH: Record<string, string> = {
  Sohar: 'Sohar', Shinas: 'Sohar', Saham: 'Sohar', Liwa: 'Sohar', Buraimi: 'Sohar', Khasab: 'Sohar',
  Muscat: 'Muscat', Seeb: 'Muscat', Barka: 'Muscat', Rustaq: 'Muscat', Nizwa: 'Muscat', Ibri: 'Muscat', Bahla: 'Muscat', 'Al Kamil': 'Muscat', Sur: 'Muscat', Fahud: 'Muscat', Rusayl: 'Muscat', Amerat: 'Muscat', Bidiyah: 'Muscat',
  Duqm: 'Duqm', Masirah: 'Duqm', Haima: 'Duqm',
  Salalah: 'Salalah', Mirbat: 'Salalah', Taqah: 'Salalah', Raysut: 'Salalah',
}

/** Which branch a city, site or yard text belongs to (the first place name found). */
export function branchOf(text: string | undefined | null, fallback = 'Sohar'): string {
  if (!text) return fallback
  for (const b of ['Sohar', 'Muscat', 'Duqm', 'Salalah']) if (text.includes(b)) return b
  for (const k of Object.keys(CITY_BRANCH)) if (text.includes(k)) return CITY_BRANCH[k]
  return fallback
}

export function branchInScope(s: Scope | undefined, branch: string): boolean {
  if (!s || s.company === null) return true
  if (s.company === LC) return branch === 'Salalah'
  if (branch === 'Salalah') return false
  return !s.branch || s.branch === branch
}

/** Scale the first number in a plain figure like "OMR 62,150.000", "112" or "OMR 9.6K". Other text is left alone. */
export function scaleText(v: string, f: number): string {
  if (f === 1) return v
  const m = /^(\D*?)(\d[\d,]*)(\.\d+)?([KkMm]?)(\s*)$/.exec(v.trim())
  if (!m || /%|:/.test(v)) return v
  const [, pre, int, dec = '', suf] = m
  const n = Number(int.replace(/,/g, '') + dec) * f
  const decimals = dec ? dec.length - 1 : 0
  const body = n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return `${pre}${decimals === 0 ? Math.round(n).toLocaleString('en-US') : body}${suf}`
}

/** How big the current scope is next to the one this role's screens were written for (1 = the same). */
export function useScopeRel() {
  const ctx = useAffa()
  const home = homeScope(ctx.role)
  const s = ctx.scope ?? home
  const rel = scopeFactor(s) / scopeFactor(home)
  // On the scope a screen was written for, show everything it was written with; lists narrow once you pick another one.
  const atHome = s.company === home.company && s.branch === home.branch
  return { rel, scope: s, label: scopeLabel(s), inBranch: (b: string) => atHome || branchInScope(ctx.scope, b) }
}
