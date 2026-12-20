import React, { createContext, useContext } from 'react'
import { viewAllowed, setBaseCan } from './permissions'

export type ScreenKey =
  | 'CAL' | 'FP01' | 'NT01' | 'HS01' | 'G06' | 'R01' | 'R16' | 'R19' | 'R24' | 'W01' | 'W14' | 'P01' | 'F01' | 'F10' | 'V01' | 'AD05'
  // Workshop + purchase/store list workspaces
  | 'W05' | 'W08' | 'W10' | 'P02' | 'P04' | 'P06' | 'P08' | 'P10' | 'ST01' | 'ST05' | 'S02'
  // Rental list screens
  | 'R02' | 'R03' | 'R05' | 'R08' | 'R10' | 'R11' | 'R12' | 'R14' | 'R15' | 'R20' | 'R22'
  // GM / Admin list screens
  | 'G02' | 'G03' | 'G04' | 'G05' | 'AD02' | 'AD03' | 'AD04' | 'AD06' | 'AD07'
  // Finance list screens
  | 'F02' | 'F03' | 'F04' | 'F05' | 'F06' | 'F07' | 'F08' | 'F09' | 'F11' | 'F12' | 'F13'
  // Rental Executive home + standalone workshop job board
  | 'R04' | 'W03'
  // Formal rental: enquiry & quote builder, contract builder & allocation
  | 'R13' | 'R18'
  // Field roles: operator + mechanic homes
  | 'OP01' | 'OP02' | 'OP03' | 'MC01' | 'MC02' | 'MC03' | 'MC04'
  // 360 profiles, profitability, fleet health, suppliers, stock count, payroll, expense claims
  | 'CU01' | 'G07' | 'W09' | 'P09' | 'ST06' | 'F14' | 'F15' | 'F16'
  // Entry + account
  | 'LOGIN' | 'PROFILE'

export type Role = 'gm' | 'rm' | 're' | 'wm' | 'ps' | 'fm' | 'admin' | 'op' | 'mech' | 'aud'
export type Lang = 'en' | 'ar'

/** State the prototype flows carry from one screen to the next. */
export type Flags = {
  directHireConfirmed: boolean   // flow 1: DH-0391 created from R16
  timesheetApproved: boolean     // flow 2: TS-0084 approved in R01
  depositMandatory: boolean      // flow 7: AD05 deposit = Mandatory
  issueReported: boolean         // flow 3: JOB-0093 raised from M04
  partRequested: boolean         // flow 3: out-of-stock part → requisition in P01
  qcPassed: boolean              // flow 3: operator QC passed → EX-024 available
  amendmentSubmitted: boolean    // flow 4: INV-2027-0298 amendment sent to GM
  amendmentApproved: boolean     // flow 4: GM approved in G06
  returnStarted: boolean         // flow 5: R19 Return → R24
  formalStage: FormalStage       // flow 8: formal rental Q-0181 → CT-2027-0151
  formalDiscount: number         // flow 8: discount % on the quote (drives the approval route)
}

/** Where the formal rental (enquiry ENQ-0418 → quote Q-0181 → contract CT-2027-0151) has got to. */
export type FormalStage =
  | 'none' | 'lost' | 'draft' | 'withRm' | 'withGm' | 'rejected' | 'approved' | 'sent' | 'accepted' | 'contract' | 'allocated'

/** Order of the formal stages, for “has it reached X yet?” checks. */
export const FORMAL_ORDER: FormalStage[] = ['none', 'lost', 'draft', 'rejected', 'withRm', 'withGm', 'approved', 'sent', 'accepted', 'contract', 'allocated']
export const formalAtLeast = (s: FormalStage, min: FormalStage) => FORMAL_ORDER.indexOf(s) >= FORMAL_ORDER.indexOf(min)

export const defaultFlags: Flags = {
  directHireConfirmed: false,
  timesheetApproved: false,
  depositMandatory: false,
  issueReported: false,
  partRequested: false,
  qcPassed: false,
  amendmentSubmitted: false,
  amendmentApproved: false,
  returnStarted: false,
  formalStage: 'none',
  formalDiscount: 12,
}

export type NavOpts = { focus?: string; tab?: string }

