// A person's history: what happened to their work, newest first, grouped by day. Used in the ERP (HS01) and on the phone.
import React, { useState } from 'react'
import { Truck, CalendarClock, Wrench, ClipboardCheck, Gauge, History } from 'lucide-react'
import { useActivity, actFor, type ActKind, type Act } from './activity'

export const KIND_LABEL: Record<ActKind, string> = { work: 'Work days', move: 'Moves', service: 'Service', job: 'Jobs', test: 'Tests' }
const KIND_ICON: Record<ActKind, React.ComponentType<{ className?: string }>> = { work: Gauge, move: Truck, service: CalendarClock, job: Wrench, test: ClipboardCheck }
const TONE: Record<Act['tone'], string> = { green: 'bg-finance-tint text-finance', amber: 'bg-workshop-tint text-workshop-ink', red: 'bg-alert-tint text-alert-ink', blue: 'bg-primary-tint text-primary', grey: 'bg-page text-muted' }

export function HistoryList({ name, mobile = false }: { name: string; mobile?: boolean }) {
  const mine = actFor(useActivity(), name)
  const [kind, setKind] = useState<'all' | ActKind>('all')
  const kinds = Array.from(new Set(mine.map(a => a.kind)))
  const list = mine.filter(a => kind === 'all' || a.kind === kind)
  const days = Array.from(new Set(list.map(a => a.day)))
  const t = mobile ? { p: 'text-[16px]', s: 'text-[13px]' } : { p: 'text-[14px]', s: 'text-[12px]' }
  return (
    <div>
      {kinds.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(['all', ...kinds] as const).map(k => (
            <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`rounded-full border font-medium ${mobile ? 'min-h-10 px-4 text-[14px]' : 'px-3 py-1 text-[12px]'} ${kind === k ? 'border-primary bg-primary-tint text-primary' : 'border-line bg-card text-muted'}`}>{k === 'all' ? `All · ${mine.length}` : `${KIND_LABEL[k]} · ${mine.filter(a => a.kind === k).length}`}</button>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <p className="flex flex-col items-center gap-2 rounded-[18px] bg-card px-6 py-12 text-center text-[14px] text-muted"><History className="h-6 w-6 text-faint" />Nothing here yet. Your work will be listed as it happens.</p>
      ) : days.map(d => (
        <section key={d} className="mb-4">
          <h3 className={`mb-1.5 font-semibold text-muted ${t.s}`}>{d}</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-[18px] border border-line/70 bg-card">
            {list.filter(a => a.day === d).map(a => {
              const I = KIND_ICON[a.kind]
              return (
                <li key={a.id} className="flex items-start gap-3 px-3.5 py-3">
                  <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${TONE[a.tone]}`}><I className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1"><span className={`block ${t.p}`}>{a.text}</span><span className={`mt-0.5 block text-muted ${t.s}`}>{a.at} · {[a.asset, a.ref].filter(Boolean).join(' · ')} · {KIND_LABEL[a.kind]}</span></span>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
