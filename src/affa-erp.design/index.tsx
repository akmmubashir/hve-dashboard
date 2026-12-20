import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'

const CALScreen = lazy(() => import('../screens/shared/calendar.screen'))
const FP01Focus = lazy(() => import('../screens/shared/focus-point.screen'))
const NT01Notifications = lazy(() => import('../screens/shared/notifications.screen'))
const HS01MyHistory = lazy(() => import('../screens/field/my-history.screen'))
const G06GMDashboard = lazy(() => import('../screens/gm/gm-dashboard.screen'))
const R01RentalDashboard = lazy(() => import('../screens/rental/rental-dashboard.screen'))
const R04MyWork = lazy(() => import('../screens/rental/my-work.screen'))
const R16DirectHire = lazy(() => import('../screens/rental/new-rental-direct-hire.screen'))
const R19Contract360 = lazy(() => import('../screens/rental/contract-360.screen'))
const R24DualClosure = lazy(() => import('../screens/rental/dual-closure.screen'))
const R02Team = lazy(() => import('../screens/rental/rental-team.screen'))
const R05Enquiries = lazy(() => import('../screens/rental/enquiries-quotes.screen'))
const R08Orders = lazy(() => import('../screens/rental/orders-contracts.screen'))
const R10Calendar = lazy(() => import('../screens/rental/allocation-calendar.screen'))
const R11Operators = lazy(() => import('../screens/rental/operators.screen'))
const R12Timesheets = lazy(() => import('../screens/rental/timesheets.screen'))
const R20Returns = lazy(() => import('../screens/rental/returns.screen'))
const R22Billing = lazy(() => import('../screens/rental/billing-exceptions.screen'))
const R03Customers = lazy(() => import('../screens/rental/customers.screen'))
const R14Dispatch = lazy(() => import('../screens/rental/dispatch.screen'))
const R15Meter = lazy(() => import('../screens/rental/meter-readings.screen'))
const R13FormalQuote = lazy(() => import('../screens/rental/formal-quote.screen'))
const R18ContractBuilder = lazy(() => import('../screens/rental/contract-builder.screen'))
const W01Workshop = lazy(() => import('../screens/workshop/workshop-job-board.screen'))
const W03JobBoard = lazy(() => import('../screens/workshop/job-board.screen'))
const W14JobCard = lazy(() => import('../screens/workshop/job-card-quality-check.screen'))
const P01Purchase = lazy(() => import('../screens/purchase/purchase-scrap.screen'))
const F01Finance = lazy(() => import('../screens/finance/finance-dashboard.screen'))
const F10Amendment = lazy(() => import('../screens/finance/invoice-amendment.screen'))
const V01Vehicle = lazy(() => import('../screens/gm/vehicle-360.screen'))
const AD05Policy = lazy(() => import('../screens/admin/policy-settings.screen'))
const W05Mechanics = lazy(() => import('../screens/workshop/mechanics.screen'))
const W08History = lazy(() => import('../screens/workshop/vehicle-history.screen'))
const W10PM = lazy(() => import('../screens/workshop/preventive-maintenance.screen'))
const P02Requisitions = lazy(() => import('../screens/purchase/requisitions.screen'))
const P04Quotations = lazy(() => import('../screens/purchase/quotations.screen'))
const P06PurchaseOrders = lazy(() => import('../screens/purchase/purchase-orders.screen'))
const P10PartRequests = lazy(() => import('../screens/purchase/part-requests.screen'))
const P08GoodsReceived = lazy(() => import('../screens/purchase/goods-received.screen'))
const ST01Stock = lazy(() => import('../screens/purchase/stock-spare-parts.screen'))
const ST05Transfers = lazy(() => import('../screens/purchase/transfers.screen'))
const S02Scrap = lazy(() => import('../screens/purchase/scrap-inventory.screen'))
const F02Billing = lazy(() => import('../screens/finance/billing-queue.screen'))
const F03Invoices = lazy(() => import('../screens/finance/invoices.screen'))
const F04Receivables = lazy(() => import('../screens/finance/receivables.screen'))
const F05Payables = lazy(() => import('../screens/finance/payables.screen'))
const F06CashBank = lazy(() => import('../screens/finance/cash-bank.screen'))
const F07Ledger = lazy(() => import('../screens/finance/ledger.screen'))
const F08Assets = lazy(() => import('../screens/finance/fixed-assets.screen'))
const F09Tax = lazy(() => import('../screens/finance/tax-oman-vat.screen'))
const F11Budgets = lazy(() => import('../screens/finance/budgets.screen'))
const F12Reports = lazy(() => import('../screens/finance/reports.screen'))
const F13Close = lazy(() => import('../screens/finance/period-close.screen'))
const G02Companies = lazy(() => import('../screens/gm/companies-branches.screen'))
const G03Fleet = lazy(() => import('../screens/gm/fleet.screen'))
const G05Risks = lazy(() => import('../screens/gm/risks.screen'))
const AD02Users = lazy(() => import('../screens/admin/users-roles.screen'))
const AD03Rules = lazy(() => import('../screens/admin/approval-rules.screen'))
const AD04Master = lazy(() => import('../screens/admin/master-data-rates.screen'))
const AD06Audit = lazy(() => import('../screens/admin/audit.screen'))
const AD07Migration = lazy(() => import('../screens/admin/migration-status.screen'))
const OP01OperatorHome = lazy(() => import('../screens/field/operator-home.screen'))
const OP02OperatorTimesheets = lazy(() => import('../screens/field/operator-timesheets.screen'))
const OP03OperatorIssues = lazy(() => import('../screens/field/operator-issues.screen'))
const MC01MechanicHome = lazy(() => import('../screens/field/mechanic-home.screen'))
const MC02MechanicWork = lazy(() => import('../screens/field/mechanic-work.screen'))
const MC03MechanicParts = lazy(() => import('../screens/field/mechanic-parts.screen'))
const MC04MechanicHours = lazy(() => import('../screens/field/mechanic-hours.screen'))
const CU01Profile360 = lazy(() => import('../screens/shared/profile-360.screen'))
const G07Profitability = lazy(() => import('../screens/gm/profitability.screen'))
const W09FleetHealth = lazy(() => import('../screens/workshop/fleet-health.screen'))
const P09Suppliers = lazy(() => import('../screens/purchase/suppliers.screen'))
const ST06StockCount = lazy(() => import('../screens/purchase/stock-count.screen'))
const F14Payroll = lazy(() => import('../screens/finance/payroll.screen'))
const F15Expenses = lazy(() => import('../screens/finance/expense-claims.screen'))
const F16PaymentsDue = lazy(() => import('../screens/finance/payments-due.screen'))
const Login = lazy(() => import('../screens/auth/login.screen'))
const Profile = lazy(() => import('../screens/auth/profile.screen'))

