import React, { useCallback, useEffect, useMemo, useState } from 'react'

import G06GMDashboard from '../screens/gm/g06-gm-dashboard.screen'
import R01RentalDashboard from '../screens/rental/r01-rental-dashboard.screen'
import R04MyWork from '../screens/rental/r04-my-work.screen'
import R16DirectHire from '../screens/rental/r13-r16-new-rental-direct-hire.screen'
import R19Contract360 from '../screens/rental/r19-contract-360.screen'
import R24DualClosure from '../screens/rental/r24-dual-closure.screen'
import R02Team from '../screens/rental/r02-rental-team.screen'
import R05Enquiries from '../screens/rental/r05-enquiries-quotes.screen'
import R08Orders from '../screens/rental/r08-orders-contracts.screen'
import R10Calendar from '../screens/rental/r10-allocation-calendar.screen'
import R11Operators from '../screens/rental/r11-operators.screen'
import R12Timesheets from '../screens/rental/r12-timesheets.screen'
import R20Returns from '../screens/rental/r20-returns.screen'
import R22Billing from '../screens/rental/r22-billing-exceptions.screen'
import R03Customers from '../screens/rental/r03-customers.screen'
import R14Dispatch from '../screens/rental/r14-dispatch.screen'
import R15Meter from '../screens/rental/r15-meter-readings.screen'
import W01Workshop from '../screens/workshop/w01-w03-workshop-job-board.screen'
import W03JobBoard from '../screens/workshop/w03-job-board.screen'
import W14JobCard from '../screens/workshop/w14-w17-job-card-quality-check.screen'
import P01Purchase from '../screens/purchase/p01-s01-purchase-scrap.screen'
import F01Finance from '../screens/finance/f01-finance-dashboard.screen'
import F10Amendment from '../screens/finance/f10-invoice-amendment.screen'
import V01Vehicle from '../screens/gm/v01-vehicle-360.screen'
import AD05Policy from '../screens/admin/ad05-policy-settings.screen'
import W05Mechanics from '../screens/workshop/w05-mechanics.screen'
import W08History from '../screens/workshop/w08-vehicle-history.screen'
import W10PM from '../screens/workshop/w10-preventive-maintenance.screen'
import P02Requisitions from '../screens/purchase/p02-requisitions.screen'
import P04Quotations from '../screens/purchase/p04-quotations.screen'
import P06PurchaseOrders from '../screens/purchase/p06-purchase-orders.screen'
import P08GoodsReceived from '../screens/purchase/p08-goods-received.screen'
import ST01Stock from '../screens/purchase/st01-stock-spare-parts.screen'
import ST05Transfers from '../screens/purchase/st05-transfers.screen'
import S02Scrap from '../screens/purchase/s02-scrap-inventory.screen'
import F02Billing from '../screens/finance/f02-billing-queue.screen'
import F03Invoices from '../screens/finance/f03-invoices.screen'
import F04Receivables from '../screens/finance/f04-receivables.screen'
import F05Payables from '../screens/finance/f05-payables.screen'
import F06CashBank from '../screens/finance/f06-cash-bank.screen'
import F07Ledger from '../screens/finance/f07-ledger.screen'
import F08Assets from '../screens/finance/f08-fixed-assets.screen'
import F09Tax from '../screens/finance/f09-tax-oman-vat.screen'
import F11Budgets from '../screens/finance/f11-budgets.screen'
import F12Reports from '../screens/finance/f12-reports.screen'
import F13Close from '../screens/finance/f13-period-close.screen'
import G02Companies from '../screens/gm/g02-companies-branches.screen'
import G03Fleet from '../screens/gm/g03-fleet.screen'
import G04Approvals from '../screens/gm/g04-approvals.screen'
import G05Risks from '../screens/gm/g05-risks.screen'
import AD02Users from '../screens/admin/ad02-users-roles.screen'
import AD03Rules from '../screens/admin/ad03-approval-rules.screen'
import AD04Master from '../screens/admin/ad04-master-data-rates.screen'
import AD06Audit from '../screens/admin/ad06-audit.screen'
import AD07Migration from '../screens/admin/ad07-migration-status.screen'
import OP01OperatorHome from '../screens/field/op01-operator-home.screen'
import MC01MechanicHome from '../screens/field/mc01-mechanic-home.screen'

import { readFieldEvents, onFieldEvent, type FieldEvent } from '../shared/affa/fieldBridge'
import { Provider, defaultFlags, ROLE_HOME, type AffaCtx, type Flags, type Lang, type NavOpts, type Role, type ScreenKey } from '../shared/affa/context'

/** The size every screen draws at, unless one exports its own. */
export const viewport = 'web'

export const args = {
  lang: 'en',
  depositMandatory: false,
  startRole: 'gm',
}

export const argTypes = {
  lang: { control: 'radio', options: ['en', 'ar'] },
  depositMandatory: { control: 'boolean' },
  startRole: { control: 'select', options: ['gm', 'rm', 're', 'wm', 'ps', 'fm', 'admin', 'op', 'mech'] },
}

