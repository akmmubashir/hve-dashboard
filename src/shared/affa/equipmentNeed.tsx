import React, { useState } from 'react'
import { Plus, Trash2, CircleCheck, TriangleAlert, UserPlus } from 'lucide-react'
import { Select } from '../../components/ui/select'
import { Button, Field, Modal, Pill, Segmented, inputCls } from './ui'
import { useAffa, asker } from './context'
import { useCustomers, useVehicles, CLASSES, customerStore, upsert, CustomerFormModal, type CustomerRec } from './registry'
import { raise } from './approvals'
import { omr } from './data'
import { freeMachines, fmtDay } from './assistant'
import { enquiryStore } from './enquiries'
import { SitePicker } from './sites'
import { nextNo } from './store'
import { logAudit } from './auditLog'

export type Need = { cls: string; qty: number; from?: string; to?: string }
const DAY = 86400000
export const dayOf = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) }
export const CLASS_NAMES = Object.keys(CLASSES)

/** Which machines of a class are free on every day of the period, and how many exist. */
export function useAvailability() {
  const vs = useVehicles()
  return (cls: string, from: number, to: number) => {
    const free = freeMachines(cls, from, to)
    return { free, total: vs.filter(v => v.cls === cls && v.status !== 'pending').length }
  }
}

/** The need lines of an enquiry or quote: type of machine, how many, and whether that many are free for the dates. */
export function EquipmentLines({ lines, onChange, from, to, perLine = false }: { lines: Need[]; onChange: (l: Need[]) => void; from: string; to: string; perLine?: boolean }) {
  const check = useAvailability()
  const set = (i: number, p: Partial<Need>) => onChange(lines.map((l, k) => (k === i ? { ...l, ...p } : l)))
  return (
    <div className="space-y-2.5">
      {lines.map((l, i) => {
        const lf = perLine ? l.from ?? from : from, lt = perLine ? l.to ?? to : to
        const a = check(l.cls, dayOf(lf), dayOf(lt)), short = l.qty > a.free.length
        return (
          <div key={i} className={`rounded-[14px] border p-3 ${short ? 'border-workshop-line bg-workshop-tint/40' : 'border-line'}`}>
            <div className="grid grid-cols-[minmax(0,1fr)_84px_auto] items-end gap-2.5">
              <Field label={i === 0 ? 'Type of machine' : ''}>
                <Select value={l.cls} onChange={e => set(i, { cls: e.target.value })} className={inputCls}>{CLASS_NAMES.map(c => <option key={c}>{c}</option>)}</Select>
              </Field>
              <Field label={i === 0 ? 'How many' : ''}>
                <input type="number" min={1} max={99} disabled={perLine} value={perLine ? 1 : l.qty} onChange={e => set(i, { qty: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })} className={inputCls} />
              </Field>
              <Button variant="ghost" size="sm" aria-label="Remove line" disabled={lines.length < 2} onClick={() => onChange(lines.filter((_, k) => k !== i))} icon={<Trash2 className="h-4 w-4" />} />
            </div>
            {perLine && <div className="mt-2 grid grid-cols-2 gap-2.5">
              <Field label="From"><input type="date" value={lf} onChange={e => set(i, { from: e.target.value, ...(lt < e.target.value ? { to: e.target.value } : {}) })} className={inputCls} aria-label="Machine from date" /></Field>
              <Field label="To" error={lt < lf ? 'Before the start.' : undefined}><input type="date" value={lt} min={lf} onChange={e => set(i, { to: e.target.value })} className={inputCls} aria-label="Machine to date" /></Field>
            </div>}
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
              {short
                ? <Pill tone="amber" icon={<TriangleAlert className="h-3 w-3" />}>{a.free.length} of {a.total} free · {l.qty - a.free.length} short, hire in</Pill>
                : <Pill tone="green" icon={<CircleCheck className="h-3 w-3" />}>{a.free.length} of {a.total} free</Pill>}
              <span className="text-muted">{a.free.length ? a.free.slice(0, 4).join(', ') + (a.free.length > 4 ? ` +${a.free.length - 4}` : '') : 'None free on these dates'}</span>
            </p>
          </div>
        )
      })}
      <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => onChange([...lines, { cls: CLASS_NAMES.find(c => !lines.some(l => l.cls === c)) ?? CLASS_NAMES[0], qty: 1 }])}>Add another machine type</Button>
      <p className="text-[12px] text-muted">Checked against the orders already booked. Nothing is reserved until a contract exists.</p>
    </div>
  )
}

