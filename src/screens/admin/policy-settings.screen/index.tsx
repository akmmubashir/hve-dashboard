import React, { useState } from 'react'
import { History, Save, Unlock, Lock, Info, ArrowRight, X, Zap } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Segmented, Toggle, Modal, Field, inputCls, StateGate, Avatar } from '../../../shared/affa/ui'
import { useAffa, type Role, type ScreenKey } from '../../../shared/affa/context'
import { useSettings, setSettings, versionStore, DAY_NAMES, type Settings } from '../../../shared/affa/settings'
import { useStore } from '../../../shared/affa/store'
import { logAudit } from '../../../shared/affa/auditLog'

type Props = Partial<typeof args>
type K = keyof Settings
type Ctl = { t: 'toggle' } | { t: 'seg'; o: [string, string][] } | { t: 'num'; unit: string } | { t: 'damage' } | { t: 'days' } | { t: 'holidays' }
type Def = {
  k: K; name: string; desc: string; def: string; levels: string[]; override?: boolean; c: Ctl
  /** Screen where the rule is applied, and the role that sees it there. Left out when the rule is only recorded for now. */
  used?: [string, ScreenKey, Role]
  when?: (s: Settings) => boolean
}

const SECTIONS = [
  { id: 'rental', label: 'Rental modes' },
  { id: 'operators', label: 'Operators & hours' },
  { id: 'deposit', label: 'Deposit & damage' },
  { id: 'billing', label: 'Contracts & billing' },
  { id: 'finance', label: 'Finance' },
  { id: 'workshop', label: 'Workshop & stock' },
  { id: 'calendar', label: 'Working days & holidays' },
  { id: 'access', label: 'Users & access' },
  { id: 'assistant', label: 'AI assistant' },
  { id: 'matrix', label: 'Approval matrix' },
]
const TG: Ctl = { t: 'toggle' }
const C = ['Company'], CC = ['Company', 'Contract']

