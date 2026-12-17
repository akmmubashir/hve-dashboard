import React, { useState } from 'react'
import { Plus, ShieldAlert, Search } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Segmented, inputCls } from '../../../shared/affa/ui'
import { THead, FilterNote, CountLink } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'

type Props = Partial<typeof args>

export default function AD02Users(props: Props) {
  const { state, role: roleArg } = { ...args, ...props }
  const ctx = useAffa()
  const fb = ctx.focus?.startsWith('branch:') ? ctx.focus.slice(7) : null
  const [branch, setBranch] = useState<string | null>(fb)
  const [role, setRole] = useState<string>(roleArg)
  const [q, setQ] = useState('')
  const rows = USERS.filter(u => (role === 'all' || u.role === role) && (!branch || u.scope.includes(branch) || u.scope === 'All companies') && (!q || u.name.toLowerCase().includes(q.toLowerCase())))

  return (
    <Shell role="admin" active="users" context="Group administration">
      <PageHeader title="Users & roles" sub="129 users · 7 roles. A user’s approval limit belongs to the user and follows them across company scope."
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => ctx.toast('Invite sent as a draft user — inactive until a role and scope are assigned and a second admin confirms.', 'info')}>Invite user</Button>} />

      <StateGate state={state} emptyTitle="No users yet" emptyText="Invite the first user and assign a role and scope.">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented size="sm" value={role} onChange={setRole} options={ROLES.map(r => ({ value: r.value, label: `${r.label} ${r.n}` }))} />
          <div className="relative ms-auto w-full sm:w-56">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Name" className={`${inputCls} ps-9`} />
          </div>
        </div>
        {branch && <FilterNote label={`${branch} branch`} count={rows.length} onClear={() => setBranch(null)} />}

        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <THead cols={['User', 'Role', 'Scope', 'Approval limit', 'Open approvals', 'Last sign-in', 'Status']} end={[3, 4]} />
              <tbody>
                {rows.map(u => (
                  <tr key={u.name} className="h-14 border-b border-line last:border-b-0">
                    <td className="px-5"><span className="flex items-center gap-2.5"><Avatar who={u.key} name={u.name} size={30} /><span><span className="block font-medium">{u.name}</span><span className="block text-[12px] text-muted">{u.email}</span></span></span></td>
                    <td className="px-5">{u.roleLabel}</td>
                    <td className="px-5 text-[13px] text-muted">{u.scope}</td>
                    <td className="tabular px-5 text-end">{u.limit}</td>
                    <td className="px-5 text-end">{u.open ? <CountLink n={u.open} onClick={() => ctx.navigate('G04')} /> : <span className="text-muted">0</span>}</td>
                    <td className="tabular px-5 text-[13px] text-muted">{u.last}</td>
                    <td className="px-5">{u.flag ? <Pill tone="amber" icon={<ShieldAlert className="h-3.5 w-3.5" />}>{u.flag}</Pill> : u.active ? <Pill tone="green">Active</Pill> : <Pill tone="grey">Disabled</Pill>}</td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={7} className="px-5 py-12 text-center text-muted">No users match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Showing {rows.length} sample users. Nobody can approve their own request, and an admin cannot raise their own approval limit — limit changes need GM approval.</p>
        </Card>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  role: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  role: { control: 'select', options: ['all', 'gm', 'rm', 're', 'wm', 'ps', 'fm', 'admin'] },
}

const ROLES = [
  { value: 'all', label: 'All', n: 129 }, { value: 'gm', label: 'GM', n: 2 }, { value: 'rm', label: 'Rental Mgr', n: 4 }, { value: 're', label: 'Rental Exec', n: 14 },
  { value: 'wm', label: 'Workshop', n: 31 }, { value: 'ps', label: 'Purchase', n: 6 }, { value: 'fm', label: 'Finance', n: 5 }, { value: 'admin', label: 'Admin', n: 2 },
]

const USERS = [
  { key: 'nasser', name: 'Nasser Al Said', email: 'nasser@affa.om', role: 'gm', roleLabel: 'GM / Director', scope: 'All companies', limit: 'OMR 50,000.000', open: 7, last: 'Today 08:31', active: true },
  { key: '', name: 'Said Al Busaidi', email: 'said@affa.om', role: 'gm', roleLabel: 'Director', scope: 'All companies', limit: 'OMR 50,000.000', open: 1, last: 'Yesterday 17:02', active: true },
  { key: 'fatma', name: 'Fatma Al Lawati', email: 'fatma@affa.om', role: 'fm', roleLabel: 'Finance Manager', scope: 'AFFA Heavy Equipment LLC', limit: 'OMR 250.000', open: 0, last: 'Today 09:14', active: true },
  { key: 'salim', name: 'Salim Al Harthy', email: 'salim@affa.om', role: 'rm', roleLabel: 'Rental Manager', scope: 'Sohar', limit: 'Rate −10%', open: 0, last: 'Today 07:55', active: true },
  { key: 'ahmed', name: 'Ahmed Al Balushi', email: 'ahmed@affa.om', role: 're', roleLabel: 'Rental Executive', scope: 'Sohar', limit: '—', open: 0, last: 'Today 08:10', active: true },
  { key: 'rajesh', name: 'Rajesh Kumar', email: 'rajesh@affa.om', role: 'wm', roleLabel: 'Workshop Manager', scope: 'Sohar', limit: 'OMR 200.000', open: 0, last: 'Today 06:48', active: true },
  { key: 'maryam', name: 'Maryam Al Zadjali', email: 'maryam@affa.om', role: 'ps', roleLabel: 'Purchase / Store', scope: 'Sohar, Duqm', limit: 'OMR 200.000', open: 0, last: 'Today 08:02', active: true, flag: 'Raises and receives POs' },
  { key: '', name: 'Saif Al Mamari', email: 'saif@affa.om', role: 'rm', roleLabel: 'Rental Manager', scope: 'Muscat', limit: 'Rate −10%', open: 0, last: '18 Jan 2027', active: true },
  { key: '', name: 'Ali Al Shanfari', email: 'ali.s@affa.om', role: 'rm', roleLabel: 'Branch Manager', scope: 'Salalah', limit: 'Rate −10%', open: 0, last: '17 Jan 2027', active: true },
  { key: 'huda', name: 'Huda Al Kindi', email: 'huda@affa.om', role: 'admin', roleLabel: 'Administrator', scope: 'All companies', limit: '—', open: 0, last: 'Today 08:40', active: true },
  { key: '', name: 'Hamed Al Rawahi', email: 'hamed@affa.om', role: 're', roleLabel: 'Rental Executive', scope: 'Duqm', limit: '—', open: 0, last: '02 Dec 2026', active: false },
]