import { readFieldEvents, onFieldEvent, type FieldEvent } from '../shared/affa/fieldBridge'
import { syncReminders } from '../shared/affa/serviceFlow'
import {
  Provider, canOpen, defaultFlags, ROLE_HOME, SCREEN_ROUTES, ROUTE_SCREENS,
  type AffaCtx, type Flags, type Lang, type NavOpts, type Role, type ScreenKey,
} from '../shared/affa/context'
import { Denied } from '../shared/affa/Shell'
import { useSettings } from '../shared/affa/settings'
import { loadSaved, save } from '../shared/affa/store'
import { useMJobs } from '../shared/affa/mechanicJob'
import { homeScope, loadScope, type Scope } from '../shared/affa/scope'

/** Screens load on demand; once the first page is up, the rest are fetched quietly in the background. */
const ALL_SCREENS = [
  () => import('../screens/gm/gm-dashboard.screen'),
  () => import('../screens/rental/rental-dashboard.screen'),
  () => import('../screens/rental/my-work.screen'),
  () => import('../screens/rental/new-rental-direct-hire.screen'),
  () => import('../screens/rental/contract-360.screen'),
  () => import('../screens/rental/dual-closure.screen'),
  () => import('../screens/rental/rental-team.screen'),
  () => import('../screens/shared/focus-point.screen'),
  () => import('../screens/shared/notifications.screen'),
  () => import('../screens/rental/enquiries-quotes.screen'),
  () => import('../screens/rental/orders-contracts.screen'),
  () => import('../screens/rental/allocation-calendar.screen'),
  () => import('../screens/rental/operators.screen'),
  () => import('../screens/rental/timesheets.screen'),
  () => import('../screens/rental/returns.screen'),
  () => import('../screens/rental/billing-exceptions.screen'),
  () => import('../screens/rental/customers.screen'),
  () => import('../screens/rental/dispatch.screen'),
  () => import('../screens/rental/meter-readings.screen'),
  () => import('../screens/rental/formal-quote.screen'),
  () => import('../screens/rental/contract-builder.screen'),
  () => import('../screens/workshop/workshop-job-board.screen'),
  () => import('../screens/workshop/job-board.screen'),
  () => import('../screens/workshop/job-card-quality-check.screen'),
  () => import('../screens/purchase/purchase-scrap.screen'),
  () => import('../screens/finance/finance-dashboard.screen'),
  () => import('../screens/finance/invoice-amendment.screen'),
  () => import('../screens/gm/vehicle-360.screen'),
  () => import('../screens/admin/policy-settings.screen'),
  () => import('../screens/workshop/mechanics.screen'),
  () => import('../screens/workshop/vehicle-history.screen'),
  () => import('../screens/workshop/preventive-maintenance.screen'),
  () => import('../screens/purchase/requisitions.screen'),
  () => import('../screens/purchase/quotations.screen'),
  () => import('../screens/purchase/purchase-orders.screen'),
  () => import('../screens/purchase/goods-received.screen'),
  () => import('../screens/purchase/part-requests.screen'),
  () => import('../screens/purchase/stock-spare-parts.screen'),
  () => import('../screens/purchase/transfers.screen'),
  () => import('../screens/purchase/scrap-inventory.screen'),
  () => import('../screens/finance/billing-queue.screen'),
  () => import('../screens/finance/invoices.screen'),
  () => import('../screens/finance/receivables.screen'),
  () => import('../screens/finance/payables.screen'),
  () => import('../screens/finance/cash-bank.screen'),
  () => import('../screens/finance/ledger.screen'),
  () => import('../screens/finance/fixed-assets.screen'),
  () => import('../screens/finance/tax-oman-vat.screen'),
  () => import('../screens/finance/budgets.screen'),
  () => import('../screens/finance/reports.screen'),
  () => import('../screens/finance/period-close.screen'),
  () => import('../screens/gm/companies-branches.screen'),
  () => import('../screens/gm/fleet.screen'),
  () => import('../screens/gm/risks.screen'),
  () => import('../screens/admin/users-roles.screen'),
  () => import('../screens/admin/approval-rules.screen'),
  () => import('../screens/admin/master-data-rates.screen'),
  () => import('../screens/admin/audit.screen'),
  () => import('../screens/admin/migration-status.screen'),
  () => import('../screens/field/operator-home.screen'),
  () => import('../screens/field/operator-timesheets.screen'),
  () => import('../screens/field/operator-issues.screen'),
  () => import('../screens/field/mechanic-home.screen'),
  () => import('../screens/field/mechanic-work.screen'),
  () => import('../screens/field/mechanic-parts.screen'),
  () => import('../screens/field/mechanic-hours.screen'),
  () => import('../screens/shared/profile-360.screen'),
  () => import('../screens/gm/profitability.screen'),
  () => import('../screens/workshop/fleet-health.screen'),
  () => import('../screens/purchase/suppliers.screen'),
  () => import('../screens/purchase/stock-count.screen'),
  () => import('../screens/finance/payroll.screen'),
  () => import('../screens/finance/expense-claims.screen'),
  () => import('../screens/auth/login.screen'),
  () => import('../screens/auth/profile.screen'),
]
function prefetchScreens() {
  const run = () => ALL_SCREENS.forEach((l, i) => setTimeout(() => { l().catch(() => {}) }, i * 40))
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 3000 }); else setTimeout(run, 1500)
}

