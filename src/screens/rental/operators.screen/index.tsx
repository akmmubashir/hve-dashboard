import React, { useState } from 'react'
import { useConfirm } from '../../../shared/affa/confirm'
import { can, usePerms } from '../../../shared/affa/permissions'
import { logAudit } from '../../../shared/affa/auditLog'
import { Pencil, Trash2 } from 'lucide-react'
import { Plus, Phone, TriangleAlert, Check, UserCog, Ban, HardHat, SplitSquareHorizontal, Info } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Modal, Field, inputCls, Segmented, Toggle, type Tone } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { raise, useApprovals, APPROVER_NAME } from '../../../shared/affa/approvals'
import { createStore, useStore } from '../../../shared/affa/store'
import { askContact } from '../../../shared/affa/actions'
import { useScopeRel, branchOf } from '../../../shared/affa/scopeData'
import { OPERATORS, OP_COLOR, type Operator } from '../../../shared/affa/rentalData'
import { usePeople, peopleStore, canManage, UserFormModal, ROLE_NAMES, type Person } from '../../../shared/affa/people'
import { nextNo } from '../../../shared/affa/store'
import { useSettings, APPROVER } from '../../../shared/affa/settings'
import { Select } from '../../../components/ui/select'

type Change = { c: Record<string, Partial<Operator>>; req?: string }
/** Operator changes, oldest first. One that needs approval applies only once it is approved. */
const changeStore = createStore<Change[]>([], 'opChanges')

type Props = Partial<typeof args>
type F = 'all' | 'onsite' | 'available' | 'missing' | 'licence'

