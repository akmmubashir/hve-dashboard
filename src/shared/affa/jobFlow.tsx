// The Workshop Manager's, Rental's and operator's parts of one job card, shared by the job board, the full job card and the dashboards.
import React, { useState } from 'react'
import { Check, X, ShieldCheck, Truck, Wrench, UserRoundCog, BellRing, TriangleAlert, Warehouse, Hourglass } from 'lucide-react'
import { Card, CardHeader, Button, Pill, Avatar, Thumb, Field, Modal, Segmented, inputCls } from './ui'
import { useAffa, ROLE_LABEL } from './context'
import { usePeople } from './people'
import { useSettings } from './settings'
import { operatorOn, sendOperatorAlert } from './operatorAlert'
import { offerMove, withdrawMove, arrivedAtWorkshop, availableOperators } from './moveFlow'
import { Select } from '../../components/ui/select'
import { vehicleStore } from './registry'
import { serviceOf } from './servicePlan'
import { useSvcReqs, decideService, arrangeReplacement, createJobCard, type SvcReq } from './serviceFlow'
import { failTest, signTest, setTransport, setTestOperator, signWaiting, submitInspection, useMJobs, type MJob, type InspectionResult } from './mechanicJob'

const WM = 'Rajesh Kumar'
const CHECKS = ['The fault is gone, checked on the machine', 'Test run of 30 minutes: no leak, noise or warning light', 'Guards, covers and safety devices fitted', 'Old parts registered and the area is clean']