export const folders = [
  { id: 'management', name: 'Management & Finance', screens: ['g06-gm-dashboard', 'f01-finance-dashboard', 'f10-invoice-amendment', 'v01-vehicle-360', 'g02-companies-branches', 'g03-fleet', 'g04-approvals', 'g05-risks'] },
  { id: 'finance', name: 'Finance', screens: ['f02-billing-queue', 'f03-invoices', 'f04-receivables', 'f05-payables', 'f06-cash-bank', 'f07-ledger', 'f08-fixed-assets', 'f09-tax-oman-vat', 'f11-budgets', 'f12-reports', 'f13-period-close'] },
  { id: 'rental', name: 'Rental', screens: ['r01-rental-dashboard', 'r04-my-work', 'r13-r16-new-rental-direct-hire', 'r19-contract-360', 'r24-dual-closure', 'r02-rental-team', 'r05-enquiries-quotes', 'r08-orders-contracts', 'r10-allocation-calendar', 'r11-operators', 'r12-timesheets', 'r20-returns', 'r22-billing-exceptions', 'r03-customers', 'r14-dispatch', 'r15-meter-readings'] },
  { id: 'workshop', name: 'Workshop, Stock & Scrap', screens: ['w01-w03-workshop-job-board', 'w03-job-board', 'w14-w17-job-card-quality-check', 'w05-mechanics', 'w08-vehicle-history', 'w10-preventive-maintenance', 'p01-s01-purchase-scrap', 'p02-requisitions', 'p04-quotations', 'p06-purchase-orders', 'p08-goods-received', 'st01-stock-spare-parts', 'st05-transfers', 's02-scrap-inventory'] },
  { id: 'admin', name: 'Admin', screens: ['ad05-policy-settings', 'ad02-users-roles', 'ad03-approval-rules', 'ad04-master-data-rates', 'ad06-audit', 'ad07-migration-status'] },
  { id: 'field-roles', name: 'Operator & Mechanic', screens: ['op01-operator-home', 'mc01-mechanic-home'] },
]

const IDS: Record<ScreenKey, string> = {
  G06: 'g06-gm-dashboard',
  R01: 'r01-rental-dashboard',
  R16: 'r13-r16-new-rental-direct-hire',
  R19: 'r19-contract-360',
  R24: 'r24-dual-closure',
  R02: 'r02-rental-team', R05: 'r05-enquiries-quotes', R08: 'r08-orders-contracts', R10: 'r10-allocation-calendar', R11: 'r11-operators', R12: 'r12-timesheets',
  R20: 'r20-returns', R22: 'r22-billing-exceptions', R03: 'r03-customers', R14: 'r14-dispatch', R15: 'r15-meter-readings',
  W01: 'w01-w03-workshop-job-board',
  W03: 'w03-job-board',
  R04: 'r04-my-work',
  W14: 'w14-w17-job-card-quality-check',
  P01: 'p01-s01-purchase-scrap',
  F01: 'f01-finance-dashboard',
  F10: 'f10-invoice-amendment',
  V01: 'v01-vehicle-360',
  AD05: 'ad05-policy-settings',
  W05: 'w05-mechanics', W08: 'w08-vehicle-history', W10: 'w10-preventive-maintenance',
  P02: 'p02-requisitions', P04: 'p04-quotations', P06: 'p06-purchase-orders', P08: 'p08-goods-received',
  ST01: 'st01-stock-spare-parts', ST05: 'st05-transfers', S02: 's02-scrap-inventory',
  F02: 'f02-billing-queue', F03: 'f03-invoices', F04: 'f04-receivables', F05: 'f05-payables', F06: 'f06-cash-bank', F07: 'f07-ledger',
  F08: 'f08-fixed-assets', F09: 'f09-tax-oman-vat', F11: 'f11-budgets', F12: 'f12-reports', F13: 'f13-period-close',
  G02: 'g02-companies-branches', G03: 'g03-fleet', G04: 'g04-approvals', G05: 'g05-risks',
  AD02: 'ad02-users-roles', AD03: 'ad03-approval-rules', AD04: 'ad04-master-data-rates', AD06: 'ad06-audit', AD07: 'ad07-migration-status',
  OP01: 'op01-operator-home', MC01: 'mc01-mechanic-home',
}
const KEY_BY_ID = Object.fromEntries(Object.entries(IDS).map(([k, v]) => [v, k])) as Record<string, ScreenKey>

