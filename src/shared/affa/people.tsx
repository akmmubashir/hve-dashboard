// Users: every person who signs in — office roles, operators and mechanics. Add, edit, deactivate (never delete).
import React, { useState } from 'react'
import { Info, Lock, TriangleAlert } from 'lucide-react'
import { Button, Field, inputCls, Modal, Pill, Segmented } from './ui'
import { type Role } from './context'
import { createStore, useStore, nextNo } from './store'
import { useSettings } from './settings'
import { roleLimit } from './rules'
import { Select } from '../../components/ui/select'

export type PersonRole = Role
export type Person = {
  id: string; key: string; name: string; role: PersonRole; title: string
  company: string; branch: string; email: string; phone: string
  status: 'active' | 'invited' | 'draft' | 'disabled'
  last: string; open: number; limit: string
  /** Operators: licence and the machines they are certified on. */
  licence?: string; licenceExpiry?: string; certs?: string[]; employment?: 'staff' | 'agency'
  /** Mechanics: trade skills and grade. */
  trades?: string[]; grade?: string
  disabledReason?: string
}

export const ROLE_NAMES: Record<PersonRole, string> = {
  gm: 'GM / Director', rm: 'Rental Manager', re: 'Rental Executive', wm: 'Workshop Manager', ps: 'Purchase / Store',
  fm: 'Finance Manager', admin: 'Administrator', op: 'Operator', mech: 'Mechanic', aud: 'Auditor (read-only)',
}
/** Approval limits come from the role (Admin → Approval rules), never typed per user here. */
export { roleLimit }
export const FIELD_ROLES: PersonRole[] = ['op', 'mech']
export const CERTS = ['Excavator', 'Backhoe', 'Mobile crane', 'Road roller', 'Forklift', 'Tar machine']
export const TRADES = ['Hydraulics', 'Engines', 'Electrical', 'Cranes', 'Undercarriage', 'Welding', 'Tyres']
const BRANCHES: Record<string, string[]> = {
  'AFFA Heavy Equipment LLC': ['Sohar', 'Muscat', 'Duqm'],
  'AFFA Logistics & Cranes LLC': ['Salalah'],
}

