import React, { useState } from 'react'
import {
  FileSignature, CircleCheck, Ban, BadgeCheck, HardHat, Info, Wallet, ShieldCheck, Truck, ArrowRight, Lock, TriangleAlert, ClipboardList,
} from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, Field, inputCls, Avatar, StateGate, Breadcrumbs, Thumb, Toggle } from '../../../shared/affa/ui'
import { useAffa, formalAtLeast, canOpen } from '../../../shared/affa/context'
import { omr, IMG } from '../../../shared/affa/data'
import { OP_COLOR } from '../../../shared/affa/rentalData'
import { useVehicles } from '../../../shared/affa/registry'
import { freeMachines } from '../../../shared/affa/assistant'
import { serviceCheck, flagged, blocked, ServiceChip, ServicePanel } from '../../../shared/affa/servicePlan'
import { requestService, useSvcReqs } from '../../../shared/affa/serviceFlow'
import { registerBilling } from '../../../shared/affa/billingPlan'
import { PayStrip } from '../../../shared/affa/PaymentModal'
import { usePayState } from '../../../shared/affa/payments'
import { useFormalNeed, lineClass, formalAllocStore, FORMAL, LINES, TRANSPORT, quoteTotals, STAGE_LABEL, FormalStepper, LineRow } from '../../../shared/affa/formalKit'

type Props = Partial<typeof args>

