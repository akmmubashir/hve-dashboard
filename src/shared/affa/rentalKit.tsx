import React, { useId } from 'react'
import { usePhone } from './view'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X } from 'lucide-react'
import { inputCls, PhoneSelect } from './ui'

/** Counted filter tabs: one rounded track, a white pill slides to the chosen tab, each count is a small badge. */
export function CountChips<T extends string>({ items, value, onChange }: { items: { value: T; label: string; count: number; tone?: 'alert' | 'warn' }[]; value: T; onChange: (v: T) => void }) {
  const uid = useId()
  const phone = usePhone()
  if (phone) return (
    <PhoneSelect value={value} onChange={v => onChange(v as T)} options={items.map(i => ({ value: i.value, label: `${i.label} (${i.count})` }))} />
  )
  return (
    <>
    <div className="hidden max-w-full gap-1 rounded-[16px] border border-line bg-card p-1 sm:flex sm:overflow-x-auto sm:[scrollbar-width:none]" role="tablist">
      {items.map(i => {
        const on = i.value === value
        const countTone = on ? 'bg-primary text-white' : i.tone === 'alert' ? 'bg-alert-tint text-alert-ink' : i.tone === 'warn' ? 'bg-workshop-tint text-workshop-ink' : 'bg-border/70 text-muted'
        return (
          <button key={i.value} role="tab" aria-selected={on} onClick={() => onChange(i.value)}
            className={`relative inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-[12px] px-3.5 text-[13px] font-semibold transition-colors ${on ? 'text-primary-strong' : 'text-muted hover:text-ink'}`}>
            {on && <motion.span layoutId={`cc-${uid}`} className="absolute inset-0 rounded-[12px] bg-primary-tint ring-1 ring-primary/30" transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} />}
            <span className="relative">{i.label}</span>
            <span className={`tabular relative rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-4 ${countTone}`}>{i.count}</span>
          </button>
        )
      })}
    </div>
    </>
  )
}

export function SearchBox({ value, onChange, placeholder, className = 'w-full sm:w-56' }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} h-9 ps-8 text-[13px]`} />
    </div>
  )
}

/** Table header row in the house style. `end` lists headers that align right (money, hours). */
export function THead({ cols, end = [] }: { cols: string[]; end?: string[] }) {
  return (
    <thead>
      <tr className="border-y border-line bg-page/60 text-[12px] text-muted">
        {cols.map((h, i) => <th key={h + i} className={`px-4 py-3 font-medium first:ps-6 last:pe-6 ${end.includes(h) ? 'text-end' : 'text-start'}`}>{h}</th>)}
      </tr>
    </thead>
  )
}

/** Shown in place of rows when the active filter leaves nothing. */
export function NoMatch({ text, onClear }: { text: string; onClear?: () => void }) {
  return (
    <div className="grid place-items-center px-6 py-14 text-center">
      <p className="text-[14px] font-medium">{text}</p>
      {onClear && <button onClick={onClear} className="mt-2 text-[13px] font-medium text-rental hover:underline">Clear filter</button>}
    </div>
  )
}

/** Record side panel: opens from the inline-end edge, keeps the list in view. */
export function Drawer({ open, onClose, title, sub, children, footer, width = 520 }: { open: boolean; onClose: () => void; title: React.ReactNode; sub?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex justify-end bg-[#111827]/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose}>
          <motion.aside
            role="dialog"
            aria-modal
            onClick={e => e.stopPropagation()}
            initial={{ x: 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 32, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="flex h-full w-full flex-col bg-card shadow-2xl"
            style={{ maxWidth: width }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line p-5 sm:p-6">
              <div className="min-w-0">
                <h2 className="text-[18px] font-semibold leading-7">{title}</h2>
                {sub && <div className="mt-1 text-[13px] text-muted">{sub}</div>}
              </div>
              <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-page"><X className="h-5 w-5" /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line p-4">{footer}</div>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Label / value list used inside drawers. */
export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-line rounded-[12px] border border-line">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5 text-[13px]">
          <dt className="shrink-0 text-muted">{k}</dt>
          <dd className="min-w-0 text-end font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A summary figure that is also a filter: big number, label, optional note. */
export function StatButton({ label, value, note, onClick, active, tone = 'ink' }: { label: string; value: React.ReactNode; note?: string; onClick?: () => void; active?: boolean; tone?: 'ink' | 'alert' | 'warn' | 'rental' }) {
  const color = { ink: 'text-ink', alert: 'text-alert', warn: 'text-workshop-ink', rental: 'text-rental' }[tone]
  return (
    <button disabled={!onClick} onClick={onClick} className={`min-w-0 rounded-[14px] border px-4 py-3 text-start transition-[background-color,border-color] duration-150 ${active ? 'border-rental-line bg-rental-tint' : 'border-line bg-card hover:border-border'}`}>
      <p className="text-[12px] font-medium text-muted">{label}</p>
      <p className={`tabular mt-0.5 text-[22px] font-semibold leading-8 ${color}`}>{value}</p>
      {note && <p className="truncate text-[11px] text-muted">{note}</p>}
    </button>
  )
}

export const STATES = ['ready', 'loading', 'empty', 'nodata', 'error', 'denied']
