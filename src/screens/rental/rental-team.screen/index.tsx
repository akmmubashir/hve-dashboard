import React, { useState } from 'react'
import { Phone, Plus, Pencil, Trash2 } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Avatar, StateGate, Bar, Pill, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { THead, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { askContact } from '../../../shared/affa/actions'
import { useConfirm } from '../../../shared/affa/confirm'
import { can, usePerms } from '../../../shared/affa/permissions'
import { createStore, useStore, nextNo } from '../../../shared/affa/store'
import { peopleStore, ROLE_NAMES, roleLimit } from '../../../shared/affa/people'
import { logAudit } from '../../../shared/affa/auditLog'
import { asker } from '../../../shared/affa/context'

type Props = Partial<typeof args>

export default function R02RentalTeam(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const [sel, setSel] = useState<Member | null>(null)
  const team = useStore(teamStore)
  const [form, setForm] = useState<{ edit?: Member } | null>(null)
  const { ask, node: confirmNode } = useConfirm()
  const perms = usePerms(), me = ctx.role ?? 'rm', who = asker(ctx.role)
  const mayC = can(me, 'rental', 'create', perms), mayE = can(me, 'rental', 'edit', perms), mayD = can(me, 'rental', 'delete', perms)
  const open = (m: Member) => m.enq + m.quoted + m.orders
  const save = (m: Member, was?: Member) => {
    if (was) {
      teamStore.set(l => l.map(x => (x.name === was.name ? m : x)))
      peopleStore.set(l => l.map(p => (p.role === 're' && p.name === was.name ? { ...p, name: m.name, phone: m.phone } : p)))
      logAudit({ who: who.byKey, name: who.by, kind: 'change', action: 'Edited executive', rec: m.name, diff: `${m.area} · target ${omr(m.target)}` })
      ctx.toast(`${m.name} updated.`)
    } else {
      teamStore.set(l => [...l, m])
      peopleStore.set(l => [{ id: nextNo('U', 16, 3), key: '', name: m.name, role: 're', title: ROLE_NAMES.re, company: 'AAFA Heavy Equipment LLC', branch: 'Sohar', email: '', phone: m.phone, status: 'invited', last: '—', open: 0, limit: roleLimit('re') }, ...l])
      logAudit({ who: who.byKey, name: who.by, kind: 'change', action: 'Added executive', rec: m.name, diff: m.area })
      ctx.toast(`${m.name} added to the team. An invitation to sign in goes out from Users & roles.`)
    }
    setForm(null)
  }
  const remove = (m: Member) => {
    if (open(m) > 0) { ctx.toast(`${m.name} still has ${open(m)} open enquiries, quotes or orders. Hand them over before removing.`, 'warn'); return }
    ask({ title: `Remove ${m.name}?`, text: 'They leave the team and can no longer sign in. Their past work and history stay for the audit trail.', confirmLabel: 'Remove executive', tone: 'danger', onConfirm: () => {
      teamStore.set(l => l.filter(x => x.name !== m.name))
      peopleStore.set(l => l.map(p => (p.role === 're' && p.name === m.name ? { ...p, status: 'disabled', disabledReason: 'Removed from the team' } : p)))
      logAudit({ who: who.byKey, name: who.by, kind: 'change', action: 'Removed executive', rec: m.name, diff: m.area })
      ctx.toast(`${m.name} removed from the team.`)
    } })
  }

  return (
    <Shell role="rm" active="team" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Team" sub="Rental executives in Sohar · January 2027 to date. Every number opens the list behind it."
        actions={mayC ? <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setForm({})}>Add executive</Button> : undefined} />
      <StateGate state={state} emptyTitle="No one on your team yet" emptyText="Ask an administrator to assign rental executives to Sohar.">
        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <THead cols={['Executive', 'Open enquiries', 'Quotes out', 'Won', 'Overdue follow-ups', 'Active orders', 'Booked this month', 'Target', '']} end={['Booked this month']} />
              <tbody>
                {team.map(m => (
                  <tr key={m.name} className="h-16 border-b border-line last:border-b-0">
                    <td className="px-4 ps-6"><button onClick={() => setSel(m)} className="flex items-center gap-3 text-start hover:underline"><Avatar name={m.name} color={m.color} size={34} /><span><span className="block font-medium">{m.name}</span><span className="block text-[12px] text-muted">{m.area}</span></span></button></td>
                    <Num v={m.enq} onClick={() => ctx.navigate('R05', { focus: 'all' })} />
                    <Num v={m.quoted} onClick={() => ctx.navigate('R05', { focus: 'Quoted' })} />
                    <Num v={m.won} onClick={() => ctx.navigate('R05', { focus: 'Won' })} />
                    <Num v={m.overdue} alert onClick={() => ctx.navigate('R05', { focus: 'overdue' })} />
                    <Num v={m.orders} onClick={() => ctx.navigate('R08')} />
                    <td className="tabular px-4 text-end font-semibold">{omr(m.booked)}</td>
                    <td className="w-44 px-4 pe-6"><div className="flex items-center gap-2"><Bar value={m.booked} max={m.target} color="#2563EB" /><span className="tabular text-[12px] text-muted">{Math.round((m.booked / m.target) * 100)}%</span></div></td>
                    <td className="px-4 pe-6 text-end"><span className="inline-flex gap-1">
                      {mayE && <button aria-label={`Edit ${m.name}`} onClick={() => setForm({ edit: m })} className="rounded-lg p-2 text-muted hover:bg-page hover:text-primary"><Pencil className="h-4 w-4" /></button>}
                      {mayD && <button aria-label={`Remove ${m.name}`} onClick={() => remove(m)} className="rounded-lg p-2 text-muted hover:bg-alert-tint hover:text-alert"><Trash2 className="h-4 w-4" /></button>}
                    </span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-6 py-3 text-[12px] text-muted">Booked = contract value signed this month (pipeline converted), not invoiced revenue.</p>
        </Card>
      </StateGate>

      {form && <MemberForm initial={form.edit} count={team.length} onClose={() => setForm(null)} onSave={m => save(m, form.edit)} />}
      {confirmNode}
      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ''} sub={sel ? `Rental Executive · ${sel.area}` : ''}
        footer={sel && <><Button icon={<Phone className="h-4 w-4" />} onClick={() => askContact({ id: sel.name, name: sel.name, phone: sel.phone, about: sel.area })}>Call</Button><Button variant="primary" onClick={() => ctx.navigate('R05', { focus: 'overdue' })}>See overdue follow-ups</Button></>}>
        {sel && <div className="space-y-4">
          <Facts rows={[['Phone', sel.phone], ['Customers owned', String(sel.customers)], ['Approval limit', 'Discount up to 5% · above goes to you'], ['Status', <Pill key="p" tone={sel.overdue ? 'amber' : 'green'}>{sel.overdue ? `${sel.overdue} follow-ups overdue` : 'Up to date'}</Pill>]]} />
        </div>}
      </Drawer>
    </Shell>
  )
}

const COLORS = ['#0891B2', '#9333EA', '#059669', '#D97706', '#DB2777', '#2563EB']
function MemberForm({ initial, count, onClose, onSave }: { initial?: Member; count: number; onClose: () => void; onSave: (m: Member) => void }) {
  const [f, setF] = useState({ name: initial?.name ?? '', area: initial?.area ?? '', phone: initial?.phone ?? '+968 ', target: String(initial?.target ?? 12000) })
  const [tried, setTried] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const errs = { name: !f.name.trim() && 'Enter the executive’s name.', area: !f.area.trim() && 'Which area do they cover?', phone: !/^\+?[\d ]{8,}$/.test(f.phone.trim()) && 'Enter a phone number.', target: !(Number(f.target) > 0) && 'A monthly target above zero.' }
  const E = (k: keyof typeof errs) => (tried ? errs[k] || undefined : undefined)
  const go = () => { setTried(true); if (Object.values(errs).some(Boolean)) return; onSave({ ...(initial ?? { color: COLORS[count % COLORS.length], enq: 0, quoted: 0, won: 0, overdue: 0, orders: 0, booked: 0, customers: 0 }), name: f.name.trim(), area: f.area.trim(), phone: f.phone.trim(), target: Number(f.target) }) }
  return (
    <Modal open onClose={onClose} title={initial ? `Edit ${initial.name}` : 'Add executive'} sub="Rental Executive · reports to the Rental Manager" width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={go}>{initial ? 'Save changes' : 'Add executive'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required error={E('name')}><input value={f.name} onChange={set('name')} className={inputCls} /></Field>
        <Field label="Area covered" required error={E('area')}><input value={f.area} onChange={set('area')} placeholder="e.g. Sohar & Duqm" className={inputCls} /></Field>
        <Field label="Phone" required error={E('phone')}><input value={f.phone} onChange={set('phone')} className={inputCls} /></Field>
        <Field label="Monthly target (OMR)" required error={E('target')}><input type="number" min={0} value={f.target} onChange={set('target')} className={inputCls} /></Field>
      </div>
    </Modal>
  )
}

function Num({ v, onClick, alert }: { v: number; onClick: () => void; alert?: boolean }) {
  return <td className="px-4"><button onClick={onClick} className={`tabular rounded-md px-2 py-1 font-semibold hover:bg-rental-tint ${alert && v ? 'text-alert' : 'text-ink'}`}>{v}</button></td>
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] } }

type Member = { name: string; color: string; area: string; enq: number; quoted: number; won: number; overdue: number; orders: number; booked: number; target: number; phone: string; customers: number }

const TEAM: Member[] = [
  { name: 'Ahmed Al Balushi', color: '#0891B2', area: 'Sohar & Duqm', enq: 6, quoted: 3, won: 3, overdue: 2, orders: 14, booked: 8420, target: 12000, phone: '+968 9233 4410', customers: 22 },
  { name: 'Aisha Al Farsi', color: '#9333EA', area: 'Muscat & Interior', enq: 5, quoted: 4, won: 2, overdue: 0, orders: 11, booked: 10350, target: 12000, phone: '+968 9566 1023', customers: 18 },
  { name: 'Yousuf Al Mahrouqi', color: '#059669', area: 'Salalah & Al Wusta', enq: 3, quoted: 2, won: 1, overdue: 1, orders: 7, booked: 23738, target: 15000, phone: '+968 9677 8831', customers: 11 },
]

const teamStore = createStore<Member[]>(TEAM, 'rentalTeam')