/** Both sign-offs for the test after the repair. The operator signs on the phone; the Workshop Manager signs here. */
export function TestingPanel({ j }: { j: MJob }) {
  const ctx = useAffa()
  const ops = usePeople().filter(p => p.role === 'op' && p.status === 'active')
  const [checks, setChecks] = useState<boolean[]>(CHECKS.map(() => false))
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const isWm = ctx.role === 'wm'
  const waiting = signWaiting(j)
  const operatorKey = ops.find(p => p.name === j.operator)?.key
  const closed = j.stage === 'closed'
  const testing = j.stage === 'complete'

  const sign = () => {
    const done = signTest(j.id, 'wm', WM)
    ctx.toast(done ? `${j.id} approved. ${j.asset} is ready to release.` : `You signed ${j.id}. Waiting for operator ${j.operator} to sign on the phone.`)
  }
  const reject = () => {
    if (!note.trim()) { setErr('Write what failed, so the mechanic knows what to look at.'); return }
    failTest(j.id, `${WM}: ${note.trim()}`)
    setChecks(CHECKS.map(() => false)); setNote(''); setErr('')
    ctx.toast(`${j.id} rejected. It goes back to Anil for a new inspection.`, 'warn')
  }

  return (
    <Card className={closed ? 'border-finance-line' : ''}>
      <CardHeader title="Test after repair" sub="Two sign-offs: the operator and the Workshop Manager" />
      {!testing && !closed && <p className="rounded-[10px] bg-workshop-tint px-3 py-2 text-[12px] text-workshop-ink">The test opens when the mechanic marks every task done.</p>}
      {(testing || closed) && (
        <>
          <div className="flex items-center gap-3 rounded-[12px] bg-page p-3">
            <Avatar who={operatorKey} name={j.operator} size={36} />
            <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{j.operator}</p><p className="text-[12px] text-muted">Operator · signs on the phone</p></div>
            {j.sign?.operator ? <Pill tone="green" icon={<Check className="h-3 w-3" />}>Signed</Pill> : <Pill tone="amber" icon={<Hourglass className="h-3 w-3" />}>Waiting</Pill>}
          </div>
          {testing && isWm && !j.sign?.operator && (
            <Field label="Test operator" hint="If the machine has no AFFA operator (the customer’s operator), or this one is busy on another job, pick who tests it.">
              <Select value={ops.some(p => p.name === j.operator) ? j.operator : ''} onChange={e => { setTestOperator(j.id, e.target.value); ctx.toast(`${e.target.value} will test ${j.asset}.`) }} className={`${inputCls} mt-3`}>
                {!ops.some(p => p.name === j.operator) && <option value="">{j.operator}</option>}
                {ops.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
              </Select>
            </Field>
          )}
          <div className="mt-3 flex items-center gap-3 rounded-[12px] bg-page p-3">
            <Avatar who="rajesh" name={WM} size={36} />
            <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{WM}</p><p className="text-[12px] text-muted">Workshop Manager · signs here</p></div>
            {j.sign?.wm ? <Pill tone="green" icon={<Check className="h-3 w-3" />}>Signed</Pill> : <Pill tone="amber" icon={<Hourglass className="h-3 w-3" />}>Waiting</Pill>}
          </div>
          {closed && <div className="mt-4 rounded-[12px] bg-finance-tint p-3 text-[13px] text-finance-ink"><p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4" />Approved · both signed</p><p className="mt-1">{j.asset} can be released to rental.</p></div>}
          {testing && !j.sign?.wm && isWm && (
            <div className="mt-4">
              <div className="space-y-1.5">
                {CHECKS.map((c, i) => (
                  <label key={c} className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={checks[i]} onChange={e => setChecks(x => x.map((y, k) => (k === i ? e.target.checked : y)))} className="mt-0.5 h-4 w-4 accent-[#047857]" />{c}</label>
                ))}
              </div>
              <Field label="If you reject, what failed?" error={err || undefined}><textarea value={note} onChange={e => { setNote(e.target.value); setErr('') }} className={`${inputCls} mt-3 h-16 py-2`} /></Field>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="danger" icon={<X className="h-4 w-4" />} onClick={reject}>Reject</Button>
                <Button variant="success" disabled={!checks.every(Boolean)} icon={<Check className="h-4 w-4" />} onClick={sign}>Sign off</Button>
              </div>
            </div>
          )}
          {testing && j.sign?.wm && waiting.length > 0 && <p className="mt-3 text-[12px] text-muted">Still waiting for {waiting.join(' and ')}.</p>}
          {testing && !isWm && !j.sign?.wm && <p className="mt-3 text-[12px] text-muted">The Workshop Manager signs here once the checks are done.</p>}
        </>
      )}
    </Card>
  )
}

/** The Workshop Manager, Rental Manager or Rental Executive can give a move to the workshop to an operator. */
export const MOVE_ROLES = ['wm', 'rm', 're']
/** Asks an available operator to take the machine in. They accept or decline on the phone or in the ERP. */
export function assignMover(j: MJob, who: string, by: string) { offerMove(j, who, by) }

/** Operator picker for a move: only operators who are free (not on leave, not on another job, not already carrying a move). */
function MoverPicker({ j, who, setWho }: { j: MJob; who: string; setWho: (v: string) => void }) {
  const opts = availableOperators(j.asset)
  return (
    <div className="space-y-2">
      {j.moveNote && <p className="flex gap-2 rounded-[10px] bg-alert-tint p-2.5 text-[13px] text-alert-ink"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{j.moveNote}. Choose someone else.</p>}
      <Field label="Available operators" hint={opts.length ? 'Only operators who are free now are listed. The operator gets a request and accepts it.' : 'Nobody is free right now. Try again later or free an operator first.'}>
        <Select value={who} onChange={e => setWho(e.target.value)} className={inputCls}><option value="">Choose an operator</option>{opts.map(o => <option key={o.name} value={o.name}>{o.name} · {o.note}</option>)}</Select>
      </Field>
    </div>
  )
}

/** Moving a machine to the workshop: an available operator is asked, accepts, takes it in and confirms arrival. The truck and driver are outside the system. */
export function TransportPanel({ j }: { j: MJob }) {
  const ctx = useAffa()
  const [who, setWho] = useState('')
  if (j.stage !== 'transport') return null
  const isWm = ctx.role === 'wm'
  const canAssign = !!ctx.role && MOVE_ROLES.includes(ctx.role)
  const send = () => {
    if (!who || !ctx.role) return
    assignMover(j, who, ROLE_LABEL[ctx.role].person)
    ctx.toast(`${who} was asked to take ${j.asset} in. Waiting for them to accept.`)
  }
  const msg = j.transport === 'requested' ? 'The mechanic found it must be repaired in the workshop. Ask an available operator to take it in. The truck is arranged outside this system.'
    : j.transport === 'offered' ? `${j.mover} was asked and has not accepted yet.` : `${j.mover ?? 'The operator'} accepted and is on the way. The operator confirms when it is at the workshop.`
  return (
    <Card className="border-workshop-line">
      <CardHeader title="Move to the workshop" sub={`${j.asset} · ${j.site.startsWith('Moving') ? 'from site' : j.site}`} />
      <div className="flex items-center gap-3 rounded-[12px] bg-workshop-tint p-3 text-[13px] text-workshop-ink"><Truck className="h-5 w-5 shrink-0" />{msg}</div>
      {j.transport === 'requested' && canAssign && (
        <div className="mt-3 space-y-3">
          <MoverPicker j={j} who={who} setWho={setWho} />
          <Button variant="primary" className="w-full" disabled={!who} icon={<Truck className="h-4 w-4" />} onClick={send}>Send request to the operator</Button>
        </div>
      )}
      {j.transport === 'offered' && canAssign && <Button className="mt-3 w-full" onClick={() => { withdrawMove(j, ROLE_LABEL[ctx.role!].person); ctx.toast('Request withdrawn. Choose another operator.') }}>Withdraw and choose someone else</Button>}
      {j.transport === 'transit' && (isWm || ctx.role === 'mech') && <Button className="mt-3 w-full" icon={<Warehouse className="h-4 w-4" />} onClick={() => { arrivedAtWorkshop(j.id, isWm ? ROLE_LABEL.wm.person : 'Anil'); ctx.toast(`${j.asset} arrived at the workshop. The mechanic can start the repair.`) }}>Confirm it arrived (if the operator has not)</Button>}
    </Card>
  )
}

/** Assign the operator for a move without leaving the page it was raised on. */
export function AssignMoverModal({ j, role, onClose }: { j: MJob; role: 'wm' | 'rm' | 're'; onClose: () => void }) {
  const ctx = useAffa()
  const [who, setWho] = useState('')
  const go = () => { assignMover(j, who, ROLE_LABEL[role].person); onClose(); ctx.toast(`${who} was asked to take ${j.asset} in. Waiting for them to accept.`) }
  return (
    <Modal open onClose={onClose} title={`Move ${j.asset} to the workshop`} sub={`${j.id} · ${j.work}`} width={500}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!who} icon={<Truck className="h-4 w-4" />} onClick={go}>Send request to the operator</Button></>}>
      <div className="space-y-4">
        <div className="rounded-[12px] bg-page p-3 text-[13px]"><p className="font-semibold">{j.asset} · {j.model}</p><p className="mt-0.5 text-muted">{j.site.startsWith('Moving') ? 'Out on site' : j.site}. {j.result?.findings ? `Mechanic found: ${j.result.findings}.` : ''}</p></div>
        <MoverPicker j={j} who={who} setWho={setWho} />
        <p className="flex gap-2 text-[13px] text-muted"><Truck className="mt-0.5 h-4 w-4 shrink-0" />The operator gets a request on the phone and in the ERP, and accepts it or says why not. The truck and its driver are arranged outside this system.</p>
      </div>
    </Modal>
  )
}