export default function R11Operators(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [sel, setSel] = useState<Operator | null>(null)
  const [swap, setSwap] = useState<Operator | null>(null)
  // Operator changes made on this screen: who is off, who covers which machine.
  const reqs = useApprovals()
  const log = useStore(changeStore)
  const changes: Record<string, Partial<Operator>> = Object.assign({}, ...log.filter(x => !x.req || reqs.find(r => r.id === x.req)?.status === 'approved').map(x => x.c))
  const waiting = log.filter(x => x.req && reqs.find(r => r.id === x.req)?.status === 'waiting')
  const people = usePeople()
  const st = useSettings()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const { ask, node: confirmNode } = useConfirm()
  const perms = usePerms()
  const me = ctx.role ?? 'rm'
  const manage = canManage(ctx.role, 'op', st.userCreators)
  const mayAdd = manage && can(me, 'rental', 'create', perms)
  const mayEdit = manage && can(me, 'rental', 'edit', perms)
  const mayDelete = manage && can(me, 'rental', 'delete', perms)
  const personOf = (o: Operator) => people.find(p => p.role === 'op' && (p.key === o.who || p.id === o.who || p.name === o.name))
  const putPerson = (p: Person) => peopleStore.set(ps => (ps.some(x => x.id === p.id) ? ps.map(x => (x.id === p.id ? p : x)) : [p, ...ps]))
  // An operator from the starting list has no user record until the first edit or removal; make one then.
  const recordOf = (o: Operator): Person => personOf(o) ?? { id: nextNo('U', 16, 3), key: o.who, name: o.name, role: 'op', title: 'Operator', company: 'AFFA Heavy Equipment LLC', branch: 'Sohar', email: '', phone: o.phone, status: 'active', last: '—', open: 0, limit: '—', licence: o.licence, licenceExpiry: o.licenceExpiry, certs: o.skills }
  // Operators added in Users & roles (or here) join the board as free to assign.
  const added: Operator[] = people.filter(p => p.role === 'op' && p.status !== 'disabled' && !OPERATORS.some(o => o.name === p.name || o.who === p.key) && !['sunil', 'mohammed'].includes(p.key))
    .map(p => ({ who: p.id, name: p.name, licence: p.licence ?? '', licenceExpiry: p.licenceExpiry ?? '', skills: p.certs ?? [], status: 'available', site: '—', machine: '—', hoursMonth: 0, missing: 0, phone: p.phone }))
  const overlay = (o: Operator): Operator => { const p = personOf(o); return p && OPERATORS.some(x => x.who === o.who) ? { ...o, name: p.name, phone: p.phone, licence: p.licence ?? o.licence, licenceExpiry: p.licenceExpiry ?? o.licenceExpiry, skills: p.certs ?? o.skills } : o }
  const ops = [...OPERATORS, ...added].filter(o => personOf(o)?.status !== 'disabled').map(o => ({ ...overlay(o), ...changes[o.who] }))
  const test: Record<F, (o: Operator) => boolean> = { all: () => true, onsite: o => o.status === 'onsite', available: o => o.status === 'available', missing: o => o.missing > 0, licence: o => !!o.expiring }
  const { inBranch } = useScopeRel()
  const inScoped = ops.filter(o => inBranch(branchOf(o.site)))
  const shown = inScoped.filter(test[filter])

  return (
    <Shell role={ctx.role === 're' ? 're' : 'rm'} active="operators" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Operators" sub="Who is on which machine today, who is free, and whose paperwork needs attention"
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} disabled={!mayAdd} onClick={() => setAdding(true)}>{mayAdd ? 'Add operator' : 'Add operator (not allowed)'}</Button>} />
      <StateGate state={state} emptyTitle="No operators in Sohar" emptyText="Operators are added in Users & roles by an administrator.">
        <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'all', label: 'All', count: ops.length },
              { value: 'onsite', label: 'On site', count: ops.filter(test.onsite).length },
              { value: 'available', label: 'Free to assign', count: ops.filter(test.available).length },
              { value: 'missing', label: 'Missing timesheets', count: ops.filter(test.missing).length, tone: 'alert' },
              { value: 'licence', label: 'Licence expiring < 60 days', count: ops.filter(test.licence).length, tone: 'warn' },
            ]} />
          </div>
          {waiting.length > 0 && <p className="mx-4 mb-4 rounded-[12px] bg-workshop-tint px-4 py-2.5 text-[13px] text-workshop-ink sm:mx-6">{waiting.length} operator change{waiting.length === 1 ? '' : 's'} waiting for approval. The board changes once approved.</p>}
          {shown.length === 0 ? <NoMatch text="No operators in this view." onClear={() => setFilter('all')} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-[14px]">
                <THead cols={['Operator', 'Status', 'Site · machine', 'Skills', 'Hours this month', 'Timesheets', 'Licence']} end={['Hours this month']} />
                <tbody>
                  {shown.map(o => (
                    <tr key={o.who} onClick={() => setSel(o)} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6"><span className="flex items-center gap-3"><Avatar name={o.name} color={OP_COLOR[o.who]} size={32} /><span className="font-medium">{o.name}</span></span></td>
                      <td className="px-4"><Pill tone={ST[o.status].tone}>{ST[o.status].label}</Pill></td>
                      <td className="px-4"><p className="text-[13px]">{o.site}</p><p className="text-[12px] font-medium text-muted">{o.machine}</p></td>
                      <td className="px-4 text-[13px] text-muted">{o.skills.join(', ')}</td>
                      <td className="tabular px-4 text-end">{o.hoursMonth} h</td>
                      <td className="px-4">{o.missing ? <Pill tone="red">{o.missing} missing</Pill> : <Pill tone="green" icon={<Check className="h-3 w-3" />}>Up to date</Pill>}</td>
                      <td className={`tabular px-4 pe-6 text-[13px] ${o.expiring ? 'font-medium text-workshop-ink' : 'text-muted'}`}>{o.expiring && <TriangleAlert className="me-1 inline h-3.5 w-3.5" />}{o.licenceExpiry}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ''} sub={sel ? `${ST[sel.status].label} · ${sel.site}` : ''}
        footer={sel && <>
          <Button icon={<Phone className="h-4 w-4" />} onClick={() => askContact({ id: sel.name, name: sel.name, phone: sel.phone, about: `${sel.machine} · ${sel.site}` })}>Call</Button>
          {sel.missing > 0 && <Button onClick={() => ctx.navigate('R12', { focus: 'missing' })}>See missing timesheets</Button>}
          {mayEdit && <Button icon={<Pencil className="h-4 w-4" />} onClick={() => { setEditing(recordOf(sel)); setSel(null) }}>Edit</Button>}
          {mayDelete && <Button variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => {
            if (sel.status === 'onsite') { ctx.toast(`${sel.name} is on ${sel.machine}. Change the operator on that machine first.`, 'warn'); return }
            ask({ title: `Remove ${sel.name}?`, text: 'The operator is deactivated: they can no longer sign in or be assigned. Timesheets and history stay for the audit trail.', confirmLabel: 'Remove operator', tone: 'danger', onConfirm: () => { putPerson({ ...recordOf(sel), status: 'disabled', disabledReason: `Removed by ${ROLE_NAMES[me]}` }); logAudit({ who: asker(ctx.role).byKey, name: asker(ctx.role).by, kind: 'change', action: 'Removed operator', rec: sel.who, diff: sel.name }); setSel(null); ctx.toast(`${sel.name} removed from the operators.`) } })
          }}>Remove</Button>}
          {sel.status === 'available' && <Button variant="primary" onClick={() => ctx.navigate('R10')}>Assign on calendar</Button>}
          {sel.status === 'onsite' && <Button variant="primary" icon={<UserCog className="h-4 w-4" />} onClick={() => { setSwap(sel); setSel(null) }}>Change operator</Button>}
        </>}>
        {sel && <Facts rows={[['Licence', `${sel.licence} · expires ${sel.licenceExpiry}`], ['Machine', sel.machine], ['Skills', sel.skills.join(', ')], ['Hours this month', `${sel.hoursMonth} h`], ['Phone', sel.phone]]} />}
      </Drawer>
      {swap && <ChangeOperator from={swap} ops={ops} onClose={() => setSwap(null)} onDone={(c, title, direct) => {
        if (direct) { changeStore.set(x => [...x, { c }]); ctx.toast(`Approved: ${title} Customer rate unchanged; timesheets go under the new operator.`) }
        else {
          const r = raise({ ...asker(ctx.role), type: 'Operator change', title: title.split('.')[0], approver: st.reassignApprover, amount: 0, amountLabel: swap.machine, route: `Operator changes go to the ${APPROVER[st.reassignApprover]} (Policy settings).`, reason: title, evidence: 'Operators', to: 'R11', approved: `Approved. ${title}`, rejected: `Rejected. ${swap.name} stays on ${swap.machine}.` })
          changeStore.set(x => [...x, { c, req: r.id }]); ctx.toast(`Sent to ${APPROVER_NAME[r.approver]} for approval: ${title}`, 'info')
        }
        setSwap(null)
      }} />}
      {editing && <UserFormModal initial={editing} fixedRole="op" onClose={() => setEditing(null)} onSaved={(p, m) => { putPerson(p); logAudit({ who: asker(ctx.role).byKey, name: asker(ctx.role).by, kind: 'change', action: 'Edited operator', rec: p.id, diff: p.name }); setEditing(null); ctx.toast(m) }} />}
      {confirmNode}
      {adding && <UserFormModal fixedRole="op" onClose={() => setAdding(false)} onSaved={(p, m) => { peopleStore.set(ps => [p, ...ps]); setAdding(false); setFilter('available'); ctx.toast(m) }} />}
    </Shell>
  )
}

