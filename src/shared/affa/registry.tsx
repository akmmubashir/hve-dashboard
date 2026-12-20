// Master records everyone shares: vehicles, customers and suppliers — with the forms that create and edit them.
// Records are kept when you move between screens and after a reload; nothing is ever deleted, only made inactive.
import React, { useState } from 'react'
import { Info, TriangleAlert, Upload, CircleCheck } from 'lucide-react'
import { Button, Field, inputCls, Modal, Segmented } from './ui'
import { createStore, useStore, nextNo } from './store'
import { CUSTOMERS, type Customer } from './rentalData'
import { IMG } from './data'
import { seedFleet, HIRED_OWNERS } from './seedFleet'
import { govOf, type Site } from './places'
import { PlaceFields } from './placeFields'
import { MapPin, X as XIcon, Plus } from 'lucide-react'
import { Select } from '../../components/ui/select'

export const upsert = <T extends { id: string }>(store: { set: (f: (x: T[]) => T[]) => void }, rec: T) =>
  store.set(x => (x.some(y => y.id === rec.id) ? x.map(y => (y.id === rec.id ? rec : y)) : [rec, ...x]))

/** Dashed attach box used by the forms: click to attach (prototype). */
export function Attach({ on, onClick, label, done }: { on: boolean; onClick: () => void; label: string; done: string }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-start text-[13px] ${on ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>
      {on ? <><CircleCheck className="h-4 w-4 shrink-0" />{done}</> : <><Upload className="h-4 w-4 shrink-0" />{label}</>}
    </button>
  )
}

/* ---------- Vehicles ---------- */

export type Vehicle = {
  id: string; name: string; cls: string; img: string; own: 'Owned' | 'Hired-in'; owner?: string; branch: string; status: string; where: string
  util: number; profit: number | null; service: { label: string; overdue?: boolean }
  year: number; serial: string; plate: string; value: number; rev: number; cost: number
  repairs: number; repairsYear: number; down: number; downYear: number; meter: number; unit: 'h' | 'km'; interval: number
  insurance: string; cert: string; isNew?: boolean
}

export const CLASSES: Record<string, { img: string; prefix: string; unit: 'h' | 'km'; interval: number }> = {
  Excavator: { img: IMG.excavator, prefix: 'EX', unit: 'h', interval: 250 },
  'Mobile crane': { img: IMG.crane, prefix: 'CR', unit: 'h', interval: 250 },
  'Backhoe loader': { img: IMG.backhoe, prefix: 'JCB', unit: 'h', interval: 250 },
  'Road roller': { img: IMG.roller, prefix: 'RR', unit: 'h', interval: 250 },
  Forklift: { img: IMG.forklift, prefix: 'FL', unit: 'h', interval: 200 },
  'Tar machine': { img: IMG.tar, prefix: 'TM', unit: 'h', interval: 200 },
}

