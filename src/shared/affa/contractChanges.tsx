// Changes to an active contract (R19): replace or upgrade a machine, extend or renew, cancel a line after delivery.
// Each one becomes a dated amendment that waits for approval; billing already posted is never overwritten.
import React, { useState } from 'react'
import { Ban, BadgeCheck, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { Button, Field, inputCls, Modal, Pill, Segmented, Thumb } from './ui'
import { useAffa, formalAtLeast } from './context'
import { omr, IMG } from './data'
import { createStore } from './store'
import { useSettings } from './settings'
import { Select } from '../../components/ui/select'

export type Amendment = { v: string; title: string; eff: string; by: string; status: string; before: string; after: string }

/** Amendments sent from R19, newest first; `req` is the approval they wait for. */
export const amendStore = createStore<(Amendment & { req: string })[]>([], 'amendments')

type Line = { id: string; name: string; rate: number; img: string }
export const CONTRACT_LINES: Line[] = [
  { id: 'EX-024', name: 'Excavator CAT 320 · with operator', rate: 3200, img: IMG.excavator },
  { id: 'RR-007', name: 'Road roller · equipment only', rate: 1450, img: IMG.roller },
]

type Reason = 'repair' | 'bigger' | 'smaller'
type Opt = { id: string; name: string; meta: string; rate: number; ok: boolean; block?: string; suggested?: boolean; img: string }

const OPTIONS: Record<string, Record<Reason, Opt[]>> = {
  'EX-024': {
    repair: [
      { id: 'EX-031', name: 'Excavator CAT 320 · Hired-in', meta: 'Sohar · Gulf Plant Rentals · free from 24 Jan', rate: 3200, ok: true, suggested: true, img: IMG.excavator },
      { id: 'EX-019', name: 'Excavator CAT 320 · Owned', meta: 'Muscat yard · transfer OMR 45.000 (AFFA cost)', rate: 3200, ok: true, img: IMG.excavator },
    ],
    bigger: [
      { id: 'EX-040', name: 'Excavator CAT 336 (30T) · Owned', meta: 'Sohar · 2023 · next service in 410 h', rate: 4400, ok: true, suggested: true, img: IMG.excavator },
      { id: 'EXT-K', name: 'Komatsu PC350 · External hire', meta: 'Oman Plant Hire · supplier cost OMR 3,100.000/month', rate: 4600, ok: true, img: IMG.excavator },
      { id: 'EX-044', name: 'Excavator CAT 336 (30T) · Owned', meta: 'Duqm', rate: 4400, ok: false, block: 'In workshop — not assignable', img: IMG.excavator },
    ],
    smaller: [
      { id: 'EX-012', name: 'Excavator 14T · Owned', meta: 'Duqm yard · free now', rate: 2400, ok: true, suggested: true, img: IMG.excavator },
    ],
  },
  'RR-007': {
    repair: [
      { id: 'RR-011', name: 'Road roller 10T · Owned', meta: 'Sohar', rate: 1450, ok: false, block: 'In workshop — JOB-0101', img: IMG.roller },
      { id: 'EXT-R', name: 'Road roller 10T · External hire', meta: 'Gulf Plant Rentals · supplier cost OMR 980.000/month', rate: 1450, ok: true, suggested: true, img: IMG.roller },
    ],
    bigger: [
      { id: 'RR-015', name: 'Road roller 14T · Owned', meta: 'Muscat yard · transfer OMR 60.000', rate: 1750, ok: true, suggested: true, img: IMG.roller },
    ],
    smaller: [
      { id: 'RR-003', name: 'Road roller 3T (pedestrian) · Owned', meta: 'Duqm yard', rate: 700, ok: true, img: IMG.roller },
    ],
  },
}

/** Replace a machine on a line: breakdown cover (same class) or the customer asking for a bigger or smaller one. */
export function ReplaceModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (a: Amendment, msg: string) => void }) {
  const [line, setLine] = useState('EX-024')
  const [reason, setReason] = useState<Reason>('bigger')
  const [pick, setPick] = useState('')
  const [err, setErr] = useState(false)
  const l = CONTRACT_LINES.find(x => x.id === line)!
  const opts = OPTIONS[line][reason]
  const o = opts.find(x => x.id === pick)
  const customerAsked = reason !== 'repair'
  const transport = customerAsked ? 120 : 0
  const delta = o ? o.rate - l.rate : 0

  const submit = () => {
    if (!o || !o.ok) { setErr(true); return }
    onSubmit(
      { v: 'v4', title: reason === 'repair' ? `Breakdown replacement — ${line}` : `${reason === 'bigger' ? 'Upgrade' : 'Downsize'} ${line} → ${o.id}`, eff: '22 Jan 2027', by: 'Waiting on Salim Al Harthy', status: 'pending', before: `${line} · ${omr(l.rate)} / month`, after: `${o.id} · ${omr(o.rate)} / month from 22 Jan${transport ? ` · transport ${omr(transport)} to customer` : ''}` },
      `Replacement sent for approval. ${line} line ends 21 Jan and goes through the return checklist; ${o.id} starts 22 Jan.${delta ? ` Rate ${delta > 0 ? '+' : '−'}${omr(Math.abs(delta))}/month from that day.` : ''}`,
    )
  }

  return (
    <Modal open onClose={onClose} title="Replace machine on CT-2027-0142" sub="The old line ends and goes through return; a new line starts. Past billing stays as it is." width={680}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Send for approval</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Line"><Select value={line} onChange={e => { setLine(e.target.value); setPick('') }} className={inputCls}>{CONTRACT_LINES.map(x => <option key={x.id} value={x.id}>{x.id} · {x.name}</option>)}</Select></Field>
          <Field label="Effective"><input defaultValue="22 Jan 2027" className={inputCls} /></Field>
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Why</p>
          <Segmented size="sm" value={reason} onChange={v => { setReason(v); setPick('') }} options={[{ value: 'repair', label: 'Breakdown cover' }, { value: 'bigger', label: 'Customer wants bigger' }, { value: 'smaller', label: 'Customer wants smaller' }]} />
        </div>
        {err && <p className="text-[12px] font-medium text-alert">Pick an available machine.</p>}
        <div className="space-y-2">
          {opts.map(x => (
            <button key={x.id} onClick={() => { setPick(x.id); setErr(false) }} className={`flex w-full flex-wrap items-center gap-3 rounded-[14px] border p-3 text-start sm:flex-nowrap ${pick === x.id ? (x.ok ? 'border-primary bg-primary-tint/50 ring-2 ring-primary/15' : 'border-alert-line bg-alert-tint/60') : 'border-line hover:bg-page'}`}>
              <Thumb src={x.img} size={40} />
              <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{x.id} · {x.name}</span><span className="block text-[12px] text-muted">{x.meta} · {omr(x.rate)} / month</span></span>
              {x.suggested && <Pill tone="indigo" icon={<BadgeCheck className="h-3 w-3" />}>Suggested</Pill>}
              {x.ok ? <Pill tone="green" icon={<CircleCheck className="h-3 w-3" />}>Available</Pill> : <Pill tone="red" icon={<Ban className="h-3 w-3" />}>{x.block}</Pill>}
            </button>
          ))}
        </div>
        <div className="rounded-[12px] bg-page p-3 text-[13px]">
          <div className="flex justify-between"><span className="text-muted">Old rate to 21 Jan</span><span className="tabular">{omr(l.rate)} / month</span></div>
          <div className="flex justify-between"><span className="text-muted">New rate from 22 Jan</span><span className="tabular">{o ? `${omr(o.rate)} / month` : '—'}</span></div>
          <div className="flex justify-between"><span className="text-muted">Swap transport {customerAsked ? '(customer request · Settings)' : '(breakdown · AFFA cost)'}</span><span className="tabular">{omr(transport)}</span></div>
        </div>
        <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Rate changes need the Rental Manager; above the RM’s limit the GM too. Hired-in machines are tracked for contribution margin, not ROI.</p>
      </div>
    </Modal>
  )
}

