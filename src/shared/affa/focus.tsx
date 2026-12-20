// Focus Point: everything that needs a person today, in one list, each line opening the record it is about.
// The list is built from the same stores the screens use, so it never disagrees with them.
import React from 'react'
import { Siren, Stamp, Wrench, CalendarCheck, ChevronRight, Crosshair, Pin, PinOff, X, ArrowRight } from 'lucide-react'
import { createStore, useStore } from './store'
import { useAffa, ROLE_LABEL, type Role, type ScreenKey, type NavOpts } from './context'
import { useApprovalCenter } from './approvalCenter'
import { useOpAlerts, pendingFor } from './operatorAlert'
import { useBoard } from './jobBoard'
import { useMJobs } from './mechanicJob'
import { useSvcReqs } from './serviceFlow'
import { useVehicles } from './registry'
import { checkStore, TODAY } from './dailyCheck'
import { useSettings } from './settings'
import { tsStore } from './rentalStores'
import { TS } from './timesheetData'
import { allPartRequests, stageOf } from './partFlow'
import { repairableParts, useRepairs } from './outsideRepair'
import { scrapDecidedStore, scrapMetaStore } from './scrapFlow'
import { useBillingPlans, overCredit, rowInvoiceStore, advanceDue } from './billingPlan'
import { omr } from './data'
import { payState, paymentStore } from './payments'
import { TASKS, NEW_DH_TASK, formalTask } from './rentalTasks'

export type FocusKind = 'emergency' | 'approval' | 'action' | 'daily'
export type FocusItem = {
  id: string; kind: FocusKind; title: string; sub?: string; chip?: string; tone?: 'red' | 'amber' | 'indigo' | 'green'
  to: ScreenKey; opts?: NavOpts
  /** Service reminders have their own section on the Focus Point page; the dock lists them as a summary line. */
  section?: 'svc' | 'appr' | 'move'
  /** How many things the line stands for (a summary line counts all of them). */
  weight?: number
}

export const KINDS: Record<FocusKind, { label: string; sub: string; Icon: React.ComponentType<{ className?: string }>; chip: string; text: string }> = {
  emergency: { label: 'Emergency', sub: 'Unsafe machines, breakdowns and urgent jobs', Icon: Siren, chip: 'bg-alert-tint text-alert-ink', text: 'text-alert' },
  approval: { label: 'Approvals & decisions', sub: 'Waiting for your yes or no', Icon: Stamp, chip: 'bg-primary-tint text-primary', text: 'text-primary' },
  action: { label: 'Actions', sub: 'Things only you can move forward', Icon: Wrench, chip: 'bg-workshop-tint text-workshop-ink', text: 'text-workshop-ink' },
  daily: { label: 'Today', sub: 'Daily routine and things to watch', Icon: CalendarCheck, chip: 'bg-finance-tint text-finance-ink', text: 'text-finance-ink' },
}
export const KIND_ORDER: FocusKind[] = ['emergency', 'approval', 'action', 'daily']

/** Whether Focus Point stays on screen (docked beside every page) or only opens on request. */
export const focusDock = createStore<{ pinned: boolean; open: boolean }>({ pinned: false, open: false }, 'focusDock')
export const useFocusDock = () => useStore(focusDock)

const n = (k: number, one: string, many = one + 's') => `${k} ${k === 1 ? one : many}`