type V = [string, string, string, Vehicle['own'], string, string, string, number, number | null, string, boolean, number, number, number, number, number, number, number, number, number, string, string, string]
// id, name, class, own, branch, status, where, util, profit, service, overdue, year, value, rev, cost, repairs, repairsYear, down, downYear, meter, serial, insurance, cert
const RAW: V[] = [
  ['EX-024', 'Excavator CAT 320', 'Excavator', 'Owned', 'Sohar', 'onrent', 'Duqm Marine Works · Duqm SEZ Phase 3', 88, 15000, '250 h service in 40 h', false, 2022, 30000, 48000, 33000, 12, 3, 24, 6, 4790, 'CAT0320GKTX01842', '14 Feb 2027', '01 Mar 2027'],
  ['CR-012', 'Mobile Crane 50T', 'Mobile crane', 'Owned', 'Sohar', 'workshop', 'Workshop Sohar · replacement review', 31, -9000, 'In workshop', false, 2016, 85000, 61000, 70000, 42, 9, 112, 31, 11840, 'LTM1050-77310', '30 Apr 2027', '02 Feb 2027'],
  ['FL-008', 'Forklift 5T', 'Forklift', 'Owned', 'Muscat', 'onrent', 'Al Batinah Contracting LLC · Rusayl', 92, 12000, '03 Feb 2027', false, 2024, 18000, 26400, 14400, 3, 1, 3, 1, 2010, 'TY8FD50-22190', '22 Aug 2027', '10 Jun 2027'],
  ['JCB-031', 'Backhoe JCB 3CX', 'Backhoe loader', 'Owned', 'Muscat', 'onrent', 'Sohar Industrial Builders · Liwa', 85, 9400, '28 Jan 2027', false, 2023, 26000, 31200, 21800, 5, 2, 9, 4, 3380, 'JCB3CX4T2719031', '11 Nov 2027', '15 May 2027'],
  ['RR-007', 'Road Roller', 'Road roller', 'Owned', 'Duqm', 'available', 'Yard Duqm', 54, 4100, 'Overdue 3 days', true, 2020, 21000, 23700, 19600, 8, 2, 17, 5, 4795, 'BW120AD-50077', '05 Mar 2027', '—'],
  ['TM-003', 'Tar machine', 'Tar machine', 'Owned', 'Duqm', 'onrent', 'Oman Roads Co. · Duqm–Haima road', 71, -1300, '12 Feb 2027', false, 2019, 30000, 22100, 23400, 19, 6, 38, 12, 3920, 'TAR-OM-1903', '19 Jun 2027', '—'],
  ['EX-031', 'Excavator CAT 320', 'Excavator', 'Hired-in', 'Sohar', 'onrent', 'Sohar Port Authority · Berth 4', 96, null, 'Owner maintains', false, 2021, 0, 9600, 7200, 2, 2, 5, 5, 6412, 'CAT0320GPR00931', 'Owner’s policy', '—'],
  ['EX-019', 'Excavator Komatsu PC200', 'Excavator', 'Owned', 'Muscat', 'breakdown', 'Al Amerat quarry · on-site job JOB-0101', 62, 6800, 'Breakdown since 18 Jan', true, 2021, 28500, 36900, 30100, 15, 5, 33, 10, 5160, 'KMTPC200-8M019', '28 Feb 2027', '01 Apr 2027'],
  ['CR-020', 'Mobile Crane 25T', 'Mobile crane', 'Owned', 'Salalah', 'onrent', 'Salalah Port Services · Raysut', 79, 21300, '06 Feb 2027', false, 2021, 52000, 64800, 43500, 7, 2, 14, 4, 5010, 'TDN-GR250-2021', '09 Sep 2027', '18 Mar 2027'],
  ['FL-014', 'Forklift 3T', 'Forklift', 'Owned', 'Salalah', 'available', 'Yard Salalah', 38, 2900, '20 Feb 2027', false, 2022, 14500, 11900, 9000, 4, 1, 6, 2, 1890, 'TY8FD30-14014', '22 Aug 2027', '10 Jun 2027'],
  ['JCB-044', 'Backhoe JCB 3CX', 'Backhoe loader', 'Owned', 'Sohar', 'reserved', 'Reserved · Majan Steel from 23 Jan', 66, 5200, '30 Jan 2027', false, 2022, 23500, 22700, 17500, 5, 1, 8, 2, 2970, 'JCB3CX4T2218044', '11 Nov 2027', '15 May 2027'],
  ['RR-011', 'Road Roller', 'Road roller', 'Owned', 'Muscat', 'workshop', 'Workshop Muscat · drum bearing', 47, 3600, 'In workshop', false, 2021, 21500, 18800, 15200, 6, 2, 19, 9, 3210, 'BW120AD-50111', '05 Mar 2027', '—'],
]
const INITIAL_V: Vehicle[] = [...RAW, ...seedFleet()].map((r, ix) => ({
  id: r[0], name: r[1], cls: r[2], img: CLASSES[r[2]].img, own: r[3], owner: r[3] === 'Hired-in' ? HIRED_OWNERS[ix % HIRED_OWNERS.length] : undefined, branch: r[4], status: r[5], where: r[6], util: r[7], profit: r[8],
  service: { label: r[9], overdue: r[10] || undefined }, year: r[11], value: r[12], rev: r[13], cost: r[14], repairs: r[15], repairsYear: r[16], down: r[17], downYear: r[18], meter: r[19],
  serial: r[20], plate: '—', unit: CLASSES[r[2]].unit, interval: CLASSES[r[2]].interval, insurance: r[21], cert: r[22],
}))
export const vehicleStore = createStore<Vehicle[]>(INITIAL_V, 'vehicles-v2')
export const useVehicles = () => useStore(vehicleStore)