/** The size every screen draws at, unless one exports its own. */
export const viewport = 'web'

/** Which role "owns" a screen: picked automatically when its URL is opened directly, with no one signed in yet. */
const OWNER: Record<ScreenKey, Role> = {
  CAL: 'gm', FP01: 'gm', NT01: 'gm', HS01: 'op', G06: 'gm', R01: 'rm', R16: 're', R19: 'rm', R24: 'rm', R02: 'rm', R05: 'rm', R08: 'rm', R10: 'rm', R11: 'rm', R12: 'rm', R20: 'rm', R22: 'rm', R03: 're', R14: 're', R15: 're', R13: 're', R18: 're', W01: 'wm', W03: 'wm', R04: 're', W14: 'wm', P01: 'ps', F01: 'fm', F10: 'fm', V01: 'gm', AD05: 'admin',
  W05: 'wm', W08: 'wm', W10: 'wm', P02: 'ps', P04: 'ps', P06: 'ps', P08: 'ps', P10: 'ps', ST01: 'ps', ST05: 'ps', S02: 'ps',
  F02: 'fm', F03: 'fm', F04: 'fm', F05: 'fm', F06: 'fm', F07: 'fm', F08: 'fm', F09: 'fm', F11: 'fm', F12: 'fm', F13: 'fm',
  G02: 'gm', G03: 'gm', G04: 'gm', G05: 'gm', AD02: 'admin', AD03: 'admin', AD04: 'admin', AD06: 'admin', AD07: 'admin',
  OP01: 'op', OP02: 'op', OP03: 'op', MC01: 'mech', MC02: 'mech', MC03: 'mech', MC04: 'mech',
  CU01: 're', G07: 'gm', W09: 'wm', P09: 'ps', ST06: 'ps', F14: 'fm', F15: 'fm', F16: 'fm',
}

