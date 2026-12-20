// Building blocks for the Operator and Mechanic pages (office screens) and the Hours page of the phone app.
import React from 'react'
import { Check } from 'lucide-react'

/** Sample week of hours, Sun to Thu. Today is Wednesday (index 3); later days are plans. */
export const OP_WEEK: [string, number][] = [['Sun', 9], ['Mon', 9.5], ['Tue', 10], ['Wed', 10], ['Thu', 0]]
export const MECH_WEEK: [string, number][] = [['Sun', 8], ['Mon', 9], ['Tue', 9.5], ['Wed', 8.5], ['Thu', 6]]
export const TODAY_INDEX = 3

const GRADIENT = 'bg-[linear-gradient(135deg,#064E3B,#047857_65%,#059669)]'

/** The green banner at the top of an Operator or Mechanic page: who, when, and the few facts worth a glance. */
export function DayBanner({ eyebrow, title, sub, chips, actions }: { eyebrow: string; title: string; sub: React.ReactNode; chips?: { icon?: React.ReactNode; label: string }[]; actions?: React.ReactNode }) {
  return (
    <section className={`relative mb-6 overflow-hidden rounded-[24px] ${GRADIENT} p-6 text-white shadow-[0_18px_40px_-24px_rgba(4,120,87,.9)] sm:p-7`}>
      <span aria-hidden className="pointer-events-none absolute -end-10 -top-16 h-56 w-56 rounded-full border-[28px] border-white/[.07]" />
      <span aria-hidden className="pointer-events-none absolute -bottom-24 end-24 h-48 w-48 rounded-full bg-white/[.05]" />
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[.08em] text-white/70">{eyebrow}</p>
          <h1 className="mt-1 text-[28px] font-semibold leading-9 tracking-tight">{title}</h1>
          <p className="mt-1 max-w-xl text-[14px] text-white/80">{sub}</p>
          {chips && chips.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {chips.map(c => <span key={c.label} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-medium backdrop-blur-sm">{c.icon}{c.label}</span>)}
            </div>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 [&_button]:border-white/25 [&_button]:bg-white/15 [&_button]:text-white [&_button]:backdrop-blur-sm [&_button:hover]:bg-white/25">{actions}</div>}
      </div>
    </section>
  )
}

const TILE = {
  primary: 'bg-primary-tint text-primary',
  blue: 'bg-rental-tint text-rental',
  amber: 'bg-workshop-tint text-workshop',
  green: 'bg-finance-tint text-finance',
  red: 'bg-alert-tint text-alert',
} as const
export type TileTone = keyof typeof TILE

/** One headline number with an icon. Clicking it scrolls to, or opens, the thing it counts. */
export function StatTile({ icon, label, value, sub, tone = 'primary', onClick }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: TileTone; onClick?: () => void }) {
  return (
    <button disabled={!onClick} onClick={onClick} className="group flex min-w-0 flex-col items-start gap-2.5 rounded-[18px] border border-line bg-card p-3.5 text-start shadow-[var(--shadow-soft)] transition-[transform,box-shadow] duration-150 sm:flex-row sm:items-center sm:gap-3.5 sm:p-4 enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_8px_24px_-12px_rgba(16,24,40,.2)]">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] ${TILE[tone]}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-[12px] font-medium text-muted">{label}</span>
        <span className="tabular block truncate text-[22px] font-semibold leading-7">{value}</span>
        {sub && <span className="block truncate text-[12px] text-muted">{sub}</span>}
      </span>
    </button>
  )
}

/** Steps of a day or a job: finished ones tick, the next one is highlighted. */
export function FlowSteps({ steps }: { steps: { label: string; done: boolean }[] }) {
  const at = steps.findIndex(s => !s.done)
  return (
    <ol className="flex items-start" aria-label="Progress">
      {steps.map((s, i) => {
        const on = i === at
        return (
          <li key={s.label} className="relative flex min-w-0 flex-1 flex-col items-center text-center" aria-current={on ? 'step' : undefined}>
            {i > 0 && <span aria-hidden className={`absolute end-1/2 top-3.5 h-0.5 w-full ${steps[i - 1].done ? 'bg-finance' : 'bg-line'}`} />}
            <span className={`relative z-10 grid h-7 w-7 place-items-center rounded-full text-[12px] font-bold ${s.done ? 'bg-finance text-white' : on ? 'bg-primary text-white ring-4 ring-primary/20' : 'bg-page text-muted ring-1 ring-line'}`}>{s.done ? <Check className="h-4 w-4" /> : i + 1}</span>
            <span className={`mt-1.5 px-1 text-[12px] leading-4 ${on ? 'font-semibold text-ink' : 'text-muted'}`}>{s.label}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** A week of hours as columns. Days after today are plans and drawn fainter. */
export function WeekChart({ days, max, limit, color = 'var(--color-primary)', height = 132 }: { days: [string, number][]; max: number; limit?: number; color?: string; height?: number }) {
  return (
    <div className="flex items-end gap-2.5" style={{ height }} role="img" aria-label={days.map(([d, h]) => `${d} ${h || 'none'}`).join(', ')}>
      {days.map(([d, h], i) => {
        const over = limit !== undefined && h > limit
        const future = i > TODAY_INDEX
        const pct = Math.max(h ? 6 : 0, Math.min(100, (h / max) * 100))
        return (
          <div key={d} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            <span className="tabular text-[11px] font-semibold text-muted">{h ? h : '—'}</span>
            <div className="flex w-full flex-1 items-end rounded-[8px] bg-page">
              <div className="w-full rounded-[8px] transition-[height] duration-500" style={{ height: `${pct}%`, background: over ? 'var(--color-alert)' : color, opacity: future ? 0.4 : 1 }} />
            </div>
            <span className={`text-[12px] ${i === TODAY_INDEX ? 'font-bold text-ink' : 'text-muted'}`}>{d}</span>
          </div>
        )
      })}
    </div>
  )
}
