import React, { useEffect, useState } from 'react'
import { Crosshair, Pin, PinOff, CircleCheck } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Segmented } from '../../../shared/affa/ui'
import { useAffa, ROLE_LABEL, type Role } from '../../../shared/affa/context'
import { useFocus, useFocusDock, focusDock, FocusRow, KINDS, KIND_ORDER, type FocusKind } from '../../../shared/affa/focus'
import { ServiceRequests, MoveRequests } from '../../../shared/affa/jobFlow'
import { ApprovalsSection } from '../../../shared/affa/approvalCenter'

/** FP01 — Focus Point: every decision, action, approval, emergency and daily task for the signed-in role, in one place. */
export default function FocusPoint() {
  const ctx = useAffa()
  const role = (ctx.role ?? 'gm') as Role
  const { items, counts } = useFocus(role)
  const dock = useFocusDock()
  const [view, setView] = useState<'all' | FocusKind>('all')
  const [more, setMore] = useState<Record<string, boolean>>({})
  const hasSvc = role === 'wm' || role === 'rm' || role === 're'
  const person = ROLE_LABEL[role].person.split(' ')[0]

  // Arriving from the dock or the bell on "service" scrolls to the reminders.
  useEffect(() => {
    if (ctx.focus !== 'service') return
    let tries = 0
    const t = setInterval(() => {
      const el = document.getElementById('service-reminders')
      if (el) { setTimeout(() => el.scrollIntoView({ block: 'start' }), 100); clearInterval(t) } else if (++tries > 20) clearInterval(t)
    }, 150)
    return () => clearInterval(t)
  }, [ctx.focus])

  const listed = items.filter(i => !i.section)
  const hasAppr = role !== 'op' && role !== 'mech' && role !== 'admin' && role !== 'aud'
  const branch = ctx.focus?.startsWith('branch:') ? ctx.focus.slice(7) : undefined
  const focusId = ctx.focus && !branch && ctx.focus !== 'service' && !ctx.focus.startsWith('move:') ? ctx.focus : undefined
  const tiles: { k: FocusKind; n: number }[] = KIND_ORDER.map(k => ({ k, n: counts[k] }))
  const nothing = listed.length === 0 && !hasSvc

  return (
    <Shell role={role} active="focus">
      <PageHeader
        title="Focus Point"
        sub={<>Wednesday 20 Jan 2027 · <b className="text-ink">{counts.emergency + counts.approval + counts.action} need you</b>{counts.emergency > 0 && <>, <span className="font-semibold text-alert">{counts.emergency} emergency</span></>}. Everything here opens the record it is about.</>}
        actions={<Button icon={dock.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />} onClick={() => { focusDock.set(d => ({ ...d, pinned: !d.pinned, open: false })); ctx.toast(dock.pinned ? 'Focus Point is no longer docked.' : 'Focus Point is docked beside every screen on wide displays. A button on smaller screens opens it. Unpin from its header.', 'info') }}>{dock.pinned ? 'Unpin from the side' : 'Dock on every screen'}</Button>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map(({ k, n }) => {
          const m = KINDS[k], on = view === k
          return (
            <button key={k} onClick={() => setView(on ? 'all' : k)} aria-pressed={on} className={`flex items-center gap-2.5 rounded-[16px] border p-3 text-start transition-colors sm:gap-3 sm:p-4 ${on ? 'border-primary bg-primary-tint/50' : 'border-line bg-card hover:bg-page'}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full sm:h-11 sm:w-11 ${m.chip}`}><m.Icon className="h-4 w-4 sm:h-5 sm:w-5" /></span>
              <span className="min-w-0"><span className="tabular block text-[26px] font-semibold leading-7">{n}</span><span className="block text-[13px] font-medium">{m.label}</span></span>
            </button>
          )
        })}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented size="sm" value={view} onChange={setView} options={[{ value: 'all', label: 'Everything' }, ...KIND_ORDER.map(k => ({ value: k, label: KINDS[k].label }))]} />
      </div>

      {nothing && <Card><p className="flex items-center gap-2 text-[14px] text-muted"><CircleCheck className="h-5 w-5 text-finance" />Nothing needs you right now, {person}.</p></Card>}

      <div className="space-y-6">
        {KIND_ORDER.filter(k => view === 'all' || view === k).map(k => {
          const rows = listed.filter(i => i.kind === k)
          const m = KINDS[k]
          const cap = more[k] ? rows.length : 6
          return (
            <React.Fragment key={k}>
              {k === 'approval' && hasSvc && (view === 'all' || view === 'approval' || view === 'action') && <><MoveRequests role={role as 'wm' | 'rm' | 're'} focusId={ctx.focus} /><ServiceRequests role={role as 'wm' | 'rm' | 're'} /></>}
              {k === 'approval' && hasAppr && (view === 'all' || view === 'approval') && <ApprovalsSection role={role} focusId={focusId} tab={ctx.tab} branch={branch} />}
              {rows.length > 0 && (
                <Card pad={false}>
                  <div className="flex items-center gap-3 px-5 pb-1 pt-5">
                    <span className={`grid h-8 w-8 place-items-center rounded-full ${m.chip}`}><m.Icon className="h-4 w-4" /></span>
                    <div className="me-auto"><h3 className="text-[15px] font-semibold">{m.label} <span className="text-muted">· {rows.length}</span></h3><p className="text-[12px] text-muted">{m.sub}</p></div>
                  </div>
                  <ul className="divide-y divide-line px-2 pb-2">{rows.slice(0, cap).map(i => <li key={i.id}><FocusRow item={i} /></li>)}</ul>
                  {rows.length > 6 && <button onClick={() => setMore(x => ({ ...x, [k]: !x[k] }))} className="mx-5 mb-4 text-[13px] font-medium text-primary hover:underline">{more[k] ? 'Show fewer' : `Show all ${rows.length}`}</button>}
                </Card>
              )}
            </React.Fragment>
          )
        })}
      </div>
    </Shell>
  )
}

export const args = {}