const REASONS = ['Sick', 'Leave', 'Emergency', 'Customer request', 'Skill mismatch'] as const

/** Replace the operator on a machine for a period: sickness, leave, emergency. Candidates are filtered by the machine’s skill (AD05: skill match required). */
function ChangeOperator({ from, ops, onClose, onDone }: { from: Operator; ops: Operator[]; onClose: () => void; onDone: (c: Record<string, Partial<Operator>>, title: string, direct: boolean) => void }) {
  const ctx = useAffa()
  const st = useSettings()
  const skill = MACHINE_SKILL[from.machine] ?? from.skills[0]
  const [reason, setReason] = useState<(typeof REASONS)[number]>('Sick')
  const [period, setPeriod] = useState<'today' | 'range' | 'permanent'>('today')
  const [pick, setPick] = useState<string>('')
  const [notify, setNotify] = useState(st.notifyCustomer)
  const [err, setErr] = useState(false)
  const rm = ctx.role === st.reassignApprover || ctx.role === 'gm'

  const cands = [
    ...ops.filter(o => o.who !== from.who).map(o => {
      const skilled = o.skills.includes(skill)
      const sameSite = o.status === 'onsite' && o.site === from.site
      const ok = (skilled || st.certMatch !== 'block') && (o.status === 'available' || o.status === 'standby' || (sameSite && st.multiMachine === 'split'))
      const note = !skilled ? `No ${skill.toLowerCase()} certificate${st.certMatch === 'warn' ? ' — check before you confirm' : ''}` : o.status === 'leave' ? o.site : sameSite && st.multiMachine === 'split' ? `Same site, on ${o.machine} — split the day (4 h + 4 h)` : o.status === 'onsite' ? `On ${o.machine} at ${o.site}` : o.status === 'standby' ? `Standby at ${o.site} · ${o.machine}` : `Free · ${o.site}`
      return { key: o.who, name: o.name, color: OP_COLOR[o.who], ok, split: ok && sameSite, note }
    }),
    { key: 'agency', name: 'Hired operator — Muscat Manpower Services', color: '#64748B', ok: true, split: false, note: `${skill} certified · OMR 18.000/h, internal cost only` },
  ].sort((a, b) => Number(b.ok) - Number(a.ok))
  const chosen = cands.find(c => c.key === pick)

  const save = () => {
    if (!chosen || !chosen.ok) { setErr(true); return }
    const until = period === 'today' ? 'today' : period === 'range' ? '20–22 Jan' : 'from 20 Jan'
    const c: Record<string, Partial<Operator>> = { [from.who]: { status: 'leave', site: `${reason} · ${until}`, machine: '—' } }
    if (chosen.key !== 'agency') {
      const o = ops.find(x => x.who === chosen.key)!
      c[o.who] = { status: 'onsite', site: from.site, machine: chosen.split ? `${o.machine} + ${from.machine} (4 h each)` : from.machine }
    }
    onDone(c, `${chosen.name} covers ${from.machine} ${until}.${notify ? ' Customer site contact is told.' : ''}`, rm)
  }

  return (
    <Modal open onClose={onClose} title={`Change operator on ${from.machine}`} sub={`${from.name} · ${from.site}`} width={640}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{rm ? 'Approve change' : 'Send for approval'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Reason" required>
            <Select value={reason} onChange={e => setReason(e.target.value as (typeof REASONS)[number])} className={inputCls}>{REASONS.map(r => <option key={r}>{r}</option>)}</Select>
          </Field>
          <div>
            <p className="mb-1.5 text-[12px] font-medium text-muted">For</p>
            <Segmented size="sm" value={period} onChange={setPeriod} options={[{ value: 'today', label: 'Today' }, { value: 'range', label: '20–22 Jan' }, { value: 'permanent', label: 'Rest of contract' }]} />
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Replacement <span className="text-faint">· needs the {skill.toLowerCase()} skill; {st.multiMachine === 'split' ? 'one machine per operator unless on the same site' : 'one machine per operator a day'}</span></p>
          {err && <p className="mb-2 text-[12px] font-medium text-alert">Pick an available, certified operator.</p>}
          <div className="space-y-2">
            {cands.map(c => (
              <button key={c.key} disabled={!c.ok} onClick={() => { setPick(c.key); setErr(false) }} className={`flex w-full items-center gap-2.5 rounded-[12px] border p-2.5 text-start text-[13px] ${pick === c.key ? 'border-primary bg-primary-tint/50' : 'border-line'} disabled:cursor-not-allowed ${c.ok ? '' : 'opacity-60'}`}>
                <Avatar name={c.name} color={c.color} size={28} />
                <span className="min-w-0 flex-1"><span className="block font-medium">{c.name}</span><span className="block text-[12px] text-muted">{c.note}</span></span>
                {c.split ? <Pill tone="indigo" icon={<SplitSquareHorizontal className="h-3 w-3" />}>Split day</Pill> : c.ok ? <HardHat className="h-4 w-4 text-finance" /> : <Ban className="h-4 w-4 text-alert" />}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-[12px] border border-line p-3 text-[13px]"><span>Tell the customer’s site contact <span className="text-muted">(Settings default: {st.notifyCustomer ? 'on' : 'off'})</span></span><Toggle on={notify} onChange={setNotify} /></label>
        <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Who approves an operator change is set in Policy settings (now: {APPROVER[st.reassignApprover]}). The customer’s rate does not change; operator cost and hours move to the replacement.</p>
      </div>
    </Modal>
  )
}

/** Which skill a machine needs, for filtering replacement operators. */
const MACHINE_SKILL: Record<string, string> = { 'JCB-031': 'Backhoe', 'EX-024': 'Excavator', 'EX-031': 'Excavator', 'FL-008': 'Forklift', 'RR-007': 'Road roller', 'TM-003': 'Tar machine', 'CR-012': 'Crane 50T' }

export const args = { state: 'ready', filter: 'all' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'onsite', 'available', 'missing', 'licence'] },
}

const ST: Record<Operator['status'], { label: string; tone: Tone }> = {
  onsite: { label: 'On site', tone: 'blue' }, available: { label: 'Available', tone: 'green' }, leave: { label: 'On leave', tone: 'grey' }, standby: { label: 'Standby', tone: 'amber' },
}
