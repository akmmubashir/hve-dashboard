import React, { createContext, useContext } from 'react'

export type ScreenKey =
  | 'G06' | 'R01' | 'R16' | 'R19' | 'R24' | 'W01' | 'W14' | 'P01' | 'F01' | 'F10' | 'V01' | 'AD05'
  // Workshop + purchase/store list workspaces
  | 'W05' | 'W08' | 'W10' | 'P02' | 'P04' | 'P06' | 'P08' | 'ST01' | 'ST05' | 'S02'
  // Rental list screens
  | 'R02' | 'R03' | 'R05' | 'R08' | 'R10' | 'R11' | 'R12' | 'R14' | 'R15' | 'R20' | 'R22'
  // GM / Admin list screens
  | 'G02' | 'G03' | 'G04' | 'G05' | 'AD02' | 'AD03' | 'AD04' | 'AD06' | 'AD07'
  // Finance list screens
  | 'F02' | 'F03' | 'F04' | 'F05' | 'F06' | 'F07' | 'F08' | 'F09' | 'F11' | 'F12' | 'F13'
  // Rental Executive home + standalone workshop job board
  | 'R04' | 'W03'
  // Field roles: operator + mechanic homes
  | 'OP01' | 'MC01'
  // Entry + account
  | 'LOGIN' | 'PROFILE'

export type Role = 'gm' | 'rm' | 're' | 'wm' | 'ps' | 'fm' | 'admin' | 'op' | 'mech'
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
}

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
  gm: 'G06', rm: 'R01', re: 'R04', wm: 'W01', ps: 'P01', fm: 'F01', admin: 'AD05',
  op: 'OP01', mech: 'MC01',
}

/** Where each role's home screen is served as a standalone page, for cross-page sign-in. */
export const ROLE_HOME_PAGE: Record<Role, string> = {
  gm: '/pages/g06-gm-dashboard/',
  rm: '/pages/r01-rental-dashboard/',
  re: '/pages/r04-my-work/',
  wm: '/pages/w01-w03-workshop-job-board/',
  ps: '/pages/p01-s01-purchase-scrap/',
  fm: '/pages/f01-finance-dashboard/',
  admin: '/pages/ad05-policy-settings/',
  op: '/pages/op01-operator-home/',
  mech: '/pages/mc01-mechanic-home/',
}

export const ROLE_LABEL: Record<Role, { en: string; ar: string; person: string; personKey: string; company: string }> = {
  gm: { en: 'GM / Director', ar: 'المدير العام', person: 'Nasser Al Said', personKey: 'nasser', company: 'All companies' },
  rm: { en: 'Rental Manager', ar: 'مدير التأجير', person: 'Salim Al Harthy', personKey: 'salim', company: 'AFFA Heavy Equipment · Sohar' },
  re: { en: 'Rental Executive', ar: 'تنفيذي التأجير', person: 'Ahmed Al Balushi', personKey: 'ahmed', company: 'AFFA Heavy Equipment · Sohar' },
  wm: { en: 'Workshop Manager', ar: 'مدير الورشة', person: 'Rajesh Kumar', personKey: 'rajesh', company: 'AFFA Heavy Equipment · Sohar' },
  ps: { en: 'Purchase / Store', ar: 'المشتريات والمخزن', person: 'Maryam Al Zadjali', personKey: 'maryam', company: 'AFFA Heavy Equipment · Sohar' },
  fm: { en: 'Finance Manager', ar: 'المدير المالي', person: 'Fatma Al Lawati', personKey: 'fatma', company: 'AFFA Heavy Equipment LLC' },
  admin: { en: 'Administrator', ar: 'المسؤول', person: 'Huda Al Kindi', personKey: 'huda', company: 'Group administration' },
  op: { en: 'Operator', ar: 'المشغل', person: 'Sunil Thomas', personKey: 'sunil', company: 'AFFA Heavy Equipment · Sohar' },
  mech: { en: 'Mechanic', ar: 'الميكانيكي', person: 'Anil', personKey: 'anil', company: 'AFFA Heavy Equipment · Sohar' },
}

export function Provider({ value, children }: { value: AffaCtx; children: React.ReactNode }) {
  return <AffaContext.Provider value={value}>{children}</AffaContext.Provider>
}