/** Machines waiting to move to the workshop, and the ones on the way. Shown in Focus Point to the Workshop Manager, Rental Manager and Rental Executive. */
export function MoveRequests({ role, focusId }: { role: 'wm' | 'rm' | 're'; focusId?: string }) {
  const ctx = useAffa()
  const jobs = useMJobs().filter(j => j.stage === 'transport')
  const [pick, setPick] = useState<string | null>(focusId?.startsWith('move:') ? focusId.slice(5) : null)
  if (!jobs.length) return null
  const sel = jobs.find(j => j.id === pick && j.transport === 'requested')
  const img = (a: string) => vehicleStore.get().find(v => v.id === a)?.img ?? ''
  return (
    <Card className="mb-6" id="moves">
      <CardHeader title="Moves to the workshop" icon={<Truck className="h-4 w-4" />} sub="The mechanic found these must be repaired in the workshop. Ask an available operator; they accept, take it in and confirm. The truck is arranged outside the system." />
      <ul className="divide-y divide-line">
        {jobs.map(j => (
          <li key={j.id} className="flex flex-wrap items-center gap-3 py-3">
            <Thumb src={img(j.asset)} size={40} />
            <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{j.asset} · {j.model.split(' · ')[0]} <span className="font-normal text-muted">{j.id}</span></p><p className="text-[12px] text-muted">{j.work}</p>{j.moveNote && j.transport === 'requested' && <p className="mt-0.5 text-[12px] font-medium text-alert-ink">{j.moveNote}</p>}</div>
            {j.transport === 'requested' && <Button size="sm" variant="primary" icon={<Truck className="h-3.5 w-3.5" />} onClick={() => setPick(j.id)}>{j.moveNote ? 'Choose another operator' : 'Assign operator'}</Button>}
            {j.transport === 'offered' && <><Pill tone="amber" icon={<Hourglass className="h-3 w-3" />}>Waiting for {j.mover} to accept</Pill><Button size="sm" onClick={() => { withdrawMove(j, ROLE_LABEL[role].person); ctx.toast('Request withdrawn.') }}>Withdraw</Button></>}
            {j.transport === 'transit' && <Pill tone="green" icon={<Truck className="h-3 w-3" />}>{j.mover} accepted · on the way</Pill>}
          </li>
        ))}
      </ul>
      {sel && <AssignMoverModal j={sel} role={role} onClose={() => setPick(null)} />}
    </Card>
  )
}