const P = (p: Omit<Person, 'limit' | 'title'> & { title?: string }): Person => ({ title: ROLE_NAMES[p.role], limit: roleLimit(p.role), ...p })
const HE = 'AFFA Heavy Equipment LLC'
const INITIAL: Person[] = [
  P({ id: 'U-001', key: 'nasser', name: 'Nasser Al Said', role: 'gm', company: 'All companies', branch: '—', email: 'nasser@affa.om', phone: '+968 9900 1001', status: 'active', last: 'Today 08:31', open: 7 }),
  P({ id: 'U-002', key: '', name: 'Said Al Busaidi', role: 'gm', title: 'Director', company: 'All companies', branch: '—', email: 'said@affa.om', phone: '+968 9900 1002', status: 'active', last: 'Yesterday 17:02', open: 1 }),
  P({ id: 'U-003', key: 'fatma', name: 'Fatma Al Lawati', role: 'fm', company: HE, branch: 'Sohar', email: 'fatma@affa.om', phone: '+968 9900 1003', status: 'active', last: 'Today 09:14', open: 0 }),
  P({ id: 'U-004', key: 'salim', name: 'Salim Al Harthy', role: 'rm', company: HE, branch: 'Sohar', email: 'salim@affa.om', phone: '+968 9900 1004', status: 'active', last: 'Today 07:55', open: 0 }),
  P({ id: 'U-005', key: 'ahmed', name: 'Ahmed Al Balushi', role: 're', company: HE, branch: 'Sohar', email: 'ahmed@affa.om', phone: '+968 9900 1005', status: 'active', last: 'Today 08:10', open: 0 }),
  P({ id: 'U-006', key: 'rajesh', name: 'Rajesh Kumar', role: 'wm', company: HE, branch: 'Sohar', email: 'rajesh@affa.om', phone: '+968 9900 1006', status: 'active', last: 'Today 06:48', open: 0 }),
  P({ id: 'U-007', key: 'maryam', name: 'Maryam Al Zadjali', role: 'ps', company: HE, branch: 'Sohar', email: 'maryam@affa.om', phone: '+968 9900 1007', status: 'active', last: 'Today 08:02', open: 0 }),
  P({ id: 'U-008', key: 'huda', name: 'Huda Al Kindi', role: 'admin', company: 'All companies', branch: '—', email: 'huda@affa.om', phone: '+968 9900 1008', status: 'active', last: 'Today 08:40', open: 0 }),
  P({ id: 'U-009', key: '', name: 'Saif Al Mamari', role: 'rm', company: HE, branch: 'Muscat', email: 'saif@affa.om', phone: '+968 9900 1009', status: 'active', last: '18 Jan 2027', open: 0 }),
  P({ id: 'U-010', key: '', name: 'Hamed Al Rawahi', role: 're', company: HE, branch: 'Duqm', email: 'hamed@affa.om', phone: '+968 9900 1010', status: 'disabled', last: '02 Dec 2026', open: 0, disabledReason: 'Resigned · work handed to Ahmed Al Balushi' }),
  P({ id: 'U-011', key: 'sunil', name: 'Sunil Thomas', role: 'op', company: HE, branch: 'Sohar', email: '', phone: '+968 9233 4410', status: 'active', last: 'Today 06:05', open: 0, licence: 'ROP-HE-55821', licenceExpiry: '14 Aug 2027', certs: ['Excavator', 'Backhoe', 'Road roller'], employment: 'staff' }),
  P({ id: 'U-012', key: 'mohammed', name: 'Mohammed Al Rashdi', role: 'op', company: HE, branch: 'Duqm', email: '', phone: '+968 9233 4411', status: 'active', last: 'Today 06:20', open: 1, licence: 'ROP-HE-41007', licenceExpiry: '02 Mar 2027', certs: ['Excavator'], employment: 'staff' }),
  P({ id: 'U-016', key: 'jmathew', name: 'Joseph Mathew', role: 'op', company: HE, branch: 'Sohar', email: '', phone: '+968 9233 4412', status: 'active', last: 'Today 06:40', open: 0, licence: 'ROP-HE-42377', licenceExpiry: '21 Oct 2027', certs: ['Forklift', 'Backhoe'], employment: 'staff' }),
  P({ id: 'U-017', key: 'ravi', name: 'Ravi Shankar', role: 'op', company: HE, branch: 'Sohar', email: '', phone: '+968 9233 4413', status: 'active', last: 'Today 06:50', open: 0, licence: 'ROP-HE-40011', licenceExpiry: '19 Jun 2027', certs: ['Road roller'], employment: 'staff' }),
  P({ id: 'U-013', key: 'anil', name: 'Anil', role: 'mech', title: 'Senior mechanic', company: HE, branch: 'Sohar', email: '', phone: '+968 9233 5520', status: 'active', last: 'Today 06:30', open: 2, trades: ['Hydraulics', 'Engines'], grade: 'Senior' }),
  P({ id: 'U-014', key: 'faisal', name: 'Faisal', role: 'mech', title: 'Senior mechanic', company: HE, branch: 'Sohar', email: '', phone: '+968 9233 5521', status: 'active', last: 'Today 06:41', open: 2, trades: ['Cranes', 'Electrical'], grade: 'Senior' }),
  P({ id: 'U-015', key: 'joseph', name: 'Joseph', role: 'mech', company: HE, branch: 'Sohar', email: '', phone: '+968 9233 5522', status: 'active', last: 'Yesterday 18:10', open: 2, trades: ['Undercarriage', 'Engines'], grade: 'Mechanic' }),
  P({ id: 'U-090', key: 'khamis', name: 'Khamis Al Farsi', role: 'aud', title: 'External auditor', company: HE, branch: '—', email: 'khamis@auditfirm.om', phone: '+968 9900 1090', status: 'active', last: '15 Jan 2027', open: 0 }),
]

