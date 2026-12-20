// Third-party hire, both directions:
//  - Hire in: AAFA has no suitable machine, so it rents one from another supplier and supplies it to its customer.
//  - Trade hire: another rental firm takes an AAFA machine and re-hires it to its own end user.
import React, { useState } from 'react'
import { CircleCheck, Info, TriangleAlert, Upload, Ban } from 'lucide-react'
import { Button, Field, inputCls, Modal, Pill, Segmented } from './ui'
import { omr } from './data'
import { useSettings } from './settings'
import { Select } from '../../components/ui/select'

const CUSTOMER_RATE = 4800
type Supplier = { id: string; name: string; rate: number; transport: number; days: string; record: string; insured: boolean; tone: 'green' | 'amber' | 'grey' }
const SUPPLIERS: Supplier[] = [
  { id: 'gpr', name: 'Gulf Plant Rentals', rate: 3600, transport: 0, days: '2 days', record: '11 of 12 on time · 1 breakdown', insured: true, tone: 'green' },
  { id: 'mah', name: 'Al Maha Equipment', rate: 3350, transport: 180, days: '5 days', record: '7 of 9 on time', insured: true, tone: 'amber' },
  { id: 'shh', name: 'Sohar Heavy Hire', rate: 3900, transport: 0, days: 'Tomorrow', record: 'New supplier', insured: false, tone: 'grey' },
]