/** Extend on the same terms (amendment) or renew with new rates (new contract version). */
export function ExtendModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (a: Amendment, msg: string) => void }) {
  const ctx = useAffa()
  const [to, setTo] = useState<'feb' | 'mar'>('feb')
  const [kind, setKind] = useState<'same' | 'renew'>('same')
  const [rollerPlan, setRollerPlan] = useState<'swap' | 'drop'>('swap')
  const rrTaken = formalAtLeast(ctx.flags.formalStage, 'allocated')
  const end = to === 'feb' ? '28 Feb 2027' : '31 Mar 2027'

  const submit = () => {
    const roller = rrTaken ? (rollerPlan === 'swap' ? ' RR-007 swaps to RR-015 from 01 Feb.' : ' RR-007 line ends 31 Jan as planned.') : ''
    onSubmit(
      { v: 'v4', title: kind === 'same' ? `Extension to ${end}` : `Renewal to ${end} — new rates`, eff: '01 Feb 2027', by: kind === 'same' ? 'Waiting on Salim Al Harthy' : 'Waiting on Salim Al Harthy · Nasser Al Said', status: 'pending', before: 'Ends 31 Jan 2027', after: `Ends ${end}${kind === 'renew' ? ' · rate card 2027 v3' : ' · same rates'}${rrTaken && rollerPlan === 'drop' ? ' · EX-024 only' : ''}` },
      `${kind === 'same' ? 'Extension' : 'Renewal'} to ${end} sent for approval.${roller}`,
    )
  }

  return (
    <Modal open onClose={onClose} title="Extend CT-2027-0142" sub="Currently ends 31 Jan 2027" width={600}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Send for approval</Button></>}>
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">New end date</p>
          <Segmented size="sm" value={to} onChange={setTo} options={[{ value: 'feb', label: '+1 month · 28 Feb' }, { value: 'mar', label: '+2 months · 31 Mar' }]} />
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Type</p>
          <Segmented size="sm" value={kind} onChange={setKind} options={[{ value: 'same', label: 'Extension · same rates' }, { value: 'renew', label: 'Renewal · new rates' }]} />
          <p className="mt-1.5 text-[12px] text-muted">{kind === 'same' ? 'An amendment on this contract. RM approves.' : 'A new contract version with the 2027 rate card (EX-024 OMR 3,350.000). RM and GM approve; the old version stays locked.'}</p>
        </div>
        <div className="space-y-2 text-[13px]">
          <p className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-finance" />EX-024 free to {end} (after JOB-0092)</p>
          {rrTaken ? (
            <div className="rounded-[12px] border border-workshop-line bg-workshop-tint p-3 text-workshop-ink">
              <p className="flex gap-2 font-medium"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />RR-007 is reserved for CT-2027-0151 from 01 Feb.</p>
              <div className="mt-2"><Segmented size="sm" value={rollerPlan} onChange={setRollerPlan} options={[{ value: 'swap', label: 'Swap to RR-015 (free)' }, { value: 'drop', label: 'Extend EX-024 only' }]} /></div>
            </div>
          ) : <p className="flex items-center gap-2"><CircleCheck className="h-4 w-4 text-finance" />RR-007 free to {end}</p>}
        </div>
      </div>
    </Modal>
  )
}

