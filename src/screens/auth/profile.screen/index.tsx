import React, { useState } from 'react'
import { Building2, Check, KeyRound, Laptop, Lock, LogOut, Smartphone, ShieldCheck } from 'lucide-react'
import { useAffa, ROLE_LABEL, type Role } from '../../../shared/affa/context'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Avatar, Button, Card, CardHeader, Masked, Modal, Pill, Segmented, Toggle } from '../../../shared/affa/ui'
import { roleLimit } from '../../../shared/affa/rules'
import { settingsStore } from '../../../shared/affa/settings'
import { COMPANY_TREE, accessFor, homeScope, scopeLabel } from '../../../shared/affa/scope'

type Props = Partial<typeof args>

export default function Profile(props: Props) {
  const { role: roleArg, twoStep } = { ...args, ...props }
  const ctx = useAffa()
  const role = (ctx.role ?? roleArg) as Role
  const me = ROLE_LABEL[role]
  const info = PROFILE[role] ?? PROFILE.rm
  const access = accessFor(role)
  const scope = ctx.scope ?? homeScope(role)
  const [prefs, setPrefs] = useState(NOTIFY.map(n => ({ ...n })))
  const [sessions, setSessions] = useState(SESSIONS)
  const [pw, setPw] = useState(false)

  return (
    <Shell role={role} active="profile">
      <PageHeader title="My profile" sub="Your details, access and preferences. Role and access are managed by your administrator." />

      <Modal open={pw} onClose={() => setPw(false)} title="Change password" footer={<Button variant="primary" onClick={() => setPw(false)}>Close</Button>}>
        <p className="text-[14px]">This demo has no passwords: roles are picked on the sign-in page. In the live system you change it here with your current password, or Huda Al Kindi (Administrator) resets it.</p>
      </Modal>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <div className="space-y-6">
          {/* Identity */}
          <Card>
            <div className="flex items-center gap-4">
              <Avatar who={me.personKey} size={64} />
              <div className="min-w-0">
                <h2 className="truncate text-[20px] font-semibold leading-7">{me.person}</h2>
                <p className="text-[14px] text-muted">{ctx.lang === 'ar' ? me.ar : me.en}</p>
                <p className="mt-1 text-[12px] text-faint">Employee {info.emp}</p>
              </div>
            </div>
            <dl className="mt-6 divide-y divide-line text-[14px]">
              <Row k="Work email" v={info.email} />
              <Row k="Mobile" v="+968 9••• ••42" />
              <Row k="Reports to" v={info.reportsTo} />
              <Row k="Civil ID" v={<Masked label="Civil ID" />} />
              <Row k="Salary & bank (IBAN)" v={<Masked label="Salary" />} />
            </dl>
            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted"><Lock className="h-3.5 w-3.5" />HR fields are hidden. Ask HR to update them.</p>
          </Card>

          {/* Role & limits */}
          <Card>
            <CardHeader title="Role & approval limits" sub="Set by Admin · follows you in every company" />
            <dl className="divide-y divide-line text-[14px]">
              <Row k="Role" v={me.en} />
              <Row k="Approval limit" v={ctx.role === 'admin' ? info.limit : roleLimit(ctx.role ?? 'gm')} />
              <Row k="Discount authority" v={ctx.role === 'rm' ? `Up to ${settingsStore.get().rateLimit}%` : info.discount} />
            </dl>
            <p className="mt-3 text-[12px] leading-5 text-muted">Switching company or branch never changes these limits.</p>
          </Card>
        </div>

        <div className="space-y-6">
          {/* Company access */}
          <Card>
            <CardHeader title="Company & branch access" sub={`Working in: ${scopeLabel(scope)}`} />
            <div className="space-y-4">
              {COMPANY_TREE.map(c => {
                const allowed = access.allowed.find(a => a.company === c.company)
                return (
                  <div key={c.company} className="border-b border-line pb-4 last:border-b-0 last:pb-0">
                    <p className="flex items-center gap-2 text-[14px] font-semibold"><Building2 className="h-4 w-4 text-primary" />{c.company}{!allowed && <Pill tone="grey">No access</Pill>}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {c.branches.map(b => {
                        const ok = !!allowed?.branches.includes(b)
                        const on = scope.company === c.company && (scope.branch === b || scope.branch === null)
                        return (
                          <span key={b} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium ${ok ? (on ? 'bg-primary-tint text-primary-strong' : 'bg-page text-ink') : 'bg-page text-faint line-through'}`}>
                            {on && <Check className="h-3 w-3" />}{b}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
            <p className="mt-4 text-[12px] text-muted">
              {access.all ? 'You can also view all companies consolidated.' : access.mustPickCompany ? 'Finance works one company at a time — a company must always be selected.' : 'To widen access, ask Huda Al Kindi (Administrator).'}
            </p>
          </Card>

          {/* Language */}
          <Card>
            <CardHeader title="Language" sub="Applies on this device and in the field app" />
            <Segmented options={[{ value: 'en', label: 'English' }, { value: 'ar', label: 'العربية' }]} value={ctx.lang} onChange={(v: 'en' | 'ar') => ctx.setLang(v)} />
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader title="Notifications" sub="What reaches you outside the app" />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-[14px]">
                <thead>
                  <tr className="text-[12px] text-muted">
                    <th className="pb-2 text-start font-medium">Event</th>
                    <th className="w-20 pb-2 text-center font-medium">Email</th>
                    <th className="w-20 pb-2 text-center font-medium">SMS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {prefs.map((p, i) => (
                    <tr key={p.label}>
                      <td className="py-3 pe-3">{p.label}</td>
                      <td className="py-3"><div className="flex justify-center"><Toggle on={p.email} label={`${p.label} email`} onChange={v => setPrefs(ps => ps.map((x, j) => j === i ? { ...x, email: v } : x))} /></div></td>
                      <td className="py-3"><div className="flex justify-center"><Toggle on={p.sms} label={`${p.label} SMS`} onChange={v => setPrefs(ps => ps.map((x, j) => j === i ? { ...x, sms: v } : x))} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Security */}
          <Card>
            <CardHeader title="Security" sub="Password changed 42 days ago" action={<Button size="sm" icon={<KeyRound className="h-4 w-4" />} onClick={() => setPw(true)}>Change password</Button>} />
            <div className="flex items-center justify-between gap-3 rounded-[12px] bg-page px-4 py-3">
              <span className="flex items-center gap-2 text-[14px]"><ShieldCheck className={`h-4 w-4 ${twoStep ? 'text-finance' : 'text-faint'}`} />Two-step verification</span>
              {twoStep ? <Pill tone="green">On · Authenticator app</Pill> : <Pill tone="amber">Off</Pill>}
            </div>
            <p className="mb-2 mt-5 text-[12px] font-medium text-muted">Active sessions</p>
            <ul className="divide-y divide-line">
              {sessions.map(s => (
                <li key={s.device} className="flex items-center gap-3 py-3">
                  {s.mobile ? <Smartphone className="h-5 w-5 shrink-0 text-muted" /> : <Laptop className="h-5 w-5 shrink-0 text-muted" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{s.device}</p>
                    <p className="truncate text-[12px] text-muted">{s.where}</p>
                  </div>
                  {s.current ? <Pill tone="indigo">This device</Pill> : (
                    <Button size="sm" variant="ghost" onClick={() => { setSessions(ss => ss.filter(x => x.device !== s.device)); ctx.toast(`Signed out of ${s.device}.`) }}>Sign out</Button>
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-line pt-4">
              <Button variant="danger" icon={<LogOut className="h-4 w-4" />} onClick={() => ctx.signOut?.()}>Sign out</Button>
            </div>
          </Card>
        </div>
      </div>
    </Shell>
  )
}

export const args = {
  role: 'rm',
  twoStep: true,
}

export const argTypes = {
  role: { control: 'select', options: ['gm', 'rm', 're', 'wm', 'ps', 'fm', 'admin', 'op', 'mech'] },
  twoStep: { control: 'boolean' },
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-muted">{k}</dt>
      <dd className="min-w-0 truncate text-end font-medium">{v}</dd>
    </div>
  )
}

const PROFILE: Record<string, { emp: string; email: string; reportsTo: string; limit: string; discount: string }> = {
  gm: { emp: 'AF-0001', email: 'nasser.said@affa.om', reportsTo: 'Board of Directors', limit: 'Unlimited', discount: 'Any' },
  rm: { emp: 'AF-0114', email: 'salim.harthy@affa.om', reportsTo: 'Nasser Al Said', limit: 'OMR 5,000.000', discount: 'Up to 10%' },
  re: { emp: 'AF-0187', email: 'ahmed.balushi@affa.om', reportsTo: 'Salim Al Harthy', limit: 'OMR 500.000', discount: 'Up to 3%' },
  wm: { emp: 'AF-0142', email: 'rajesh.kumar@affa.om', reportsTo: 'Nasser Al Said', limit: 'OMR 1,500.000', discount: 'None' },
  ps: { emp: 'AF-0156', email: 'maryam.zadjali@affa.om', reportsTo: 'Nasser Al Said', limit: 'OMR 2,000.000', discount: 'None' },
  fm: { emp: 'AF-0021', email: 'fatma.lawati@affa.om', reportsTo: 'Nasser Al Said', limit: 'OMR 10,000.000', discount: 'Up to 5%' },
  admin: { emp: 'AF-0033', email: 'huda.kindi@affa.om', reportsTo: 'Nasser Al Said', limit: 'None — configures rules only', discount: 'None' },
  op: { emp: 'AF-0412', email: 'm.rashdi@affa.om', reportsTo: 'Salim Al Harthy', limit: 'None', discount: 'None' },
  aud: { emp: 'External', email: 'khamis@auditfirm.om', reportsTo: 'Board of Directors', limit: 'None — read-only', discount: 'None' },
  mech: { emp: 'AF-0377', email: 'anil@affa.om', reportsTo: 'Rajesh Kumar', limit: 'None', discount: 'None' },
}

const NOTIFY = [
  { label: 'Approval waiting for me', email: true, sms: true },
  { label: 'Item I raised was approved or rejected', email: true, sms: false },
  { label: 'Overdue or disputed records in my scope', email: true, sms: false },
  { label: 'Weekly summary', email: false, sms: false },
]

const SESSIONS = [
  { device: 'Chrome on Windows', where: 'Sohar office · active now', mobile: false, current: true },
  { device: 'AAFA Field App · iPhone 14', where: 'Duqm · 2 hours ago', mobile: true, current: false },
  { device: 'Safari on macOS', where: 'Muscat · 3 days ago', mobile: false, current: false },
]