const onWho = (r: SvcReq) => (r.onRent ? <Pill tone="red" icon={<Truck className="h-3 w-3" />}>On rent</Pill> : <Pill tone="slate">In the yard</Pill>)

/**
 * Service reminders and their approval, as each role sees them.
 * Workshop Manager: watches them and opens the job card once Rental approved. Rental Manager and Executive: approve, or ask to wait.
 */
/** Red alert for a machine that is out on hire: taking it in for service takes it away from the customer. */
export function OnRentAlert({ r, step }: { r: SvcReq; step: 'approve' | 'job' }) {
  return (
    <div role="alert" className="flex gap-3 rounded-[12px] border border-alert-line bg-alert-tint px-4 py-3 text-alert-ink">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-alert" />
      <div className="text-[13px] leading-5">
        <p className="font-semibold">{r.asset} is on rent right now</p>
        <p className="mt-0.5">{r.where ? `It is out at ${r.where}. ` : ''}{step === 'approve'
          ? 'A service takes it off hire and away from the customer. Agree the date with the customer first, or arrange a replacement machine.'
          : 'The mechanic goes to the machine on site, or Rental brings it in. If it has to come in, the customer needs a replacement and hire downtime starts.'}</p>
      </div>
    </div>
  )
}

/** Rental confirms a service reminder: what happens next, and a danger alert when the machine is on rent. */
export function ApproveServiceModal({ r, role, onClose }: { r: SvcReq; role: 'rm' | 're'; onClose: () => void }) {
  const ctx = useAffa()
  const [ack, setAck] = useState(false)
  const me = ROLE_LABEL[role].person
  const go = () => { decideService(r.id, true, role, me); onClose(); ctx.toast(`Service for ${r.asset} approved. ${WM} opens the job card.`) }
  return (
    <Modal open onClose={onClose} title={`Approve service for ${r.asset}?`} sub={`${r.name} · ${r.svc} · ${r.due}`} width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant={r.onRent ? 'danger' : 'success'} disabled={r.onRent && !ack} icon={<Check className="h-4 w-4" />} onClick={go}>Approve service</Button></>}>
      <div className="space-y-4">
        {r.onRent && <OnRentAlert r={r} step="approve" />}
        {r.onRent && <p className="text-[13px] text-muted">{operatorOn(r.asset) ? <>Operator on it: <b className="text-ink">{operatorOn(r.asset)!.name}</b>. They get a red alert when the job card is created.</> : <>No operator is on it. When the job card is created, the Workshop Manager assigns one and alerts them.</>}</p>}
        {r.overdue && <p className="flex gap-2 rounded-[12px] border border-amber-line bg-amber-tint px-3 py-2.5 text-[13px] text-amber-ink"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />This service is already overdue.</p>}
        <p className="text-[14px] text-muted">{WM} gets this approval, opens the job card and gives it to a mechanic. Either Rental Manager or Rental Executive can approve; once you do, the other one no longer needs to.</p>
        {r.onRent && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-alert-line px-3 py-2.5 text-[13px]">
            <input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--alert)]" />
            <span>I know {r.asset} is on rent and the customer has been or will be told.</span>
          </label>
        )}
      </div>
    </Modal>
  )
}

