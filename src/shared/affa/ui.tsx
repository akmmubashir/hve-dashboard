import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Check, Clock, Lock, X, Truck, Wrench, Bookmark, Archive, TriangleAlert, CircleCheck, CloudOff,
  Cloud, PackageCheck, Package, AlarmClock, Pencil, GitMerge, ArrowUpRight, ArrowDownRight, ChevronRight,
  RefreshCw, ShieldOff, Inbox, Database, EyeOff, MoreVertical,
} from 'lucide-react'
import { PEOPLE, initials } from './data'

/* ---------- Card ---------- */

export function Card({ children, className = '', pad = true, ...rest }: { children: React.ReactNode; className?: string; pad?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`rounded-[16px] border border-line bg-card shadow-[var(--shadow-soft)] ${pad ? 'p-5 sm:p-6' : ''} ${className}`}>
      {children}
    </div>
  )
}

export function CardHeader({ title, sub, action, onViewAll, icon }: { title: React.ReactNode; sub?: React.ReactNode; action?: React.ReactNode; onViewAll?: () => void; icon?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2.5">
        {icon}
        <div className="min-w-0">
          <h3 className="text-[16px] font-semibold leading-6 text-ink">{title}</h3>
          {sub && <p className="mt-0.5 text-[12px] font-medium text-muted">{sub}</p>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {action}
        {onViewAll && (
          <button onClick={onViewAll} className="rounded-lg bg-page px-3 py-1.5 text-[12px] font-medium text-ink transition-colors hover:bg-border">
            View all
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- Buttons ---------- */

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success'; size?: 'sm' | 'md' | 'lg'; icon?: React.ReactNode }

export function Button({ variant = 'secondary', size = 'md', icon, className = '', children, ...rest }: BtnProps) {
  const v = {
    primary: 'bg-primary text-white hover:bg-primary-strong border border-primary',
    secondary: 'bg-card text-ink border border-border hover:bg-page',
    ghost: 'bg-transparent text-ink border border-transparent hover:bg-page',
    danger: 'bg-card text-alert border border-alert-line hover:bg-alert-tint',
    success: 'bg-finance text-white border border-finance hover:bg-finance-ink',
  }[variant]
  const s = { sm: 'h-8 px-3 text-[12px]', md: 'h-10 px-4 text-[14px]', lg: 'h-12 px-5 text-[15px]' }[size]
  return (
    <button
      data-variant={variant}
      {...rest}
      className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}
    >
      {icon}
      {children}
    </button>
  )
}

/* ---------- Pills ---------- */

const TONES = {
  green: 'bg-finance-tint text-finance-ink ring-finance-line',
  blue: 'bg-rental-tint text-rental-ink ring-rental-line',
  indigo: 'bg-primary-tint text-primary-strong ring-primary-line',
  amber: 'bg-workshop-tint text-workshop-ink ring-workshop-line',
  red: 'bg-alert-tint text-alert-ink ring-alert-line',
  grey: 'bg-line text-muted ring-line',
  slate: 'bg-slate-tint text-slate ring-slate-line',
  violet: 'bg-fleet-tint text-fleet-ink ring-fleet-line',
}
export type Tone = keyof typeof TONES

export function Pill({ tone = 'grey', icon, children, className = '' }: { tone?: Tone; icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium leading-none ring-1 ring-inset ${TONES[tone]} ${className}`}>
      {icon}
      {children}
    </span>
  )
}

const STATUS: Record<string, { tone: Tone; label: string; Icon: React.ComponentType<{ className?: string }> }> = {
  available: { tone: 'green', label: 'Available', Icon: CircleCheck },
  onrent: { tone: 'blue', label: 'On rent', Icon: Truck },
  reserved: { tone: 'indigo', label: 'Reserved', Icon: Bookmark },
  workshop: { tone: 'amber', label: 'In workshop', Icon: Wrench },
  breakdown: { tone: 'red', label: 'Breakdown', Icon: TriangleAlert },
  retired: { tone: 'grey', label: 'Retired', Icon: Archive },
  draft: { tone: 'grey', label: 'Draft', Icon: Pencil },
  pending: { tone: 'amber', label: 'Pending', Icon: Clock },
  approved: { tone: 'green', label: 'Approved', Icon: Check },
  rejected: { tone: 'red', label: 'Rejected', Icon: X },
  locked: { tone: 'slate', label: 'Locked', Icon: Lock },
  received: { tone: 'green', label: 'Received', Icon: PackageCheck },
  partial: { tone: 'amber', label: 'Partial', Icon: Package },
  overdue: { tone: 'red', label: 'Overdue', Icon: AlarmClock },
  synced: { tone: 'green', label: 'Synced', Icon: Cloud },
  unsynced: { tone: 'amber', label: 'Unsynced', Icon: CloudOff },
  conflict: { tone: 'red', label: 'Conflict', Icon: GitMerge },
}
export type StatusKey = keyof typeof STATUS

export function Status({ s, label }: { s: StatusKey | string; label?: string }) {
  const d = STATUS[s] ?? STATUS.draft
  return <Pill tone={d.tone} icon={<d.Icon className="h-3.5 w-3.5" />}>{label ?? d.label}</Pill>
}

export function Delta({ v, suffix = 'vs last month', good = 'up' }: { v: number; suffix?: string; good?: 'up' | 'down' }) {
  const up = v >= 0
  const positive = good === 'up' ? up : !up
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-muted">
      <span className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold ${positive ? 'bg-finance-tint text-finance-ink' : 'bg-alert-tint text-alert-ink'}`}>
        {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
        {Math.abs(v).toFixed(1)}%
      </span>
      {suffix}
    </span>
  )
}

/* ---------- KPI card ---------- */

const KPI_TINT = {
  rental: { bg: 'bg-rental-tint', chip: 'bg-card text-rental', line: '#2563EB' },
  workshop: { bg: 'bg-workshop-tint', chip: 'bg-card text-workshop', line: '#D97706' },
  finance: { bg: 'bg-finance-tint', chip: 'bg-card text-finance', line: '#16A34A' },
  fleet: { bg: 'bg-fleet-tint', chip: 'bg-card text-fleet', line: '#7C3AED' },
  alert: { bg: 'bg-alert-tint', chip: 'bg-card text-alert', line: '#DC2626' },
  primary: { bg: 'bg-primary-tint', chip: 'bg-card text-primary', line: '#047857' },
  neutral: { bg: 'bg-card', chip: 'bg-page text-ink', line: '#6B7280' },
}
export type KpiTint = keyof typeof KPI_TINT

export function KpiCard({ tint = 'primary', icon, label, value, basis, delta, deltaGood, deltaSuffix, spark, onClick, foot }: {
  tint?: KpiTint; icon: React.ReactNode; label: string; value: React.ReactNode; basis?: string; delta?: number; deltaGood?: 'up' | 'down'; deltaSuffix?: string; spark?: number[]; onClick?: () => void; foot?: React.ReactNode
}) {
  const t = KPI_TINT[tint]
  return (
    <button
      disabled={!onClick}
      onClick={onClick}
      className={`group flex min-w-0 flex-col [container-type:inline-size] rounded-[16px] border border-line ${t.bg} p-5 text-start shadow-[var(--shadow-soft)] transition-[transform,box-shadow] duration-150 ease-out enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_6px_20px_rgba(16,24,40,0.08)] focus-visible:outline-2 focus-visible:outline-primary`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`grid h-10 w-10 place-items-center rounded-full ${t.chip} shadow-sm`}>{icon}</span>
        {onClick && <ChevronRight className="h-4 w-4 text-faint opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />}
      </div>
      <p className="mt-3 text-[12px] font-medium text-muted">{label}</p>
      <p className="tabular mt-1 overflow-hidden whitespace-nowrap text-[clamp(16px,11.5cqi,24px)] font-semibold leading-8 text-ink">{value}</p>
      {basis && <p className="mt-0.5 text-[11px] text-muted">{basis}</p>}
      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <div className="min-w-0">{delta !== undefined ? <Delta v={delta} good={deltaGood} suffix={deltaSuffix} /> : foot}</div>
        {spark && <Sparkline data={spark} color={t.line} />}
      </div>
    </button>
  )
}

export function Sparkline({ data, color = '#047857', w = 72, h = 28 }: { data: number[]; color?: string; w?: number; h?: number }) {
  const min = Math.min(...data), max = Math.max(...data)
  const pts = data.map((d, i) => [(i / (data.length - 1)) * w, h - 3 - ((d - min) / (max - min || 1)) * (h - 6)])
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')
  return (
    <svg width={w} height={h} className="shrink-0" aria-hidden>
      <path d={path} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ---------- Avatar & thumbnails ---------- */

export function Avatar({ who, name, size = 32, color }: { who?: string; name?: string; size?: number; color?: string }) {
  const p = who ? PEOPLE[who] : undefined
  const n = name ?? p?.name ?? '?'
  const c = color ?? p?.color ?? '#6B7280'
  return (
    <span
      title={n}
      className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-card"
      style={{ width: size, height: size, background: c, fontSize: Math.max(10, size * 0.36) }}
    >
      {initials(n)}
    </span>
  )
}

export function Thumb({ src, size = 40, alt = '' }: { src: string; size?: number; alt?: string }) {
  return <img src={src} alt={alt} className="shrink-0 rounded-[10px] object-cover" style={{ width: size * 1.3, height: size }} />
}

export function IconChip({ children, tone = 'primary', size = 36 }: { children: React.ReactNode; tone?: KpiTint; size?: number }) {
  const map = { rental: 'bg-rental-tint text-rental', workshop: 'bg-workshop-tint text-workshop', finance: 'bg-finance-tint text-finance', fleet: 'bg-fleet-tint text-fleet', alert: 'bg-alert-tint text-alert', primary: 'bg-primary-tint text-primary', neutral: 'bg-page text-ink' }
  return <span className={`grid shrink-0 place-items-center rounded-full ${map[tone]}`} style={{ width: size, height: size }}>{children}</span>
}

/* ---------- Tabs ---------- */

export function Tabs({ tabs, value, onChange }: { tabs: string[]; value: string; onChange: (t: string) => void }) {
  return (
    <div className="no-scrollbar -mb-px flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map(t => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={`relative shrink-0 whitespace-nowrap px-3 pb-3 pt-1 text-[14px] font-medium transition-colors ${value === t ? 'text-primary' : 'text-muted hover:text-ink'}`}
        >
          {t}
          {value === t && <motion.span layoutId="tab-underline" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} />}
        </button>
      ))}
    </div>
  )
}

export function Segmented<T extends string>({ options, value, onChange, size = 'md' }: { options: { value: T; label: string; disabled?: boolean }[]; value: T; onChange: (v: any) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-[12px] bg-page p-1">
      {options.map(o => (
        <button
          key={o.value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={`whitespace-nowrap rounded-[9px] font-medium transition-[background-color,color,box-shadow] duration-150 ${size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-2 text-[13px]'} ${value === o.value ? 'bg-card text-ink shadow-sm' : 'text-muted hover:text-ink'} disabled:opacity-40`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 ${on ? 'bg-primary' : 'bg-border'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-[inset-inline-start] duration-150 ease-out ${on ? 'start-[22px]' : 'start-0.5'}`} />
    </button>
  )
}

/* ---------- Breadcrumbs ---------- */

export function Breadcrumbs({ items }: { items: { label: string; onClick?: () => void }[] }) {
  return (
    <nav className="flex flex-wrap items-center gap-1 text-[12px] font-medium text-muted">
      {items.map((it, i) => (
        <React.Fragment key={i}>
          {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-faint rtl:rotate-180" />}
          {it.onClick ? (
            <button onClick={it.onClick} className="rounded px-1 hover:bg-page hover:text-ink">{it.label}</button>
          ) : (
            <span className={`px-1 ${i === items.length - 1 ? 'text-ink' : ''}`}>{it.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  )
}

/* ---------- Action centre row ---------- */

export function ActionRow({ icon, tone = 'amber', title, meta, owner, age, action, onAction, reason }: {
  icon: React.ReactNode; tone?: Tone; title: React.ReactNode; meta?: React.ReactNode; owner?: string; age?: string; action: string; onAction?: () => void; reason?: React.ReactNode
}) {
  const chip = { green: 'bg-finance-tint text-finance', blue: 'bg-rental-tint text-rental', indigo: 'bg-primary-tint text-primary', amber: 'bg-workshop-tint text-workshop', red: 'bg-alert-tint text-alert', grey: 'bg-page text-muted', slate: 'bg-slate-tint text-slate', violet: 'bg-fleet-tint text-fleet' }[tone]
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0 sm:flex-nowrap">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${chip}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium leading-5 text-ink">{title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-muted">
          {reason && <span>{reason}</span>}
          {owner && <span>Owner: <span className="font-medium text-ink">{owner}</span></span>}
          {age && <span>· {age}</span>}
          {meta}
        </p>
      </div>
      <Button size="sm" variant="secondary" onClick={onAction} className="ms-auto">
        {action}
        <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
      </Button>
    </div>
  )
}

/* ---------- Data states ---------- */

export type DataState = 'ready' | 'loading' | 'empty' | 'nodata' | 'error' | 'denied'

export function StateGate({ state, children, emptyTitle = 'Nothing here yet', emptyText = 'When records arrive they will appear here.', rows = 6 }: { state: string; children: React.ReactNode; emptyTitle?: string; emptyText?: string; rows?: number }) {
  if (state === 'loading') {
    return (
      <div className="space-y-6" aria-busy>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="skeleton h-36" />)}</div>
        <div className="grid gap-4 lg:grid-cols-3"><div className="skeleton h-64 lg:col-span-2" /><div className="skeleton h-64" /></div>
        <div className="space-y-2">{Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton h-12" />)}</div>
      </div>
    )
  }
  if (state === 'ready') return <>{children}</>
  const cfg = {
    empty: { Icon: Inbox, title: emptyTitle, text: emptyText, tone: 'bg-page text-muted', action: null },
    nodata: { Icon: Database, title: 'No data for this period', text: 'Records before 01 Jan 2027 were not imported from Focus. This is not zero — the value is unknown.', tone: 'bg-slate-tint text-slate', action: null },
    error: { Icon: RefreshCw, title: 'We couldn’t load this', text: 'The server did not respond (timeout after 30 s). Your filters are kept.', tone: 'bg-alert-tint text-alert', action: 'Retry' },
    denied: { Icon: ShieldOff, title: 'You don’t have access to this', text: 'Your role does not include this company or record. Ask an administrator to extend your scope — switching role or company does not bypass approval limits.', tone: 'bg-workshop-tint text-workshop', action: 'Request access' },
  }[state as 'empty' | 'nodata' | 'error' | 'denied'] ?? null
  if (!cfg) return <>{children}</>
  return (
    <Card className="grid min-h-[420px] place-items-center text-center">
      <div className="max-w-sm">
        <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full ${cfg.tone}`}><cfg.Icon className="h-6 w-6" /></span>
        <h3 className="mt-4 text-[16px] font-semibold">{cfg.title}</h3>
        <p className="mt-1 text-[14px] text-muted">{cfg.text}</p>
        {cfg.action && <Button variant="primary" className="mt-5">{cfg.action}</Button>}
      </div>
    </Card>
  )
}

export function Masked({ label = 'Restricted' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded bg-page px-1.5 py-0.5 text-[12px] font-medium text-muted" title="Hidden for your role">
      <EyeOff className="h-3 w-3" />••••• <span className="sr-only">{label}</span>
    </span>
  )
}

export function Imported() {
  return <Pill tone="slate" icon={<Database className="h-3 w-3" />}>Imported from Focus</Pill>
}

/* ---------- Modal ---------- */

export function Modal({ open, onClose, title, sub, children, footer, width = 560 }: { open: boolean; onClose: () => void; title: string; sub?: string; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center bg-[#111827]/40 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="max-h-[90vh] w-full overflow-y-auto rounded-[20px] bg-card shadow-2xl"
            style={{ maxWidth: width }}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line p-6">
              <div>
                <h2 className="text-[18px] font-semibold">{title}</h2>
                {sub && <p className="mt-1 text-[14px] text-muted">{sub}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-page"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line p-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Kebab() {
  return <button aria-label="More actions" className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"><MoreVertical className="h-4 w-4" /></button>
}

export function Bar({ value, max = 100, color = '#047857', h = 6 }: { value: number; max?: number; color?: string; h?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-page" style={{ height: h }}>
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} />
    </div>
  )
}

export function Field({ label, required, hint, error, children }: { label: string; required?: boolean; hint?: React.ReactNode; error?: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[12px] font-medium text-muted">{label}{required && <span className="text-alert"> *</span>}</span>
      {children}
      {error ? <span className="mt-1 flex items-center gap-1 text-[12px] font-medium text-alert"><TriangleAlert className="h-3.5 w-3.5" />{error}</span> : hint ? <span className="mt-1 block text-[12px] text-muted">{hint}</span> : null}
    </label>
  )
}

export const inputCls = 'h-10 w-full rounded-[10px] border border-border bg-card px-3 text-[14px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-primary focus:ring-4 focus:ring-primary/10'

export function useLocal<T>(v: T) {
  return useState<T>(v)
}