/** Cancel a delivered line early. Charges follow Policy settings: return transport + 1 day after delivery. */
export function CancelModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (a: Amendment, msg: string) => void }) {
  const [line, setLine] = useState('RR-007')
  const [settle, setSettle] = useState<'invoice' | 'advance'>(useSettings().cancelAfter === 'bill' ? 'invoice' : 'advance')
  const l = CONTRACT_LINES.find(x => x.id === line)!
  const day = Math.round((l.rate / 26) * 1000) / 1000
  const charge = 60 + day
  const advance = 2000

  const submit = () => onSubmit(
    { v: 'v4', title: `Cancel line ${line} after delivery`, eff: '21 Jan 2027', by: 'Waiting on Salim Al Harthy', status: 'pending', before: `${line} to 31 Jan`, after: `${line} ends 21 Jan · charge ${omr(charge)} ${settle === 'advance' ? 'from advance' : 'on final invoice'}` },
    `Cancellation of ${line} sent for approval. Once approved it moves to Returns for meter, photos and inspection. ${settle === 'advance' ? `${omr(charge)} comes off the advance; ${omr(advance - charge)} stays as credit.` : `${omr(charge)} goes on the final invoice.`}`,
  )

  return (
    <Modal open onClose={onClose} title="Cancel a line after delivery" sub="CT-2027-0142 · Duqm Marine Works" width={600}
      footer={<><Button onClick={onClose}>Keep line</Button><Button variant="danger" onClick={submit}>Send for approval</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Line"><Select value={line} onChange={e => setLine(e.target.value)} className={inputCls}>{CONTRACT_LINES.map(x => <option key={x.id} value={x.id}>{x.id} · {x.name}</option>)}</Select></Field>
          <Field label="Last day on site"><input defaultValue="21 Jan 2027" className={inputCls} /></Field>
          <Field label="Reason"><Select className={inputCls}>{['Customer no longer needs it', 'Site stopped', 'Moving to another machine', 'Other'].map(r => <option key={r}>{r}</option>)}</Select></Field>
        </div>
        <div className="rounded-[12px] bg-page p-3 text-[13px]">
          <p className="mb-2 text-[12px] font-medium text-muted">Charges · Policy settings: delivered = return transport + 1 day</p>
          <div className="flex justify-between"><span className="text-muted">Use to 21 Jan (billed as normal)</span><span className="tabular">pro-rata</span></div>
          <div className="flex justify-between"><span className="text-muted">Return transport</span><span className="tabular">{omr(60)}</span></div>
          <div className="flex justify-between"><span className="text-muted">Cancellation day ({omr(l.rate)} ÷ 26)</span><span className="tabular">{omr(day)}</span></div>
          <div className="mt-1 flex justify-between border-t border-line pt-1 font-semibold"><span>Cancellation charge</span><span className="tabular">{omr(charge)}</span></div>
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Settle from</p>
          <Segmented size="sm" value={settle} onChange={setSettle} options={[{ value: 'advance', label: `Advance held ${omr(advance)}` }, { value: 'invoice', label: 'Final invoice' }]} />
        </div>
      </div>
    </Modal>
  )
}

/** Return a line before the contract end. The return day is billed; the credit starts the next day — unless the contract has a fixed-period minimum guarantee. */
export function EarlyReturnModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (a: Amendment, msg: string) => void }) {
  const [line, setLine] = useState('RR-007')
  const [day, setDay] = useState<'22' | '25'>('22')
  const [term, setTerm] = useState<'prorata' | 'fixed'>(useSettings().earlyReturn === 'fixed' ? 'fixed' : 'prorata')
  const l = CONTRACT_LINES.find(x => x.id === line)!
  const daily = l.rate / 31
  const billedDays = Number(day)
  const creditDays = term === 'fixed' ? 0 : 31 - billedDays
  const credit = Math.round(daily * creditDays * 1000) / 1000
  const withOp = line === 'EX-024'
  const submit = () => onSubmit(
    { v: 'v4', title: `Early return · ${line} on ${day} Jan`, eff: `${Number(day) + 1} Jan 2027`, by: 'Waiting on Salim Al Harthy', status: 'pending', before: `${line} to 31 Jan 2027`, after: `${line} ends ${day} Jan · ${credit ? `credit ${omr(credit)}` : 'no credit (minimum guarantee)'}` },
    credit ? `Early return of ${line} on ${day} Jan: ${billedDays} days billed, credit note ${omr(credit)} drafted for Finance against INV-2027-0298 (January was invoiced in advance).` : `Early return of ${line} on ${day} Jan: the contract’s minimum guarantee bills all of January — no credit.`,
  )
  return (
    <Modal open onClose={onClose} title="Early return" sub="CT-2027-0142 · monthly, January invoiced in advance" width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Send for approval</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Line"><Select value={line} onChange={e => setLine(e.target.value)} className={inputCls}>{CONTRACT_LINES.map(x => <option key={x.id} value={x.id}>{x.id} · {x.name}</option>)}</Select></Field>
          <div><p className="mb-1.5 text-[12px] font-medium text-muted">Returned</p><Segmented size="sm" value={day} onChange={setDay} options={[{ value: '22', label: '22 Jan · 11:00' }, { value: '25', label: '25 Jan · 16:00' }]} /></div>
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Contract term (from Policy settings, can differ per contract)</p>
          <Segmented size="sm" value={term} onChange={setTerm} options={[{ value: 'prorata', label: 'Credit from next day' }, { value: 'fixed', label: 'Fixed period · minimum guarantee' }]} />
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-page p-3 text-[13px]">
          <div><p className="text-[12px] text-muted">Day rate</p><p className="tabular">{omr(daily)}</p><p className="text-[11px] text-muted">{omr(l.rate)} ÷ 31</p></div>
          <div><p className="text-[12px] text-muted">Billed</p><p className="tabular">{term === 'fixed' ? 31 : billedDays} days</p><p className="text-[11px] text-muted">return day counts in full</p></div>
          <div><p className="text-[12px] text-muted">Credit</p><p className="tabular font-semibold text-finance-ink">{credit ? omr(credit) : '—'}</p><p className="text-[11px] text-muted">{creditDays} days</p></div>
        </div>
        {withOp && <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />With operator: on the return day Mohammed works 2.5 h, but the minimum of 8 h is billed (same as 9:00–16:00 bills 8 h).</p>}
        <p className="text-[12px] text-muted">{line} goes through the return inspection and closure before it’s free for the next booking.</p>
      </div>
    </Modal>
  )
}