/** Hire a machine in from an outside supplier because the fleet has nothing suitable. */
export function HireInModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string, ask?: { supplier: string; margin: number; cost: number; low: boolean; over: boolean }) => void }) {
  const { marginFloor: MARGIN_FLOOR, hireInLimit } = useSettings()
  const [sup, setSup] = useState('gpr')
  const [op, setOp] = useState<'affa' | 'supplier'>('affa')
  const [photos, setPhotos] = useState(false)
  const [err, setErr] = useState(false)
  const s = SUPPLIERS.find(x => x.id === sup)!
  const opCost = op === 'supplier' ? 700 : 0
  const cost = s.rate + s.transport + opCost
  const margin = ((CUSTOMER_RATE - cost) / CUSTOMER_RATE) * 100
  const low = margin < MARGIN_FLOOR
  const over = cost > hireInLimit
  const submit = () => {
    if (!photos) { setErr(true); return }
    onDone(`PO-0231 raised to ${s.name} (${omr(cost)}/month). CR-H080 joins the fleet as Hired-in · owner ${s.name}, 25 Jan – 24 Feb, and can’t be scrapped or sold by AAFA. The supplier’s bill will be matched to the PO in Payables.`, low || over ? { supplier: s.name, margin, cost, low, over } : undefined)
  }
  return (
    <Modal open onClose={onClose} title="Hire in from a supplier" sub="Mobile crane 80T · Sohar Port Extension · 25 Jan – 24 Feb 2027 · our largest crane is 50T" width={720}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>{over ? 'Send to GM' : low ? 'Send to Rental Manager' : 'Raise PO and add to fleet'}</Button></>}>
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Supplier quotes — compare more than price</p>
          <div className="divide-y divide-line rounded-[12px] border border-line">
            {SUPPLIERS.map(x => (
              <label key={x.id} className={`flex items-center gap-3 px-3 py-2.5 text-[13px] ${x.insured ? 'cursor-pointer hover:bg-page' : 'opacity-60'}`}>
                <input type="radio" name="sup" disabled={!x.insured} checked={sup === x.id} onChange={() => setSup(x.id)} />
                <span className="min-w-0 flex-1"><b>{x.name}</b><span className="block text-[12px] text-muted">Delivery {x.days} · {x.record}</span></span>
                <span className="tabular text-end">{omr(x.rate)}<span className="block text-[12px] text-muted">{x.transport ? `+ ${omr(x.transport)} transport` : 'transport incl.'}</span></span>
                {x.insured ? <Pill tone={x.tone}>{x.tone === 'green' ? 'Preferred' : 'Approved'}</Pill> : <Pill tone="red" icon={<Ban className="h-3 w-3" />}>No insurance cert</Pill>}
              </label>
            ))}
          </div>
        </div>
        <div><p className="mb-1.5 text-[12px] font-medium text-muted">Operator</p><Segmented size="sm" value={op} onChange={setOp} options={[{ value: 'affa', label: 'AAFA operator · Khalid (crane cert)' }, { value: 'supplier', label: 'Supplier’s operator · +OMR 700' }]} /></div>
        <div className={`grid grid-cols-3 gap-2 rounded-[12px] p-3 text-[13px] ${low ? 'bg-workshop-tint' : 'bg-page'}`}>
          <div><p className="text-[12px] text-muted">Customer rate</p><p className="tabular font-semibold">{omr(CUSTOMER_RATE)}</p></div>
          <div><p className="text-[12px] text-muted">Our cost</p><p className="tabular font-semibold">{omr(cost)}</p></div>
          <div><p className="text-[12px] text-muted">Margin</p><p className={`tabular font-semibold ${low ? 'text-workshop-ink' : 'text-finance-ink'}`}>{margin.toFixed(1)}% · {omr(CUSTOMER_RATE - cost)}</p></div>
        </div>
        {over && <p className="flex gap-2 text-[12px] text-workshop-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{omr(cost)} is above the {omr(hireInLimit)} hire-in limit in Approval rules — the GM approves before the PO goes out.</p>}
        {low && <p className="flex gap-2 text-[12px] text-workshop-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />Below the {MARGIN_FLOOR}% hire-in floor in Policy settings — the Rental Manager approves before the PO goes out.</p>}
        <Field label="Condition at receipt — photos and hour meter" required error={err && !photos ? 'Record the machine’s condition before it leaves the supplier — it protects AAFA at off-hire.' : undefined}>
          <button onClick={() => { setPhotos(true); setErr(false) }} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${photos ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{photos ? <><CircleCheck className="h-4 w-4" />12 photos · meter 6,412 h · 3 existing scratches noted</> : <><Upload className="h-4 w-4" />Add photos and meter reading</>}</button>
        </Field>
        <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Breakdowns go to the owner first; our workshop only repairs it with their written OK. Off-hire is the date the supplier collects, not the date our customer returns it.</p>
      </div>
    </Modal>
  )
}

const TRADE_MACHINES = [
  { id: 'FL-008', name: 'Forklift 5T', rate: 780 },
  { id: 'EX-019', name: 'Excavator CAT 320', rate: 3200 },
]

/** Another rental firm takes an AAFA machine and re-hires it to its own end user. */
export function TradeHireModal({ customer, onClose, onDone }: { customer: string; onClose: () => void; onDone: (msg: string) => void }) {
  const TRADE_DISCOUNT = useSettings().tradeDiscount
  const [m, setM] = useState(TRADE_MACHINES[0].id)
  const [op, setOp] = useState<'none' | 'affa'>('none')
  const [endUser, setEndUser] = useState('')
  const [site, setSite] = useState('')
  const [cert, setCert] = useState(false)
  const [tried, setTried] = useState(false)
  const mm = TRADE_MACHINES.find(x => x.id === m)!
  const rate = mm.rate * (1 - TRADE_DISCOUNT / 100) + (op === 'affa' ? 600 : 0)
  const ok = endUser.trim() && site.trim() && cert
  const submit = () => {
    setTried(true)
    if (!ok) return
    onDone(`CT-2027-0153 trade hire created: ${mm.id} to ${customer} for ${endUser.trim()} at ${site.trim()} · ${omr(rate)}/month. ${customer} is liable for damage and loss; moving ${mm.id} to another site needs AAFA’s OK.`)
  }
  return (
    <Modal open onClose={onClose} title="Trade hire" sub={`${customer} re-hires to its own customer · trade rate card`} width={640}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Create trade contract</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Machine"><Select value={m} onChange={e => setM(e.target.value)} className={inputCls}>{TRADE_MACHINES.map(x => <option key={x.id} value={x.id}>{x.id} · {x.name}</option>)}</Select></Field>
          <div><p className="mb-1.5 text-[12px] font-medium text-muted">Operator</p><Segmented size="sm" value={op} onChange={setOp} options={[{ value: 'none', label: 'Equipment only' }, { value: 'affa', label: 'AAFA operator' }]} /></div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="End user" required error={tried && !endUser.trim() ? 'Name who actually uses the machine.' : undefined}><input value={endUser} onChange={e => setEndUser(e.target.value)} placeholder="e.g. Ibri Solar Works" className={inputCls} /></Field>
          <Field label="End-user site" required error={tried && !site.trim() ? 'The machine is tracked by site.' : undefined}><input value={site} onChange={e => setSite(e.target.value)} placeholder="e.g. Ibri II solar plant" className={inputCls} /></Field>
        </div>
        <Field label={`${customer}’s insurance certificate`} required error={tried && !cert ? 'Trade hires need the trade firm’s own cover.' : undefined}>
          <button onClick={() => setCert(true)} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${cert ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{cert ? <><CircleCheck className="h-4 w-4" />Policy OIC-55120 · valid to Dec 2027</> : <><Upload className="h-4 w-4" />Attach certificate</>}</button>
        </Field>
        <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-page p-3 text-[13px]">
          <div><p className="text-[12px] text-muted">Rate card</p><p className="tabular">{omr(mm.rate)}</p></div>
          <div><p className="text-[12px] text-muted">Trade discount</p><p className="tabular">−{TRADE_DISCOUNT}%{op === 'affa' ? ' · +OMR 600 operator' : ''}</p></div>
          <div><p className="text-[12px] text-muted">Trade rate / month</p><p className="tabular font-semibold">{omr(rate)}</p></div>
        </div>
        <ul className="space-y-1 text-[12px] text-muted">
          <li>· {customer} signs and pays; the end user never gets an AAFA invoice.</li>
          <li>· Damage, loss and meter readings are {customer}’s responsibility — readings are still due every 3 days.</li>
          <li>· AAFA’s brand and asset tag stay on the machine; it can’t be sub-hired again.</li>
        </ul>
      </div>
    </Modal>
  )
}