/** Which role "owns" a screen when it is opened directly from the canvas. */
const OWNER: Record<ScreenKey, Role> = {
  G06: 'gm', R01: 'rm', R16: 're', R19: 'rm', R24: 'rm', R02: 'rm', R05: 'rm', R08: 'rm', R10: 'rm', R11: 'rm', R12: 'rm', R20: 'rm', R22: 'rm', R03: 're', R14: 're', R15: 're', W01: 'wm', W03: 'wm', R04: 're', W14: 'wm', P01: 'ps', F01: 'fm', F10: 'fm', V01: 'gm', AD05: 'admin',
  W05: 'wm', W08: 'wm', W10: 'wm', P02: 'ps', P04: 'ps', P06: 'ps', P08: 'ps', ST01: 'ps', ST05: 'ps', S02: 'ps',
  F02: 'fm', F03: 'fm', F04: 'fm', F05: 'fm', F06: 'fm', F07: 'fm', F08: 'fm', F09: 'fm', F11: 'fm', F12: 'fm', F13: 'fm',
  G02: 'gm', G03: 'gm', G04: 'gm', G05: 'gm', AD02: 'admin', AD03: 'admin', AD04: 'admin', AD06: 'admin', AD07: 'admin',
  OP01: 'op', MC01: 'mech',
}

type Props = Partial<typeof args> & { start?: string }
type Entry = { key: ScreenKey } & NavOpts

export default function AffaErp(props: Props) {
  const { lang: langArg, depositMandatory, startRole, start } = { ...args, ...props }
  const startKey: ScreenKey = (start && KEY_BY_ID[start]) || ROLE_HOME[startRole as Role] || 'G06'
  const [stack, setStack] = useState<Entry[]>([{ key: startKey }])
  const [role, setRole] = useState<Role>(start && KEY_BY_ID[start] ? OWNER[KEY_BY_ID[start]] : (startRole as Role))
  const [lang, setLang] = useState<Lang>(langArg as Lang)
  const [flags, setFlags] = useState<Flags>({ ...defaultFlags, depositMandatory: !!depositMandatory })
  const [toastMsg, setToast] = useState<AffaCtx['toastMsg']>(null)

  useEffect(() => setLang(langArg as Lang), [langArg])
  useEffect(() => setFlags(f => ({ ...f, depositMandatory: !!depositMandatory })), [depositMandatory])

  const current = stack[stack.length - 1]

  const navigate = useCallback((key: ScreenKey, opts?: NavOpts) => {
    setStack(s => [...s, { key, ...opts }])
  }, [])
  const back = useCallback(() => setStack(s => (s.length > 1 ? s.slice(0, -1) : s)), [])
  const toast = useCallback((msg: string, tone: 'success' | 'info' | 'warn' = 'success') => setToast({ msg, tone, id: Date.now() }), [])
  const setFlag = useCallback(<K extends keyof Flags>(k: K, v: Flags[K]) => setFlags(f => ({ ...f, [k]: v })), [])

  // Field app submissions (M02 timesheet, M04 issue, operator QC) land here live.
  useEffect(() => {
    const apply = (e: FieldEvent, announce: boolean) => {
      if (e.kind === 'issue' && !e.offline) { setFlags(f => ({ ...f, issueReported: true })); if (announce) toast(`${e.id} received from the field — ${e.asset} in Inspection.`, 'info') }
      if (e.kind === 'qc') { setFlags(f => ({ ...f, qcPassed: e.result === 'pass' })); if (announce) toast(e.result === 'pass' ? 'EX-024 passed operator QC — Ready for rental.' : 'EX-024 failed operator QC — JOB-0092 reopened.', e.result === 'pass' ? 'success' : 'warn') }
      if (e.kind === 'timesheet' && !e.offline && announce) toast(`${e.id} · ${e.hours} h received from ${e.operator} — in Pending timesheets.`, 'info')
    }
    readFieldEvents().forEach(e => apply(e, false))
    return onFieldEvent(e => apply(e, true))
  }, [toast])

  const value = useMemo<AffaCtx>(() => ({
    role, lang, flags, focus: current.focus, tab: current.tab, canGoBack: stack.length > 1,
    navigate, back, setRole, setLang, setFlag, toast, toastMsg,
  }), [role, lang, flags, current, stack.length, navigate, back, setFlag, toast, toastMsg])

  const screens: Record<ScreenKey, React.ReactNode> = {
    G06: <G06GMDashboard />,
    R01: <R01RentalDashboard />,
    R16: <R16DirectHire chooser={current.focus === 'chooser'} depositMode={flags.depositMandatory ? 'mandatory' : 'optional'} />,
    R19: <R19Contract360 />,
    R24: <R24DualClosure />,
    R02: <R02Team />, R05: <R05Enquiries />, R08: <R08Orders />, R10: <R10Calendar />, R11: <R11Operators />, R12: <R12Timesheets />,
    R20: <R20Returns />, R22: <R22Billing />, R03: <R03Customers />, R14: <R14Dispatch />, R15: <R15Meter />,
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
    OP01: <OP01OperatorHome />, MC01: <MC01MechanicHome />,
  }

  return (
    <Provider value={value}>
      <div key={stack.length + current.key} className="h-full w-full">{screens[current.key]}</div>
    </Provider>
  )
}