const DEFS: Record<string, Def[]> = {
  rental: [
    { k: 'typeAffa', name: 'With AFFA operator', desc: 'AFFA supplies machine and operator.', def: 'On', levels: C, c: TG, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'typeHired', name: 'With hired operator', desc: 'An agency operator runs our machine.', def: 'On', levels: C, c: TG, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'typeCustomer', name: 'With customer’s operator', desc: 'No operator charge applies.', def: 'On', levels: C, c: TG, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'typeEquipment', name: 'Equipment only', desc: 'Rent only, billed from meter readings.', def: 'On', levels: C, c: TG, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'meterInterval', name: 'Meter reading interval', desc: 'Equipment-only hires. Overdue readings alert the Rental Executive.', def: '3 days (AFFA to confirm · Q4)', levels: CC, override: true, c: { t: 'seg', o: [['2', '2 days'], ['3', '3 days'], ['7', 'Weekly'], ['custom', 'Custom dates']] }, used: ['Meter readings', 'R15', 're'] },
    { k: 'meterPhoto', name: 'Photo with every reading', desc: 'A reading without a photo can’t be saved or billed.', def: 'On', levels: C, c: TG, used: ['Meter readings', 'R15', 're'] },
    { k: 'custodian', name: 'Responsible on site, equipment only', desc: 'Who answers for the machine when AFFA has no operator there.', def: 'Rental Executive (Q5)', levels: CC, override: true, c: { t: 'seg', o: [['re', 'Rental Executive'], ['op', 'Named person']] } },
    { k: 'dhMaxDays', name: 'Longest direct hire', desc: 'Longer hires need a formal contract.', def: '30 days (Q8)', levels: C, c: { t: 'num', unit: 'days' }, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'earlyReturn', name: 'Early return', desc: 'The return day is billed in full. This decides the rest of the period.', def: 'Credit from next day (Q9)', levels: ['Company', 'Customer', 'Contract'], override: true, c: { t: 'seg', o: [['credit', 'Credit from next day'], ['fixed', 'Fixed period · no credit']] }, used: ['Contract', 'R19', 'rm'] },
    { k: 'hireIn', name: 'Hire in from suppliers', desc: 'Rent from another supplier when the fleet has nothing suitable.', def: 'On', levels: C, c: TG, used: ['Allocation calendar', 'R10', 'rm'] },
    { k: 'marginFloor', name: 'Hire-in minimum margin', desc: 'Below this the Rental Manager (or GM) approves first.', def: '15%', levels: C, c: { t: 'num', unit: '%' }, when: s => s.hireIn, used: ['Allocation calendar', 'R10', 'rm'] },
    { k: 'trade', name: 'Trade customers (re-hire)', desc: 'Other rental firms re-hire our machines. End user and site must be declared.', def: 'On', levels: ['Company', 'Customer'], override: true, c: TG, used: ['Customers', 'R03', 're'] },
    { k: 'tradeDiscount', name: 'Trade discount', desc: 'Off the rate card for trade customers.', def: '15%', levels: ['Company', 'Customer'], override: true, c: { t: 'num', unit: '%' }, when: s => s.trade, used: ['Customers', 'R03', 're'] },
  ],
  operators: [
    { k: 'reassignApprover', name: 'Who approves an operator change', desc: 'Sickness, leave or a customer request, with a dated handover.', def: 'Rental Manager (Q10)', levels: C, c: { t: 'seg', o: [['rm', 'Rental Manager'], ['re', 'Rental Executive'], ['wm', 'Workshop Manager']] }, used: ['Operators', 'R11', 'rm'] },
    { k: 'certMatch', name: 'Certificate must match the machine', desc: 'Applies when choosing a replacement operator.', def: 'Block', levels: C, c: { t: 'seg', o: [['block', 'Block'], ['warn', 'Warn'], ['off', 'Off']] }, used: ['Operators', 'R11', 'rm'] },
    { k: 'notifyCustomer', name: 'Tell the customer about operator changes', desc: 'The starting choice in the change form.', def: 'On', levels: ['Company', 'Customer'], override: true, c: TG, used: ['Operators', 'R11', 'rm'] },
    { k: 'multiMachine', name: 'One operator on several machines', desc: 'Split the day by hours on the same site, e.g. 4 h + 4 h.', def: 'Split by hours (Q11)', levels: C, c: { t: 'seg', o: [['off', 'One machine a day'], ['split', 'Split by hours']] }, used: ['Operators', 'R11', 'rm'] },
    { k: 'absence', name: 'Operator absent', desc: 'What happens to the customer’s hours.', def: 'Substitute required (Q12)', levels: ['Contract'], override: true, c: { t: 'seg', o: [['substitute', 'Substitute required'], ['deduct', 'Deduct hours'], ['none', 'No deduction']] } },
    { k: 'timesheetApprover', name: 'Who approves timesheets', desc: 'Hours are billed only after approval.', def: 'Rental Manager (Q10)', levels: CC, c: { t: 'seg', o: [['rm', 'Rental Manager'], ['re', 'Rental Executive']] }, used: ['Timesheets', 'R12', 're'] },
    { k: 'customerSignoff', name: 'Customer signs timesheets', desc: 'Signed on the phone or as a photo of the paper sheet.', def: 'On', levels: CC, override: true, c: TG },
  ],
  deposit: [
    { k: 'deposit', name: 'Deposit', desc: 'Separate from an advance; not the machine’s full value. Mandatory makes it a required field on every new rental.', def: 'Optional', levels: ['Company', 'Branch', 'Customer'], override: true, c: { t: 'seg', o: [['off', 'Off'], ['optional', 'Optional'], ['mandatory', 'Mandatory']] }, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'depositAmount', name: 'Deposit amount', desc: 'The fixed amount offered on new rentals.', def: 'OMR 500.000 (Q3)', levels: CC, override: true, c: { t: 'num', unit: 'OMR' }, when: s => s.deposit !== 'off', used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'beyondDeposit', name: 'Charge damage above the deposit', desc: 'Whether AFFA may bill more than the deposit covers.', def: 'Off (Q3)', levels: C, c: TG },
    { k: 'depositRefund', name: 'Refund the deposit', desc: 'When the balance goes back to the customer.', def: 'After the final invoice', levels: C, c: { t: 'seg', o: [['return', 'After return inspection'], ['invoice', 'After final invoice']] } },
    { k: 'extraCharges', name: 'Who may add extra charges', desc: 'Manual lines such as a lost bucket tooth, with reason and evidence.', def: 'Finance Manager', levels: C, c: { t: 'seg', o: [['fm', 'Finance Manager'], ['fmrm', 'Finance or Rental Manager']] } },
    { k: 'damage', name: 'Damage responsibility', desc: 'Who pays by default. The system records evidence; it never prices damage by itself.', def: 'Wear and routine repair = AFFA (Q1, Q2)', levels: CC, override: true, c: { t: 'damage' } },
  ],
  billing: [
    { k: 'cancelRule', name: 'Cancellation charge', desc: 'Before delivery.', def: 'Per customer terms (Q6)', levels: ['Company', 'Customer'], override: true, c: { t: 'seg', o: [['none', 'None'], ['fixed', 'Fixed'], ['terms', 'Per customer terms']] } },
    { k: 'cancelAfter', name: 'Cancellation after delivery', desc: 'How return transport and the cancellation day are settled.', def: 'Deduct from advance (Q6)', levels: C, c: { t: 'seg', o: [['bill', 'Add to final invoice'], ['advance', 'Deduct from advance']] }, used: ['Contract', 'R19', 'rm'] },
    { k: 'downtime', name: 'Deduct breakdown hours', desc: 'Confirmed downtime comes off the customer’s bill.', def: 'On', levels: CC, c: TG },
    { k: 'fuelOut', name: 'Running out of fuel counts as breakdown', desc: 'If on, those hours are not billed.', def: 'Off (Q13)', levels: C, c: TG },
    { k: 'confirmBreakdown', name: 'Rental Executive confirms breakdowns', desc: 'Before an operator’s report makes the machine unavailable.', def: 'Off (Q13)', levels: C, c: TG },
    { k: 'invoiceLayout', name: 'Invoice layout', desc: 'What the customer sees. Operator and equipment are always split inside the system.', def: 'One amount per line (D2)', levels: ['Company', 'Customer'], override: true, c: { t: 'seg', o: [['one', 'One amount per line'], ['split', 'Operator shown separately']] } },
    { k: 'fuel', name: 'Fuel', desc: 'Who bears fuel cost.', def: 'AFFA cost (D6)', levels: CC, c: { t: 'seg', o: [['affa', 'AFFA cost'], ['billable', 'Billed to customer']] } },
  ],
  finance: [
    { k: 'multiCurrency', name: 'Other currencies', desc: 'Base currency is OMR. If on, receipts and payments can be in other currencies with the day’s rate.', def: 'Off (Q18)', levels: C, c: TG, used: ['Cash & bank', 'F06', 'fm'] },
    { k: 'vat', name: 'Oman VAT', desc: 'On rental invoices and quotes.', def: 'On (Q21)', levels: C, c: TG, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'vatRate', name: 'VAT rate', desc: 'Confirm with AFFA’s accountant. Posted invoices keep their old rate.', def: '5%', levels: C, c: { t: 'num', unit: '%' }, when: s => s.vat, used: ['Formal contracts and Direct hiring', 'R16', 're'] },
    { k: 'writeOff', name: 'Write-offs', desc: 'Finance may write off an invoice that can’t be collected.', def: 'On', levels: C, c: TG, used: ['Receivables', 'F04', 'fm'] },
    { k: 'writeOffLimit', name: 'Write-off limit', desc: 'Above this the GM approves.', def: 'OMR 500.000', levels: C, c: { t: 'num', unit: 'OMR' }, when: s => s.writeOff, used: ['Receivables', 'F04', 'fm'] },
    { k: 'creditBreach', name: 'Customer on credit hold', desc: 'What happens when someone starts a new rental.', def: 'Block', levels: ['Company', 'Customer'], override: true, c: { t: 'seg', o: [['block', 'Block'], ['warn', 'Warn'], ['off', 'Off']] }, used: ['Customers', 'R03', 're'] },
    { k: 'expenseLimit', name: 'Expense claims without approval', desc: 'Claims up to this amount are paid after a receipt check only.', def: 'OMR 50.000', levels: C, c: { t: 'num', unit: 'OMR' }, used: ['Expense claims', 'F15', 'fm'] },
    { k: 'payroll', name: 'Payroll', desc: 'Accounting only posts salary cost from approved hours. Full payroll is outside the first release.', def: 'Accounting only (Q20)', levels: ['Group'], c: { t: 'seg', o: [['accounting', 'Accounting only'], ['full', 'Full payroll (later)']] }, used: ['Payroll accounting', 'F14', 'fm'] },
  ],
  workshop: [
    { k: 'ownWorkshop', name: 'Workshop mode', desc: 'Own workshop: mechanics are users with job cards, timers and part requests. Outside repair only: no Mechanic role — the Workshop Manager sends machines out and updates the status.', def: 'Own workshop & mechanics', levels: ['Company', 'Branch'], override: true, c: { t: 'seg', o: [['true', 'Own workshop & mechanics'], ['false', 'Outside repair only']] }, used: ['Workshop dashboard', 'W01', 'wm'] },
    { k: 'jobAssign', name: 'Who gives a fault to a mechanic', desc: 'Manual: the Workshop Manager inspects and chooses the mechanic. Automatic: the system picks the mechanic with the least open work the moment a fault is reported; the Workshop Manager only confirms or changes it.', def: 'Workshop Manager chooses', levels: C, c: { t: 'seg', o: [['manual', 'Workshop Manager chooses'], ['auto', 'Automatic, manager confirms']] }, when: s => s.ownWorkshop, used: ['Job board', 'W03', 'wm'] },
    { k: 'partsApproval', name: 'Mechanic part requests', desc: 'Where a request goes first.', def: 'Straight to store', levels: C, c: { t: 'seg', o: [['store', 'Straight to store'], ['wm', 'Workshop Manager approves first']] }, when: s => s.ownWorkshop, used: ['My jobs', 'MC01', 'mech'] },
    { k: 'extraWorkLimit', name: 'Extra work found during repair', desc: 'Above this estimate the Workshop Manager approves before work starts.', def: 'OMR 50.000', levels: C, c: { t: 'num', unit: 'OMR' }, when: s => s.ownWorkshop, used: ['My jobs', 'MC01', 'mech'] },
    { k: 'opQc', name: 'Operator tests the machine after repair', desc: 'The job closes only after the operator and the Workshop Manager both sign the test. The Workshop Manager can pick another operator when the usual one is not available.', def: 'On (D3)', levels: C, c: TG, when: s => s.ownWorkshop, used: ['My jobs', 'MC01', 'mech'] },
    { k: 'serviceNearHours', name: 'Near service: engine hours', desc: 'A machine this close to its next service gets a reminder and is flagged when assigned to a hire.', def: '50 h', levels: C, c: { t: 'num', unit: 'h' }, when: s => s.ownWorkshop, used: ['Direct hire', 'R16', 're'] },
    { k: 'serviceNearDays', name: 'Near service: days', desc: 'Same, by calendar. Whichever comes first counts. Reminders go to the Workshop Manager, Rental Manager and Rental Executive.', def: '14 days', levels: C, c: { t: 'num', unit: 'days' }, when: s => s.ownWorkshop, used: ['Service approvals', 'W01', 'wm'] },
    { k: 'serviceNearAction', name: 'Assigning a near-service machine', desc: 'Warn: the user confirms and the Workshop plans around the hire. Block: pick another machine or book the service first. An overdue machine is always blocked.', def: 'Warn', levels: C, c: { t: 'seg', o: [['warn', 'Warn'], ['block', 'Block']] }, when: s => s.ownWorkshop, used: ['Contract allocation', 'R18', 're'] },
    { k: 'lowStock', name: 'Low-stock alert', desc: 'For parts without their own reorder level.', def: '5', levels: ['Part'], override: true, c: { t: 'num', unit: 'pcs' }, used: ['Stock', 'ST01', 'ps'] },
    { k: 'emergencyLimit', name: 'Emergency local purchase', desc: 'Up to this the Workshop Manager approves; above it the GM.', def: 'OMR 200.000', levels: ['Branch'], c: { t: 'num', unit: 'OMR' }, used: ['Requisitions', 'P02', 'ps'] },
    { k: 'reviewRepairs', name: 'Replace-or-keep: repairs in a year', desc: 'From this number the machine is flagged for review. Management decides; age alone never does.', def: '8 (Q16)', levels: C, c: { t: 'num', unit: 'repairs' }, used: ['Fleet health', 'W09', 'wm'] },
    { k: 'reviewDownDays', name: 'Replace-or-keep: days down in a year', desc: 'From this number the machine is flagged for review.', def: '30 days (Q16)', levels: C, c: { t: 'num', unit: 'days' }, used: ['Fleet health', 'W09', 'wm'] },
    { k: 'reviewLoss', name: 'Replace-or-keep: lifetime loss', desc: 'Flag machines that have cost more than they earned.', def: 'On (Q16)', levels: C, c: TG, used: ['Fleet health', 'W09', 'wm'] },
  ],
  access: [
    { k: 'userCreators', name: 'Who can add users', desc: 'Admin only, or also managers for their own team: Rental Manager adds operators, Workshop Manager adds mechanics.', def: 'Admin + managers for their team', levels: C, c: { t: 'seg', o: [['admin', 'Admin only'], ['managers', 'Admin + managers for their team']] }, used: ['Operators', 'R11', 'rm'] },
    { k: 'secondAdmin', name: 'Second administrator confirms new users', desc: 'New users stay a draft until another admin confirms.', def: 'Off', levels: C, c: TG, used: ['Users & roles', 'AD02', 'admin'] },
    { k: 'fieldSignIn', name: 'Field staff sign-in', desc: 'How operators and mechanics sign in to the Field App.', def: 'Phone number + PIN', levels: C, c: { t: 'seg', o: [['pin', 'Phone number + PIN'], ['email', 'Email + password']] } },
    { k: 'auditorRole', name: 'External auditor access', desc: 'Read-only books, reports and audit trail, one company at a time.', def: 'On', levels: C, c: TG },
  ],
  calendar: [
    { k: 'weekOff', name: 'Weekly days off', desc: 'Days the company does not work. Shaded in every calendar.', def: 'Friday, Saturday', levels: C, c: { t: 'days' }, used: ['Calendar', 'CAL', 'gm'] },
    { k: 'holidays', name: 'Public and company holidays', desc: 'Dates marked as non-working, with a name. Moon-sighted holidays can be moved when confirmed.', def: 'Oman public holidays', levels: C, c: { t: 'holidays' }, used: ['Calendar', 'CAL', 'gm'] },
  ],
  assistant: [
    { k: 'assistant', name: 'AI assistant', desc: '“Answers only” reads data the user may see. “Answers and actions” also prepares records; the user always confirms before anything is saved.', def: 'Answers and actions (Q26)', levels: C, c: { t: 'seg', o: [['off', 'Off'], ['answers', 'Answers only'], ['actions', 'Answers and actions']] } },
    { k: 'assistantVoice', name: 'Voice input', desc: 'Speak instead of typing. Values are read back before saving; typing always works.', def: 'Off (optional module)', levels: C, c: TG, when: s => s.assistant !== 'off' },
  ],
}
const ALL = Object.values(DEFS).flat()
const FINANCE_KEYS = DEFS.finance.map(d => d.k)

