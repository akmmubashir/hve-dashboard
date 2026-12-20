import React, { useState, useEffect } from 'react'
import {
  FileSignature, Zap, Search, Plus, Building2, CircleCheck, TriangleAlert, CalendarDays, ShieldCheck,
  Truck, Save, Check, BadgeCheck, Info, Wallet, ArrowRight, HardHat, Ban,
} from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, Segmented, Field, inputCls, Modal, Thumb, Avatar, StateGate, Breadcrumbs, Toggle } from '../../../shared/affa/ui'
import { useAffa, asker } from '../../../shared/affa/context'
import { useSettings, settingsStore, intervalText } from '../../../shared/affa/settings'
import { nextHireRef, hireStore } from '../../../shared/affa/hires'
import { wonEnquiry, activeEnquiry } from '../../../shared/affa/enquiries'
import { registerBilling } from '../../../shared/affa/billingPlan'
import { canOpen } from '../../../shared/affa/context'
import { PayStrip } from '../../../shared/affa/PaymentModal'
import { raise, APPROVER_NAME } from '../../../shared/affa/approvals'
import { useCustomers, customerStore, upsert, CustomerFormModal } from '../../../shared/affa/registry'
import { omr, IMG } from '../../../shared/affa/data'
import { useStore } from '../../../shared/affa/store'
import { draftStore } from '../../../shared/affa/rentalStores'
import { Select } from '../../../components/ui/select'
import { SitePicker } from '../../../shared/affa/sites'
import { useVehicles } from '../../../shared/affa/registry'
import { freeMachines } from '../../../shared/affa/assistant'
import { NewCustomer, CLASS_NAMES } from '../../../shared/affa/equipmentNeed'
import { serviceCheck, flagged, blocked, ServiceChip, ServicePanel } from '../../../shared/affa/servicePlan'
import { requestService, useSvcReqs } from '../../../shared/affa/serviceFlow'

type Props = Partial<typeof args>

