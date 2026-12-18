// Company / branch context. Books are per legal entity; branches sit under a company.
// The scope a user works in never changes their approval limits — those belong to the user.

export const HE = 'AFFA Heavy Equipment LLC'
export const LC = 'AFFA Logistics & Cranes LLC'

export const COMPANY_TREE: { company: string; short: string; branches: string[] }[] = [
  { company: HE, short: 'Heavy Equipment', branches: ['Muscat', 'Sohar', 'Duqm'] },
  { company: LC, short: 'Logistics & Cranes', branches: ['Salalah'] },
]

/** company null = all companies (consolidated); branch null = every branch of that company. */
export type Scope = { company: string | null; branch: string | null }

type Access = { all: boolean; mustPickCompany: boolean; allowed: { company: string; branches: string[] }[]; home: Scope }

const EVERYTHING = COMPANY_TREE.map(c => ({ company: c.company, branches: c.branches }))

/** What each role may switch between. Unknown roles (field staff) get their home branch only. */
export const ROLE_ACCESS: Record<string, Access> = {
  gm: { all: true, mustPickCompany: false, allowed: EVERYTHING, home: { company: null, branch: null } },
  admin: { all: true, mustPickCompany: false, allowed: EVERYTHING, home: { company: null, branch: null } },
  fm: { all: false, mustPickCompany: true, allowed: EVERYTHING, home: { company: HE, branch: null } },
  aud: { all: false, mustPickCompany: true, allowed: EVERYTHING, home: { company: HE, branch: null } },
  rm: { all: false, mustPickCompany: false, allowed: [{ company: HE, branches: ['Muscat', 'Sohar', 'Duqm'] }], home: { company: HE, branch: 'Sohar' } },
  re: { all: false, mustPickCompany: false, allowed: [{ company: HE, branches: ['Sohar'] }], home: { company: HE, branch: 'Sohar' } },
  wm: { all: false, mustPickCompany: false, allowed: [{ company: HE, branches: ['Sohar', 'Duqm'] }], home: { company: HE, branch: 'Sohar' } },
  ps: { all: false, mustPickCompany: false, allowed: [{ company: HE, branches: ['Sohar', 'Muscat'] }], home: { company: HE, branch: 'Sohar' } },
}

const FIELD: Access = { all: false, mustPickCompany: false, allowed: [{ company: HE, branches: ['Sohar'] }], home: { company: HE, branch: 'Sohar' } }

export function accessFor(role: string | null | undefined): Access {
  return (role && ROLE_ACCESS[role]) || FIELD
}

export function homeScope(role: string | null | undefined): Scope {
  return { ...accessFor(role).home }
}

export function canUse(role: string | null | undefined, s: Scope): boolean {
  const a = accessFor(role)
  if (s.company === null) return a.all
  const c = a.allowed.find(x => x.company === s.company)
  if (!c) return false
  if (s.branch === null) return a.all || a.mustPickCompany || c.branches.length === (COMPANY_TREE.find(t => t.company === s.company)?.branches.length ?? 0)
  return c.branches.includes(s.branch)
}

export function scopeLabel(s: Scope): string {
  if (s.company === null) return 'All companies (consolidated)'
  return s.branch ? `${s.company} · ${s.branch}` : `${s.company} · All branches`
}

/** Share of the Heavy Equipment company total a scope represents — used to rescale sample figures. */
const SHARE: Record<string, number> = { Muscat: 0.34, Sohar: 0.44, Duqm: 0.22, Salalah: 0.28 }
export function scopeFactor(s: Scope): number {
  if (s.company === null) return 1.28
  if (s.company === LC) return 0.28
  return s.branch ? SHARE[s.branch] ?? 1 : 1
}

const KEY = 'affa.scope.'
export function loadScope(role: string): Scope | null {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(KEY + role) : null
    if (!raw) return null
    const s = JSON.parse(raw) as Scope
    return canUse(role, s) ? s : null
  } catch { return null }
}
export function saveScope(role: string, s: Scope) {
  try { window.localStorage.setItem(KEY + role, JSON.stringify(s)) } catch { /* private mode */ }
}
