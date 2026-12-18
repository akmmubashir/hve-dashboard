import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'

import G06GMDashboard from '../screens/gm/gm-dashboard.screen'
import R01RentalDashboard from '../screens/rental/rental-dashboard.screen'
import R04MyWork from '../screens/rental/my-work.screen'
import R16DirectHire from '../screens/rental/new-rental-direct-hire.screen'
import R19Contract360 from '../screens/rental/contract-360.screen'
import R24DualClosure from '../screens/rental/dual-closure.screen'
import R02Team from '../screens/rental/rental-team.screen'
import R05Enquiries from '../screens/rental/enquiries-quotes.screen'
import R08Orders from '../screens/rental/orders-contracts.screen'
import R10Calendar from '../screens/rental/allocation-calendar.screen'
import R11Operators from '../screens/rental/operators.screen'
import R12Timesheets from '../screens/rental/timesheets.screen'
import R20Returns from '../screens/rental/returns.screen'
import R22Billing from '../screens/rental/billing-exceptions.screen'
import R03Customers from '../screens/rental/customers.screen'
import R14Dispatch from '../screens/rental/dispatch.screen'
import R15Meter from '../screens/rental/meter-readings.screen'
import R13FormalQuote from '../screens/rental/formal-quote.screen'
import R18ContractBuilder from '../screens/rental/contract-builder.screen'
import W01Workshop from '../screens/workshop/workshop-job-board.screen'
import W03JobBoard from '../screens/workshop/job-board.screen'
import W14JobCard from '../screens/workshop/job-card-quality-check.screen'
import P01Purchase from '../screens/purchase/purchase-scrap.screen'
import F01Finance from '../screens/finance/finance-dashboard.screen'
import F10Amendment from '../screens/finance/invoice-amendment.screen'
import V01Vehicle from '../screens/gm/vehicle-360.screen'
import AD05Policy from '../screens/admin/policy-settings.screen'
import W05Mechanics from '../screens/workshop/mechanics.screen'
import W08History from '../screens/workshop/vehicle-history.screen'
import W10PM from '../screens/workshop/preventive-maintenance.screen'
import P02Requisitions from '../screens/purchase/requisitions.screen'
import P04Quotations from '../screens/purchase/quotations.screen'
import P06PurchaseOrders from '../screens/purchase/purchase-orders.screen'
import P08GoodsReceived from '../screens/purchase/goods-received.screen'
import ST01Stock from '../screens/purchase/stock-spare-parts.screen'
import ST05Transfers from '../screens/purchase/transfers.screen'
import S02Scrap from '../screens/purchase/scrap-inventory.screen'
import F02Billing from '../screens/finance/billing-queue.screen'
import F03Invoices from '../screens/finance/invoices.screen'
import F04Receivables from '../screens/finance/receivables.screen'
import F05Payables from '../screens/finance/payables.screen'
import F06CashBank from '../screens/finance/cash-bank.screen'
import F07Ledger from '../screens/finance/ledger.screen'
import F08Assets from '../screens/finance/fixed-assets.screen'
import F09Tax from '../screens/finance/tax-oman-vat.screen'
import F11Budgets from '../screens/finance/budgets.screen'
import F12Reports from '../screens/finance/reports.screen'
import F13Close from '../screens/finance/period-close.screen'
import G02Companies from '../screens/gm/companies-branches.screen'
import G03Fleet from '../screens/gm/fleet.screen'
import G04Approvals from '../screens/gm/approvals.screen'
import G05Risks from '../screens/gm/risks.screen'
import AD02Users from '../screens/admin/users-roles.screen'
import AD03Rules from '../screens/admin/approval-rules.screen'
import AD04Master from '../screens/admin/master-data-rates.screen'
import AD06Audit from '../screens/admin/audit.screen'
import AD07Migration from '../screens/admin/migration-status.screen'
import OP01OperatorHome from '../screens/field/operator-home.screen'
import MC01MechanicHome from '../screens/field/mechanic-home.screen'
import MC02MechanicWork from '../screens/field/mechanic-work.screen'
import CU01Profile360 from '../screens/shared/profile-360.screen'
import G07Profitability from '../screens/gm/profitability.screen'
import W09FleetHealth from '../screens/workshop/fleet-health.screen'
import P09Suppliers from '../screens/purchase/suppliers.screen'
import ST06StockCount from '../screens/purchase/stock-count.screen'
import F14Payroll from '../screens/finance/payroll.screen'
import F15Expenses from '../screens/finance/expense-claims.screen'
import Login from '../screens/auth/login.screen'
import Profile from '../screens/auth/profile.screen'