export const peopleStore = createStore<Person[]>(INITIAL, 'people')
export const usePeople = () => useStore(peopleStore)
const nextId = () => nextNo('U', 16, 3)

/** Can the signed-in role add or edit this kind of user? Decided by Policy settings → Users & access. */
export function canManage(by: Role | null, target: PersonRole, creators: 'admin' | 'managers') {
  if (by === 'admin') return true
  if (creators === 'admin') return false
  return (by === 'rm' && (target === 'op' || target === 're')) || (by === 're' && target === 'op') || (by === 'wm' && target === 'mech')
}

/** Add or edit a user. `fixedRole` is used from Operators and Mechanics pages. */
export function UserFormModal({ initial, fixedRole, onClose, onSaved }: { initial?: Person; fixedRole?: PersonRole; onClose: () => void; onSaved: (p: Person, msg: string) => void }) {
  const st = useSettings()
  const [role, setRole] = useState<PersonRole>(initial?.role ?? fixedRole ?? 're')
  const [name, setName] = useState(initial?.name ?? '')
  const [phone, setPhone] = useState(initial?.phone ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [company, setCompany] = useState(initial && initial.company !== 'All companies' ? initial.company : HE)
  const [branch, setBranch] = useState(initial?.branch && initial.branch !== '—' ? initial.branch : 'Sohar')
  const [licence, setLicence] = useState(initial?.licence ?? '')
  const [expiry, setExpiry] = useState(initial?.licenceExpiry ?? '')
  const [certs, setCerts] = useState<string[]>(initial?.certs ?? [])
  const [employment, setEmployment] = useState<'staff' | 'agency'>(initial?.employment ?? 'staff')
  const [trades, setTrades] = useState<string[]>(initial?.trades ?? [])
  const [grade, setGrade] = useState(initial?.grade ?? 'Mechanic')
  const [tried, setTried] = useState(false)
  const field = FIELD_ROLES.includes(role)
  const mechOff = role === 'mech' && !st.ownWorkshop
  const roleChanged = !!initial && initial.role !== role && initial.open > 0
  const errs = {
    name: !name.trim() && 'Enter the full name.',
    phone: field && !/^\+?[\d ]{8,}$/.test(phone.trim()) && 'Field staff sign in with their phone number.',
    email: !field && !/^\S+@\S+\.\S+$/.test(email.trim()) && 'Office roles sign in with a work email.',
    licence: role === 'op' && !licence.trim() && 'Licence number is required for operators.',
    expiry: role === 'op' && !expiry.trim() && 'Expiry date drives the licence alert.',
    certs: role === 'op' && certs.length === 0 && 'Pick at least one machine — replacements are matched on this.',
    trades: role === 'mech' && trades.length === 0 && 'Pick at least one trade — jobs are assigned on this.',
  }
  const bad = Object.values(errs).some(Boolean) || mechOff
  const toggle = (arr: string[], set: (x: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])

  const save = () => {
    setTried(true)
    if (bad) return
    const base: Person = {
      ...(initial ?? { id: nextId(), key: '', last: 'Never', open: 0, status: st.secondAdmin ? 'draft' : 'invited' }),
      name: name.trim(), role, title: role === 'mech' ? (grade === 'Senior' ? 'Senior mechanic' : grade) : ROLE_NAMES[role], limit: roleLimit(role),
      company, branch, phone: phone.trim(), email: email.trim(),
      licence: role === 'op' ? licence.trim() : undefined, licenceExpiry: role === 'op' ? expiry.trim() : undefined, certs: role === 'op' ? certs : undefined, employment: role === 'op' ? employment : undefined,
      trades: role === 'mech' ? trades : undefined, grade: role === 'mech' ? grade : undefined,
    } as Person
    const how = field ? (st.fieldSignIn === 'pin' ? `an SMS to ${base.phone} to set a 4-digit PIN in the AFFA Field App` : `an email invite to ${base.email || 'their email'}`) : `an invite to ${base.email}`
    onSaved(base, initial
      ? `${base.name} updated.${roleChanged ? ' Open work stays with them until reassigned.' : ''}`
      : st.secondAdmin ? `${base.name} saved as a draft — a second administrator must confirm before ${how} is sent.` : `${base.name} added as ${base.title}. We sent ${how}.`)
  }

  return (
    <Modal open onClose={onClose} title={initial ? `Edit ${initial.name}` : fixedRole ? `Add ${ROLE_NAMES[fixedRole].toLowerCase()}` : 'Add user'} sub="Approval limits come from the role · users are deactivated, never deleted" width={680}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{initial ? 'Save changes' : 'Add and send invite'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required error={tried ? errs.name || undefined : undefined}><input value={name} onChange={e => setName(e.target.value)} className={inputCls} placeholder="e.g. Khalid Al Hosni" /></Field>
          <Field label="Role" required>
            <Select value={role} disabled={!!fixedRole} onChange={e => setRole(e.target.value as PersonRole)} className={inputCls}>
              {(Object.keys(ROLE_NAMES) as PersonRole[]).map(r => <option key={r} value={r}>{ROLE_NAMES[r]}{r === 'mech' && !st.ownWorkshop ? ' (off in settings)' : ''}</option>)}
            </Select>
          </Field>
        </div>
        {mechOff && <p className="flex gap-2 rounded-[12px] bg-workshop-tint px-3 py-2.5 text-[12px] text-workshop-ink"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />The Mechanic role is off: Policy settings → Workshop is set to <b>&nbsp;Outside repair only</b>. Turn on “Own workshop” to add mechanics.</p>}
        {roleChanged && <p className="flex gap-2 rounded-[12px] bg-workshop-tint px-3 py-2.5 text-[12px] text-workshop-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{initial!.name} has {initial!.open} open item(s) as {ROLE_NAMES[initial!.role]}. Reassign them before the change takes effect.</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company" required><Select value={company} onChange={e => { setCompany(e.target.value); setBranch(BRANCHES[e.target.value][0]) }} className={inputCls}>{Object.keys(BRANCHES).map(c => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Branch" required><Select value={branch} onChange={e => setBranch(e.target.value)} className={inputCls}>{BRANCHES[company].map(b => <option key={b}>{b}</option>)}</Select></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mobile number" required={field} error={tried ? errs.phone || undefined : undefined}><input value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} placeholder="+968 9xxx xxxx" /></Field>
          <Field label="Work email" required={!field} hint={field ? 'Optional for field staff' : undefined} error={tried ? errs.email || undefined : undefined}><input value={email} onChange={e => setEmail(e.target.value)} className={inputCls} placeholder="name@affa.om" /></Field>
        </div>

        {role === 'op' && (
          <div className="space-y-4 rounded-[14px] border border-line p-4">
            <p className="text-[13px] font-semibold">Operator details</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Driving / equipment licence no." required error={tried ? errs.licence || undefined : undefined}><input value={licence} onChange={e => setLicence(e.target.value)} className={inputCls} placeholder="ROP-HE-…" /></Field>
              <Field label="Licence expiry" required error={tried ? errs.expiry || undefined : undefined}><input value={expiry} onChange={e => setExpiry(e.target.value)} className={inputCls} placeholder="e.g. 30 Jun 2028" /></Field>
            </div>
            <Field label="Certified machines" required error={tried ? errs.certs || undefined : undefined}>
              <div className="flex flex-wrap gap-2">{CERTS.map(c => <Chip key={c} on={certs.includes(c)} onClick={() => toggle(certs, setCerts, c)}>{c}</Chip>)}</div>
            </Field>
            <div><p className="mb-1.5 text-[12px] font-medium text-muted">Employment</p><Segmented size="sm" value={employment} onChange={setEmployment} options={[{ value: 'staff', label: 'AFFA staff' }, { value: 'agency', label: 'Agency / hired operator' }]} /></div>
          </div>
        )}
        {role === 'mech' && !mechOff && (
          <div className="space-y-4 rounded-[14px] border border-line p-4">
            <p className="text-[13px] font-semibold">Mechanic details</p>
            <Field label="Trades" required error={tried ? errs.trades || undefined : undefined}>
              <div className="flex flex-wrap gap-2">{TRADES.map(c => <Chip key={c} on={trades.includes(c)} onClick={() => toggle(trades, setTrades, c)}>{c}</Chip>)}</div>
            </Field>
            <div><p className="mb-1.5 text-[12px] font-medium text-muted">Grade</p><Segmented size="sm" value={grade} onChange={setGrade} options={['Apprentice', 'Mechanic', 'Senior'].map(g => ({ value: g, label: g }))} /></div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 rounded-[12px] bg-page p-3 text-[13px]">
          <div><p className="text-[12px] text-muted">Signs in with</p><p className="font-medium">{field ? (st.fieldSignIn === 'pin' ? 'Field App · phone + PIN' : 'Field App · email') : 'Web · email + password'}</p></div>
          <div><p className="text-[12px] text-muted">Approval limit (from role)</p><p className="font-medium">{roleLimit(role)}</p></div>
        </div>
        <p className="flex gap-2 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{field ? 'Field staff only see their own jobs, timesheets and issues. Costs and rates are hidden for their role.' : 'Screens and menus follow the role; nobody can approve their own request.'}</p>
      </div>
    </Modal>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`rounded-full border px-3 py-1 text-[13px] ${on ? 'border-primary bg-primary-tint font-medium text-primary' : 'border-border text-muted hover:bg-page'}`}>{children}</button>
}

/** Deactivate: access stops at once, history stays, open work must go to someone. */
export function DeactivateModal({ person, onClose, onDone }: { person: Person; onClose: () => void; onDone: (msg: string) => void }) {
  const people = usePeople()
  const [reason, setReason] = useState('Resigned')
  const peers = people.filter(p => p.role === person.role && p.id !== person.id && p.status === 'active')
  const [to, setTo] = useState(peers[0]?.id ?? '')
  const save = () => {
    const who = peers.find(p => p.id === to)
    peopleStore.set(ps => ps.map(p => (p.id === person.id ? { ...p, status: 'disabled', disabledReason: `${reason}${person.open && who ? ` · work handed to ${who.name}` : ''}` } : p.id === to && person.open ? { ...p, open: p.open + person.open } : p)))
    onDone(`${person.name} deactivated (${reason.toLowerCase()}). Sign-in stopped; their records and history stay.${person.open && who ? ` ${person.open} open item(s) moved to ${who.name}.` : ''}`)
  }
  return (
    <Modal open onClose={onClose} title={`Deactivate ${person.name}`} sub="Users are never deleted — audit history needs to know who did what" width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" disabled={!!person.open && !to} onClick={save}>Deactivate</Button></>}>
      <div className="space-y-4">
        <Field label="Reason" required><Select value={reason} onChange={e => setReason(e.target.value)} className={inputCls}>{['Resigned', 'Contract ended', 'Long leave', 'Moved to another company', 'Security'].map(r => <option key={r}>{r}</option>)}</Select></Field>
        {person.open > 0 ? (
          <Field label={`Hand over ${person.open} open item(s) to`} required>
            <Select value={to} onChange={e => setTo(e.target.value)} className={inputCls}>{peers.map(p => <option key={p.id} value={p.id}>{p.name} · {p.branch}</option>)}</Select>
          </Field>
        ) : <p className="text-[13px] text-muted">No open jobs, approvals or machines — nothing to hand over.</p>}
        <Pill tone="slate">Can be reactivated later by an administrator</Pill>
      </div>
    </Modal>
  )
}