export default function R16DirectHire(props: Props) {
  const { state, chooser, depositMode, scenario } = { ...args, ...props }
  const ctx = useAffa()
  const [showChooser, setShowChooser] = useState(chooser)
  const [type, setType] = useState<'affa' | 'hired' | 'equipment'>(TYPES.find(t => settingsStore.get()[t.k])?.value ?? 'affa')
  const [cls, setCls] = useState(ctx.focus?.startsWith('customer:') ? ctx.focus.split('|')[2] || 'Excavator' : 'Excavator')
  const [ref, setRef] = useState('DH-0391')
  const fleet = useVehicles()
  const [asset, setAsset] = useState(scenario === 'conflict' ? 'EX-024' : 'EX-019')
  const [basis, setBasis] = useState<'daily' | 'hourly'>('daily')
  const [terms, setTerms] = useState<'return' | 'upfront'>('return')
  const [operator, setOperator] = useState('khalid')
  const [email, setEmail] = useState(scenario === 'validation' ? '' : 'rashid.saadi@albatinah.om')
  const [depositOn, setDepositOn] = useState(false)
  const [transport, setTransport] = useState(true)
  const [errors, setErrors] = useState<string[]>(scenario === 'validation' ? ['email'] : [])
  const [done, setDone] = useState(false)
  // Equipment only: no AAFA operator. The customer uses their own crew and takes responsibility.
  const [ack, setAck] = useState(false)

  const st = useSettings()
  const customers = useCustomers()
  const [custId, setCustId] = useState(ctx.focus?.startsWith('customer:') ? ctx.focus.slice(9).split('|')[0] : 'C-1021')
  const cust = customers.find(c => c.id === custId) ?? customers[0]
  // A new enquiry starts fresh: no saved draft is brought along.
  useEffect(() => { if (ctx.focus === 'new' || ctx.focus?.startsWith('customer:')) draftStore.set(null) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Opened from an enquiry: the contact is the customer's own, not the sample one.
  useEffect(() => { if (ctx.focus?.startsWith('customer:')) { const c = customers.find(x => x.id === custId); if (c) setEmail(c.reps?.[0]?.email ?? c.email ?? '') } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [site, setSite] = useState(ctx.focus?.startsWith('customer:') && ctx.focus.includes('|') ? ctx.focus.split('|')[1] : 'Sohar Port Expansion')
  const [days, setDays] = useState('3')
  const [dep, setDep] = useState(String(st.depositAmount))
  const draft = useStore(draftStore)
  const openDraft = () => {
    if (!draft) return
    setCustId(draft.custId); setType(draft.type as typeof type); setAsset(draft.asset); setBasis(draft.basis as typeof basis); setOperator(draft.operator)
    setEmail(draft.email); setDays(draft.days); setTransport(draft.transport); setDepositOn(draft.depositOn); setDep(draft.dep); setErrors([]); setShowChooser(false)
    draftStore.set(null)
  }
  const n = Math.max(1, Math.round(Number(days)) || 1)
  const end = new Date(2027, 0, 20 + n).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  const tooLong = n > st.dhMaxDays
  const held = cust.credit === 'hold' && st.creditBreach !== 'off'
  const types = TYPES.filter(t => st[t.k])
  // Excavators keep the worked example above; every other class is built from the real fleet and its bookings for 21–23 Jan.
  const fromMs = Date.UTC(2027, 0, 21), toMs = fromMs + (n - 1) * 864e5
  const [svcAck, setSvcAck] = useState(false)
  const svcReqs = useSvcReqs()
  // Machines far from their service come first and carry the suggestion; the ones near service stay pickable but flagged.
  const base = cls === 'Excavator' ? EQUIP : fleetChoices(cls, fleet)
  const best = base.find(e => e.available && !flagged(serviceCheck(e.id, fromMs, toMs)))?.id
  const EQ = base.map(e => ({ ...e, suggested: e.id === best })).sort((a, b) => Number(!a.available) * 2 + Number(flagged(serviceCheck(a.id, fromMs, toMs))) - (Number(!b.available) * 2 + Number(flagged(serviceCheck(b.id, fromMs, toMs)))))
  const eq = EQ.find(e => e.id === asset) ?? EQ.find(e => e.available) ?? EQ[0]
  const conflict = !eq.available
  const chk = serviceCheck(eq.id, fromMs, toMs)
  const bookedSvc = svcReqs.find(x => x.kind === 'preventive' && x.asset === eq.id && ['waiting', 'approved', 'job'].includes(x.status))?.id
  const deposit = depositMode === 'mandatory' || (depositMode === 'optional' && depositOn)
  const hire = basis === 'daily' ? n * 120 : n * 10 * 16
  const lines = [
    { label: `${eq.id} ${eq.cls}${type === 'affa' ? ' with operator' : type === 'equipment' ? ' — equipment only' : ''}`, calc: basis === 'daily' ? `${n} day${n === 1 ? '' : 's'} × OMR 120.000` : `${n * 10} h × OMR 16.000 (min 8 h/day)`, amt: hire },
    ...(transport ? [{ label: 'Transport — lowbed, both ways', calc: '2 × OMR 60.000', amt: 120 }] : []),
    ...(eq.transfer ? [{ label: 'Mobilization — branch transfer', calc: 'Muscat → Sohar', amt: eq.transfer }] : []),
  ]
  const sub = lines.reduce((a, l) => a + l.amt, 0)
  const vat = st.vat ? Math.round(sub * st.vatRate * 10) / 1000 : 0

  const confirm = () => {
    const e: string[] = []
    if (!email) e.push('email')
    if (conflict) e.push('asset')
    if (blocked(chk) || (flagged(chk) && !svcAck)) e.push('service')
    if (held && st.creditBreach === 'block') e.push('credit')
    if (!(Number(days) >= 1) || tooLong) e.push('days')
    if (type === 'equipment' && !ack) e.push('ack')
    if (deposit && !(Number(dep) > 0)) e.push('deposit')
    setErrors(e)
    if (e.length) { ctx.toast('Fix the highlighted fields — your inputs are kept.', 'warn'); return }
    draftStore.set(null)
    if (flagged(chk)) requestService(eq.id, 'Hired out from 21 Jan while near service. The Workshop plans around the hire.')
    ctx.setFlag('directHireConfirmed', true)
    const newRef = nextHireRef()
    setRef(newRef)
    hireStore.set(x => [...x, { ref: newRef, enquiry: activeEnquiry.get() ?? undefined, custId: cust.id, customer: cust.name, site, asset: eq.id, cls, days: n, basis, terms, operator: type === 'equipment' ? 'None · customer’s own crew' : operator, estimate: hire, by: 'Ahmed Al Balushi', at: '20 Jan 2027' }])
    wonEnquiry(newRef)
    registerBilling({
      ref: newRef, site, kind: 'Direct hire', customer: cust.name, summary: `${eq.id} ${eq.cls} · ${n} day${n === 1 ? '' : 's'} from 21 Jan`, start: '21 Jan 2027',
      basis: terms === 'upfront' ? 'Paid up front, difference settled on return' : basis === 'daily' ? 'Daily rate, billed on return' : 'Hourly, from approved timesheets', estimate: hire, terms, billOn: basis === 'daily' ? 'return' : 'timesheets',
      upfront: [...(transport ? [['Transport — lowbed, both ways', 120] as [string, number]] : []), ...(eq.transfer ? [['Mobilization — branch transfer', eq.transfer] as [string, number]] : [])],
      deposit: deposit ? Number(dep) : 0, schedule: [[basis === 'daily' ? 'On return' : 'After each approved timesheet', 'Return date', hire]],
      creditLimit: cust.limit, creditUsed: cust.overdue, by: 'Ahmed Al Balushi',
    })
    setDone(true)
  }

  return (
    <Shell role="re" active="direct" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Orders', onClick: () => ctx.navigate('R08') }, { label: 'New direct hire' }]} />}
        title="Quick direct hire"
        sub="Standard rates need no enquiry approval. Discounts, below-minimum rates and credit breaches still go for approval."

      />

      <StateGate state={state}>
        {draft && !done && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-primary-line bg-primary-tint px-4 py-3 text-[13px]">
            <Save className="h-4 w-4 text-primary" />
            <p className="min-w-0 flex-1"><b>Saved draft:</b> {customers.find(c => c.id === draft.custId)?.name} · {draft.asset} · {draft.days} days</p>
            <Button size="sm" onClick={() => draftStore.set(null)}>Discard</Button>
            <Button size="sm" variant="primary" onClick={openDraft}>Open draft</Button>
          </div>
        )}
        {done ? (
          <Card className="mx-auto max-w-2xl text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-finance-tint text-finance"><CircleCheck className="h-7 w-7" /></span>
            <h2 className="mt-4 text-[20px] font-semibold">{ref} confirmed</h2>
            <p className="mt-1 text-[14px] text-muted">A contract record was created for {cust.name} — billing, receipts and history follow the same flow as formal contracts. {eq.id} is reserved 21 Jan 07:00 – {end} 17:00.</p>
            <div className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3 text-start text-[13px]">
              <div className="rounded-[12px] bg-page p-3"><p className="text-muted">Estimated total</p><p className="tabular font-semibold">{omr(sub + vat)}</p></div>
              <div className="rounded-[12px] bg-page p-3"><p className="text-muted">Next step</p><p className="font-semibold">Dispatch checklist</p></div>
            </div>
            <div className="mx-auto mt-4 max-w-md text-start"><PayStrip contract={ref} customer={cust.name} /></div>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {canOpen(ctx.role, 'R01') && <Button onClick={() => ctx.navigate('R01')}>See it in Orders</Button>}
              {canOpen(ctx.role, 'R19') && <Button variant="primary" onClick={() => ctx.navigate('R19', { focus: ref })} icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}>Open contract record</Button>}
            </div>
          </Card>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-6">
              <Card>
                <CardHeader title="Customer & site" sub="Company customers: collector recorded by name and email; phone optional" />
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="relative">
                  <span className="absolute -top-1.5 end-0 z-[1]"><NewCustomer className="h-7 px-2 text-[12px]" onCreated={c => { setCustId(c.id); setEmail(c.reps?.[0]?.email ?? c.email ?? '') }} /></span>
                  <Field label="Customer" required>
                    <div className="relative">
                      <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                      <Select value={cust.id} searchable onChange={e => { setCustId(e.target.value); const c = customers.find(x => x.id === e.target.value)!; setEmail(c.reps?.[0]?.email ?? c.email ?? '') }} aria-label="Customer" className={`${inputCls} ps-9`}>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                    </div>
                    <p className="mt-1.5 text-[12px]">{cust.credit === 'hold' ? <span className={held ? 'font-medium text-alert' : 'text-muted'}>On credit hold · {omr(cust.overdue)} overdue.{held ? (st.creditBreach === 'block' ? ' Finance must release it before a new rental.' : ' Check with Finance first.') : ''}</span> : cust.limit === 0 ? <span className="text-workshop-ink">No credit limit yet · advance payment needed</span> : <span className="inline-flex items-center gap-1 text-finance-ink"><ShieldCheck className="h-3.5 w-3.5" />Credit OK · {omr(Math.max(0, cust.limit - cust.used))} free</span>}</p>
                  </Field>
                  </div>
                  <SitePicker customerId={cust.id} value={site} onChange={setSite} />
                  <Field label="Contact name" required><input key={cust.id} defaultValue={cust.reps?.[0]?.name ?? cust.contact} className={inputCls} /></Field>
                  <Field label="Contact email" required error={errors.includes('email') && !email ? 'Email is required for the company representative.' : undefined}>
                    <input value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.om" className={`${inputCls} ${errors.includes('email') && !email ? 'border-alert ring-4 ring-alert/10' : ''}`} />
                  </Field>
                  <Field label="Contact phone" hint="Optional"><input placeholder="+968" className={inputCls} /></Field>
                </div>
              </Card>

              <Card>
                <CardHeader title="When & how" sub="Oman time (GST +4)" />
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="From" required><div className="relative"><CalendarDays className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input defaultValue="21 Jan 2027 · 07:00" className={`${inputCls} ps-9`} /></div></Field>
                  <Field label="Days" required hint={`Until ${end} · 17:00`} error={tooLong ? `Direct hires run up to ${st.dhMaxDays} days (Policy settings). Make a formal contract, or ask for approval.` : errors.includes('days') && !(Number(days) >= 1) ? 'Enter the number of days.' : undefined}><input value={days} onChange={e => setDays(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
                </div>
                <div className="mt-5">
                  <p className="mb-1.5 text-[12px] font-medium text-muted">Rental type <span className="text-faint">· {types.length} of 3 types on in Policy settings</span></p>
                  <Segmented value={type} onChange={setType} options={types.map(({ value, label }) => ({ value, label }))} />
                  {type === 'equipment' && <p className="mt-2 text-[12px] text-muted">Equipment-only bills rent from the first meter reading. Readings due {intervalText(st.meterInterval)} (Policy settings).</p>}
                </div>
              </Card>

              <Card>
                <CardHeader title="Equipment" sub={`${cls} · availability checked for 21–23 Jan`} />
                <Field label="Type of machine"><Select value={cls} onChange={e => { setCls(e.target.value); setAsset('') }} className={`${inputCls} mb-4`}>{CLASS_NAMES.map(c => <option key={c}>{c}</option>)}</Select></Field>
                {errors.includes('asset') && conflict && (
                  <div className="mb-4 flex items-start gap-2 rounded-[12px] border border-alert-line bg-alert-tint px-4 py-3 text-[13px] text-alert-ink"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{eq.id} can’t be double-booked. Pick an available asset below — nothing else you entered changes.</div>
                )}
                <div className="space-y-2.5">
                  {EQ.map(e => {
                    const sel = eq.id === e.id
                    return (
                      <button key={e.id} onClick={() => { setAsset(e.id); setSvcAck(false) }} className={`flex w-full flex-wrap items-center gap-3 rounded-[14px] border p-3 text-start transition-colors sm:flex-nowrap ${sel ? (e.available ? 'border-primary bg-primary-tint/50 ring-2 ring-primary/15' : 'border-alert-line bg-alert-tint/60') : 'border-line hover:bg-page'}`}>
                        <Thumb src={e.img} size={44} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-semibold">{e.id} · {e.name}</p>
                          <p className="text-[12px] text-muted">{e.meta}</p>
                        </div>
                        {e.suggested && <Pill tone="indigo" icon={<BadgeCheck className="h-3 w-3" />}>Suggested</Pill>}
                        <ServiceChip check={serviceCheck(e.id, fromMs, toMs)} />
                        {e.available ? <Pill tone="green" icon={<CircleCheck className="h-3 w-3" />}>Available</Pill> : <Pill tone="red" icon={<Ban className="h-3 w-3" />}>{e.note}</Pill>}
                      </button>
                    )
                  })}
                </div>
                <ServicePanel id={eq.id} check={chk} ack={svcAck} onAck={v => { setSvcAck(v); setErrors(x => x.filter(y => y !== 'service')) }} booked={bookedSvc} onBook={() => { const q = requestService(eq.id, 'Booked while assigning the machine to a hire'); ctx.toast(`${q?.id ?? 'Request'} sent to the Rental Manager and Rental Executive. The Workshop opens the job card once they approve.`) }} />
                {errors.includes('service') && flagged(chk) && <p className="mt-2 text-[12px] font-medium text-alert">{blocked(chk) ? 'Pick another machine, or book the service first.' : 'Tick “Hire it anyway” to confirm, or pick another machine.'}</p>}
              </Card>

              <Card>
                <CardHeader title="Rate, operator & charges" sub={`Standard rate card · ${cls}`} />
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-[12px] font-medium text-muted">Rate basis</p>
                    <Segmented value={basis} onChange={setBasis} options={[{ value: 'daily', label: 'Daily · OMR 120.000' }, { value: 'hourly', label: 'Hourly · OMR 16.000' }]} />
                    <p className="mt-2 text-[12px] text-muted">{basis === 'hourly' ? 'Minimum 8 h per day billed — 7 h used bills 8 h.' : 'Day of return is billed; early return reduction starts next day.'}</p>
                    <p className="mb-1.5 mt-4 text-[12px] font-medium text-muted">Customer pays</p>
                    <Segmented value={terms} onChange={setTerms} options={[{ value: 'return', label: 'After return' }, { value: 'upfront', label: 'Up front' }]} />
                    <p className="mt-2 text-[12px] text-muted">{terms === 'upfront' ? 'Finance invoices the estimate now. Dispatch waits for the payment. At return, any difference is settled.' : 'Finance invoices when the machine comes back. Payment is collected after that.'}</p>
                  </div>
                  {type === 'equipment' && (
                    <div className={`rounded-[12px] border p-3 text-[13px] ${errors.includes('ack') && !ack ? 'border-alert' : 'border-line'}`}>
                      <p className="font-medium">Equipment only</p>
                      <p className="mt-1 text-[12px] text-muted">No operator is named. The customer runs the machine with their own crew and is responsible for it. Rent is billed from meter readings.</p>
                      <label className="mt-2 flex items-start gap-2"><input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} className="mt-0.5 h-4 w-4" /><span>The customer accepts responsibility for the operator and the machine.</span></label>
                      {errors.includes('ack') && !ack && <p className="mt-1 text-[12px] text-alert-ink">Tick to confirm.</p>}
                    </div>
                  )}
                  {type === 'affa' && (
                    <div>
                      <p className="mb-1.5 text-[12px] font-medium text-muted">Operator <span className="text-faint">· filtered by excavator certificate (Block)</span></p>
                      <div className="space-y-2">
                        {OPS.map(o => (
                          <button key={o.who} disabled={!o.ok} onClick={() => setOperator(o.who)} className={`flex w-full items-center gap-2.5 rounded-[12px] border p-2.5 text-start text-[13px] ${operator === o.who && o.ok ? 'border-primary bg-primary-tint/50' : 'border-line'} disabled:cursor-not-allowed disabled:opacity-60`}>
                            <Avatar who={o.who} size={28} />
                            <span className="min-w-0 flex-1"><span className="block font-medium">{o.name}</span><span className="block text-[12px] text-muted">{o.note}</span></span>
                            {o.ok ? <HardHat className="h-4 w-4 text-finance" /> : <Ban className="h-4 w-4 text-alert" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <label className="flex items-center justify-between gap-3 rounded-[12px] border border-line p-3 text-[13px]"><span className="flex items-center gap-2"><Truck className="h-4 w-4 text-muted" />Transport — lowbed both ways</span><Toggle on={transport} onChange={setTransport} /></label>
                  {depositMode !== 'off' && (
                    <div className={`rounded-[12px] border p-3 text-[13px] ${depositMode === 'mandatory' ? 'border-primary-line bg-primary-tint/40' : 'border-line'}`}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-muted" />Deposit {depositMode === 'mandatory' ? <Pill tone="indigo">Mandatory · Settings</Pill> : <span className="text-muted">(optional)</span>}</span>
                        {depositMode === 'optional' && <Toggle on={depositOn} onChange={setDepositOn} />}
                      </div>
                      {deposit && <input value={dep} onChange={e => setDep(e.target.value)} inputMode="decimal" className={`${inputCls} mt-2 h-9`} aria-label="Deposit amount OMR" />}
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* Live estimate */}
            <aside className="xl:sticky xl:top-0 xl:self-start">
              <Card>
                <CardHeader title="Live estimate" sub="Estimated · not an invoice" />
                <div className="space-y-3">
                  {lines.map(l => (
                    <div key={l.label} className="flex items-start justify-between gap-3 text-[13px]">
                      <div className="min-w-0"><p className="font-medium">{l.label}</p><p className="text-[12px] text-muted">{l.calc}</p></div>
                      <span className="tabular shrink-0 font-medium">{omr(l.amt, { bare: true })}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-2 border-t border-line pt-4 text-[13px]">
                  <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular">{omr(sub)}</span></div>
                  <div className="flex justify-between"><span className="text-muted">{st.vat ? `VAT ${st.vatRate}% (Oman)` : 'VAT off in Policy settings'}</span><span className="tabular">{omr(vat)}</span></div>
                  <div className="flex justify-between pt-1 text-[16px] font-semibold"><span>Total</span><span className="tabular">{omr(sub + vat)}</span></div>
                  {deposit && <div className="flex justify-between rounded-lg bg-page px-2 py-1.5"><span className="text-muted">Deposit (refundable, not revenue)</span><span className="tabular font-medium">{omr(Number(dep) || 0)}</span></div>}
                </div>
                <p className="mt-4 flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{st.invoiceLayout === 'one' ? 'Customer invoice shows one amount per line. Operator charge is calculated internally.' : 'Customer invoice shows the operator on its own line.'} {st.fuel === 'affa' ? 'Fuel is AAFA’s cost.' : 'Fuel is billed to the customer.'}</p>
                {conflict && <p className="mt-3 flex gap-2 text-[12px] font-medium text-alert"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{eq.id}: {eq.note}</p>}
                {errors.includes('credit') && held && <p className="mt-3 flex gap-2 text-[12px] font-medium text-alert"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{cust.name} is on credit hold.</p>}
                {tooLong && <Button className="mt-3 w-full" onClick={() => { const r = raise({ ...asker(ctx.role), type: 'Direct hire over limit', title: `Direct hire of ${n} days — ${cust.name}`, approver: 'rm', amount: sub, amountLabel: omr(sub), route: `Direct hires longer than ${st.dhMaxDays} days need a formal contract or the Rental Manager’s OK.`, reason: `${eq.id} for ${n} days from 21 Jan.`, evidence: 'Direct hires', to: 'R08', focus: 'direct', approved: `Approved. The direct hire can run ${n} days.`, rejected: 'Rejected. Make a formal contract instead.' }); ctx.toast(`${r.id} sent to ${APPROVER_NAME[r.approver]}. The hire stays a draft until approved.`, 'info') }}>Ask for approval of {n} days</Button>}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button onClick={() => { draftStore.set({ custId, type, asset, basis, operator, email, days, transport, depositOn, dep }); ctx.toast(`Draft saved for ${cust.name}. ${asset} is not reserved until you confirm.`, 'info') }} icon={<Save className="h-4 w-4" />}>Save draft</Button>
                  <Button variant="primary" onClick={confirm} icon={<Check className="h-4 w-4" />}>Confirm hire</Button>
                </div>
              </Card>
            </aside>
          </div>
        )}
      </StateGate>


      <Modal open={showChooser} onClose={() => setShowChooser(false)} title="New rental" sub="Both routes end in a contract record. Choose how this one starts." width={720}>
        <div className="grid gap-4 md:grid-cols-2">
          <button onClick={() => { setShowChooser(false); ctx.navigate('R13') }} className="flex flex-col rounded-[16px] border border-line p-5 text-start transition-colors hover:border-fleet-line hover:bg-fleet-tint/40">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-fleet-tint text-fleet"><FileSignature className="h-5 w-5" /></span>
            <p className="mt-4 text-[16px] font-semibold">Formal contract</p>
            <p className="mt-1 text-[14px] text-muted">Enquiry → quotation → approvals → contract. The vehicle is assigned only after the contract is created.</p>
            <span className="mt-auto pt-4 text-[12px] font-medium text-fleet">RM / GM / FM approvals per policy</span>
          </button>
          <button onClick={() => setShowChooser(false)} className="flex flex-col rounded-[16px] border-2 border-primary bg-primary-tint/40 p-5 text-start">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary"><Zap className="h-5 w-5" /></span>
            <p className="mt-4 text-[16px] font-semibold">Direct hire</p>
            <p className="mt-1 text-[14px] text-muted">Hourly or daily at standard rates, no enquiry approval. Exceptions still need approval.</p>
            <span className="mt-auto pt-4 text-[12px] font-medium text-primary">Continue →</span>
          </button>
        </div>
      </Modal>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  chooser: false,
  depositMode: 'optional',
  scenario: 'default',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] },
  chooser: { control: 'boolean' },
  depositMode: { control: 'radio', options: ['off', 'optional', 'mandatory'] },
  scenario: { control: 'radio', options: ['default', 'conflict', 'validation'] },
}

const TYPES = [
  { value: 'affa', label: 'With AAFA operator', k: 'typeAffa' }, { value: 'hired', label: 'Hired operator', k: 'typeHired' }, { value: 'equipment', label: 'Equipment only', k: 'typeEquipment' },
] as const

const EQUIP = [
  { id: 'EX-024', name: 'Excavator CAT 320 · Owned', cls: 'Excavator CAT 320', meta: 'Duqm · 2022 · next service in 250 h', img: IMG.excavator, available: false, note: 'Not available 21–23 Jan', transfer: 0 },
  { id: 'EX-031', name: 'Excavator CAT 320 · Hired-in', cls: 'Excavator CAT 320', meta: 'Sohar · supplier Gulf Plant Rentals', img: IMG.excavator, available: false, note: 'Booked by DH-0390', transfer: 0 },
  { id: 'EX-019', name: 'Excavator CAT 320 · Owned', cls: 'Excavator CAT 320', meta: 'Muscat yard · 2021 · transfer 2 h · OMR 45.000', img: IMG.excavator, available: true, suggested: true, note: '', transfer: 45 },
  { id: 'EXT-H', name: 'External hire — Gulf Plant Rentals', cls: 'Excavator 20T (hired-in)', meta: 'Supplier cost OMR 9.500/h · contribution margin, not ROI', img: IMG.excavator, available: true, note: '', transfer: 0 },
]

const OPS = [
  { who: 'khalid', name: 'Khalid Al Hinai', note: 'Excavator cert. · free 21–23 Jan', ok: true },
  { who: 'rashdi', name: 'Mohammed Al Rashdi', note: 'Assigned to EX-024 until 31 Jan', ok: false },
  { who: 'sunil', name: 'Sunil Thomas', note: 'No excavator certificate — blocked', ok: false },
]

/** Machines of one class for the picker: free ones first, then the ones that are not free with the reason. */
function fleetChoices(cls: string, fleet: ReturnType<typeof useVehicles>) {
  const from = Date.UTC(2027, 0, 21), to = Date.UTC(2027, 0, 23)
  const free = new Set(freeMachines(cls, from, to))
  const mine = fleet.filter(v => v.cls === cls && v.status !== 'pending')
  const row = (v: (typeof mine)[number], i: number) => ({ id: v.id, name: `${v.name} · ${v.own}`, cls: v.name, meta: `${v.branch} · ${v.year} · ${/^\d/.test(v.service.label) && !/service/.test(v.service.label) ? 'next service ' : ''}${v.service.label}`, img: v.img, available: free.has(v.id), suggested: i === 0 && free.has(v.id), note: v.status === 'workshop' ? 'In the workshop' : v.status === 'breakdown' ? 'Broken down' : 'Booked 21–23 Jan', transfer: 0 })
  const sorted = [...mine.filter(v => free.has(v.id)).slice(0, 4), ...mine.filter(v => !free.has(v.id)).slice(0, 2)]
  const out = sorted.map(row)
  out.push({ id: 'EXT-H', name: 'External hire — from a supplier', cls: `${cls} (hired-in)`, meta: 'Supplier cost agreed per job · contribution margin, not ROI', img: mine[0]?.img ?? '', available: true, suggested: false, note: '', transfer: 0 })
  return out
}