export type AffaCtx = {
  role: Role | null
  lang: Lang
  flags: Flags
  focus?: string
  tab?: string
  canGoBack: boolean
  navigate: (to: ScreenKey, opts?: NavOpts) => void
  back: () => void
  setRole: (r: Role) => void
  setLang: (l: Lang) => void
  setFlag: <K extends keyof Flags>(k: K, v: Flags[K]) => void
  toast: (msg: string, tone?: 'success' | 'info' | 'warn') => void
  /** Company / branch the user is working in (see scope.ts). Undefined outside the design. */
  scope?: import('./scope').Scope
  setScope?: (s: import('./scope').Scope) => void
  signIn?: (r: Role) => void
  signOut?: () => void
  toastMsg: { msg: string; tone: 'success' | 'info' | 'warn'; id: number } | null
}

const fallback: AffaCtx = {
  role: null,
  lang: 'en',
  flags: defaultFlags,
  canGoBack: false,
  navigate: () => {},
  back: () => {},
  setRole: () => {},
  setLang: () => {},
  setFlag: () => {},
  toast: () => {},
  toastMsg: null,
}

export const AffaContext = createContext<AffaCtx | null>(null)

export function useAffa(): AffaCtx {
  return useContext(AffaContext) ?? fallback
}

export const ROLE_HOME: Record<Role, ScreenKey> = {
  gm: 'G06', rm: 'R01', re: 'R04', wm: 'W01', ps: 'P01', fm: 'F01', admin: 'G02',
  op: 'OP01', mech: 'MC01', aud: 'F12',
}

/** The URL path each screen lives at inside the AAFA ERP single-page app. */
export const SCREEN_ROUTES: Record<ScreenKey, string> = {
  G06: '/gm-dashboard', R16: '/new-rental-direct-hire', R19: '/contract-360', R24: '/dual-closure',
  R01: '/rental-dashboard', R04: '/my-work', R02: '/rental-team', R05: '/enquiries-quotes', R08: '/orders-contracts',
  R10: '/allocation-calendar', R11: '/operators', R12: '/timesheets', R20: '/returns', R22: '/billing-exceptions',
  R03: '/customers', R14: '/dispatch', R15: '/meter-readings',
  R13: '/formal-quote', R18: '/contract-builder',
  W01: '/workshop-job-board', W03: '/job-board', W14: '/job-card-quality-check',
  W05: '/mechanics', W08: '/vehicle-history', W10: '/preventive-maintenance',
  P01: '/purchase-scrap', P02: '/requisitions', P04: '/quotations', P06: '/purchase-orders', P08: '/goods-received', P10: '/part-requests',
  ST01: '/stock-spare-parts', ST05: '/transfers', S02: '/scrap-inventory',
  F01: '/finance-dashboard', F02: '/billing-queue', F03: '/invoices', F04: '/receivables', F05: '/payables',
  F06: '/cash-bank', F07: '/ledger', F08: '/fixed-assets', F09: '/tax-oman-vat', F10: '/invoice-amendment',
  F11: '/budgets', F12: '/reports', F13: '/period-close',
  V01: '/vehicle-360', G02: '/companies-branches', G03: '/fleet', G04: '/approvals', G05: '/risks',
  AD02: '/users-roles', AD03: '/approval-rules', AD04: '/master-data-rates', AD05: '/policy-settings',
  AD06: '/audit', AD07: '/migration-status',
  OP01: '/operator-home', OP02: '/my-timesheets', OP03: '/my-issues', MC01: '/mechanic-home', MC02: '/mechanic-work', MC03: '/parts-requests', MC04: '/my-job-hours',
  CU01: '/profile-360', G07: '/profitability', W09: '/fleet-health', P09: '/suppliers', ST06: '/stock-count', F14: '/payroll', F15: '/expense-claims', F16: '/payments-due',
  CAL: '/calendar', FP01: '/focus-point', NT01: '/notifications', HS01: '/my-history', LOGIN: '/login', PROFILE: '/profile',
}

export const ROUTE_SCREENS: Record<string, ScreenKey> = Object.fromEntries(
  Object.entries(SCREEN_ROUTES).map(([key, path]) => [path, key as ScreenKey]),
)