/** R18 — Formal rental: contract from the accepted quote, then vehicle and operator allocation (flow 8). */
export default function R18ContractBuilder(props: Props) {
  const { state, depositMode } = { ...args, ...props }
  const ctx = useAffa()
  const need = useFormalNeed()
  const fleet = useVehicles()
  const stage = ctx.flags.formalStage
  const t = quoteTotals(ctx.flags.formalDiscount)
  const re = ctx.role !== 'rm'
  const [depositOn, setDepositOn] = useState(false)
  const deposit = depositMode === 'mandatory' || (depositMode === 'optional' && depositOn)
  const depIn = usePayState(FORMAL.contract).depositIn
  const [signErr, setSignErr] = useState(false)
  const [signatory, setSignatory] = useState(FORMAL.contact)
  const [unit, setUnit] = useState<Record<string, string>>({ L1: 'JCB-031', L2: 'EXT-R' })
  const [op, setOp] = useState<Record<string, string>>({ L1: '', L2: 'ravi' })
  const needsOp = need.op === 'affa' || need.op === 'hired'
  // The two sample classes keep their worked examples; every other class is built from the fleet and its bookings.
  const sample = (l: (typeof LINES)[number]) => { const c = lineClass(l); return c === 'Backhoe loader' && l.id === 'L1' ? 'L1' : c === 'Road roller' && l.id === 'L2' ? 'L2' : null }
  const unitsOf = (l: (typeof LINES)[number]): Unit[] => { const k = sample(l); return k ? UNITS[k] : fleetUnits(lineClass(l), fleet, l.from, l.to) }
  const opsOf = (l: (typeof LINES)[number]): Op[] => { const k = sample(l); return k ? OPS[k] : GENERIC_OPS }
  const [allocErr, setAllocErr] = useState<string[]>([])
  const [ack, setAck] = useState<Record<string, boolean>>({})
  const svcReqs = useSvcReqs()
  const chkOf = (l: (typeof LINES)[number], id: string) => serviceCheck(id, Date.parse(l.from), Date.parse(l.to))

  const create = () => {
    if (!signatory.trim()) { setSignErr(true); ctx.toast('Add the customer’s authorised signatory — your other entries are kept.', 'warn'); return }
    ctx.setFlag('formalStage', 'contract')
    const months = Math.max(...LINES.map(l => l.months), 1)
    const monthly = (m: number) => Math.round(LINES.filter(l => l.months > m).reduce((a, l) => a + l.rate, 0) * (1 - ctx.flags.formalDiscount / 100) * 1000) / 1000
    registerBilling({
      ref: FORMAL.contract, kind: 'Formal contract', customer: FORMAL.customer, summary: `${LINES.length} machine${LINES.length === 1 ? '' : 's'} · ${FORMAL.from} to ${FORMAL.to}`, start: FORMAL.from,
      basis: `Monthly, in advance · ${ctx.flags.formalDiscount}% discount`, estimate: t.rental - t.disc,
      upfront: TRANSPORT ? [['Transport and mobilization', TRANSPORT]] : [], deposit: deposit ? 1000 : 0,
      schedule: Array.from({ length: months }, (_, m) => [`Month ${m + 1}`, `Start of month ${m + 1}`, monthly(m)] as [string, string, number]),
      creditLimit: FORMAL.creditLimit, creditUsed: FORMAL.creditUsed, by: 'Ahmed Al Balushi',
    })
    ctx.toast(`${FORMAL.contract} created from ${FORMAL.quote}. Finance has the billing plan. Assign the vehicles and operators next.`)
  }
  const allocate = () => {
    const e: string[] = []
    LINES.forEach(l => {
      const u = unitsOf(l).find(x => x.id === unit[l.id])
      if (!u || !u.ok) e.push(`${l.id}-unit`)
      else { const k = chkOf(l, u.id); if (blocked(k) || (flagged(k) && !ack[l.id])) e.push(`${l.id}-svc`) }
      if (needsOp) { const o = opsOf(l).find(x => x.who === op[l.id]); if (!o || !o.ok) e.push(`${l.id}-op`) }
    })
    setAllocErr(e)
    if (e.length) { ctx.toast('Some lines still need an available unit or operator — your picks are kept.', 'warn'); return }
    LINES.forEach(l => { if (flagged(chkOf(l, unit[l.id]))) requestService(unit[l.id], `Allocated to ${FORMAL.contract} from ${l.from} while near service. The Workshop plans around the hire.`) })
    formalAllocStore.set({ unit: { ...unit }, op: { ...op }, opName: Object.fromEntries(LINES.map(l => [l.id, opsOf(l).find(o => o.who === op[l.id])?.name ?? '—'])) })
    ctx.setFlag('formalStage', 'allocated')
    ctx.toast(`${LINES.map(l => unit[l.id]).join(' and ')} reserved on ${FORMAL.contract} for ${FORMAL.from}. Dispatch scheduled.`)
  }

  return (
    <Shell role="re" active="contracts" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: re ? 'Orders' : 'Contracts', onClick: () => ctx.navigate('R08', re ? undefined : { focus: 'formal' }) }, { label: formalAtLeast(stage, 'contract') ? FORMAL.contract : 'New contract' }]} />}
        title={formalAtLeast(stage, 'contract') ? `${FORMAL.contract} · ${FORMAL.customer}` : `Contract from ${FORMAL.quote}`}
        sub={`${FORMAL.site} · ${FORMAL.from} – ${FORMAL.to} · terms come from the accepted quote and the policy settings`}
        actions={formalAtLeast(stage, 'accepted') && <Pill tone={stage === 'allocated' ? 'green' : 'indigo'}>{STAGE_LABEL[stage]}</Pill>}
      />

      <StateGate state={state}>
        <FormalStepper stage={stage} />

        {!formalAtLeast(stage, 'accepted') ? (
          <Card className="mx-auto max-w-xl text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-page text-muted"><Lock className="h-6 w-6" /></span>
            <h2 className="mt-4 text-[18px] font-semibold">A contract needs an accepted quote</h2>
            <p className="mt-1 text-[14px] text-muted">{FORMAL.quote} is “{STAGE_LABEL[stage]}”. Finish approval and record the customer’s acceptance first.</p>
            <Button variant="primary" className="mt-5" onClick={() => ctx.navigate('R13')} icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}>Open {FORMAL.quote}</Button>
          </Card>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-6">
              <Card>
                <CardHeader title="Lines" sub={`From ${FORMAL.quote} · ${ctx.flags.formalDiscount}% discount approved`} />
                <div className="space-y-3">{LINES.map(l => <LineRow key={l.id} l={l} />)}</div>
              </Card>

              <Card>
                <CardHeader title="Terms" sub="Defaults from Policy settings (AD05) — changes here apply to this contract only" />
                <div className="grid gap-3 text-[13px] md:grid-cols-2">
                  {TERMS.map(([k, v, src]) => (
                    <div key={k} className="rounded-[12px] border border-line p-3">
                      <p className="text-[12px] text-muted">{k} <span className="text-faint">· {src}</span></p>
                      <p className="mt-0.5 font-medium">{v}</p>
                    </div>
                  ))}
                  {depositMode !== 'off' && (
                    <div className={`rounded-[12px] border p-3 md:col-span-2 ${depositMode === 'mandatory' ? 'border-primary-line bg-primary-tint/40' : 'border-line'}`}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-muted" />Deposit {depositMode === 'mandatory' ? <Pill tone="indigo">Mandatory · Settings</Pill> : <span className="text-muted">(optional)</span>}</span>
                        {depositMode === 'optional' && !formalAtLeast(stage, 'contract') && <Toggle on={depositOn} onChange={setDepositOn} />}
                      </div>
                      {deposit && <p className="mt-1.5 text-muted">OMR 1,000.000, refundable, not revenue. Damage and lost parts are deducted at closure; dispatch waits for the receipt.</p>}
                    </div>
                  )}
                </div>
              </Card>

              <Card>
                <CardHeader title="Customer signatory" sub="Company contract — name and email; a national ID is not needed" />
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Authorised signatory" required error={signErr && !signatory.trim() ? 'Required before the contract can be created.' : undefined}>
                    <input value={signatory} disabled={formalAtLeast(stage, 'contract')} onChange={e => setSignatory(e.target.value)} className={`${inputCls} ${signErr && !signatory.trim() ? 'border-alert ring-4 ring-alert/10' : ''}`} />
                  </Field>
                  <Field label="Email"><input defaultValue={FORMAL.email} disabled={formalAtLeast(stage, 'contract')} className={inputCls} /></Field>
                </div>
              </Card>

              {formalAtLeast(stage, 'contract') && (
                <Card>
                  <CardHeader title="Allocation" sub="Availability is checked again now — only units in good condition and not in the workshop can be picked" />
                  <div className="space-y-6">
                    {LINES.map(l => (
                      <div key={l.id}>
                        <p className="mb-2 text-[13px] font-semibold">{l.id} · {l.cls}</p>
                        {allocErr.includes(`${l.id}-unit`) && <p className="mb-2 flex gap-2 rounded-[12px] bg-alert-tint px-3 py-2 text-[12px] text-alert-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />Pick an available unit for this line.</p>}
                        <div className="space-y-2">
                          {unitsOf(l).map(u => {
                            const sel = unit[l.id] === u.id
                            return (
                              <button key={u.id} disabled={stage === 'allocated'} onClick={() => { setUnit(x => ({ ...x, [l.id]: u.id })); setAllocErr(e => e.filter(y => y !== `${l.id}-unit`)) }} className={`flex w-full flex-wrap items-center gap-3 rounded-[14px] border p-3 text-start sm:flex-nowrap ${sel ? (u.ok ? 'border-primary bg-primary-tint/50 ring-2 ring-primary/15' : 'border-alert-line bg-alert-tint/60') : 'border-line hover:bg-page'} disabled:cursor-default`}>
                                <Thumb src={u.img} size={40} />
                                <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{u.id} · {u.name}</span><span className="block text-[12px] text-muted">{u.meta}</span></span>
                                {u.suggested && !flagged(chkOf(l, u.id)) && <Pill tone="indigo" icon={<BadgeCheck className="h-3 w-3" />}>Suggested</Pill>}
                                <ServiceChip check={chkOf(l, u.id)} />
                                {u.ok ? <Pill tone="green" icon={<CircleCheck className="h-3 w-3" />}>Available</Pill> : <Pill tone="red" icon={<Ban className="h-3 w-3" />}>{u.block}</Pill>}
                              </button>
                            )
                          })}
                        </div>
                        {(() => { const sel = unitsOf(l).find(x => x.id === unit[l.id]); if (!sel || stage === 'allocated') return null; const k = chkOf(l, sel.id); return <><ServicePanel id={sel.id} check={k} ack={!!ack[l.id]} onAck={v => { setAck(x => ({ ...x, [l.id]: v })); setAllocErr(e => e.filter(y => y !== `${l.id}-svc`)) }} booked={svcReqs.find(x => x.kind === 'preventive' && x.asset === sel.id && ['waiting', 'approved', 'job'].includes(x.status))?.id} onBook={() => { const q = requestService(sel.id, 'Booked while allocating the machine to a contract'); ctx.toast(`${q?.id ?? 'Request'} sent to the Rental Manager and Rental Executive. The Workshop opens the job card once they approve.`) }} />{allocErr.includes(`${l.id}-svc`) && flagged(k) && <p className="mt-2 text-[12px] font-medium text-alert">{blocked(k) ? 'Pick another unit, or book the service first.' : 'Tick “Hire it anyway” to confirm, or pick another unit.'}</p>}</> })()}
                        <p className="mb-1.5 mt-3 text-[12px] font-medium text-muted">Operator <span className="text-faint">· filtered by skill; one machine per operator per day</span></p>
                        {allocErr.includes(`${l.id}-op`) && <p className="mb-2 text-[12px] font-medium text-alert">Pick an available, certified operator.</p>}
                        <div className="grid gap-2 sm:grid-cols-2">
                          {(needsOp ? opsOf(l) : []).map(o => (
                            <button key={o.who} disabled={!o.ok || stage === 'allocated'} onClick={() => { setOp(x => ({ ...x, [l.id]: o.who })); setAllocErr(e => e.filter(y => y !== `${l.id}-op`)) }} className={`flex items-center gap-2.5 rounded-[12px] border p-2.5 text-start text-[13px] ${op[l.id] === o.who ? 'border-primary bg-primary-tint/50' : 'border-line'} disabled:cursor-not-allowed ${o.ok ? '' : 'opacity-60'}`}>
                              <Avatar name={o.name} color={OP_COLOR[o.who]} size={28} />
                              <span className="min-w-0 flex-1"><span className="block font-medium">{o.name}</span><span className="block text-[12px] text-muted">{o.note}</span></span>
                              {o.ok ? <HardHat className="h-4 w-4 text-finance" /> : <Ban className="h-4 w-4 text-alert" />}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>

            <aside className="space-y-6 xl:sticky xl:top-0 xl:self-start">
              <Card>
                <CardHeader title="Contract value" sub="Estimated · billed monthly from delivery" />
                <div className="space-y-2 text-[13px]">
                  <div className="flex justify-between"><span className="text-muted">Rental after discount</span><span className="tabular">{omr(t.rental - t.disc)}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Transport</span><span className="tabular">{omr(t.sub - t.rental + t.disc)}</span></div>
                  <div className="flex justify-between"><span className="text-muted">VAT 5% (Oman)</span><span className="tabular">{omr(t.vat)}</span></div>
                  <div className="flex justify-between border-t border-line pt-2 text-[16px] font-semibold"><span>Total</span><span className="tabular">{omr(t.total)}</span></div>
                  {deposit && <div className="flex justify-between rounded-lg bg-page px-2 py-1.5"><span className="text-muted">Deposit (refundable)</span><span className="tabular font-medium">{omr(1000)}</span></div>}
                </div>
                <p className="mt-4 flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Customer invoice shows one amount per line. Operator charge is internal. Fuel is AAFA’s cost.</p>
                {stage === 'accepted' && <Button variant="primary" className="mt-5 w-full" icon={<FileSignature className="h-4 w-4" />} onClick={create}>Create contract</Button>}
                {stage === 'contract' && <Button variant="primary" className="mt-5 w-full" icon={<ShieldCheck className="h-4 w-4" />} onClick={allocate}>Confirm allocation</Button>}
              </Card>

              {stage === 'allocated' && (
                <Card>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-finance-tint text-finance"><CircleCheck className="h-6 w-6" /></span>
                  <h2 className="mt-3 text-[17px] font-semibold">{FORMAL.contract} is ready to dispatch</h2>
                  <p className="mt-1 text-[13px] text-muted">{LINES.map(l => unit[l.id]).join(' and ')} are reserved {FORMAL.from} – {FORMAL.to}. Billing starts on delivery, after the start meter and photos.</p>
                  {deposit && !depIn && <p className="mt-3 flex gap-2 rounded-[12px] border border-workshop-line bg-workshop-tint px-3 py-2 text-[12px] text-workshop-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />Dispatch is blocked until Finance records the OMR 1,000.000 deposit.</p>}
                  <div className="mt-3"><PayStrip contract={FORMAL.contract} customer={FORMAL.customer} /></div>
                  <div className="mt-4 grid gap-2">
                    {canOpen(ctx.role, 'R14') && <Button variant="primary" icon={<Truck className="h-4 w-4" />} onClick={() => ctx.navigate('R14', { focus: deposit && !depIn ? 'blocked' : 'today' })}>Open dispatch</Button>}
                    <Button icon={<ClipboardList className="h-4 w-4" />} onClick={() => ctx.navigate('R08')}>See it in {re ? 'Orders' : 'Contracts'}</Button>
                  </div>
                </Card>
              )}
            </aside>
          </div>
        )}
      </StateGate>
    </Shell>
  )
}

export const args = { state: 'ready', depositMode: 'optional' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] },
  depositMode: { control: 'radio', options: ['off', 'optional', 'mandatory'] },
}

const TERMS: [string, string, string][] = [
  ['Billing', 'Monthly in advance · payment in 30 days', 'quote'],
  ['Minimum use', '8 h/day, 26 days/month · overtime at line OT rate', 'rate card'],
  ['Early return', 'Day of return billed; reduction from the next day', 'Settings'],
  ['Cancellation', 'Free before dispatch · after delivery: transport + 1 day', 'Settings'],
  ['Breakdown', 'Confirmed downtime hours are not billed', 'Settings'],
  ['Damage', 'Misuse and lost parts charged to customer; normal wear is AAFA’s. Added to the bill by Finance, not automatic.', 'Settings'],
]

type Unit = { id: string; name: string; meta: string; img: string; ok: boolean; block?: string; suggested?: boolean }
const UNITS: Record<string, Unit[]> = {
  L1: [
    { id: 'JCB-031', name: 'Backhoe JCB 3CX · Owned', meta: 'Sohar · 2023 · free from 27 Jan at quote time', img: IMG.backhoe, ok: false, block: 'Booked by DH-0393, 01–03 Feb (paid direct hire)' },
    { id: 'JCB-036', name: 'Backhoe JCB 3CX · Owned', meta: 'Muscat yard · 2024 · transfer to Sohar OMR 45.000', img: IMG.backhoe, ok: true, suggested: true },
    { id: 'EXT-B', name: 'External hire — Gulf Plant Rentals', meta: 'Hired-in · supplier cost OMR 1,050.000/month · margin, not ROI', img: IMG.backhoe, ok: true },
  ],
  L2: [
    { id: 'RR-007', name: 'Road roller 10T · Owned', meta: 'Back from CT-2027-0128 on 24 Jan · return check passed', img: IMG.roller, ok: true, suggested: true },
    { id: 'RR-011', name: 'Road roller 10T · Owned', meta: 'Sohar · 2018', img: IMG.roller, ok: false, block: 'In workshop — JOB-0101' },
    { id: 'EXT-R', name: 'External hire — Gulf Plant Rentals', meta: 'Hired-in · supplier cost agreed per job · margin, not ROI', img: IMG.roller, ok: true },
  ],
}

type Op = { who: string; name: string; note: string; ok: boolean }
const OPS: Record<string, Op[]> = {
  L1: [
    { who: 'jmathew', name: 'Joseph Mathew', note: 'Backhoe cert. · free from 01 Feb', ok: true },
    { who: 'sunil', name: 'Sunil Thomas', note: 'On DH-0393 01–03 Feb — busy', ok: false },
  ],
  L2: [
    { who: 'ravi', name: 'Ravi Shankar', note: 'Road roller cert. · available', ok: true },
    { who: 'hilal', name: 'Hilal Al Shukaili', note: 'No roller certificate · on leave to 27 Jan', ok: false },
  ],
}

const GENERIC_OPS: Op[] = [
  { who: 'khalid', name: 'Khalid Al Hinai', note: 'Certified · available', ok: true },
  { who: 'sunil', name: 'Sunil Thomas', note: 'No certificate for this machine — blocked', ok: false },
]
function fleetUnits(cls: string, fleet: ReturnType<typeof useVehicles>, from: string, to: string): Unit[] {
  const f = Date.parse(from), t = Date.parse(to)
  const free = new Set(freeMachines(cls, f, t))
  const mine = fleet.filter(v => v.cls === cls && v.status !== 'pending')
  const row = (v: (typeof mine)[number], i: number): Unit => ({ id: v.id, name: `${v.name} · ${v.own}`, meta: `${v.branch} · ${v.year} · ${v.service.label}`, img: v.img, ok: free.has(v.id), suggested: i === 0 && free.has(v.id), block: v.status === 'workshop' ? 'In the workshop' : v.status === 'breakdown' ? 'Broken down' : 'Booked on these dates' })
  const out = [...mine.filter(v => free.has(v.id)).slice(0, 4), ...mine.filter(v => !free.has(v.id)).slice(0, 2)].map(row)
  out.push({ id: 'EXT-' + cls.slice(0, 2).toUpperCase(), name: 'External hire — from a supplier', meta: 'Hired-in · supplier cost agreed per job · margin, not ROI', img: mine[0]?.img ?? '', ok: true })
  return out
}