export function useFocus(role: Role): { items: FocusItem[]; counts: Record<FocusKind, number>; total: number } {
  const ctx = useAffa()
  const center = useApprovalCenter(role)
  const board = useBoard().all
  const mjobs = useMJobs()
  const svc = useSvcReqs()
  const fleet = useVehicles()
  const check = useStore(checkStore)
  const opAlerts = useOpAlerts()
  const repairs = useRepairs()
  const tsDone = useStore(tsStore)
  useStore(scrapDecidedStore); useStore(scrapMetaStore)
  const plans = useBillingPlans(), planInv = useStore(rowInvoiceStore)
  useStore(paymentStore)
  const tsApprover = useSettings().timesheetApprover
  const me = ROLE_LABEL[role].person
  const items: FocusItem[] = []
  const add = (i: FocusItem) => items.push(i)
  const field = role === 'op' || role === 'mech'

  // Approvals waiting for this role. Each opens its details in Focus Point, where it is decided.
  if (!field && role !== 'admin' && role !== 'aud') {
    center.waiting.forEach(i => add({ id: i.id, kind: 'approval', section: 'appr', title: i.title, sub: `${i.type} · ${i.amountLabel} · from ${i.requester}`, chip: i.age, tone: 'indigo', to: 'FP01', opts: { focus: i.id } }))
  }

  // Emergencies: unsafe or top-priority jobs, and machines that have broken down.
  if (['wm', 'rm', 'gm'].includes(role)) {
    board.filter(j => j.prio === 'P1' && j.col !== 'ready').forEach(j => add({ id: `p1-${j.id}`, kind: 'emergency', title: `${j.asset} · ${j.name}`, sub: j.blocker ?? `${j.id} is in progress`, chip: 'P1', tone: 'red', to: 'W03', opts: { focus: j.id } }))
  }
  if (['wm', 'rm', 're', 'gm'].includes(role)) {
    fleet.filter(v => v.status === 'breakdown').slice(0, 6).forEach(v => add({ id: `bd-${v.id}`, kind: 'emergency', title: `${v.id} · ${v.name} has broken down`, sub: v.where, chip: 'Breakdown', tone: 'red', to: 'V01', opts: { focus: v.id } }))
  }

  // Service reminders: the page shows them in full, the dock as a summary.
  if (['wm', 'rm', 're'].includes(role)) {
    const waiting = svc.filter(r => r.status === 'waiting' && r.kind === 'preventive')
    const overdue = waiting.filter(r => r.overdue).length
    const svcTo: ScreenKey = 'FP01'
    if (role === 'wm') {
      const ok = svc.filter(r => r.status === 'approved').length
      if (ok) add({ id: 'svc-approved', kind: 'action', section: 'svc', weight: ok, title: `${n(ok, 'service')} approved by Rental: create the job card`, sub: 'Then give it to a mechanic', tone: 'amber', to: svcTo, opts: { focus: 'service' } })
      if (waiting.length) add({ id: 'svc-wait', kind: 'daily', section: 'svc', weight: waiting.length, title: `${n(waiting.length, 'machine')} near service, waiting for Rental`, sub: overdue ? `${overdue} overdue` : 'Rental Manager or Executive approves', tone: overdue ? 'red' : 'amber', to: svcTo, opts: { focus: 'service' } })
    } else if (waiting.length) {
      add({ id: 'svc-decide', kind: 'approval', section: 'svc', weight: waiting.length, title: `${n(waiting.length, 'service reminder')} to approve`, sub: overdue ? `${overdue} overdue. Approve so the Workshop takes the machine in.` : 'Approve so the Workshop takes the machine in', tone: overdue ? 'red' : 'indigo', to: svcTo, opts: { focus: 'service' } })
    }
    const rep = svc.filter(r => r.kind === 'replacement' && r.status === 'waiting')
    if (rep.length && role !== 'wm') add({ id: 'svc-rep', kind: 'emergency', section: 'svc', weight: rep.length, title: `${n(rep.length, 'repair')} needs a replacement machine for a hire`, sub: rep.map(r => r.asset).join(', '), chip: 'Replacement', tone: 'red', to: svcTo, opts: { focus: 'service' } })
  }

  // Workshop Manager: what the job board is waiting on.
  if (role === 'wm') {
    board.filter(j => j.col === 'insp' && j.prio !== 'P1').forEach(j => add({ id: `asg-${j.id}`, kind: 'action', title: `Give ${j.id} to a mechanic: ${j.asset} · ${j.name}`, sub: j.from ? `Reported by ${j.from}` : undefined, chip: j.prio, tone: 'amber', to: 'W03', opts: { focus: j.id } }))
    board.filter(j => j.col === 'move' && !mjobs.some(m => m.id === j.id)).forEach(j => add({ id: `mv-${j.id}`, kind: 'action', title: `Move ${j.asset} to the workshop`, sub: `${j.id} · ${j.name}`, tone: 'amber', to: 'W03', opts: { focus: j.id } }))
    mjobs.filter(j => j.stage === 'complete' && !j.sign?.wm).forEach(j => add({ id: `sign-${j.id}`, kind: 'approval', title: `Sign off the test: ${j.asset} · ${j.work}`, sub: j.sign?.operator ? `${j.sign.operator} has signed` : `Waiting for ${j.operator} too`, tone: 'indigo', to: 'W03', opts: { focus: j.id } }))
    board.filter(j => j.col === 'parts').forEach(j => add({ id: `pw-${j.id}`, kind: 'action', title: `Waiting for parts: ${j.asset} · ${j.name}`, sub: j.blocker ?? j.id, tone: 'amber', to: 'W03', opts: { focus: j.id } }))
    const active = board.filter(j => j.col !== 'ready')
    add({ id: 'wm-board', kind: 'daily', title: `Job board: ${n(active.length, 'job')} open, ${active.filter(j => j.blocker).length} blocked`, sub: 'Blocked cards sit at the top of each stage', to: 'W03' })
    add({ id: 'wm-pm', kind: 'daily', title: 'Preventive maintenance plan', sub: 'Services due and request status', to: 'W10' })
  }

  // Rental: today's tasks, overdue ones as actions.
  if (role === 're' || role === 'rm') {
    const stage = ctx.flags.formalStage
    const all = [...(formalTask(stage) ? [formalTask(stage)!] : []), ...(role === 're' && ctx.flags.directHireConfirmed ? [NEW_DH_TASK] : []), ...TASKS]
    const shown = role === 're' ? all : all.filter(t => t.overdue)
    shown.forEach(t => add({ id: t.id, kind: t.overdue ? 'action' : 'daily', title: t.title, sub: t.meta, chip: t.flag ?? (t.overdue ? 'Overdue' : t.time), tone: t.overdue ? 'red' : undefined, to: t.to, opts: t.opts }))
  }

  // Rental Executive checks timesheets and forwards them to the approver (unless Policy settings lets them approve).
  if (role === 're' && tsApprover !== 're') {
    const toCheck = TS.filter(t => t.status === 'pending' && !tsDone[t.id] && !(t.id === 'TS-0084' && ctx.flags.timesheetApproved))
    if (toCheck.length) add({ id: 'ts-check', kind: 'action', weight: toCheck.length, title: `${n(toCheck.length, 'timesheet')} to check and forward`, sub: 'Then the Rental Manager approves', tone: 'amber', to: 'R12', opts: { focus: 'pending' } })
  }

  // Workshop Manager and store decide what each removed part becomes, from the mechanic's description.
  if (role === 'ps' || role === 'wm') {
    const dec = scrapDecidedStore.get()
    const todo = [...mjobs.flatMap(j => j.removed.map(r => ({ id: r.id, part: r.part, asset: j.asset, job: j.id, sug: r.cond }))), ...['SCP-00085', 'SCP-00086'].map(id => ({ id, part: id === 'SCP-00085' ? 'Boom hose' : 'Hydraulic hose (burst)', asset: id === 'SCP-00085' ? 'EX-024' : 'JCB-031', job: id === 'SCP-00085' ? 'JOB-0092' : 'JOB-0093', sug: '' }))].filter(p => !dec[p.id])
    todo.forEach(p => add({ id: `sc-${p.id}`, kind: 'action', title: `Decide: scrap, reusable or repairable? ${p.part} from ${p.asset}`, sub: `${p.id} · ${p.job}${p.sug ? ` · mechanic suggests ${p.sug}` : ''}`, tone: 'amber', to: 'S02', opts: { tab: 'inspect' } }))
  }

  // Purchase & stores
  if (role === 'ps') {
    repairableParts(mjobs).forEach(p => {
      const r = repairs[p.id]
      if (!r) add({ id: `rp-${p.id}`, kind: 'action', title: `Send for outside repair: ${p.part} from ${p.asset}`, sub: `${p.id} · ${p.job} · no lathe in our workshop`, tone: 'amber', to: 'P10', opts: { focus: p.id } })
      else if (r.status === 'out') add({ id: `rp-${p.id}`, kind: 'action', title: `Receive back from ${r.sup}: ${p.part}`, sub: `${r.no} · ${p.job} · due ${r.due}`, to: 'P10', opts: { focus: p.id } })
    })
    allPartRequests(mjobs).filter(p => p.stage !== 'issued').forEach(p => {
      const what = `${p.part} × ${p.qty} for ${p.asset}`, sub = `${p.id} · ${p.job} · needed ${p.need === 'today' ? 'today' : 'later'}`
      const urgent = p.need === 'today' ? { chip: 'Today', tone: 'amber' as const } : {}
      if (p.stage === 'purReq') add({ id: `ps-${p.id}`, kind: 'approval', title: `Approve purchase: ${what}`, sub: `${sub} · not in stock`, ...urgent, to: 'P10', opts: { focus: p.id } })
      else if (p.stage === 'purApproved') add({ id: `ps-${p.id}`, kind: 'action', title: `Create the purchase order: ${what}`, sub, ...urgent, to: 'P10', opts: { focus: p.id } })
      else if (p.stage === 'po') add({ id: `ps-${p.id}`, kind: 'action', title: `Receive in the store when it arrives: ${what}`, sub: `${sub} · ${p.po ?? 'on order'}`, ...urgent, to: 'P10', opts: { focus: p.id } })
      else if (p.stage === 'toStore') add({ id: `ps-${p.id}`, kind: 'action', title: `Dispatch: ${what}`, sub: `${sub} · assign an operator to collect it`, ...urgent, to: 'P10', opts: { focus: p.id } })
      else add({ id: `ps-${p.id}`, kind: 'daily', title: `${p.stage === 'dispatched' ? 'Waiting for' : 'Collected by'} ${p.collector}: ${what}`, sub, to: 'P10', opts: { focus: p.id } })
    })
  }

  // Finance and Admin: items that live outside the shared stores.
  if (role === 'fm' || role === 'gm') add({ id: 'inv-0298', kind: 'action', title: 'INV-2027-0298 amendment is with the General Manager', sub: 'Customer invoice correction', to: 'F10', tone: undefined })
  if (role === 'fm') {
    plans.forEach(p => {
      if (p.status === 'new') add({ id: `bp-${p.id}`, kind: 'action', title: `Set up billing: ${p.ref} · ${p.customer}`, sub: `${p.kind} · about ${omr(p.estimate)} ex VAT${p.upfront.length || p.deposit ? ' · money up front' : ''}`, tone: overCredit(p) ? 'red' : 'amber', chip: overCredit(p) ? 'Over credit' : undefined, to: 'F02' })
      else if (p.terms === 'upfront' && payState(p.ref).received < advanceDue(p)) add({ id: `adv-${p.id}`, kind: 'action', title: `Collect the up-front payment: ${p.ref} · ${p.customer}`, sub: `${omr(advanceDue(p))} incl. VAT · dispatch waits for it`, tone: 'amber', to: 'F16' })
      else if (p.billOn === 'return' && payState(p.ref).nextDue > 0 && planInv[p.id]?.[0]) add({ id: `ret-${p.id}`, kind: 'action', title: `Collect payment: ${p.ref} · ${p.customer}`, sub: `${omr(payState(p.ref).nextDue)} due. Post the invoice, then record the payment`, to: 'F16' })
      else if (p.deposit > 0 && !payState(p.ref).depositIn) add({ id: `dep-${p.id}`, kind: 'action', title: `Record the deposit: ${p.ref} · ${p.customer}`, sub: `${omr(p.deposit)} refundable · dispatch waits for it`, tone: 'amber', to: 'F16' })
      else if (!planInv[p.id]?.[0] && p.schedule.length) add({ id: `bpi-${p.id}`, kind: 'action', title: `Make the first invoice: ${p.schedule[0][0]} of ${p.ref}`, sub: `${p.customer} · ${omr(p.schedule[0][2])} · ${p.schedule[0][1]}`, to: 'F02' })
    })
  }
  if (role === 'fm') add({ id: 'payroll', kind: 'daily', title: 'Draft January payroll is ready to check', to: 'F14' })
  if (['wm', 'admin', 'gm'].includes(role)) add({ id: 'ins-ex024', kind: 'daily', title: 'EX-024 insurance expires 14 Feb', sub: 'Renew before the machine goes on its next hire', chip: '25 days', tone: 'amber', to: 'V01', opts: { focus: 'EX-024' } })

  // Moves to the workshop wait for an operator. Workshop Manager, Rental Manager and Rental Executive assign them here.
  if (role === 'wm' || role === 'rm' || role === 're') {
    mjobs.filter(j => j.stage === 'transport').forEach(j => add({ id: `move-${j.id}`, kind: 'action', section: 'move', title: j.transport === 'requested' ? `Assign an operator: ${j.asset} to the workshop` : j.transport === 'offered' ? `Waiting for ${j.mover} to accept: ${j.asset} to the workshop` : `${j.asset} is on its way to the workshop`, sub: j.transport === 'requested' ? (j.moveNote ?? `${j.id} · ${j.work}`) : j.transport === 'offered' ? `${j.id} · asked ${j.mover}` : `${j.mover ?? 'An operator'} accepted and is taking it in`, chip: j.transport === 'requested' ? (j.moveNote ? 'Declined' : 'Needs operator') : j.transport === 'offered' ? 'Asked' : 'In transit', tone: 'amber', to: 'FP01', opts: { focus: `move:${j.id}` } }))
  }

  // Operator
  if (role === 'op') {
    pendingFor(opAlerts, me).forEach(a => add({ id: `opa-${a.id}`, kind: 'emergency', title: a.kind === 'part' ? `Collect ${a.partName} from the store for ${a.asset}` : a.kind === 'move' ? `Take ${a.asset} to the workshop` : `${a.asset} is going for service`, sub: a.kind === 'part' ? `${a.site} · from ${a.by}. Collect it and bring it to the mechanic.` : `${a.site} · from ${a.by}. Read and confirm.`, chip: 'Alert', tone: 'red', to: 'OP01' }))
    mjobs.filter(j => j.stage === 'complete' && !j.sign?.operator && j.operator === me).forEach(j => add({ id: `t-${j.id}`, kind: 'action', title: `Test ${j.asset} after the repair`, sub: `${j.work} · the machine stays blocked until you and the Workshop Manager sign`, chip: 'On the phone', tone: 'amber', to: 'OP01' }))
    if (!(check.day === TODAY && check.sent)) add({ id: 'daily-check', kind: 'daily', title: 'Walk-round check before you start', sub: 'Seven quick marks, on the phone or here', to: 'OP01' })
    add({ id: 'op-ts', kind: 'daily', title: "Today's timesheet", sub: 'Sign it before the customer does', to: 'OP02' })
    add({ id: 'op-issues', kind: 'daily', title: 'Issues I reported', sub: 'See where each one is', to: 'OP03' })
  }

  // Mechanic
  if (role === 'mech') {
    mjobs.filter(j => j.stage !== 'declined' && j.stage !== 'closed').forEach(j => {
      const o = { focus: j.id }
      if (j.stage === 'assigned') add({ id: `m-${j.id}`, kind: 'action', title: `New job: ${j.asset} · ${j.work}`, sub: 'Accept it, or say why you cannot', chip: j.p, tone: 'amber', to: 'MC02', opts: o })
      else if (j.stage === 'inspecting') add({ id: `m-${j.id}`, kind: j.qcNote ? 'emergency' : 'action', title: `Record the inspection: ${j.asset}`, sub: j.qcNote ? `Test rejected: ${j.qcNote}` : j.work, chip: j.qcNote ? 'Rejected' : j.p, tone: j.qcNote ? 'red' : 'amber', to: 'MC02', opts: o })
      else if (j.stage === 'accepted' && !j.result) add({ id: `m-${j.id}`, kind: 'action', title: `Start the inspection: ${j.asset}`, sub: j.work, chip: j.p, tone: 'amber', to: 'MC02', opts: o })
      else if (j.stage === 'accepted') add({ id: `m-${j.id}`, kind: 'action', title: `Start the repair: ${j.asset}`, sub: j.work, to: 'MC02', opts: o })
      else if (j.stage === 'transport') add({ id: `m-${j.id}`, kind: j.transport === 'transit' ? 'action' : 'daily', title: j.transport === 'transit' ? `Confirm ${j.asset} arrived at the workshop` : `Waiting for an operator to take ${j.asset} in`, sub: j.work, to: 'MC02', opts: o })
      else if (j.stage === 'complete') add({ id: `m-${j.id}`, kind: 'daily', title: `Being tested: ${j.asset}`, sub: 'Waiting for the operator and the Workshop Manager', to: 'MC02', opts: o })
      else add({ id: `m-${j.id}`, kind: 'daily', title: `${j.stage === 'paused' ? 'Paused' : 'Working on'}: ${j.asset} · ${j.work}`, sub: j.stage === 'paused' ? j.pauseReason : undefined, chip: j.p, to: 'MC02', opts: o })
    })
    mjobs.flatMap(j => j.parts.map(p => ({ j, p }))).filter(({ p }) => stageOf(p) === 'collected').forEach(({ j, p }) => add({ id: `mp-${p.id}`, kind: 'action', title: `Receive ${p.part} × ${p.qty} from ${p.collector}`, sub: `${p.id} · ${j.id} · ${j.asset}`, tone: 'amber', to: 'MC03', opts: { focus: j.id } }))
    add({ id: 'mech-parts', kind: 'daily', title: 'My part requests', sub: 'What the store has issued or ordered', to: 'MC03' })
    add({ id: 'mech-hours', kind: 'daily', title: 'My hours this week', to: 'MC04' })
  }

  const order = (a: FocusItem, b: FocusItem) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)
  const sorted = [...items].sort(order)
  const counts = { emergency: 0, approval: 0, action: 0, daily: 0 } as Record<FocusKind, number>
  sorted.forEach(i => { counts[i.kind] += i.weight ?? 1 })
  return { items: sorted, counts, total: counts.emergency + counts.approval + counts.action }
}