/** The Workshop Manager opens the job card from an approved request: priority, where, who, and a danger alert when the machine is on rent. */
export function CreateJobCardModal({ r, onClose }: { r: SvcReq; onClose: () => void }) {
  const ctx = useAffa()
  const { ownWorkshop } = useSettings()
  const mechs = usePeople().filter(p => p.role === 'mech' && p.status === 'active')
  const [prio, setPrio] = useState<'P1' | 'P2' | 'P3'>(r.overdue ? 'P2' : 'P3')
  const [where, setWhere] = useState<'shop' | 'site'>(r.onRent ? 'site' : 'shop')
  const [who, setWho] = useState('')
  const [note, setNote] = useState('')
  const current = r.onRent ? operatorOn(r.asset) : undefined
  const ops = usePeople().filter(p => p.role === 'op' && p.status === 'active')
  const [newOp, setNewOp] = useState('')
  const create = () => {
    const job = createJobCard(r.id, { prio, site: where === 'site', who: who || undefined, note: note.trim() })
    onClose()
    if (!job) return
    const target = current?.name ?? newOp
    if (r.onRent && target) sendOperatorAlert({ asset: r.asset, operator: target, site: r.where || current?.site || '', svc: r.svc, ref: job.id, by: WM, assigned: !current })
    const to = (r.onRent && target ? `${target} alerted${current ? '' : ' and assigned to the machine'}. ` : '') + (who ? `Mechanic: ${mechs.find(p => (p.key || p.name) === who)?.name ?? who}.` : 'Give it to a mechanic.')
    ctx.toast(`${job.id} opened for ${r.asset}. ${to}`)
    ctx.navigate('W03', { focus: job.id })
  }
  return (
    <Modal open onClose={onClose} title="Create job card" sub={`${r.asset} · ${r.name} · from ${r.id}`} width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<Wrench className="h-4 w-4" />} onClick={create}>Create job card</Button></>}>
      <div className="space-y-4">
        {r.onRent && <OnRentAlert r={r} step="job" />}
        <div className="grid gap-2 rounded-[12px] bg-page p-3 text-[13px] sm:grid-cols-3">
          <div><p className="text-[12px] text-muted">Service</p><p className="font-semibold">{r.svc}</p></div>
          <div><p className="text-[12px] text-muted">Due</p><p className="font-semibold">{r.overdue ? 'Overdue' : r.due.replace(/^Due /, '')}</p></div>
          <div><p className="text-[12px] text-muted">Approved by</p><p className="font-semibold">{r.decidedBy ?? 'Rental'}</p></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><p className="mb-1.5 text-[12px] font-medium text-muted">Priority</p><Segmented size="sm" value={prio} onChange={setPrio} options={[{ value: 'P1', label: 'P1 · today' }, { value: 'P2', label: 'P2' }, { value: 'P3', label: 'P3' }]} /></div>
          <div><p className="mb-1.5 text-[12px] font-medium text-muted">Where</p><Segmented size="sm" value={where} onChange={setWhere} options={[{ value: 'shop', label: 'Workshop' }, { value: 'site', label: 'On site' }]} /></div>
        </div>
        {r.onRent && (current ? (
          <div className="flex items-center gap-3 rounded-[12px] border border-alert-line px-3 py-2.5 text-[13px]">
            <Avatar who={current.who} size={32} />
            <p className="min-w-0 flex-1"><b>{current.name}</b> is the operator on {r.asset}<span className="block text-[12px] text-muted">A red alert goes to them on the phone and in the ERP when you create the job card.</span></p>
          </div>
        ) : (
          <Field label="Operator to alert" hint={`No operator is on ${r.asset}. Choose one: they are assigned to the machine and get the alert.`}>
            <Select value={newOp} onChange={e => setNewOp(e.target.value)} className={inputCls}><option value="">Don’t alert anyone</option>{ops.map(p => <option key={p.id} value={p.name}>{p.name} · {p.branch}</option>)}</Select>
          </Field>
        ))}
        {ownWorkshop && (
          <Field label="Assign to" hint="Leave it open to give the job to a mechanic from the job board.">
            <Select value={who} onChange={e => setWho(e.target.value)} className={inputCls}><option value="">Decide later</option>{mechs.map(p => <option key={p.key || p.name} value={p.key || p.name}>{p.name}</option>)}</Select>
          </Field>
        )}
        <Field label="Note for the mechanic"><textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder="Optional. e.g. customer is at the site until noon" className={`${inputCls} h-auto py-2`} /></Field>
      </div>
    </Modal>
  )
}

