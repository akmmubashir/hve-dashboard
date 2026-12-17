import React, { useState } from 'react'
import { Plus, Phone, TriangleAlert, Check, UserCog, Ban, HardHat, SplitSquareHorizontal, Info } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Modal, Field, inputCls, Segmented, Toggle, type Tone } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { OPERATORS, OP_COLOR, type Operator } from '../../../shared/affa/rentalData'
import { usePeople, peopleStore, canManage, UserFormModal } from '../../../shared/affa/people'
import { useSettings } from '../../../shared/affa/settings'

type Props = Partial<typeof args>
type F = 'all' | 'onsite' | 'available' | 'missing' | 'licence'

export default function R11Operators(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [sel, setSel] = useState<Operator | null>(null)
  const [swap, setSwap] = useState<Operator | null>(null)
  // Operator changes made on this screen: who is off, who covers which machine.
  const [changes, setChanges] = useState<Record<string, Partial<Operator>>>({})
  const people = usePeople()
  const st = useSettings()
  const [adding, setAdding] = useState(false)
  const mayAdd = canManage(ctx.role, 'op', st.userCreators)
  // Operators added in Users & roles (or here) join the board as free to assign.
  const added: Operator[] = people.filter(p => p.role === 'op' && p.status !== 'disabled' && !OPERATORS.some(o => o.name === p.name) && !['sunil', 'mohammed'].includes(p.key))
    .map(p => ({ who: p.id, name: p.name, licence: p.licence ?? '', licenceExpiry: p.licenceExpiry ?? '', skills: p.certs ?? [], status: 'available', site: '—', machine: '—', hoursMonth: 0, missing: 0, phone: p.phone }))
  const ops = [...OPERATORS, ...added].map(o => ({ ...o, ...changes[o.who] }))
  const test: Record<F, (o: Operator) => boolean> = { all: () => true, onsite: o => o.status === 'onsite', available: o => o.status === 'available', missing: o => o.missing > 0, licence: o => !!o.expiring }
  const shown = ops.filter(test[filter])

  return (
    <Shell role="rm" active="operators" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Operators" sub="Who is on which machine today, who is free, and whose paperwork needs attention"
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} disabled={!mayAdd} onClick={() => setAdding(true)}>{mayAdd ? 'Add operator' : 'Add operator (Admin only)'}</Button>} />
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
          <Button icon={<Phone className="h-4 w-4" />} onClick={() => ctx.toast(`Calling ${sel.name} on ${sel.phone}…`, 'info')}>Call</Button>
          {sel.missing > 0 && <Button onClick={() => ctx.navigate('R12', { focus: 'missing' })}>See missing timesheets</Button>}
          {sel.status === 'available' && <Button variant="primary" onClick={() => ctx.navigate('R10')}>Assign on calendar</Button>}
          {sel.status === 'onsite' && <Button variant="primary" icon={<UserCog className="h-4 w-4" />} onClick={() => { setSwap(sel); setSel(null) }}>Change operator</Button>}
        </>}>
        {sel && <Facts rows={[['Licence', `${sel.licence} · expires ${sel.licenceExpiry}`], ['Machine', sel.machine], ['Skills', sel.skills.join(', ')], ['Hours this month', `${sel.hoursMonth} h`], ['Phone', sel.phone]]} />}
      </Drawer>
      {swap && <ChangeOperator from={swap} ops={ops} onClose={() => setSwap(null)} onDone={(c, msg) => { if (ctx.role === 'rm' || ctx.role === 'gm') setChanges(x => ({ ...x, ...c })); setSwap(null); ctx.toast(msg, ctx.role === 'rm' || ctx.role === 'gm' ? 'success' : 'info') }} />}
      {adding && <UserFormModal fixedRole="op" onClose={() => setAdding(false)} onSaved={(p, m) => { peopleStore.set(ps => [p, ...ps]); setAdding(false); setFilter('available'); ctx.toast(m) }} />}
    </Shell>
  )
}

const REASONS = ['Sick', 'Leave', 'Emergency', 'Customer request', 'Skill mismatch'] as const

/** Replace the operator on a machine for a period: sickness, leave, emergency. Candidates are filtered by the machine’s skill (AD05: skill match required). */
function ChangeOperator({ from, ops, onClose, onDone }: { from: Operator; ops: Operator[]; onClose: () => void; onDone: (c: Record<string, Partial<Operator>>, msg: string) => void }) {
  const ctx = useAffa()
  const skill = MACHINE_SKILL[from.machine] ?? from.skills[0]
  const [reason, setReason] = useState<(typeof REASONS)[number]>('Sick')
  const [period, setPeriod] = useState<'today' | 'range' | 'permanent'>('today')
  const [pick, setPick] = useState<string>('')
  const [notify, setNotify] = useState(true)
  const [err, setErr] = useState(false)
  const rm = ctx.role === 'rm' || ctx.role === 'gm'

  const cands = [
    ...ops.filter(o => o.who !== from.who).map(o => {
      const skilled = o.skills.includes(skill)
      const sameSite = o.status === 'onsite' && o.site === from.site
      const ok = skilled && (o.status === 'available' || o.status === 'standby' || sameSite)
      const note = !skilled ? `No ${skill.toLowerCase()} certificate` : o.status === 'leave' ? o.site : sameSite ? `Same site, on ${o.machine} — split the day (4 h + 4 h)` : o.status === 'onsite' ? `On ${o.machine} at ${o.site}` : o.status === 'standby' ? `Standby at ${o.site} · ${o.machine}` : `Free · ${o.site}`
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
    onDone(c, `${rm ? 'Approved' : 'Sent to Salim Al Harthy for approval'}: ${chosen.name} covers ${from.machine} ${until}.${notify ? ' Customer site contact notified.' : ''} Customer rate unchanged; timesheets go under the new operator.`)
  }

  return (
    <Modal open onClose={onClose} title={`Change operator on ${from.machine}`} sub={`${from.name} · ${from.site}`} width={640}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{rm ? 'Approve change' : 'Send for approval'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Reason" required>
            <select value={reason} onChange={e => setReason(e.target.value as (typeof REASONS)[number])} className={inputCls}>{REASONS.map(r => <option key={r}>{r}</option>)}</select>
          </Field>
          <div>
            <p className="mb-1.5 text-[12px] font-medium text-muted">For</p>
            <Segmented size="sm" value={period} onChange={setPeriod} options={[{ value: 'today', label: 'Today' }, { value: 'range', label: '20–22 Jan' }, { value: 'permanent', label: 'Rest of contract' }]} />
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Replacement <span className="text-faint">· needs the {skill.toLowerCase()} skill; one machine per operator unless on the same site</span></p>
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
        <label className="flex items-center justify-between gap-3 rounded-[12px] border border-line p-3 text-[13px]"><span>Tell the customer’s site contact <span className="text-muted">(Settings default: on)</span></span><Toggle on={notify} onChange={setNotify} /></label>
        <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-[#1D4ED8]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Who approves an operator change is set in Policy settings (default: Rental Manager). The customer’s rate does not change; operator cost and hours move to the replacement.</p>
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