/** One line of the list. Compact in the dock, roomier on the page. */
export function FocusRow({ item, compact, onGo }: { item: FocusItem; compact?: boolean; onGo?: () => void }) {
  const ctx = useAffa()
  const k = KINDS[item.kind]
  const chip = item.tone === 'red' ? 'bg-alert-tint text-alert-ink' : item.tone === 'amber' ? 'bg-workshop-tint text-workshop-ink' : item.tone === 'green' ? 'bg-finance-tint text-finance-ink' : item.tone === 'indigo' ? 'bg-primary-tint text-primary' : 'bg-page text-muted'
  return (
    <button onClick={() => { onGo?.(); ctx.navigate(item.to, item.opts) }} className={`group flex w-full items-start gap-3 rounded-[12px] text-start transition-colors hover:bg-page ${compact ? 'px-2.5 py-2' : 'px-3 py-3'}`}>
      <span className={`mt-0.5 grid shrink-0 place-items-center rounded-full ${k.chip} ${compact ? 'h-7 w-7' : 'h-9 w-9'}`}><k.Icon className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} /></span>
      <span className="min-w-0 flex-1">
        <span className={`block font-medium ${compact ? 'text-[13px] leading-5' : 'text-[14px]'}`}>{item.title}</span>
        {item.sub && <span className={`block text-muted ${compact ? 'line-clamp-1 text-[12px]' : 'text-[12px]'}`}>{item.sub}</span>}
      </span>
      {item.chip && <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${chip}`}>{item.chip}</span>}
      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
    </button>
  )
}

/** The list itself with a header: used for the floating panel and the pinned rail. */
function DockBody({ role, onClose, rail }: { role: Role; onClose?: () => void; rail?: boolean }) {
  const ctx = useAffa()
  const dock = useFocusDock()
  const { items, counts } = useFocus(role)
  const shown = items.filter(i => i.kind !== 'daily')
  const cap = (k: FocusKind) => (rail ? 8 : k === 'emergency' ? 3 : 4)
  const daily = items.filter(i => i.kind === 'daily')
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-line px-4 py-3">
        <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-primary text-white"><Crosshair className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-5">Focus Point</p>
          <p className="text-[12px] text-muted">{counts.emergency ? `${counts.emergency} emergency · ` : ''}{counts.approval} to decide · {counts.action} actions</p>
        </div>
        <button onClick={() => focusDock.set(d => ({ ...d, pinned: !d.pinned, open: false }))} aria-label={dock.pinned ? 'Unpin Focus Point' : 'Keep Focus Point docked on every screen'} title={dock.pinned ? 'Unpin' : 'Dock on the side of every screen (wide screens)'} className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-page ${dock.pinned ? 'text-primary' : 'text-muted'}`}>{dock.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}</button>
        {onClose && <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-page"><X className="h-4 w-4" /></button>}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {shown.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">Nothing needs you right now.</p>}
        {KIND_ORDER.filter(k => k !== 'daily').map(k => {
          const all = shown.filter(i => i.kind === k)
          const rows = all.slice(0, cap(k))
          if (!rows.length) return null
          return (
            <div key={k} className="mb-1">
              <p className={`px-2.5 pb-0.5 pt-2 text-[11px] font-semibold uppercase tracking-wide ${KINDS[k].text}`}>{KINDS[k].label} · {all.length}</p>
              {rows.map(i => <FocusRow key={i.id} item={i} compact onGo={onClose} />)}
              {all.length > rows.length && <button onClick={() => { onClose?.(); ctx.navigate('FP01') }} className="px-2.5 py-1 text-[12px] font-medium text-primary hover:underline">+{all.length - rows.length} more</button>}
            </div>
          )
        })}
        {daily.length > 0 && (
          <div className="mb-1">
            <p className={`px-2.5 pb-0.5 pt-2 text-[11px] font-semibold uppercase tracking-wide ${KINDS.daily.text}`}>Today · {daily.length}</p>
            {daily.slice(0, rail ? 6 : 3).map(i => <FocusRow key={i.id} item={i} compact onGo={onClose} />)}
          </div>
        )}
      </div>
      <button onClick={() => { onClose?.(); ctx.navigate('FP01') }} className="flex shrink-0 items-center justify-center gap-1.5 border-t border-line px-4 py-3 text-[13px] font-semibold text-primary hover:bg-page">Open Focus Point <ArrowRight className="h-4 w-4 rtl:rotate-180" /></button>
    </div>
  )
}