import { readFieldEvents, onFieldEvent, type FieldEvent } from '../shared/affa/fieldBridge'
import {
  Provider, canOpen, defaultFlags, ROLE_HOME, SCREEN_ROUTES, ROUTE_SCREENS,
  type AffaCtx, type Flags, type Lang, type NavOpts, type Role, type ScreenKey,
} from '../shared/affa/context'
import { Denied } from '../shared/affa/Shell'
import { useSettings } from '../shared/affa/settings'
import { loadSaved, save } from '../shared/affa/store'
import { useMJobs } from '../shared/affa/mechanicJob'
import { homeScope, loadScope, type Scope } from '../shared/affa/scope'

/** The size every screen draws at, unless one exports its own. */
export const viewport = 'web'

/** Which role "owns" a screen: picked automatically when its URL is opened directly, with no one signed in yet. */
const OWNER: Record<ScreenKey, Role> = {
  G06: 'gm', R01: 'rm', R16: 're', R19: 'rm', R24: 'rm', R02: 'rm', R05: 'rm', R08: 'rm', R10: 'rm', R11: 'rm', R12: 'rm', R20: 'rm', R22: 'rm', R03: 're', R14: 're', R15: 're', R13: 're', R18: 're', W01: 'wm', W03: 'wm', R04: 're', W14: 'wm', P01: 'ps', F01: 'fm', F10: 'fm', V01: 'gm', AD05: 'admin',
  W05: 'wm', W08: 'wm', W10: 'wm', P02: 'ps', P04: 'ps', P06: 'ps', P08: 'ps', ST01: 'ps', ST05: 'ps', S02: 'ps',
  F02: 'fm', F03: 'fm', F04: 'fm', F05: 'fm', F06: 'fm', F07: 'fm', F08: 'fm', F09: 'fm', F11: 'fm', F12: 'fm', F13: 'fm',
  G02: 'gm', G03: 'gm', G04: 'gm', G05: 'gm', AD02: 'admin', AD03: 'admin', AD04: 'admin', AD06: 'admin', AD07: 'admin',
  OP01: 'op', MC01: 'mech', MC02: 'mech',
  CU01: 're', G07: 'gm', W09: 'wm', P09: 'ps', ST06: 'ps', F14: 'fm', F15: 'fm',
}

/** Who is signed in lasts until this tab is closed, so a reload keeps the same person. */
const ROLE_KEY = 'affa:role'
const savedRole = (): Role | null => { try { const r = sessionStorage.getItem(ROLE_KEY); return r && r in ROLE_HOME ? (r as Role) : null } catch { return null } }

export default function AffaErp() {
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
  const navigate = useCallback((key: ScreenKey, opts?: NavOpts) => {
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
    G02: <G02Companies />, G03: <G03Fleet />, G04: <G04Approvals />, G05: <G05Risks />,
    AD02: <AD02Users />, AD03: <AD03Rules />, AD04: <AD04Master />, AD06: <AD06Audit />, AD07: <AD07Migration />,
    OP01: <OP01OperatorHome />, MC01: <MC01MechanicHome />, MC02: <MC02MechanicWork />,
    CU01: <CU01Profile360 />, G07: <G07Profitability />, W09: <W09FleetHealth />, P09: <P09Suppliers />, ST06: <ST06StockCount />, F14: <F14Payroll />, F15: <F15Expenses />,
  }

  const home = role ? SCREEN_ROUTES[ROLE_HOME[role]] : SCREEN_ROUTES.LOGIN

  return (
    <Provider value={value}>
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
    </Provider>
  )
}
