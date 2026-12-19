import React, { useState } from 'react'
import { Lock, RotateCcw, Info } from 'lucide-react'
import { Card, Button, Pill, Segmented } from '../../../shared/affa/ui'
import { useAffa, ROLE_LABEL, type Role } from '../../../shared/affa/context'
import { ACTIONS, MODULES, PERM_ROLES, usePerms, can, isChanged, isLocked, setCan, resetRole, changedCount, type Action } from '../../../shared/affa/permissions'

const SHORT: Partial<Record<Role, string>> = { gm: 'GM', rm: 'Rental Mgr', re: 'Rental Exec', wm: 'Workshop', ps: 'Purchase', fm: 'Finance', admin: 'Admin', aud: 'Auditor' }

/** Who can view, create, edit, delete, approve and export, per role and area. */
export default function RolePermissions() {
  const ctx = useAffa()
  const st = usePerms()
  const [role, setRole] = useState<Role>('rm')
  const admin = ctx.role === 'admin'
  const n = changedCount(role, st)
  const toggle = (m: (typeof MODULES)[number], a: Action, on: boolean) => {
    setCan(role, m.id, a, on)
    ctx.toast(`${ROLE_LABEL[role].en}: ${a} ${on ? 'allowed' : 'removed'} for ${m.label}.`, 'info')
  }
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented size="sm" value={role} onChange={(v: Role) => setRole(v)} options={PERM_ROLES.map(r => ({ value: r, label: SHORT[r]! }))} />
          <div className="ms-auto flex items-center gap-2">
            {n > 0 && <Pill tone="amber">{n} changed from default</Pill>}
            {admin && <Button size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />} disabled={!n} onClick={() => { resetRole(role); ctx.toast('Back to the default permissions.') }}>Reset role</Button>}
          </div>
        </div>
        <p className="mt-3 flex gap-2 text-[13px] text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span><b className="text-ink">{ROLE_LABEL[role].en}</b>. {admin ? 'Tick what this role may do in each area. "View" decides whether the screens appear in the menu. Without "View", nothing else works.' : 'Only the Administrator can change these.'}</span>
        </p>
      </Card>

      <Card pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <thead>
              <tr className="border-b border-line text-start text-[12px] text-muted">
                <th className="px-5 py-3 text-start font-medium">Area</th>
                {ACTIONS.map(a => <th key={a.id} className="px-3 py-3 text-center font-medium">{a.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {MODULES.map(m => (
                <tr key={m.id} className="border-b border-line last:border-b-0">
                  <td className="px-5 py-3"><p className="font-medium">{m.label}</p><p className="text-[12px] text-muted">{m.sub}</p></td>
                  {ACTIONS.map(a => {
                    const on = can(role, m.id, a.id, st), locked = isLocked(role, m.id, a.id)
                    const noView = a.id !== 'view' && !can(role, m.id, 'view', st)
                    return (
                      <td key={a.id} data-label={a.label} className="px-3 text-center">
                        <label className={`inline-flex items-center gap-1.5 ${admin && !locked && !noView ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}>
                          <input type="checkbox" checked={on} disabled={!admin || locked || noView} aria-label={`${m.label}: ${a.label}`}
                            onChange={e => toggle(m, a.id, e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
                          {locked && <Lock className="h-3 w-3 text-faint" aria-label="Always on" />}
                          {isChanged(role, m.id, a.id, st) && <span className="h-1.5 w-1.5 rounded-full bg-workshop" title="Changed from default" />}
                        </label>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-[12px] text-muted">A lock means the cell always stays on, so the Administrator cannot lose access to Users and Policy. An amber dot marks a change from the default.</p>
    </div>
  )
}