/** Who is signed in lasts until this tab is closed, so a reload keeps the same person. */
const ROLE_KEY = 'affa:role'
const savedRole = (): Role | null => { try { const r = sessionStorage.getItem(ROLE_KEY); return r && r in ROLE_HOME ? (r as Role) : null } catch { return null } }

function PageLoading() {
  return <div className="grid h-dvh place-items-center bg-page"><div className="flex flex-col items-center gap-3"><span className="h-10 w-10 animate-spin rounded-full border-[3px] border-primary-line border-t-primary" /><span className="text-[13px] text-muted">Loading…</span></div></div>
}

export default function AffaErp() {
  useEffect(() => { prefetchScreens() }, [])
  // Service reminders are automatic: they follow the fleet and the "near service" rule in Policy settings.
  const near = useSettings()
  useEffect(() => { syncReminders() }, [near.serviceNearHours, near.serviceNearDays, near.ownWorkshop])
  const location = useLocation()
  const goTo = useNavigate()

  const [role, setRoleState] = useState<Role | null>(savedRole)
  const roleRef = useRef(role)
  const setRole = useCallback((r: Role | null) => {
    roleRef.current = r
    setRoleState(r)
    try { r ? sessionStorage.setItem(ROLE_KEY, r) : sessionStorage.removeItem(ROLE_KEY) } catch { /* storage unavailable */ }
  }, [])
  const settings = useSettings()
  const [scope, setScopeState] = useState<Scope | undefined>(() => (role ? loadScope(role) ?? homeScope(role) : undefined))
  const [lang, setLang] = useState<Lang>('en')
  const [flags, setFlags] = useState<Flags>(() => loadSaved('flags', defaultFlags))
  useEffect(() => save('flags', flags), [flags])
  const [toastMsg, setToast] = useState<AffaCtx['toastMsg']>(null)
  const [steps, setSteps] = useState(0)

  // Opening a screen's address directly — a bookmark, a shared link — signs
  // in as whichever role owns it, rather than forcing a login screen first.
  useEffect(() => {
    if (role) return
    const key = ROUTE_SCREENS[location.pathname]
    const owner = key && OWNER[key]
    if (owner) {
      setRole(owner)
      setScopeState(loadScope(owner) ?? homeScope(owner))
    }
    // Only ever auto-signs in from the address the app opened on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toast = useCallback((msg: string, tone: 'success' | 'info' | 'warn' = 'success') => setToast({ msg, tone, id: Date.now() }), [])
  const navigate = useCallback((key0: ScreenKey, opts?: NavOpts) => {
    // Approvals are decided inside Focus Point; the old approvals page no longer has a route of its own.
    const key: ScreenKey = key0 === 'G04' ? 'FP01' : key0
    // roleRef, not role: a click may switch role and open a page in one go.
    if (roleRef.current && !canOpen(roleRef.current, key)) { toast('Your role can’t open that page. An administrator can change this in Users & roles.', 'warn'); return }
    // Only JOB-0092 has the full job card; every other job opens from the board.
    const to = key === 'W14' && opts?.focus?.startsWith('JOB-') && opts.focus !== 'JOB-0092' ? 'W03' : key
    setSteps(s => s + 1)
    goTo(SCREEN_ROUTES[to], { state: opts ?? null })
  }, [goTo, toast])
  const back = useCallback(() => {
    setSteps(s => Math.max(0, s - 1))
    goTo(-1)
  }, [goTo])
  const setFlag = useCallback(<K extends keyof Flags>(k: K, v: Flags[K]) => setFlags(f => ({ ...f, [k]: v })), [])
  const setScope = useCallback((s: Scope) => setScopeState(s), [])
  const signIn = useCallback((r: Role) => {
    setRole(r)
    setScopeState(s => s ?? loadScope(r) ?? homeScope(r))
    setSteps(0)
    goTo(SCREEN_ROUTES[ROLE_HOME[r]])
  }, [goTo])
  const signOut = useCallback(() => {
    setRole(null)
    setScopeState(undefined)
    setSteps(0)
    goTo(SCREEN_ROUTES.LOGIN)
  }, [goTo])

  // Field app submissions (M02 timesheet, M04 issue, operator QC) land here live.
  useEffect(() => {
    const apply = (e: FieldEvent, announce: boolean) => {
      if (e.kind === 'issue' && !e.offline) { if (e.id === 'JOB-0093') setFlags(f => ({ ...f, issueReported: true })); if (announce) toast(`${e.id} received from the field — ${e.asset} in Inspection.`, 'info') }
      if (e.kind === 'qc') { if (announce) toast(e.result === 'pass' ? `${e.asset} passed the operator’s test and is ready for rental.` : `${e.asset} failed the operator’s test. ${e.id} is reopened.`, e.result === 'pass' ? 'success' : 'warn') }
      if (e.kind === 'timesheet' && !e.offline && announce) toast(`${e.id} · ${e.hours} h received from ${e.operator} — in Pending timesheets.`, 'info')
    }
    readFieldEvents().forEach(e => apply(e, false))
    return onFieldEvent(e => apply(e, true))
  }, [toast])

  // EX-024 is ready for rental exactly while its job card is closed.
  const passed = useMJobs().find(j => j.id === 'JOB-0092')?.stage === 'closed'
  useEffect(() => setFlags(f => (f.qcPassed === passed ? f : { ...f, qcPassed: passed })), [passed])

  const navState = (location.state ?? null) as NavOpts | null

  const value = useMemo<AffaCtx>(() => ({
    role, lang, flags, focus: navState?.focus, tab: navState?.tab, canGoBack: steps > 0,
    navigate, back, setRole, setLang, setFlag, toast, toastMsg,
    scope, setScope, signIn, signOut,
  }), [role, lang, flags, navState, steps, navigate, back, setFlag, toast, toastMsg, scope, setScope, signIn, signOut])

  const screens: Record<ScreenKey, React.ReactNode> = {
    CAL: <CALScreen />, FP01: <FP01Focus />, NT01: <NT01Notifications />, HS01: <HS01MyHistory />,
    G06: <G06GMDashboard />,
    R01: <R01RentalDashboard />,
    R16: <R16DirectHire chooser={navState?.focus === 'chooser'} depositMode={settings.deposit} />,
    R19: <R19Contract360 />,
    R24: <R24DualClosure />,
    R02: <R02Team />, R05: <R05Enquiries />, R08: <R08Orders />, R10: <R10Calendar />, R11: <R11Operators />, R12: <R12Timesheets />,
    R20: <R20Returns />, R22: <R22Billing />, R03: <R03Customers />, R14: <R14Dispatch />, R15: <R15Meter />,
    R13: <R13FormalQuote />, R18: <R18ContractBuilder depositMode={settings.deposit} />,
    W01: <W01Workshop />,
    W03: <W03JobBoard />,
    R04: <R04MyWork />,
    W14: <W14JobCard />,
    P01: <P01Purchase />,
    F01: <F01Finance />,
    F10: <F10Amendment />,
    V01: <V01Vehicle />,
    AD05: <AD05Policy />,
    W05: <W05Mechanics />,
    W08: <W08History />,
    W10: <W10PM />,
    P02: <P02Requisitions />,
    P04: <P04Quotations />,
    P06: <P06PurchaseOrders />,
    P08: <P08GoodsReceived />,
    P10: <P10PartRequests />,
    ST01: <ST01Stock />,
    ST05: <ST05Transfers />,
    S02: <S02Scrap />,
    F02: <F02Billing />,
    F03: <F03Invoices />,
    F04: <F04Receivables />,
    F05: <F05Payables />,
    F06: <F06CashBank />,
    F07: <F07Ledger />,
    F08: <F08Assets />,
    F09: <F09Tax />,
    F11: <F11Budgets />,
    F12: <F12Reports />,
    F13: <F13Close />,
    G02: <G02Companies />, G03: <G03Fleet />, G04: <FP01Focus />, G05: <G05Risks />,
    AD02: <AD02Users />, AD03: <AD03Rules />, AD04: <AD04Master />, AD06: <AD06Audit />, AD07: <AD07Migration />,
    OP01: <OP01OperatorHome />, OP02: <OP02OperatorTimesheets />, OP03: <OP03OperatorIssues />, MC01: <MC01MechanicHome />, MC02: <MC02MechanicWork />, MC03: <MC03MechanicParts />, MC04: <MC04MechanicHours />,
    CU01: <CU01Profile360 />, G07: <G07Profitability />, W09: <W09FleetHealth />, P09: <P09Suppliers />, ST06: <ST06StockCount />, F14: <F14Payroll />, F15: <F15Expenses />, F16: <F16PaymentsDue />,
  }

  const home = role ? SCREEN_ROUTES[ROLE_HOME[role]] : SCREEN_ROUTES.LOGIN

  return (
    <Provider value={value}>
      <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path={SCREEN_ROUTES.LOGIN} element={role ? <Navigate to={home} replace /> : <Login onSignIn={signIn} />} />
        <Route path={SCREEN_ROUTES.PROFILE} element={role ? <Profile /> : <Navigate to={SCREEN_ROUTES.LOGIN} replace />} />
        {(Object.keys(screens) as ScreenKey[]).map(key => (
          // Keyed on location.key: opening the same page again with a different focus (Contracts → Direct hires,
          // My jobs → Parts requests) remounts it, so the new focus is applied instead of the click doing nothing.
          <Route key={key} path={SCREEN_ROUTES[key]} element={role ? <React.Fragment key={location.key}>{canOpen(role, key) ? screens[key] : <Denied role={role} />}</React.Fragment> : <Navigate to={SCREEN_ROUTES.LOGIN} replace />} />
        ))}
        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
      </Suspense>
    </Provider>
  )
}