const BRANCH = ['Sohar', 'Muscat', 'Duqm', 'Salalah']
const nextVehicleNo = (cls: string) => {
  const p = CLASSES[cls].prefix
  const max = Math.max(49, ...vehicleStore.get().filter(v => v.id.startsWith(`${p}-`)).map(v => Number(v.id.split('-')[1])))
  return `${p}-${String(max + 1).padStart(3, '0')}`
}

/** Register a machine (FR-F01 digital passport) or edit its master data. New owned machines go to Fixed assets. */
export function VehicleFormModal({ initial, onClose, onSaved }: { initial?: Vehicle; onClose: () => void; onSaved: (v: Vehicle, msg: string) => void }) {
  const [cls, setCls] = useState(initial?.cls ?? 'Excavator')
  const [name, setName] = useState(initial?.name ?? '')
  const [own, setOwn] = useState<Vehicle['own']>(initial?.own ?? 'Owned')
  const [owner, setOwner] = useState(initial?.owner ?? '')
  const [branch, setBranch] = useState(initial?.branch ?? 'Sohar')
  const [serial, setSerial] = useState(initial?.serial ?? '')
  const [plate, setPlate] = useState(initial && initial.plate !== '—' ? initial.plate : '')
  const [year, setYear] = useState(String(initial?.year ?? 2026))
  const [value, setValue] = useState(initial ? String(initial.value) : '')
  const [meter, setMeter] = useState(initial ? String(initial.meter) : '')
  const [every, setEvery] = useState(String(initial?.interval ?? CLASSES[cls].interval))
  const [insurance, setInsurance] = useState(initial?.insurance ?? '')
  const [cert, setCert] = useState(initial?.cert ?? '')
  const [photos, setPhotos] = useState(!!initial)
  const [tried, setTried] = useState(false)
  const dup = vehicleStore.get().find(v => v.serial.toLowerCase() === serial.trim().toLowerCase() && v.id !== initial?.id)
  const crane = cls === 'Mobile crane'
  const errs = {
    name: !name.trim() && 'Enter make and model.',
    serial: !serial.trim() ? 'Serial or VIN identifies the machine for life.' : dup ? `Already registered as ${dup.id}.` : false,
    year: !(Number(year) >= 1990 && Number(year) <= 2027) && 'Enter a year from 1990 to 2027.',
    value: own === 'Owned' && !(Number(value) > 0) && 'ROI and depreciation need the purchase value.',
    owner: own === 'Hired-in' && !owner.trim() && 'Name the owner — AAFA can’t scrap or sell this machine.',
    meter: meter.trim() === '' || !(Number(meter) >= 0) ? 'The first reading starts the service clock.' : initial && Number(meter) < initial.meter ? `Can’t go below the last reading, ${initial.meter}.` : false,
    insurance: !insurance.trim() && 'The expiry date drives the alert.',
    cert: crane && (!cert.trim() || cert === '—') && 'Cranes need a load-test certificate before any hire.',
    photos: !photos && 'Add photos of all sides.',
  }
  const E = (k: keyof typeof errs) => (tried ? errs[k] || undefined : undefined)
  const save = () => {
    setTried(true)
    if (Object.values(errs).some(Boolean)) return
    const c = CLASSES[cls]
    const v = {
      ...(initial ?? { id: nextVehicleNo(cls), status: 'available', where: `Yard ${branch}`, util: 0, profit: own === 'Owned' ? 0 : null, rev: 0, cost: 0, repairs: 0, repairsYear: 0, down: 0, downYear: 0, isNew: true }),
      name: name.trim(), cls, img: c.img, own, owner: own === 'Hired-in' ? owner.trim() : undefined, branch, serial: serial.trim(), plate: plate.trim() || '—', year: Number(year), value: own === 'Owned' ? Number(value) : 0,
      meter: Number(meter), unit: c.unit, interval: Number(every) || c.interval, insurance: insurance.trim(), cert: cert.trim() || '—',
      service: initial?.service ?? { label: `Service at ${(Number(meter) + (Number(every) || c.interval)).toLocaleString()} ${c.unit}` },
    } as Vehicle
    onSaved(v, initial ? `${v.id} updated. Past records keep the values they were posted with.` : `${v.id} registered in ${branch} and available to assign.${own === 'Owned' ? ' Finance capitalizes it under Fixed assets.' : ` Hired in from ${v.owner}: margin is tracked, not ROI.`}`)
  }
  return (
    <Modal open onClose={onClose} title={initial ? `Edit ${initial.id}` : 'Register a vehicle'} sub="Starts the machine’s digital passport: ownership, documents, meter and service plan" width={720}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{initial ? 'Save changes' : 'Register vehicle'}</Button></>}>
      <div className="space-y-4">
        <Segmented size="sm" value={own} onChange={setOwn} options={[{ value: 'Owned', label: 'AAFA owned' }, { value: 'Hired-in', label: 'Hired in from supplier' }]} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Class" required><Select value={cls} disabled={!!initial} onChange={e => { setCls(e.target.value); setEvery(String(CLASSES[e.target.value].interval)) }} className={inputCls}>{Object.keys(CLASSES).map(c => <option key={c}>{c}</option>)}</Select></Field>
          <div className="sm:col-span-2"><Field label="Make and model" required error={E('name')}><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Excavator CAT 323" className={inputCls} /></Field></div>
          <Field label="Serial / VIN" required error={E('serial')}><input value={serial} onChange={e => setSerial(e.target.value)} className={inputCls} /></Field>
          <Field label="Registration plate"><input value={plate} onChange={e => setPlate(e.target.value)} placeholder="If road registered" className={inputCls} /></Field>
          <Field label="Model year" required error={E('year')}><input value={year} onChange={e => setYear(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
          <Field label="Branch" required><Select value={branch} onChange={e => setBranch(e.target.value)} className={inputCls}>{BRANCH.map(b => <option key={b}>{b}</option>)}</Select></Field>
          {own === 'Owned'
            ? <Field label="Purchase value (OMR)" required error={E('value')}><input value={value} onChange={e => setValue(e.target.value)} inputMode="decimal" className={inputCls} /></Field>
            : <Field label="Owner / supplier" required error={E('owner')}><input value={owner} onChange={e => setOwner(e.target.value)} list="supplier-names" className={inputCls} /><datalist id="supplier-names">{supplierStore.get().map(s => <option key={s.id} value={s.name} />)}</datalist></Field>}
          <Field label={`Meter now (${CLASSES[cls].unit})`} required error={E('meter')}><input value={meter} onChange={e => setMeter(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
          <Field label={`Service every (${CLASSES[cls].unit})`}><input value={every} onChange={e => setEvery(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
          <Field label="Insurance expiry" required error={E('insurance')}><input value={insurance} onChange={e => setInsurance(e.target.value)} placeholder="e.g. 31 Dec 2027" className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label={crane ? 'Load-test certificate expiry' : 'Inspection certificate expiry'} required={crane} error={E('cert')}><input value={cert} onChange={e => setCert(e.target.value)} placeholder={crane ? 'e.g. 30 Jun 2027' : 'If needed'} className={inputCls} /></Field></div>
        </div>
        <Field label="Photos and registration papers" required error={E('photos')}>
          <Attach on={photos} onClick={() => setPhotos(true)} label="Add photos and papers" done={`8 photos · registration card · ${own === 'Owned' ? 'purchase invoice' : 'hire agreement'}`} />
        </Field>
      </div>
    </Modal>
  )
}

/* ---------- Customers ---------- */

export type CustomerRec = Customer & { vat?: string; email?: string; reps?: { name: string; email: string; phone?: string }[]; terms?: string; limitAsked?: number }
const REPS: Record<string, CustomerRec['reps']> = {
  'C-1021': [{ name: 'Rashid Al Saadi', email: 'rashid.saadi@albatinah.om', phone: '+968 9234 1181' }, { name: 'Hilal Al Jabri', email: 'hilal.jabri@albatinah.om' }],
  'C-1007': [{ name: 'Sami Al Wahaibi', email: 'sami@duqmmarine.om' }],
}
const slug = (n: string) => n.toLowerCase().split(' ').slice(0, 2).join('').replace(/[^a-z]/g, '')
export const customerStore = createStore<CustomerRec[]>(CUSTOMERS.map(c => ({ ...c, vat: `OM110${c.cr.replace(/\D/g, '')}`, email: `accounts@${slug(c.name)}.om`, terms: '30 days', reps: REPS[c.id] ?? [], wilayat: c.city, gov: govOf(c.city), sites: [] })), 'customers-v2')
export const useCustomers = () => useStore(customerStore)

export function CustomerFormModal({ initial, exec = 'Ahmed Al Balushi', onClose, onSaved }: { initial?: CustomerRec; exec?: string; onClose: () => void; onSaved: (c: CustomerRec, msg: string, limitAsked: number) => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [cr, setCr] = useState(initial?.cr.replace('CR ', '') ?? '')
  const [vat, setVat] = useState(initial?.vat ?? '')
  const [gov, setGov] = useState(initial?.gov ?? govOf(initial?.city ?? 'Sohar') ?? '')
  const [wil, setWil] = useState(initial?.wilayat ?? initial?.city ?? 'Sohar')
  const city = wil
  const [sites, setSites] = useState<Site[]>(initial?.sites ?? [])
  const [ns, setNs] = useState<Site>({ name: '', gov: '', wilayat: '' })
  const addSite = () => { if (!ns.name.trim() || !ns.wilayat) return; setSites([...sites, { ...ns, name: ns.name.trim() }]); setNs({ name: '', gov: ns.gov, wilayat: '' }) }
  const [contact, setContact] = useState(initial?.contact ?? '')
  const [phone, setPhone] = useState(initial?.phone ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [terms, setTerms] = useState(initial?.terms ?? 'Advance payment')
  const [limit, setLimit] = useState(initial ? String(initial.limit) : '0')
  const [trade, setTrade] = useState(!!initial?.trade)
  const [rep, setRep] = useState({ name: initial?.reps?.[0]?.name ?? '', email: initial?.reps?.[0]?.email ?? '' })
  const [tried, setTried] = useState(false)
  const list = customerStore.get()
  const crDup = list.find(c => c.cr.replace(/\D/g, '') === cr.replace(/\D/g, '') && c.id !== initial?.id)
  const similar = !initial && name.trim().length > 4 ? list.find(c => c.name.toLowerCase().startsWith(name.trim().toLowerCase().slice(0, 8))) : undefined
  const asked = Number(limit) || 0
  const up = asked > (initial?.limit ?? 0)
  const errs = {
    name: !name.trim() && 'Enter the name on the commercial registration.',
    cr: !/^\d{7,8}$/.test(cr.trim()) ? 'A CR number has 7 or 8 digits.' : crDup ? `${crDup.name} (${crDup.id}) already has this CR number.` : false,
    vat: !!vat.trim() && !/^OM\d{10}$/i.test(vat.trim()) && 'Omani VATIN: OM and 10 digits. Leave empty if not registered.',
    contact: !contact.trim() && 'Enter who we call.',
    phone: !/^\+?[\d ]{8,}$/.test(phone.trim()) && 'Enter a phone number.',
    email: !/^\S+@\S+\.\S+$/.test(email.trim()) && 'Invoices and statements go to this address.',
    rep: !!rep.name.trim() !== !!rep.email.trim() && 'Give both name and email.',
  }
  const E = (k: keyof typeof errs) => (tried ? errs[k] || undefined : undefined)
  const save = () => {
    setTried(true)
    if (Object.values(errs).some(Boolean)) return
    const c = {
      ...(initial ?? { id: nextNo('C', 1071), active: 0, credit: 'ok' as const, used: 0, overdue: 0, since: '2027', exec }),
      name: name.trim(), cr: `CR ${cr.trim()}`, vat: vat.trim().toUpperCase(), city: city || 'Sohar', gov, wilayat: wil, sites, contact: contact.trim(), phone: phone.trim(), email: email.trim(), terms,
      limit: up ? initial?.limit ?? 0 : asked, limitAsked: up ? asked : undefined, trade: trade || undefined,
      reps: rep.name.trim() ? [{ name: rep.name.trim(), email: rep.email.trim() }, ...(initial?.reps?.slice(1) ?? [])] : initial?.reps ?? [],
    } as CustomerRec
    onSaved(c, `${c.name} ${initial ? 'updated' : `created as ${c.id}`}.${up ? ` Credit limit OMR ${asked.toLocaleString()} sent to Finance — until approved, ${initial ? 'the old limit applies' : 'rentals need advance payment'}.` : ''}`, up ? asked : 0)
  }
  return (
    <Modal open onClose={onClose} title={initial ? `Edit ${initial.name}` : 'New customer'} sub="Credit limits are approved by Finance" width={700}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{initial ? 'Save changes' : 'Create customer'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Company name" required error={E('name')}><input value={name} onChange={e => setName(e.target.value)} placeholder="As on the commercial registration" className={inputCls} /></Field>
            {similar && <p className="mt-1 flex items-center gap-1.5 text-[12px] text-workshop-ink"><TriangleAlert className="h-3.5 w-3.5" />Similar name exists: {similar.name} ({similar.id}). Check before creating.</p>}
          </div>
          <Field label="CR number" required error={E('cr')}><input value={cr} onChange={e => setCr(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
          <Field label="VAT number" error={E('vat')}><input value={vat} onChange={e => setVat(e.target.value)} placeholder="OM…" className={inputCls} /></Field>
          <Field label="Contact person" required error={E('contact')}><input value={contact} onChange={e => setContact(e.target.value)} className={inputCls} /></Field>
          <Field label="Phone" required error={E('phone')}><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+968 …" className={inputCls} /></Field>
          <Field label="Billing email" required error={E('email')}><input value={email} onChange={e => setEmail(e.target.value)} className={inputCls} /></Field>
          <PlaceFields gov={gov} wilayat={wil} onChange={(g, w) => { setGov(g); setWil(w) }} />
          <Field label="Payment terms"><Select value={terms} onChange={e => setTerms(e.target.value)} className={inputCls}>{['Advance payment', 'On delivery', '15 days', '30 days', '60 days'].map(t => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Credit limit (OMR)" hint={up ? 'A higher limit goes to the Finance Manager' : undefined}><input value={limit} onChange={e => setLimit(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
        </div>
        <div className="rounded-[14px] border border-line p-4">
          <p className="text-[13px] font-semibold">Who collects machines for them</p>
          <p className="mb-3 text-[12px] text-muted">Name and email are enough; the contract is with the company.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" error={E('rep')}><input value={rep.name} onChange={e => setRep({ ...rep, name: e.target.value })} className={inputCls} /></Field>
            <Field label="Email"><input value={rep.email} onChange={e => setRep({ ...rep, email: e.target.value })} className={inputCls} /></Field>
          </div>
        </div>
        <div className="rounded-[14px] border border-line p-4">
          <p className="flex items-center gap-1.5 text-[13px] font-semibold"><MapPin className="h-4 w-4 text-primary" />Work sites</p>
          <p className="mb-3 text-[12px] text-muted">Where machines go. When you book, you pick one of these from a list instead of typing.</p>
          {sites.length > 0 && <div className="mb-3 flex flex-wrap gap-2">{sites.map((s, i) => <span key={s.name} className="inline-flex items-center gap-1.5 rounded-full bg-primary-tint px-3 py-1.5 text-[12px] font-medium text-primary-strong">{s.name} · {s.wilayat}<button type="button" aria-label={`Remove ${s.name}`} onClick={() => setSites(sites.filter((_, k) => k !== i))}><XIcon className="h-3.5 w-3.5" /></button></span>)}</div>}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Site name"><input value={ns.name} onChange={e => setNs({ ...ns, name: e.target.value })} placeholder="e.g. Sohar Port Expansion" className={inputCls} /></Field></div>
            <PlaceFields gov={ns.gov} wilayat={ns.wilayat} onChange={(g, w) => setNs({ ...ns, gov: g, wilayat: w })} />
          </div>
          <Button size="sm" className="mt-3" icon={<Plus className="h-4 w-4" />} onClick={addSite}>Add site</Button>
        </div>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={trade} onChange={e => setTrade(e.target.checked)} className="h-4 w-4" />Rental firm that re-hires our machines (trade rate card)</label>
      </div>
    </Modal>
  )
}

/* ---------- Suppliers ---------- */

export type Supplier = {
  id: string; name: string; kind: 'Parts' | 'Equipment hire' | 'Outside repair' | 'Manpower' | 'Services'; cr: string; city: string; contact: string; phone: string; email: string
  terms: string; currency: string; onTime: number; quality: number; orders: number; spend: number; payable: number; warranty: string; status: 'preferred' | 'approved' | 'new' | 'blocked'; note: string
}
const S = (id: string, name: string, kind: Supplier['kind'], city: string, onTime: number, quality: number, orders: number, spend: number, payable: number, warranty: string, status: Supplier['status'], note: string): Supplier =>
  ({ id, name, kind, city, onTime, quality, orders, spend, payable, warranty, status, note, cr: `CR 1${id.slice(2)}204`, contact: 'Sales desk', phone: `+968 24${id.slice(2)} 100`, email: `sales@${slug(name)}.om`, terms: '30 days', currency: 'OMR' })
export const supplierStore = createStore<Supplier[]>([
  S('S-201', 'Gulf Hydraulics LLC', 'Parts', 'Sohar', 92, 4.6, 28, 18420, 2150, '12 months', 'preferred', 'Rexroth and CAT seals · no returns in 12 months'),
  S('S-204', 'Al Mazroui Crane Parts', 'Parts', 'Muscat', 78, 4.1, 11, 9640, 1491, '6 months', 'approved', 'OEM crane bearings · 2 late deliveries'),
  S('S-207', 'Al Ghaith Hydraulics', 'Parts', 'Duqm', 85, 3.7, 6, 3120, 0, '3 months', 'approved', 'Local emergency stock in Duqm'),
  S('S-210', 'Gulf Plant Rentals', 'Equipment hire', 'Sohar', 92, 4.4, 12, 31200, 3600, '—', 'preferred', 'EX-031 on hire · 1 breakdown in 12 hires'),
  S('S-211', 'Al Maha Equipment', 'Equipment hire', 'Muscat', 78, 3.9, 9, 15800, 0, '—', 'approved', 'Own transport charged separately'),
  S('S-212', 'Sohar Heavy Hire', 'Equipment hire', 'Sohar', 0, 0, 0, 0, 0, '—', 'new', 'Insurance certificate missing — can’t be used yet'),
  S('S-220', 'Al Duqm Mech. Services', 'Outside repair', 'Duqm', 88, 4.2, 14, 4870, 320, '1 month on labour', 'approved', 'On-site repairs around Duqm SEZ'),
  S('S-230', 'Muscat Manpower Services', 'Manpower', 'Muscat', 95, 4.0, 7, 5040, 560, '—', 'approved', 'Certified relief operators'),
], 'suppliers')
export const useSuppliers = () => useStore(supplierStore)

export function SupplierFormModal({ initial, onClose, onSaved }: { initial?: Supplier; onClose: () => void; onSaved: (s: Supplier, msg: string) => void }) {
  const [f, setF] = useState({ name: initial?.name ?? '', kind: initial?.kind ?? 'Parts', cr: initial?.cr.replace('CR ', '') ?? '', city: initial?.city ?? 'Sohar', contact: initial?.contact ?? '', phone: initial?.phone ?? '', email: initial?.email ?? '', terms: initial?.terms ?? '30 days', warranty: initial?.warranty ?? '12 months' })
  const [docs, setDocs] = useState(!!initial && initial.status !== 'new')
  const [tried, setTried] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const dup = supplierStore.get().find(s => s.cr.replace(/\D/g, '') === f.cr.replace(/\D/g, '') && s.id !== initial?.id)
  const errs = {
    name: !f.name.trim() && 'Enter the supplier’s name.',
    cr: !/^\d{7,8}$/.test(f.cr.trim()) ? 'A CR number has 7 or 8 digits.' : dup ? `${dup.name} already has this CR number.` : false,
    contact: !f.contact.trim() && 'Enter a contact.',
    phone: !/^\+?[\d ]{8,}$/.test(f.phone.trim()) && 'Enter a phone number.',
    email: !/^\S+@\S+\.\S+$/.test(f.email.trim()) && 'Purchase orders go to this address.',
  }
  const E = (k: keyof typeof errs) => (tried ? errs[k] || undefined : undefined)
  const save = () => {
    setTried(true)
    if (Object.values(errs).some(Boolean)) return
    const s = { ...(initial ?? { id: nextNo('S', 240, 3), currency: 'OMR', onTime: 0, quality: 0, orders: 0, spend: 0, payable: 0, note: 'No history yet' }), ...f, cr: `CR ${f.cr.trim()}`, status: !docs ? 'new' : initial && initial.status !== 'new' ? initial.status : 'approved' } as Supplier
    onSaved(s, `${s.name} ${initial ? 'updated' : `added as ${s.id}`}.${docs ? '' : ' Papers are missing, so no purchase order can be sent yet.'} Bank details are added by Finance.`)
  }
  return (
    <Modal open onClose={onClose} title={initial ? `Edit ${initial.name}` : 'New supplier'} sub="Parts, equipment hire, outside repair and manpower" width={680}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{initial ? 'Save changes' : 'Add supplier'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Supplier name" required error={E('name')}><input value={f.name} onChange={set('name')} className={inputCls} /></Field>
          <Field label="Supplies"><Select value={f.kind} onChange={set('kind')} className={inputCls}>{['Parts', 'Equipment hire', 'Outside repair', 'Manpower', 'Services'].map(k => <option key={k}>{k}</option>)}</Select></Field>
          <Field label="CR number" required error={E('cr')}><input value={f.cr} onChange={set('cr')} inputMode="numeric" className={inputCls} /></Field>
          <Field label="City"><input value={f.city} onChange={set('city')} className={inputCls} /></Field>
          <Field label="Contact" required error={E('contact')}><input value={f.contact} onChange={set('contact')} className={inputCls} /></Field>
          <Field label="Phone" required error={E('phone')}><input value={f.phone} onChange={set('phone')} className={inputCls} /></Field>
          <Field label="Order email" required error={E('email')}><input value={f.email} onChange={set('email')} className={inputCls} /></Field>
          <Field label="Payment terms"><Select value={f.terms} onChange={set('terms')} className={inputCls}>{['Cash', '15 days', '30 days', '60 days'].map(t => <option key={t}>{t}</option>)}</Select></Field>
          {f.kind === 'Parts' && <Field label="Usual warranty"><input value={f.warranty} onChange={set('warranty')} className={inputCls} /></Field>}
        </div>
        <Attach on={docs} onClick={() => setDocs(true)} label={`Attach CR copy, VAT certificate${f.kind === 'Equipment hire' ? ' and insurance' : ''}`} done={`CR copy, VAT certificate${f.kind === 'Equipment hire' ? ', insurance' : ''} attached`} />
        <p className="flex gap-2 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Ratings come from real deliveries and rejected goods; nobody types them in.</p>
      </div>
    </Modal>
  )
}