/** When pinned: a rail docked beside the page, under the top bar, on wide screens. */
export function FocusRail({ role, hide }: { role: Role; hide?: boolean }) {
  const dock = useFocusDock()
  if (hide || !dock.pinned) return null
  return <aside aria-label="Focus Point" className="hidden h-full w-[320px] shrink-0 border-s border-line bg-card xl:block"><DockBody role={role} rail /></aside>
}

/** Floating launcher with a panel; it stays on screen and, when the rail is docked, only shows on narrower screens. */
export function FocusDock({ role, hide }: { role: Role; hide?: boolean }) {
  const dock = useFocusDock()
  const { counts, total } = useFocus(role)
  if (hide) return null
  const close = () => focusDock.set(d => ({ ...d, open: false }))
  return (
    <>
      <div className={dock.pinned ? 'xl:hidden' : ''}>
        {dock.open && <div className="fixed inset-0 z-40" onClick={close} />}
        {dock.open && (
          <div role="dialog" aria-label="Focus Point" className="fixed bottom-20 end-4 z-50 flex max-h-[min(640px,calc(100dvh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[18px] border border-line bg-card shadow-[var(--shadow-soft)] sm:end-6">
            <DockBody role={role} onClose={close} />
          </div>
        )}
        {/* <button onClick={() => focusDock.set(d => ({ ...d, open: !d.open }))} aria-label="Focus Point" aria-expanded={dock.open} className="fixed bottom-5 end-4 z-50 flex h-12 items-center gap-2 rounded-full bg-primary px-4 text-[14px] font-semibold text-white shadow-lg shadow-primary/30 transition-transform hover:-translate-y-0.5 active:scale-95 sm:end-6">
          <Crosshair className="h-5 w-5" />
          <span className="hidden sm:inline">Focus Point</span>
          {total > 0 && <span className={`grid min-w-6 place-items-center rounded-full px-1.5 text-[12px] font-bold ${counts.emergency ? 'bg-alert text-white' : 'bg-white text-primary'}`}>{total > 99 ? '99+' : total}</span>}
        </button> */}
      </div>
    </>
  )
}

/** The count shown on the top bar and in the menu. */
export function useFocusTotal(role: Role) { return useFocus(role).total }