export function ServiceRequests({ role }: { role: 'wm' | 'rm' | 're' }) {
  const ctx = useAffa()
  const all = useSvcReqs()
  const [no, setNo] = useState<string | null>(null)
  const [ask, setAsk] = useState<{ id: string; step: 'approve' | 'job' } | null>(null)
  const [reason, setReason] = useState('')
  const [rep, setRep] = useState('')
  const me = ROLE_LABEL[role].person
  const [showAll, setShowAll] = useState(false)
  // Most urgent first: replacements, approved ones the Workshop can open, overdue, then the soonest due.
  const rank = (r: (typeof all)[number]) => (r.kind === 'replacement' ? 0 : r.status === 'approved' ? 1 : r.status === 'waiting' ? (r.overdue ? 2 : 3) : 4) * 1e6 + (serviceOf(r.asset)?.remH ?? 9e5)
  const list = all.filter(r => (role === 'wm' ? r.status !== 'done' || r.kind === 'preventive' : r.kind === 'replacement' ? r.status === 'waiting' : r.status !== 'job' && r.status !== 'done')).sort((a, b) => rank(a) - rank(b))
  const mine = showAll ? list : list.slice(0, 5)
  if (!list.length) return null
  const img = (a: string) => vehicleStore.get().find(v => v.id === a)?.img ?? ''
  const waitingN = all.filter(r => r.status === 'waiting').length

  return (
    <Card className="mb-6" id="service-reminders">
      <CardHeader title="Service reminders" icon={<BellRing className="h-4 w-4" />} sub={role === 'wm' ? 'Reminders go to you, the Rental Manager and the Rental Executive. Once Rental approves, you open the job card and give it to a mechanic.' : 'Machines near their service. Approve to let the Workshop take the machine in, or ask to wait.'} action={waitingN ? <Pill tone="amber">{waitingN} waiting</Pill> : undefined} />
      <ul className="divide-y divide-line">
        {mine.map(r => (
          <li key={r.id} className="py-3">
            <div className="flex flex-wrap items-center gap-3">
              <Thumb src={img(r.asset)} size={40} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold">{r.asset} · {r.name} <span className="font-normal text-muted">{r.id}</span></p>
                <p className="text-[12px] text-muted">{r.kind === 'replacement' ? `${r.jobId}: ${r.svc}. Needs a replacement machine for the hire.` : `${r.svc} · ${r.due}`}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5">{onWho(r)}{r.overdue && <Pill tone="red" icon={<TriangleAlert className="h-3 w-3" />}>Overdue</Pill>}{r.kind === 'replacement' && <Pill tone="violet">Replacement</Pill>}</p>
                {r.onRent && r.kind === 'preventive' && r.status !== 'job' && r.status !== 'done' && <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-alert"><TriangleAlert className="h-3.5 w-3.5" />Out on hire{r.where ? ` at ${r.where}` : ''}: servicing takes it away from the customer.</p>}
              </div>
              {r.status === 'waiting' && role !== 'wm' && r.kind === 'preventive' && no !== r.id && (
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => { setNo(r.id); setReason('') }}>Not now</Button>
                  <Button size="sm" variant="success" icon={<Check className="h-3.5 w-3.5" />} onClick={() => setAsk({ id: r.id, step: 'approve' })}>Approve</Button>
                </div>
              )}
              {r.status === 'waiting' && role === 'wm' && r.kind === 'preventive' && <Pill tone="amber" icon={<Hourglass className="h-3 w-3" />}>Waiting for Rental</Pill>}
              {r.status === 'waiting' && role === 'wm' && r.kind === 'replacement' && <Pill tone="amber">Rental arranging</Pill>}
              {r.status === 'approved' && role === 'wm' && <Button size="sm" variant="primary" icon={<Wrench className="h-3.5 w-3.5" />} onClick={() => setAsk({ id: r.id, step: 'job' })}>Create job card</Button>}
              {r.status === 'approved' && role !== 'wm' && <Pill tone="green">Approved · Workshop next</Pill>}
              {r.status === 'rejected' && <Pill tone="red">Asked to wait</Pill>}
              {r.status === 'job' && <Pill tone="indigo">Job {r.jobId}</Pill>}
            </div>
            {r.status === 'waiting' && role !== 'wm' && r.kind === 'preventive' && no === r.id && (
              <div className="mt-3 flex flex-wrap gap-2"><input value={reason} onChange={e => setReason(e.target.value)} placeholder="Why wait? e.g. customer needs it until the 28th" className={`${inputCls} min-w-[240px] flex-1`} /><Button onClick={() => setNo(null)}>Cancel</Button><Button variant="danger" disabled={!reason.trim()} onClick={() => { decideService(r.id, false, role, me, reason.trim()); setNo(null); ctx.toast(`Service for ${r.asset} put off. The Workshop is told.`, 'info') }}>Ask to wait</Button></div>
            )}
            {r.status === 'waiting' && role !== 'wm' && r.kind === 'replacement' && (
              <div className="mt-3 flex flex-wrap gap-2"><input value={rep} onChange={e => setRep(e.target.value)} placeholder="Which machine goes to the customer instead?" className={`${inputCls} min-w-[240px] flex-1`} /><Button variant="success" disabled={!rep.trim()} onClick={() => { arrangeReplacement(r.id, role, me, rep.trim()); setRep(''); ctx.toast(`Replacement for ${r.asset} arranged: ${rep.trim()}.`) }}>Replacement arranged</Button></div>
            )}
            {r.note && r.status !== 'waiting' && <p className="mt-2 text-[12px] text-muted">{r.decidedBy}: {r.note}</p>}
          </li>
        ))}
      </ul>
      {ask && (() => { const q = all.find(x => x.id === ask.id); if (!q) return null; return ask.step === 'approve' && role !== 'wm' ? <ApproveServiceModal r={q} role={role} onClose={() => setAsk(null)} /> : ask.step === 'job' ? <CreateJobCardModal r={q} onClose={() => setAsk(null)} /> : null })()}
      {list.length > 5 && <button onClick={() => setShowAll(v => !v)} className="mt-2 text-[13px] font-medium text-primary hover:underline">{showAll ? 'Show the 5 most urgent' : `Show all ${list.length}`}</button>}
    </Card>
  )
}

