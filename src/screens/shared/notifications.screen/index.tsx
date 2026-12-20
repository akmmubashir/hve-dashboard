import React, { useState } from 'react'
import { BellOff, CheckCheck, ChevronRight, Circle, CircleCheck } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Segmented } from '../../../shared/affa/ui'
import { useAffa, type Role } from '../../../shared/affa/context'
import { useNotifications, markRead, markUnread, CATS, type NoteCat } from '../../../shared/affa/notifications'

/** NT01 — every notification for the signed-in role. The bell shows the latest few and links here. */
export default function Notifications() {
  const ctx = useAffa()
  const role = (ctx.role ?? 'gm') as Role
  const { notes, unread, read } = useNotifications(role)
  const [view, setView] = useState<'all' | 'unread'>('all')
  const [cat, setCat] = useState<'all' | NoteCat>('all')
  const cats = Array.from(new Set(notes.map(n => n.cat)))
  const list = notes.filter(n => (view === 'all' || !read.includes(n.id)) && (cat === 'all' || n.cat === cat))

  return (
    <Shell role={role} active="notifications">
      <PageHeader
        title="Notifications"
        sub={<>{notes.length} in total · <b className="text-ink">{unread} unread</b>. Select one to open the record it is about.</>}
        actions={<Button icon={<CheckCheck className="h-4 w-4" />} disabled={unread === 0} onClick={() => { markRead(notes.map(n => n.id)); ctx.toast('All notifications marked as read.', 'info') }}>Mark all as read</Button>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented size="sm" value={view} onChange={setView} options={[{ value: 'all', label: `All · ${notes.length}` }, { value: 'unread', label: `Unread · ${unread}` }]} />
        {cats.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {(['all', ...cats] as const).map(c => (
              <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`rounded-full border px-3 py-1 text-[12px] font-medium ${cat === c ? 'border-primary bg-primary-tint text-primary' : 'border-line text-muted hover:bg-page'}`}>{c === 'all' ? 'Every kind' : CATS[c].label}</button>
            ))}
          </div>
        )}
      </div>

      <Card pad={false}>
        {list.length === 0 ? (
          <p className="flex flex-col items-center gap-2 px-6 py-14 text-center text-[14px] text-muted"><BellOff className="h-6 w-6 text-faint" />{notes.length === 0 ? 'Nothing has come in yet.' : 'No notifications match this filter.'}</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map(n => {
              const c = CATS[n.cat], isRead = read.includes(n.id)
              return (
                <li key={n.id} className="group flex items-start gap-2 px-3 py-1">
                  <button onClick={() => { markRead([n.id]); ctx.navigate(n.to, n.opts) }} className="flex min-w-0 flex-1 items-start gap-3 rounded-[12px] px-2 py-3 text-start hover:bg-page">
                    <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${c.chip}`}><c.Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className={`block text-[14px] ${isRead ? 'font-normal text-muted' : 'font-semibold'}`}>{n.title}</span>
                      {n.sub && <span className="block text-[12px] text-muted">{n.sub}</span>}
                      <span className="mt-0.5 block text-[11px] text-faint">{c.label} · {n.when}</span>
                    </span>
                    <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-faint rtl:rotate-180" />
                  </button>
                  <button onClick={() => (isRead ? markUnread(n.id) : markRead([n.id]))} aria-label={isRead ? 'Mark as unread' : 'Mark as read'} title={isRead ? 'Mark as unread' : 'Mark as read'} className="mt-3 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-page">
                    {isRead ? <CircleCheck className="h-4 w-4" /> : <Circle className="h-4 w-4 fill-primary text-primary" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </Shell>
  )
}

export const args = {}
