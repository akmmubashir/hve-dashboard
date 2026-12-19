// Card / list switch for record pages. The choice is remembered per page; a phone starts in cards.
import React, { useCallback, useEffect, useId, useState } from 'react'
import { motion } from 'framer-motion'
import { LayoutGrid, List } from 'lucide-react'

export type ViewMode = 'cards' | 'list'
const KEY = 'affa:view:'

/** True on a phone-width screen; tables are unreadable there, so lists turn into cards. */
export function usePhone() {
  const [p, setP] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768)
  useEffect(() => { const q = window.matchMedia('(max-width: 767px)'); const f = () => setP(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f) }, [])
  return p
}

export function useView(page: string, fallback?: ViewMode): [ViewMode, (v: ViewMode) => void] {
  const [v, setV] = useState<ViewMode>(() => {
    try { const s = localStorage.getItem(KEY + page); if (s === 'cards' || s === 'list') return s } catch { /* ignore */ }
    return fallback ?? (typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'list')
  })
  const set = useCallback((n: ViewMode) => { setV(n); try { localStorage.setItem(KEY + page, n) } catch { /* ignore */ } }, [page])
  const phone = usePhone()
  return [phone ? 'cards' : v, set]
}

/** Two icon buttons in a small track; the green pill slides between them. */
export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  const uid = useId()
  const opts: { v: ViewMode; label: string; Icon: typeof List }[] = [{ v: 'cards', label: 'Card view', Icon: LayoutGrid }, { v: 'list', label: 'List view', Icon: List }]
  return (
    <div className="hidden shrink-0 gap-1 rounded-[12px] bg-page p-1 md:inline-flex" role="group" aria-label="View">
      {opts.map(o => (
        <button key={o.v} type="button" aria-label={o.label} title={o.label} aria-pressed={value === o.v} onClick={() => onChange(o.v)}
          className={`relative grid h-8 w-9 place-items-center rounded-[9px] transition-colors ${value === o.v ? 'text-white' : 'text-muted hover:text-ink'}`}>
          {value === o.v && <motion.span layoutId={`vt-${uid}`} className="absolute inset-0 rounded-[9px] bg-primary shadow-sm shadow-primary/30" transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} />}
          <o.Icon className="relative h-4 w-4" />
        </button>
      ))}
    </div>
  )
}

export type RecCard = {
  key: string; title: React.ReactNode; sub?: React.ReactNode; lead?: React.ReactNode; badge?: React.ReactNode
  fields: [string, React.ReactNode][]; foot?: React.ReactNode; onClick?: () => void; tone?: 'alert'
}

/** One card per record: picture and name on top, a few label/value pairs, an optional footer. */
export function RecordCards({ items, empty }: { items: RecCard[]; empty?: React.ReactNode }) {
  if (!items.length) return <>{empty ?? null}</>
  return (
    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
      {items.map(c => {
        const Tag = c.onClick ? 'button' : 'div'
        return (
          <Tag key={c.key} {...(c.onClick ? { onClick: c.onClick, type: 'button' as const } : {})}
            className={`flex min-w-0 flex-col rounded-[18px] border bg-card p-4 text-start transition-[border-color,box-shadow] ${c.tone === 'alert' ? 'border-alert/40' : 'border-line'} ${c.onClick ? 'hover:border-primary hover:shadow-[var(--shadow-soft)]' : ''}`}>
            <span className="flex items-start gap-3">
              {c.lead}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold leading-5 text-ink">{c.title}</span>
                {c.sub && <span className="mt-0.5 block truncate text-[12px] text-muted">{c.sub}</span>}
              </span>
              {c.badge}
            </span>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-[13px]">
              {c.fields.map(([l, v]) => (
                <div key={l} className="min-w-0"><dt className="text-[11px] font-medium text-muted">{l}</dt><dd className="mt-0.5 min-w-0 break-words font-medium text-ink">{v}</dd></div>
              ))}
            </dl>
            {c.foot && <span className="mt-3 block border-t border-line pt-3">{c.foot}</span>}
          </Tag>
        )
      })}
    </div>
  )
}

/** Right-aligned strip that holds the toggle above a list. */
export function ViewBar({ value, onChange, children }: { value: ViewMode; onChange: (v: ViewMode) => void; children?: React.ReactNode }) {
  return <div className="hidden items-center justify-end gap-3 px-4 pb-3 sm:px-6 md:flex">{children}<ViewToggle value={value} onChange={onChange} /></div>
}