/** Log a new enquiry: customer, site, dates and the machines they need, with availability shown as you type. */
export function NewEnquiryModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved?: (id: string) => void }) {
  const ctx = useAffa()
  const customers = useCustomers()
  const [custId, setCustId] = useState('')
  const [site, setSite] = useState('')
  const [from, setFrom] = useState('2027-01-25')
  const [to, setTo] = useState('2027-01-27')
  const [lines, setLines] = useState<Need[]>([{ cls: 'Excavator', qty: 1 }])
  const [op, setOp] = useState('affa')
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const check = useAvailability()
  const cust = customers.find(c => c.id === custId)
  const f = dayOf(from), t = dayOf(to)
  const bad = { cust: !cust, dates: !(t >= f), site: !site }
  const save = () => {
    setTried(true)
    if (bad.cust || bad.dates || bad.site) return
    const me = asker(ctx.role), id = nextNo('ENQ', 419)
    const short = lines.filter(l => l.qty > check(l.cls, f, t).free.length)
    const need = lines.map(l => `${l.qty} × ${l.cls}`).join(' + ') + ({ affa: ' · with AAFA operator', equipment: ' · equipment only' } as Record<string, string>)[op]
    enquiryStore.set(x => [{ id, customer: cust!.name, need, site, dates: `${fmtDay(f)} – ${fmtDay(t)}`, stage: 'Enquiry', follow: 'Today', exec: ctx.role === 're' ? me.by : (cust as { exec?: string }).exec ?? me.by, value: null, clash: short.length ? `Short of ${short.map(s => s.cls).join(', ')} on these dates` : undefined, log: [['20 Jan 2027', `Created by ${me.by}${note ? `: ${note}` : ''}`]] }, ...x])
    logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Created enquiry', rec: id, diff: `${need} for ${cust!.name}` })
    ctx.toast(`${id} saved${short.length ? '. Some machines are short, so hire-in may be needed' : '. Machines are free for these dates'}.`)
    onSaved?.(id); onClose(); setCustId(''); setSite(''); setNote(''); setTried(false); setLines([{ cls: 'Excavator', qty: 1 }])
  }
  return (
    <Modal open={open} onClose={onClose} title="New enquiry" sub="Say which machines the customer needs and for when. Availability shows straight away." width={640}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save enquiry</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="relative"><span className="absolute -top-1.5 end-0 z-[1]"><NewCustomer className="h-7 px-2 text-[12px]" onCreated={c => { setCustId(c.id); setSite('') }} /></span>
            <Field label="Customer" required error={tried && bad.cust ? 'Pick a customer.' : undefined}>
            <Select value={custId} onChange={e => { setCustId(e.target.value); setSite('') }} className={inputCls} placeholder="Search customers"><option value="">Select…</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          </Field></div>
          <div>
            <SitePicker customerId={custId} value={site} onChange={setSite} />
            {tried && bad.site && <p className="mt-1 text-[12px] text-alert">Pick the work site.</p>}
          </div>
          <Field label="From" required><input type="date" value={from} onChange={e => setFrom(e.target.value)} className={inputCls} /></Field>
          <Field label="To" required error={tried && bad.dates ? 'End date is before the start.' : undefined}><input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} className={inputCls} /></Field>
        </div>
        <EquipmentLines lines={lines} onChange={setLines} from={from} to={to} />
        <Field label="Operator"><Segmented size="sm" value={op} onChange={setOp} options={[{ value: 'affa', label: 'AAFA operator' }, { value: 'equipment', label: 'Equipment only' }]} /></Field>
        <p className="-mt-2 text-[12px] text-muted">{op === 'equipment' ? 'No operator named. The customer uses their own crew and is responsible. Billed from meter readings.' : 'AAFA supplies and pays the operator.'}</p>
        <Field label="Notes"><textarea value={note} onChange={e => setNote(e.target.value)} className={`${inputCls} h-16 py-2`} placeholder="Anything the customer said: attachments, access, deadline…" /></Field>
      </div>
    </Modal>
  )
}

/** "New customer" button with its form. Saves the customer, asks Finance for a credit limit if one was requested, and hands the new record back. */
export function NewCustomer({ onCreated, disabled, className = '' }: { onCreated: (c: CustomerRec) => void; disabled?: boolean; className?: string }) {
  const ctx = useAffa()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" disabled={disabled} className={className} icon={<UserPlus className="h-4 w-4" />} onClick={() => setOpen(true)}>New customer</Button>
      {open && <CustomerFormModal onClose={() => setOpen(false)} onSaved={(c, m, asked) => {
        upsert(customerStore, c); setOpen(false); onCreated(c)
        if (asked) raise({ ...asker(ctx.role), type: 'Credit limit', title: `Credit limit for ${c.name}`, approver: 'fm', amount: asked, amountLabel: omr(asked), route: 'Credit limits are set by the Finance Manager.', reason: 'New customer.', evidence: 'Customer 360', to: 'CU01', focus: `customer:${c.id}`, link: `limit:${c.id}:${asked}`, approved: `Approved. ${c.name} can use ${omr(asked)} credit.`, rejected: `Rejected. ${c.name} pays in advance.` })
        ctx.toast(m)
      }} />}
    </>
  )
}