export const ROLE_LABEL: Record<Role, { en: string; ar: string; person: string; personKey: string; company: string }> = {
  gm: { en: 'GM / Director', ar: 'المدير العام', person: 'Nasser Al Said', personKey: 'nasser', company: 'All companies' },
  rm: { en: 'Rental Manager', ar: 'مدير التأجير', person: 'Salim Al Harthy', personKey: 'salim', company: 'AAFA Heavy Equipment · Sohar' },
  re: { en: 'Rental Executive', ar: 'تنفيذي التأجير', person: 'Ahmed Al Balushi', personKey: 'ahmed', company: 'AAFA Heavy Equipment · Sohar' },
  wm: { en: 'Workshop Manager', ar: 'مدير الورشة', person: 'Rajesh Kumar', personKey: 'rajesh', company: 'AAFA Heavy Equipment · Sohar' },
  ps: { en: 'Purchase / Store', ar: 'المشتريات والمخزن', person: 'Maryam Al Zadjali', personKey: 'maryam', company: 'AAFA Heavy Equipment · Sohar' },
  fm: { en: 'Finance Manager', ar: 'المدير المالي', person: 'Fatma Al Lawati', personKey: 'fatma', company: 'AAFA Heavy Equipment LLC' },
  admin: { en: 'Administrator', ar: 'المسؤول', person: 'Huda Al Kindi', personKey: 'huda', company: 'Group administration' },
  op: { en: 'Operator', ar: 'المشغل', person: 'Sunil Thomas', personKey: 'sunil', company: 'AAFA Heavy Equipment · Sohar' },
  mech: { en: 'Mechanic', ar: 'الميكانيكي', person: 'Anil', personKey: 'anil', company: 'AAFA Heavy Equipment · Sohar' },
  aud: { en: 'Auditor (read-only)', ar: 'المدقق', person: 'Khamis Al Farsi', personKey: 'khamis', company: 'AAFA Heavy Equipment LLC' },
}

/** The signed-in person, in the shape approvals.raise() wants. */
export const asker = (role: Role | null) => { const r = role ?? 'gm'; return { by: ROLE_LABEL[r].person, byKey: ROLE_LABEL[r].personKey, byRole: r } }

/** Who may open which screen. Menu, search and assistant follow the same rule; a blocked address shows a “no access” page. */
export function canOpen(role: Role | null, key: ScreenKey): boolean {
  return baseCanOpen(role, key) && (!role || viewAllowed(role, key))
}
function baseCanOpen(role: Role | null, key: ScreenKey): boolean {
  if (!role) return false
  if (key === 'LOGIN' || key === 'PROFILE' || key === 'CAL' || key === 'FP01' || key === 'NT01') return true
  if (role === 'op') return key === 'OP01' || key === 'OP02' || key === 'OP03' || key === 'HS01'
  if (role === 'mech') return key === 'HS01' || key === 'MC01' || key === 'MC02' || key === 'MC03' || key === 'MC04'
  if (key === 'HS01' || key === 'OP01' || key === 'OP02' || key === 'OP03' || key === 'MC01' || key === 'MC02' || key === 'MC03' || key === 'MC04') return false
  if (role === 'aud') return AUDITOR.includes(key)
  if (key === 'AD06' || key === 'AD07') return role === 'admin' || role === 'gm'
  if (key === 'AD02') return ['admin', 'gm', 'rm', 'wm'].includes(role)
  if (key === 'AD05' || key === 'AD03') return role === 'admin' || role === 'gm'
  if (key.startsWith('AD')) return role === 'admin'
  if (key === 'G07') return role === 'gm' || role === 'fm'
  if (key === 'G06' || key === 'G05') return role === 'gm'
  if (['F01', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F11', 'F12', 'F13', 'F14', 'F16'].includes(key)) return role === 'gm' || role === 'fm'
  return true
}
/** External auditor: each company’s books and the evidence behind them, nothing that changes a record. */
setBaseCan((r, k) => baseCanOpen(r, k))
const AUDITOR: ScreenKey[] = ['F01', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08', 'F09', 'F10', 'F11', 'F12', 'F13', 'F14', 'F15', 'AD06', 'CU01', 'V01', 'R19', 'W14', 'P01', 'P06']

export function Provider({ value, children }: { value: AffaCtx; children: React.ReactNode }) {
  return <AffaContext.Provider value={value}>{children}</AffaContext.Provider>
}