function show(d: Def, v: unknown): string {
  if (d.c.t === 'toggle') return v ? 'On' : 'Off'
  if (d.c.t === 'num') return d.c.unit === 'OMR' ? `OMR ${Number(v).toFixed(3)}` : `${v}${d.c.unit === '%' ? '%' : ` ${d.c.unit}`}`
  if (d.c.t === 'days') return (v as number[]).length ? [...(v as number[])].sort().map(i => DAY_NAMES[i]).join(', ') : 'none'
  if (d.c.t === 'holidays') return `${(v as unknown[]).length} holidays`
  if (d.c.t === 'seg') return d.c.o.find(o => o[0] === String(v))?.[1] ?? String(v)
  return 'table updated'
}

export default function AD05Policy(props: Props) {
  const { state, section: sectionArg } = { ...args, ...props }
  const ctx = useAffa()
  const start = ctx.tab || ctx.focus || sectionArg
  const [section, setSection] = useState(SECTIONS.some(s => s.id === start) ? start : sectionArg)
  const live = useSettings()
  const versions = useStore(versionStore)
  const [pend, setPend] = useState<Partial<Settings>>({})
  const cur = { ...live, ...pend } as Settings
  const [saveOpen, setSaveOpen] = useState(false)
  const [history, setHistory] = useState(false)
  const [reason, setReason] = useState('')
  const [date, setDate] = useState('21 Jan 2027')
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState<Def | null>(null)
  const editable = ctx.role === 'admin' || !ctx.role
  const changed = ALL.filter(d => d.k in pend && JSON.stringify(pend[d.k]) !== JSON.stringify(live[d.k]))
  const finance = changed.some(d => FINANCE_KEYS.includes(d.k))
  const approver = finance ? 'Fatma Al Lawati' : 'Nasser Al Said'
  const put = (k: K, v: unknown) => setPend(x => ({ ...x, [k]: v }))
  const bad = changed.some(d => d.c.t === 'num' && ((cur[d.k] as unknown) === '' || Number(cur[d.k]) < 0 || (d.c.unit === '%' && Number(cur[d.k]) > 100)))

  const save = () => {
    setTried(true)
    if (!reason.trim() || !date.trim()) return
    const v = (versions[0]?.v ?? 6) + 1
    const what = changed.map(d => `${d.name}: ${show(d, live[d.k])} → ${show(d, cur[d.k])}`).join('; ')
    setSettings(pend)
    if ('deposit' in pend) ctx.setFlag('depositMandatory', cur.deposit === 'mandatory')
    versionStore.set(x => [{ v, date, what, by: `Huda Al Kindi · approved ${approver}`, reason: reason.trim() }, ...x])
    logAudit({ who: 'huda', name: 'Huda Al Kindi', kind: 'change', action: 'Changed policy', rec: `Settings v${v}`, diff: `${what} (from ${date}, approved ${approver})` })
    setSaved(changed.find(d => d.used) ?? null)
    setSaveOpen(false); setPend({}); setReason(''); setTried(false)
    ctx.toast(`Policy saved as version ${v} — effective ${date}.`)
  }

  return (
    <Shell role="admin" active="policy" context="AFFA Heavy Equipment LLC">
      <PageHeader
        title="Policy settings"
        sub={editable ? 'How AFFA works is decided here and followed on the screens. Where an override is allowed, the most specific level wins.' : 'You can see the current rules. Only an administrator can change them.'}
        actions={<>
          <Button icon={<History className="h-4 w-4" />} onClick={() => setHistory(true)}>Change history</Button>
          {editable && <Button variant="primary" disabled={changed.length === 0 || bad} icon={<Save className="h-4 w-4" />} onClick={() => setSaveOpen(true)}>{changed.length > 1 ? `Save ${changed.length} changes` : 'Save changes'}</Button>}
        </>}
      />

      {saved && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-primary-line bg-primary-tint px-4 py-3 text-[14px]">
          <Info className="h-5 w-5 text-primary" /><span><b>{saved.name}</b> is now <b>{show(saved, live[saved.k])}</b>.</span>
          {saved.used && <Button size="sm" className="ms-auto" icon={<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />} onClick={() => { ctx.setRole(saved.used![2]); ctx.navigate(saved.used![1]) }}>See it in {saved.used[0]}</Button>}
        </div>
      )}

      <StateGate state={state}>
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav className="no-scrollbar flex gap-1 overflow-x-auto rounded-[16px] border border-line bg-card p-2 shadow-[0_1px_2px_rgba(16,24,40,.04)] lg:sticky lg:top-4 lg:max-h-[calc(100vh-7rem)] lg:flex-col lg:self-start lg:overflow-y-auto">
            {SECTIONS.map(s => {
              const n = changed.filter(d => DEFS[s.id]?.includes(d)).length
              return (
                <button key={s.id} onClick={() => setSection(s.id)} className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[10px] px-3 py-2 text-start text-[14px] font-medium ${section === s.id ? 'bg-primary-tint text-primary' : 'text-muted hover:bg-card hover:text-ink'}`}>
                  {s.label}{n > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] text-white">{n}</span>}
                </button>
              )
            })}
          </nav>

          <Card pad={false}>
            <fieldset disabled={!editable} className="min-w-0">
              {(DEFS[section] ?? []).filter(d => !d.when || d.when(cur)).map(d => (
                <Row key={d.k} d={d} changed={changed.includes(d)}>
                  {d.c.t === 'toggle' && <Toggle label={d.name} on={!!cur[d.k]} onChange={v => put(d.k, v)} />}
                  {d.c.t === 'seg' && <Segmented size="sm" value={String(cur[d.k])} onChange={(v: string) => put(d.k, typeof live[d.k] === 'boolean' ? v === 'true' : v)} options={d.c.o.map(([value, label]) => ({ value, label }))} />}
                  {d.c.t === 'num' && <div className="flex items-center gap-2"><input type="number" min={0} value={String(cur[d.k])} onChange={e => put(d.k, e.target.value === '' ? '' : Number(e.target.value))} className={`${inputCls} !w-28`} aria-label={d.name} /><span className="text-[13px] text-muted">{d.c.unit}</span></div>}
                  {d.c.t === 'days' && <div className="flex flex-wrap gap-2">{DAY_NAMES.map((n, i) => { const on = (cur.weekOff ?? []).includes(i); return <button key={n} type="button" aria-pressed={on} onClick={() => put('weekOff', on ? cur.weekOff.filter(x => x !== i) : [...cur.weekOff, i])} className={`h-9 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${on ? 'border-primary bg-primary-tint text-primary-strong' : 'border-border text-muted hover:border-primary/50'}`}>{n.slice(0, 3)}</button> })}</div>}
                  {d.c.t === 'holidays' && <Holidays v={cur.holidays} onChange={v => put('holidays', v)} />}
                  {d.c.t === 'damage' && <Damage v={cur.damage} onChange={v => put('damage', v)} />}
                </Row>
              ))}
              {section === 'access' && <p className="p-6 text-[13px] text-muted"><Lock className="me-1.5 inline h-3.5 w-3.5" />Users are deactivated, never deleted, so the audit trail stays complete. This can’t be changed.</p>}
              {section === 'matrix' && (
                <div className="overflow-x-auto p-6">
                  <table className="w-full min-w-[560px] text-[13px]">
                    <thead><tr className="text-[12px] text-muted">{['Transaction', 'Up to', 'Approver', 'Above that'].map(h => <th key={h} className="py-2 text-start font-medium">{h}</th>)}</tr></thead>
                    <tbody>{[
                      ['Invoice discount', `OMR ${cur.discountLimit.toFixed(3)}`, 'Finance Manager', 'GM'],
                      ['Rate below minimum', `${cur.rateLimit}%`, 'Rental Manager', 'GM'],
                      ['Emergency purchase', `OMR ${Number(cur.emergencyLimit).toFixed(3)}`, 'Workshop Manager', 'GM'],
                      ['Write-off', `OMR ${Number(cur.writeOffLimit).toFixed(3)}`, 'Finance Manager', 'GM'],
                      ['Expense claim', `OMR ${Number(cur.expenseLimit).toFixed(3)}`, 'Receipt check only', 'Finance Manager'],
                      ['Purchase order', `OMR ${cur.poLimit.toFixed(3)}`, 'Purchase / Store', 'GM'],
                      ['Hire-in cost', `OMR ${cur.hireInLimit.toFixed(3)}`, 'Rental Manager', 'GM'],
                      ['Hire-in margin', `${cur.marginFloor}% or more`, 'No approval', 'Rental Manager'],
                      ['Scrap disposal', 'Any amount', 'Store Manager, then GM', '—'],
                    ].map(r => <tr key={r[0]} className="border-t border-line"><td className="py-2.5 font-medium">{r[0]}</td><td className="tabular">{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody>
                  </table>
                  <p className="mt-4 text-[12px] text-muted">Nobody approves their own request; it moves one level up.</p>
                </div>
              )}
            </fieldset>
          </Card>
        </div>
      </StateGate>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title="Save policy change" sub="Changes need an effective date, a reason and an approver."
        footer={<><Button onClick={() => setSaveOpen(false)}>Cancel</Button><Button variant="primary" onClick={save}>Save version</Button></>}>
        <div className="space-y-4">
          <ul className="space-y-1 rounded-[12px] bg-page p-3 text-[13px]">{changed.map(d => <li key={d.k}>{d.name}: <span className="text-muted">{show(d, live[d.k])}</span> → <b>{show(d, cur[d.k])}</b></li>)}</ul>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Effective date" required><input value={date} onChange={e => setDate(e.target.value)} className={inputCls} /></Field>
            <Field label="Approved by"><p className="flex h-10 items-center text-[14px] font-medium">{approver} ({finance ? 'Finance' : 'GM'})</p></Field>
          </div>
          <Field label="Reason" required error={tried && !reason.trim() ? 'Say why — it stays in the history.' : undefined}><textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Two damage cases in Q4 with no recovery" className={`${inputCls} h-20 py-2`} /></Field>
          <p className="flex gap-2 rounded-[12px] bg-primary-tint px-3 py-2.5 text-[13px] text-primary-strong"><Info className="mt-0.5 h-4 w-4 shrink-0" />Past contracts and invoices keep the setting version they used.</p>
        </div>
      </Modal>

      <AnimatePresence>
        {history && (
          <motion.div className="fixed inset-0 z-50 flex justify-end bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setHistory(false)}>
            <motion.aside onClick={e => e.stopPropagation()} initial={{ x: 40 }} animate={{ x: 0 }} exit={{ x: 40 }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }} className="h-full w-full max-w-md overflow-y-auto bg-card p-6 shadow-2xl">
              <div className="mb-5 flex items-center justify-between"><h2 className="text-[18px] font-semibold">Change history</h2><button onClick={() => setHistory(false)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-page"><X className="h-5 w-5" /></button></div>
              <ol className="space-y-4">
                {versions.map(h => (
                  <li key={h.v} className="flex gap-3"><Avatar who="huda" size={30} /><div className="min-w-0 text-[13px]"><p className="font-semibold">v{h.v} · {h.what}</p><p className="text-muted">{h.date} · {h.by}</p><p className="text-muted">{h.reason}</p></div></li>
                ))}
              </ol>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Shell>
  )
}

function Row({ d, changed, children }: { d: Def; changed: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid gap-4 border-b border-line p-6 last:border-b-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] ${changed ? 'bg-primary-tint/40' : ''}`}>
      <div>
        <p className="flex items-center gap-2 text-[14px] font-semibold">{d.name}{changed && <Pill tone="indigo">Unsaved</Pill>}</p>
        <p className="mt-0.5 text-[13px] text-muted">{d.desc}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted">{d.override ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}{d.levels.join(' · ')}{d.override ? ' — override allowed' : ''}</p>
      </div>
      <div className="min-w-0">
        {children}
        <p className="mt-2 text-[12px] text-muted">Default: {d.def}</p>
        {d.used && <p className="mt-1 flex items-center gap-1 text-[12px] text-finance-ink"><Zap className="h-3 w-3" />Applied in {d.used[0]}</p>}
      </div>
    </div>
  )
}

function Holidays({ v, onChange }: { v: Settings['holidays']; onChange: (v: Settings['holidays']) => void }) {
  const [date, setDate] = useState(''), [name, setName] = useState('')
  const add = () => { if (!date || !name.trim()) return; onChange([...v.filter(h => h.date !== date), { date, name: name.trim() }].sort((a, b) => a.date.localeCompare(b.date))); setDate(''); setName('') }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Holiday date" className={`${inputCls} !h-9 !w-[150px]`} />
        <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} placeholder="Holiday name" aria-label="Holiday name" className={`${inputCls} !h-9 min-w-0 flex-1`} />
        <Button size="sm" type="button" onClick={add} disabled={!date || !name.trim()}>Add holiday</Button>
      </div>
      <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-[12px] border border-line">
        {v.map(h => <li key={h.date} className="flex items-center gap-3 px-3 py-2 text-[13px]"><span className="tabular w-[92px] shrink-0 text-muted">{new Date(h.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span><span className="min-w-0 flex-1 truncate font-medium">{h.name}</span><button type="button" aria-label={`Remove ${h.name} ${h.date}`} onClick={() => onChange(v.filter(x => x !== h))} className="rounded p-1 text-faint hover:bg-page hover:text-alert"><X className="h-3.5 w-3.5" /></button></li>)}
        {!v.length && <li className="px-3 py-3 text-[13px] text-muted">No holidays marked.</li>}
      </ul>
    </div>
  )
}

function Damage({ v, onChange }: { v: Settings['damage']; onChange: (v: Settings['damage']) => void }) {
  const cols = ['AFFA', 'Customer', 'Insurance', 'Case by case'] as const
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[440px] text-[13px]">
        <thead><tr className="text-[12px] text-muted"><th className="py-2 text-start font-medium">Category</th>{cols.map(h => <th key={h} className="py-2 text-center font-medium">{h}</th>)}</tr></thead>
        <tbody>
          {Object.keys(v).map(c => (
            <tr key={c} className="border-t border-line">
              <td className="py-2.5 font-medium">{c}</td>
              {cols.map(o => <td key={o} className="text-center"><input type="radio" name={c} checked={v[c] === o} onChange={() => onChange({ ...v, [c]: o })} className="h-4 w-4 accent-primary" aria-label={`${c} — ${o}`} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export const args = { state: 'ready', section: 'rental' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] },
  section: { control: 'select', options: SECTIONS.map(s => s.id) },
}
