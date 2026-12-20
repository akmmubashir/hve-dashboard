import React, { useState } from 'react'
import { BellOff, Circle, CheckCheck } from 'lucide-react'
import { MobileShell, useMobile } from '../../../shared/affa/mobile'
import { useNotifications, markRead, CATS } from '../../../shared/affa/notifications'
import { HistoryList } from '../../../shared/affa/historyView'

/** NT · Phone: what is new for me (notifications) and what already happened (history). */
export default function Activity() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const role = m.me?.role === 'mech' ? 'mech' : 'op'
  const name = m.me?.name ?? 'Sunil Thomas'
  const { notes, unread, read } = useNotifications(role, name)
  const [tab, setTab] = useState<'new' | 'history'>('new')
  const tabBtn = (k: 'new' | 'history', label: string, n?: number) => (
    <button onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] text-[16px] font-semibold ${tab === k ? 'bg-primary text-white' : 'bg-card text-ink ring-1 ring-line'}`}>{label}{!!n && <span className="tabular rounded-full bg-alert px-2 text-[12px] font-bold text-white">{n}</span>}</button>
  )
  return (
    <MobileShell back title={ar ? 'الإشعارات والسجل' : 'Notifications & history'} sub={name}>
      <div className="mb-4 flex gap-2">{tabBtn('new', ar ? 'الإشعارات' : 'Notifications', unread)}{tabBtn('history', ar ? 'السجل' : 'History')}</div>
      {tab === 'history' ? <HistoryList name={name} mobile /> : (
        <>
          {unread > 0 && <button onClick={() => markRead(notes.map(n => n.id))} className="mb-3 flex min-h-11 items-center gap-2 text-[15px] font-semibold text-primary"><CheckCheck className="h-4 w-4" />{ar ? 'تعليم الكل كمقروء' : 'Mark all as read'}</button>}
          {notes.length === 0 ? <p className="flex flex-col items-center gap-2 rounded-[18px] bg-card px-6 py-12 text-center text-[15px] text-muted"><BellOff className="h-6 w-6 text-faint" />{ar ? 'لا جديد' : 'Nothing new.'}</p> : (
            <ul className="divide-y divide-line overflow-hidden rounded-[18px] border border-line/70 bg-card">
              {notes.map(n => {
                const c = CATS[n.cat], isRead = read.includes(n.id)
                return (
                  <li key={n.id}>
                    <button onClick={() => { markRead([n.id]); m.go(n.to === 'HS01' ? 'NT' : role === 'mech' ? 'M03' : 'M01'); if (n.to === 'HS01') setTab('history') }} className="flex w-full items-start gap-3 px-3.5 py-3.5 text-start">
                      <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full ${c.chip}`}><c.Icon className="h-5 w-5" /></span>
                      <span className="min-w-0 flex-1"><span className={`block text-[16px] ${isRead ? 'text-muted' : 'font-semibold'}`}>{n.title}</span>{n.sub && <span className="block text-[14px] text-muted">{n.sub}</span>}<span className="mt-0.5 block text-[12px] text-faint">{c.label} · {n.when}</span></span>
                      {!isRead && <Circle className="mt-2 h-3 w-3 shrink-0 fill-primary text-primary" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </MobileShell>
  )
}

export const args = {}
