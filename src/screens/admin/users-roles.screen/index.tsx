import React, { useState } from 'react'
import { Plus, Search, PenLine, UserX, UserCheck, Smartphone, Mail, Settings2 } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Segmented, Tabs, inputCls } from '../../../shared/affa/ui'
import { THead, FilterNote, CountLink } from '../../../shared/affa/lists'
import { Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { usePeople, peopleStore, UserFormModal, DeactivateModal, FIELD_ROLES, ROLE_NAMES, type Person } from '../../../shared/affa/people'
import { useSettings } from '../../../shared/affa/settings'
import RolePermissions from './permissions'
import { roleLimit } from '../../../shared/affa/rules'

type Props = Partial<typeof args>

export default function AD02Users(props: Props) {
  const { state, role: roleArg } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  const people = usePeople()
  const fb = ctx.focus?.startsWith('branch:') ? ctx.focus.slice(7) : null
  const [branch, setBranch] = useState<string | null>(fb)
  const [role, setRole] = useState<string>(roleArg)
  const [q, setQ] = useState('')
  const [page, setPage] = useState('Users')
  const [form, setForm] = useState<{ p?: Person } | null>(null)
  const [selId, setSelId] = useState<string | null>(null)
  const [deact, setDeact] = useState<Person | null>(null)
  const sel = people.find(p => p.id === selId) ?? null
  const rows = people.filter(u => (role === 'all' || u.role === role) && (!branch || u.branch === branch || u.company === 'All companies') && (!q || (u.name + u.email + u.phone).toLowerCase().includes(q.toLowerCase())))
  const count = (r: string) => people.filter(u => r === 'all' || u.role === r).length
  const roles = [['all', 'All'], ['gm', 'GM'], ['rm', 'Rental Mgr'], ['re', 'Rental Exec'], ['wm', 'Workshop'], ['ps', 'Purchase'], ['fm', 'Finance'], ['admin', 'Admin'], ['op', 'Operators'], ...(st.ownWorkshop ? [['mech', 'Mechanics']] : [])]

  const saved = (p: Person, msg: string) => {
    peopleStore.set(ps => (ps.some(x => x.id === p.id) ? ps.map(x => (x.id === p.id ? p : x)) : [p, ...ps]))
    setForm(null); setSelId(p.id); ctx.toast(msg)
  }

  return (
    <Shell role="admin" active="users" context="Group administration">
      <PageHeader title="Users & roles" sub={`${people.length} users in this prototype · operators and mechanics are users too — they sign in to the Field App`}
        actions={<>
          <Button icon={<Settings2 className="h-4 w-4" />} onClick={() => ctx.navigate('AD05', { tab: 'access' })}>Access settings</Button>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setForm({})}>Add user</Button>
        </>} />

      <div className="mb-4"><Tabs tabs={['Users', 'Role permissions']} value={page} onChange={setPage} /></div>
      {page === 'Role permissions' && <RolePermissions />}
      {page === 'Users' && <StateGate state={state} emptyTitle="No users yet" emptyText="Add the first user and assign a role and scope.">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented size="sm" value={role} onChange={setRole} options={roles.map(([v, l]) => ({ value: v, label: `${l} ${count(v)}` }))} />
          <div className="relative ms-auto w-full sm:w-56">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Name, email or phone" className={`${inputCls} ps-9`} />
          </div>
        </div>
        {branch && <FilterNote label={`${branch} branch`} count={rows.length} onClear={() => setBranch(null)} />}

        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-[14px]">
              <THead cols={['User', 'Role', 'Company · branch', 'Signs in with', 'Approval limit', 'Open items', 'Last sign-in', 'Status']} end={[4, 5]} />
              <tbody>
                {rows.map(u => (
                  <tr key={u.id} onClick={() => setSelId(u.id)} className={`h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60 ${u.status === 'disabled' ? 'text-muted' : ''}`}>
                    <td className="px-5"><span className="flex items-center gap-2.5"><Avatar who={u.key || undefined} name={u.name} size={30} /><span><span className="block font-medium">{u.name}</span><span className="block text-[12px] text-muted">{u.email || u.phone}</span></span></span></td>
                    <td className="px-5">{u.title}</td>
                    <td className="px-5 text-[13px] text-muted">{u.company === 'All companies' ? 'All companies' : `${u.company.replace(' LLC', '')} · ${u.branch}`}</td>
                    <td className="px-5 text-[13px]">{FIELD_ROLES.includes(u.role) ? <span className="flex items-center gap-1.5"><Smartphone className="h-3.5 w-3.5 text-muted" />Field App</span> : <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-muted" />Web</span>}</td>
                    <td className="tabular px-5 text-end">{roleLimit(u.role)}</td>
                    <td className="px-5 text-end">{u.open ? <CountLink n={u.open} onClick={() => ctx.navigate(u.role === 'mech' ? 'W03' : 'G04')} /> : <span className="text-muted">0</span>}</td>
                    <td className="tabular px-5 text-[13px] text-muted">{u.last}</td>
                    <td className="px-5"><StatusPill p={u} /></td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={8} className="px-5 py-12 text-center text-muted">No users match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Users are deactivated, never deleted. Approval limits come from the role (Approval rules); an admin cannot raise their own limit.</p>
        </Card>
      </StateGate>}

      <Drawer open={!!sel} onClose={() => setSelId(null)} title={sel?.name ?? ''} sub={sel ? `${sel.id} · ${sel.title}` : ''}
        footer={sel && <>
          {sel.status === 'disabled'
            ? <Button icon={<UserCheck className="h-4 w-4" />} onClick={() => { peopleStore.set(ps => ps.map(p => (p.id === sel.id ? { ...p, status: 'invited', disabledReason: undefined } : p))); ctx.toast(`${sel.name} reactivated — a new sign-in invite was sent.`) }}>Reactivate</Button>
            : <Button variant="danger" icon={<UserX className="h-4 w-4" />} disabled={sel.key === 'huda'} onClick={() => setDeact(sel)}>Deactivate</Button>}
          {sel.status === 'draft' && <Button onClick={() => { peopleStore.set(ps => ps.map(p => (p.id === sel.id ? { ...p, status: 'invited' } : p))); ctx.toast(`Confirmed by second administrator — invite sent to ${sel.name}.`) }}>Confirm (2nd admin)</Button>}
          <Button variant="primary" icon={<PenLine className="h-4 w-4" />} disabled={sel.status === 'disabled'} onClick={() => setForm({ p: sel })}>Edit</Button>
        </>}>
        {sel && <div className="space-y-4">
          <div className="flex items-center gap-3"><Avatar who={sel.key || undefined} name={sel.name} size={44} /><div><p className="font-semibold">{sel.name}</p><StatusPill p={sel} /></div></div>
          {sel.disabledReason && <p className="rounded-[12px] bg-page px-3 py-2 text-[13px] text-muted">{sel.disabledReason}</p>}
          <Facts rows={[
            ['Role', ROLE_NAMES[sel.role]], ['Company', sel.company], ['Branch', sel.branch], ['Mobile', sel.phone || '—'], ['Email', sel.email || '—'],
            ['Approval limit', roleLimit(sel.role)],
            ...(sel.role === 'op' ? [['Licence', `${sel.licence} · expires ${sel.licenceExpiry}`], ['Certified on', sel.certs?.join(', ')], ['Employment', sel.employment === 'agency' ? 'Agency / hired' : 'AFFA staff']] as [string, string][] : []),
            ...(sel.role === 'mech' ? [['Trades', sel.trades?.join(', ')], ['Grade', sel.grade]] as [string, string][] : []),
          ]} />
          {sel.role === 'op' && <Button className="w-full" onClick={() => ctx.navigate('R11')}>See on Operators board</Button>}
          {sel.role === 'mech' && <Button className="w-full" onClick={() => ctx.navigate('W05')}>See on Mechanics board</Button>}
        </div>}
      </Drawer>

      {form && <UserFormModal initial={form.p} onClose={() => setForm(null)} onSaved={saved} />}
      {deact && <DeactivateModal person={deact} onClose={() => setDeact(null)} onDone={m => { setDeact(null); ctx.toast(m) }} />}
    </Shell>
  )
}

function StatusPill({ p }: { p: Person }) {
  if (p.status === 'active') return <Pill tone="green">Active</Pill>
  if (p.status === 'invited') return <Pill tone="blue">Invited · not signed in</Pill>
  if (p.status === 'draft') return <Pill tone="amber">Draft · needs 2nd admin</Pill>
  return <Pill tone="grey">Deactivated</Pill>
}

export const args = {
  state: 'ready',
  role: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  role: { control: 'select', options: ['all', 'gm', 'rm', 're', 'wm', 'ps', 'fm', 'admin', 'op', 'mech'] },
}