/** The mechanic's inspection result: what is wrong, and whether to repair on site or move the machine to the workshop. */
export function InspectionModal({ j, onClose, onDone }: { j: MJob; onClose: () => void; onDone: (stage: string, r: InspectionResult) => void }) {
  const onRent = vehicleStore.get().find(v => v.id === j.asset)?.status === 'onrent'
  const [where, setWhere] = useState<'onsite' | 'workshop'>('onsite')
  const [findings, setFindings] = useState('')
  const [est, setEst] = useState('4')
  const [replacement, setReplacement] = useState(false)
  const [err, setErr] = useState('')
  const send = () => {
    if (!findings.trim()) return setErr('Write what you found.')
    if (!(Number(est) > 0)) return setErr('Give an estimate in hours.')
    const r: InspectionResult = { where, findings: findings.trim(), estH: Number(est), replacement: onRent && replacement }
    onDone(submitInspection(j.id, r), r)
  }
  return (
    <Modal open onClose={onClose} title={`Inspection result · ${j.id}`} sub={`${j.asset} · ${j.work}`} width={520} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={send}>Send result</Button></>}>
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Where will it be repaired?</p>
          <div className="grid grid-cols-2 gap-2">
            {([['onsite', 'Work on site', Wrench], ['workshop', 'Move to workshop', Truck]] as const).map(([k, label, I]) => (
              <button key={k} onClick={() => setWhere(k)} aria-pressed={where === k} className={`flex items-center gap-2 rounded-[12px] border px-3 py-3 text-[14px] font-medium ${where === k ? 'border-primary bg-primary-tint text-primary' : 'border-line'}`}><I className="h-4 w-4" />{label}</button>
            ))}
          </div>
          {where === 'workshop' && <p className="mt-2 text-[12px] text-muted">The Workshop Manager sends an operator to take it in. You start the repair when the machine arrives.</p>}
        </div>
        <Field label="What you found" required error={err.startsWith('Write') ? err : undefined}><textarea value={findings} onChange={e => { setFindings(e.target.value); setErr('') }} className={`${inputCls} h-24 py-2`} placeholder="e.g. main pump leaking inside, boom hose cracked" /></Field>
        <Field label="Estimate, hours" required error={err.startsWith('Give') ? err : undefined}><input value={est} inputMode="decimal" onChange={e => { setEst(e.target.value); setErr('') }} className={inputCls} /></Field>
        {onRent && <label className="flex items-start gap-2 rounded-[12px] bg-page p-3 text-[13px]"><input type="checkbox" checked={replacement} onChange={e => setReplacement(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#047857]" /><span><b>The customer needs a replacement machine.</b> {j.asset} is on hire and will be out for a while. Only the Rental Manager and Rental Executive are told.</span></label>}
      </div>
    </Modal>
  )
}
