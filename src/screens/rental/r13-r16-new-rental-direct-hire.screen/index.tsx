import React, { useState } from 'react'
import {
  FileSignature, Zap, Search, Plus, Building2, CircleCheck, TriangleAlert, CalendarDays, ShieldCheck,
  Truck, Save, Check, BadgeCheck, Info, Wallet, ArrowRight, HardHat, Ban,
} from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, Segmented, Field, inputCls, Modal, Thumb, Avatar, StateGate, Breadcrumbs, Toggle } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function R16DirectHire(props: Props) {
  const { state, chooser, depositMode, scenario } = { ...args, ...props }
  const ctx = useAffa()
  const [showChooser, setShowChooser] = useState(chooser)
  const [type, setType] = useState<'affa' | 'hired' | 'customer' | 'equipment'>('affa')
  const [asset, setAsset] = useState(scenario === 'conflict' ? 'EX-024' : 'EX-019')
  const [basis, setBasis] = useState<'daily' | 'hourly'>('daily')
  const [operator, setOperator] = useState('khalid')
  const [email, setEmail] = useState(scenario === 'validation' ? '' : 'rashid.saadi@albatinah.om')
  const [depositOn, setDepositOn] = useState(false)
  const [transport, setTransport] = useState(true)
  const [errors, setErrors] = useState<string[]>(scenario === 'validation' ? ['email'] : [])
  const [done, setDone] = useState(false)

  const eq = EQUIP.find(e => e.id === asset)!
  const conflict = !eq.available
  const deposit = depositMode === 'mandatory' || (depositMode === 'optional' && depositOn)
  const hire = basis === 'daily' ? 3 * 120 : 30 * 16
  const lines = [
    { label: `${eq.id} ${eq.cls}${type === 'affa' ? ' with operator' : type === 'equipment' ? ' — equipment only' : ''}`, calc: basis === 'daily' ? '3 days × OMR 120.000' : '30 h × OMR 16.000 (min 8 h/day)', amt: hire },
    ...(transport ? [{ label: 'Transport — lowbed, both ways', calc: '2 × OMR 60.000', amt: 120 }] : []),
    ...(eq.transfer ? [{ label: 'Mobilization — branch transfer', calc: 'Muscat → Sohar', amt: eq.transfer }] : []),
  ]
  const sub = lines.reduce((a, l) => a + l.amt, 0)
  const vat = sub * 0.05

  const confirm = () => {
    const e: string[] = []
    if (!email) e.push('email')
    if (conflict) e.push('asset')
    setErrors(e)
    if (e.length) { ctx.toast('Fix the highlighted fields — your inputs are kept.', 'warn'); return }
    ctx.setFlag('directHireConfirmed', true)
    setDone(true)
  }

  return (
    <Shell role="re" active="newdh" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Orders', onClick: () => ctx.navigate('R01') }, { label: 'New direct hire' }]} />}
        title="Quick direct hire"
        sub="Standard rates need no enquiry approval. Discounts, below-minimum rates and credit breaches still go for approval."
        actions={<Button onClick={() => setShowChooser(true)} icon={<Plus className="h-4 w-4" />}>New rental</Button>}
      />

      <StateGate state={state}>
        {done ? (
          <Card className="mx-auto max-w-2xl text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-finance-tint text-finance"><CircleCheck className="h-7 w-7" /></span>
            <h2 className="mt-4 text-[20px] font-semibold">DH-0391 confirmed</h2>
            <p className="mt-1 text-[14px] text-muted">A contract record was created for Al Batinah Contracting LLC — billing, receipts and history follow the same flow as formal contracts. {eq.id} is reserved 21 Jan 07:00 – 23 Jan 17:00.</p>
            <div className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3 text-start text-[13px]">
              <div className="rounded-[12px] bg-page p-3"><p className="text-muted">Estimated total</p><p className="tabular font-semibold">{omr(sub + vat)}</p></div>
              <div className="rounded-[12px] bg-page p-3"><p className="text-muted">Next step</p><p className="font-semibold">Dispatch checklist</p></div>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button onClick={() => { ctx.setRole('rm'); ctx.navigate('R01') }}>See it in Orders</Button>
              <Button variant="primary" onClick={() => { ctx.setRole('rm'); ctx.navigate('R19', { focus: 'DH-0391' }) }} icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}>Open contract record</Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-6">
              <Card>
                <CardHeader title="Customer & site" sub="Company customers: collector recorded by name and email; phone optional" />
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Customer" required>
                    <div className="relative">
                      <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                      <input defaultValue="Al Batinah Contracting LLC" className={`${inputCls} ps-9 pe-28`} />
                      <span className="absolute end-2 top-1/2 -translate-y-1/2"><Pill tone="green" icon={<ShieldCheck className="h-3 w-3" />}>Credit OK</Pill></span>
                    </div>
                  </Field>
                  <Field label="Site" required>
                    <select defaultValue="Sohar Port Expansion" className={inputCls}>
                      {['Sohar Port Expansion', 'Duqm SEZ Phase 3', 'Muscat Expressway Interchange 7', 'Salalah Airport Apron'].map(s => <option key={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field label="Contact name" required><input defaultValue="Rashid Al Saadi" className={inputCls} /></Field>
                  <Field label="Contact email" required error={errors.includes('email') && !email ? 'Email is required for the company representative.' : undefined}>
                    <input value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.om" className={`${inputCls} ${errors.includes('email') && !email ? 'border-alert ring-4 ring-alert/10' : ''}`} />
                  </Field>
                  <Field label="Contact phone" hint="Optional"><input placeholder="+968" className={inputCls} /></Field>
                  <div className="flex items-end"><button className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline"><Building2 className="h-4 w-4" />Create new customer</button></div>
                </div>
              </Card>

              <Card>
                <CardHeader title="When & how" sub="Oman time (GST +4)" />
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="From" required><div className="relative"><CalendarDays className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input defaultValue="21 Jan 2027 · 07:00" className={`${inputCls} ps-9`} /></div></Field>
                  <Field label="To" required><div className="relative"><CalendarDays className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input defaultValue="23 Jan 2027 · 17:00" className={`${inputCls} ps-9`} /></div></Field>
                </div>
                <div className="mt-5">
                  <p className="mb-1.5 text-[12px] font-medium text-muted">Rental type <span className="text-faint">· 4 types enabled in Settings</span></p>
                  <Segmented value={type} onChange={setType} options={[{ value: 'affa', label: 'With AFFA operator' }, { value: 'hired', label: 'Hired operator' }, { value: 'customer', label: 'Customer operator' }, { value: 'equipment', label: 'Equipment only' }]} />
                  {type === 'equipment' && <p className="mt-2 text-[12px] text-muted">Equipment-only bills rent from the first meter reading. Readings due every 3 days (company setting).</p>}
                </div>
              </Card>

              <Card>
                <CardHeader title="Equipment" sub="Excavator 20T class · availability checked for 21–23 Jan" />
                {errors.includes('asset') && conflict && (
                  <div className="mb-4 flex items-start gap-2 rounded-[12px] border border-[#FECACA] bg-alert-tint px-4 py-3 text-[13px] text-[#B91C1C]"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{eq.id} can’t be double-booked. Pick an available asset below — nothing else you entered changes.</div>
                )}
                <div className="space-y-2.5">
                  {EQUIP.map(e => {
                    const sel = asset === e.id
                    return (
                      <button key={e.id} onClick={() => setAsset(e.id)} className={`flex w-full flex-wrap items-center gap-3 rounded-[14px] border p-3 text-start transition-colors sm:flex-nowrap ${sel ? (e.available ? 'border-primary bg-primary-tint/50 ring-2 ring-primary/15' : 'border-[#FCA5A5] bg-alert-tint/60') : 'border-line hover:bg-page'}`}>
                        <Thumb src={e.img} size={44} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-semibold">{e.id} · {e.name}</p>
                          <p className="text-[12px] text-muted">{e.meta}</p>
                        </div>
                        {e.suggested && <Pill tone="indigo" icon={<BadgeCheck className="h-3 w-3" />}>Suggested</Pill>}
                        {e.available ? <Pill tone="green" icon={<CircleCheck className="h-3 w-3" />}>Available</Pill> : <Pill tone="red" icon={<Ban className="h-3 w-3" />}>{e.note}</Pill>}
                      </button>
                    )
                  })}
                </div>
              </Card>

              <Card>
                <CardHeader title="Rate, operator & charges" sub="Standard rate card · Excavator 20T" />
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-[12px] font-medium text-muted">Rate basis</p>
                    <Segmented value={basis} onChange={setBasis} options={[{ value: 'daily', label: 'Daily · OMR 120.000' }, { value: 'hourly', label: 'Hourly · OMR 16.000' }]} />
                    <p className="mt-2 text-[12px] text-muted">{basis === 'hourly' ? 'Minimum 8 h per day billed — 7 h used bills 8 h.' : 'Day of return is billed; early return reduction starts next day.'}</p>
                  </div>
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
                    <div className={`rounded-[12px] border p-3 text-[13px] ${depositMode === 'mandatory' ? 'border-[#C7D2FE] bg-primary-tint/40' : 'border-line'}`}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2"><Wallet className="h-4 w-4 text-muted" />Deposit {depositMode === 'mandatory' ? <Pill tone="indigo">Mandatory · Settings</Pill> : <span className="text-muted">(optional)</span>}</span>
                        {depositMode === 'optional' && <Toggle on={depositOn} onChange={setDepositOn} />}
                      </div>
                      {deposit && <input defaultValue="500.000" className={`${inputCls} mt-2 h-9`} aria-label="Deposit amount OMR" />}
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
                  <div className="flex justify-between"><span className="text-muted">VAT 5% (Oman)</span><span className="tabular">{omr(vat)}</span></div>
                  <div className="flex justify-between pt-1 text-[16px] font-semibold"><span>Total</span><span className="tabular">{omr(sub + vat)}</span></div>
                  {deposit && <div className="flex justify-between rounded-lg bg-page px-2 py-1.5"><span className="text-muted">Deposit (refundable, not revenue)</span><span className="tabular font-medium">OMR 500.000</span></div>}
                </div>
                <p className="mt-4 flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-[#1D4ED8]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Customer invoice shows one amount per line. Operator charge is calculated internally. Fuel is AFFA’s cost.</p>
                {conflict && <p className="mt-3 flex gap-2 text-[12px] font-medium text-alert"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{eq.id}: {eq.note}</p>}
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button onClick={() => ctx.toast('Draft DH-0391 saved. Asset not reserved until confirmed.', 'info')} icon={<Save className="h-4 w-4" />}>Save draft</Button>
                  <Button variant="primary" onClick={confirm} icon={<Check className="h-4 w-4" />}>Confirm hire</Button>
                </div>
              </Card>
            </aside>
          </div>
        )}
      </StateGate>

      <Modal open={showChooser} onClose={() => setShowChooser(false)} title="New rental" sub="Both routes end in a contract record. Choose how this one starts." width={720}>
        <div className="grid gap-4 md:grid-cols-2">
          <button onClick={() => { setShowChooser(false); ctx.toast('Enquiry form (R14) opens — outside this prototype’s screens.', 'info') }} className="flex flex-col rounded-[16px] border border-line p-5 text-start transition-colors hover:border-[#DDD6FE] hover:bg-fleet-tint/40">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-fleet-tint text-fleet"><FileSignature className="h-5 w-5" /></span>
            <p className="mt-4 text-[16px] font-semibold">Formal contract</p>
            <p className="mt-1 text-[14px] text-muted">Enquiry → quotation → approvals → contract. The vehicle is assigned only after the contract is created.</p>
            <span className="mt-auto pt-4 text-[12px] font-medium text-fleet">RM / GM / FM approvals per policy</span>
          </button>
          <button onClick={() => setShowChooser(false)} className="flex flex-col rounded-[16px] border-2 border-primary bg-primary-tint/40 p-5 text-start">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-primary"><Zap className="h-5 w-5" /></span>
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
