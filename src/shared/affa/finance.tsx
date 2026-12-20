import React, { useId, useEffect, useState } from 'react'
import { usePhone } from './view'
import { motion, AnimatePresence } from 'framer-motion'
import { Building2, X, ChevronRight, FilterX, CalendarDays } from 'lucide-react'
import { Shell, PageHeader } from './Shell'
import { useView, ViewBar, RecordCards } from './view'
import { Breadcrumbs, PhoneSelect, Card, Pill, StateGate, Button, type Tone } from './ui'
import { useAffa } from './context'
import { omr } from './data'
import { Select } from '../../components/ui/select'

/* ---------- Companies: finance books are per company ---------- */

export const COMPANIES = [
  'AFFA Heavy Equipment LLC',
  'AFFA Logistics & Cranes LLC',
]
export const CONSOLIDATED = 'All companies (consolidated)'

/* ---------- Basis: every money figure says what it is ---------- */

export type BasisKey = 'Invoiced' | 'Collected' | 'Recognized' | 'Estimated' | 'Billed to us' | 'Paid' | 'Budget' | 'Book'
const BASIS_TONE: Record<BasisKey, Tone> = {
  Invoiced: 'blue', Collected: 'green', Recognized: 'indigo', Estimated: 'amber', 'Billed to us': 'violet', Paid: 'green', Budget: 'grey', Book: 'slate',
}

export function Basis({ b }: { b: BasisKey }) {
  return <Pill tone={BASIS_TONE[b]} className="!px-2 !py-0.5 !text-[11px]">{b}</Pill>
}

/** A money figure with its period and basis written under it. Clickable when it opens a filtered list. */
export function Fig({ label, v, period, basis, tone = 'ink', big, onClick, extra }: {
  label: string; v: number | string; period: string; basis: BasisKey; tone?: 'ink' | 'alert' | 'finance' | 'workshop'; big?: boolean; onClick?: () => void; extra?: React.ReactNode
}) {
  const color = { ink: 'text-ink', alert: 'text-alert', finance: 'text-finance-ink', workshop: 'text-workshop-ink' }[tone]
  const body = (
    <>
      <p className="text-[12px] font-medium text-muted">{label}</p>
      <p className={`tabular mt-1 font-semibold ${big ? 'text-[22px] leading-8 2xl:text-[30px] 2xl:leading-9' : 'text-[20px] leading-7'} ${color}`}>{typeof v === 'number' ? omr(v) : v}</p>
      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">{period}<Basis b={basis} />{extra}</p>
    </>
  )
  if (!onClick) return <div className="min-w-0">{body}</div>
  return (
    <button onClick={onClick} className="group min-w-0 rounded-[12px] p-2 -m-2 text-start transition-colors hover:bg-page">
      {body}
    </button>
  )
}

/* ---------- Frame: shell + header + company gate + data states ---------- */

export function FinFrame({ active, crumb, title, sub, actions, state, period = 'Jan 2027 (open)', allowConsolidated, children, onCompany }: {
  active: string; crumb: string; title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; state: string; period?: string; allowConsolidated?: boolean; children: React.ReactNode; onCompany?: (c: string) => void
}) {
  const ctx = useAffa()
  const initial = state === 'nocompany' ? '' : ctx.role === 'gm' && allowConsolidated ? CONSOLIDATED : COMPANIES[0]
  const [company, setCompany] = useState(initial)
  useEffect(() => setCompany(initial), [state])
  useEffect(() => { onCompany?.(company) }, [company])
  const options = allowConsolidated ? [CONSOLIDATED, ...COMPANIES] : COMPANIES
  const gated = !company

  return (
    <Shell role="fm" active={active} context={company || 'No company selected'}>
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Finance', onClick: () => ctx.navigate(ctx.role === 'gm' ? 'G06' : 'F01') }, { label: crumb }]} />}
        title={title}
        sub={sub}
        actions={!gated ? actions : undefined}
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <label className={`inline-flex h-9 items-center gap-2 rounded-full border bg-card ps-3 pe-1 text-[12px] ${gated ? 'border-alert ring-4 ring-alert/10' : 'border-line'}`}>
          <Building2 className={`h-3.5 w-3.5 ${gated ? 'text-alert' : 'text-finance'}`} />
          <span className="text-muted">Company</span>
          <Select value={company} onChange={e => setCompany(e.target.value)} className="h-7 max-w-[230px] rounded-full bg-transparent pe-1 text-[12px] font-semibold outline-none">
            {!company && <option value="">Select a company…</option>}
            {options.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
        </label>
        <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-[12px]">
          <CalendarDays className="h-3.5 w-3.5 text-muted" /><span className="text-muted">Period</span><span className="font-semibold">{period}</span>
        </span>
        <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-[12px]">
          <span className="text-muted">Currency</span><span className="font-semibold">OMR · 3 dp · ex VAT unless shown</span>
        </span>
        <span className="text-[11px] text-faint">Refreshed 20 Jan 09:30 GST</span>
      </div>

      {gated ? (
        <Card className="grid min-h-[380px] place-items-center text-center">
          <div className="max-w-sm">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-finance-tint text-finance"><Building2 className="h-6 w-6" /></span>
            <h3 className="mt-4 text-[16px] font-semibold">Select a company to continue</h3>
            <p className="mt-1 text-[14px] text-muted">Books, tax and bank accounts are kept per legal entity. Nothing is shown until a company is chosen.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {options.map(c => <Button key={c} size="sm" variant={c === COMPANIES[0] ? 'success' : 'secondary'} onClick={() => setCompany(c)}>{c}</Button>)}
            </div>
          </div>
        </Card>
      ) : (
        <StateGate state={state === 'nocompany' ? 'ready' : state} emptyTitle="Nothing in this period" emptyText="No records for this company in Jan 2027 yet. Approved activity appears here as it happens.">
          {children}
        </StateGate>
      )}
    </Shell>
  )
}

/* ---------- Count filters: every count opens a filtered list ---------- */

export type CountItem = { key: string; label: string; count: number; tone?: 'alert' | 'workshop' | 'finance' | 'muted'; amount?: number }

export function CountTabs({ items, value, onChange }: { items: CountItem[]; value: string; onChange: (k: string) => void }) {
  const uid = useId()
  const phone = usePhone()
  if (phone) return (
    <PhoneSelect value={value} onChange={onChange} options={items.map(it => ({ value: it.key, label: `${it.label} (${it.count})` }))} />
  )
  return (
    <>
    <div className="hidden max-w-full gap-1 rounded-[16px] border border-line bg-card p-1 sm:flex sm:overflow-x-auto sm:[scrollbar-width:none]">
      {items.map(it => {
        const on = it.key === value
        const dot = { alert: 'bg-alert', workshop: 'bg-workshop', finance: 'bg-finance', muted: 'bg-faint' }[it.tone ?? 'muted']
        return (
          <button key={it.key} onClick={() => onChange(it.key)} aria-pressed={on}
            className={`relative flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-[12px] px-3.5 text-[13px] font-semibold transition-colors ${on ? 'text-primary-strong' : 'text-muted hover:text-ink'}`}>
            {on && <motion.span layoutId={`ct-${uid}`} className="absolute inset-0 rounded-[12px] bg-primary-tint ring-1 ring-primary/30" transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} />}
            {it.key !== 'all' && <span className={`relative h-2 w-2 rounded-full ${dot}`} />}
            <span className="relative">{it.label}</span>
            <span className={`tabular relative rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-4 ${on ? 'bg-primary text-white' : 'bg-border/70 text-muted'}`}>{it.count}</span>
            {it.amount !== undefined && <span className="tabular relative whitespace-nowrap text-[12px] font-normal text-muted">{omr(it.amount)}</span>}
          </button>
        )
      })}
    </div>
    </>
  )
}

export function FilterNote({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
      <span>Filtered: <span className="font-semibold text-ink">{label}</span></span>
      <button onClick={onClear} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-finance-ink hover:bg-finance-tint"><FilterX className="h-3.5 w-3.5" />Clear</button>
    </div>
  )
}

/* ---------- Table ---------- */

export type Col<T> = { h: string; r: (row: T) => React.ReactNode; end?: boolean; w?: string }

export function DataTable<T>({ viewKey, ...p }: {
  cols: Col<T>[]; rows: T[]; rowKey: (r: T) => string; onRow?: (r: T) => void; selected?: string | null; empty?: string; minW?: number; foot?: React.ReactNode
  /** Give the table a card / list switch, remembered under this name. */
  viewKey?: string
}) {
  const [view, setView] = useView(viewKey ?? 'none')
  if (!viewKey) return <TableBody {...p} />
  const [first, ...rest] = p.cols
  return (
    <>
      <ViewBar value={view} onChange={setView} />
      {view === 'list' ? <TableBody {...p} /> : (
        <RecordCards empty={<p className="px-6 py-12 text-center text-[13px] text-muted">{p.empty ?? 'No records match this filter.'}</p>} items={p.rows.map(r => ({
          key: p.rowKey(r), title: first.r(r), fields: rest.map(c => [c.h, c.r(r)] as [string, React.ReactNode]).filter(([, v]) => v !== '' && v != null), onClick: p.onRow ? () => p.onRow!(r) : undefined,
        }))} />
      )}
    </>
  )
}

function TableBody<T>({ cols, rows, rowKey, onRow, selected, empty = 'No records match this filter.', minW = 860, foot }: {
  cols: Col<T>[]; rows: T[]; rowKey: (r: T) => string; onRow?: (r: T) => void; selected?: string | null; empty?: string; minW?: number; foot?: React.ReactNode
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px]" style={{ minWidth: minW }}>
        <thead>
          <tr className="border-b border-line text-[12px] text-muted">
            {cols.map(c => <th key={c.h} className={`whitespace-nowrap px-4 py-2.5 font-medium first:ps-6 last:pe-6 ${c.end ? 'text-end' : 'text-start'}`} style={{ width: c.w }}>{c.h}</th>)}
            {onRow && <th className="w-8 pe-4" />}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={cols.length + 1} className="px-6 py-12 text-center text-[13px] text-muted">{empty}</td></tr>
          )}
          {rows.map(r => {
            const k = rowKey(r)
            return (
              <tr
                key={k}
                onClick={onRow ? () => onRow(r) : undefined}
                className={`border-b border-line last:border-b-0 ${onRow ? 'cursor-pointer transition-colors hover:bg-page/70' : ''} ${selected === k ? 'bg-finance-tint/50' : ''}`}
              >
                {cols.map(c => <td key={c.h} className={`px-4 py-3 align-middle first:ps-6 last:pe-6 ${c.end ? 'tabular text-end' : ''}`}>{c.r(r)}</td>)}
                {onRow && <td className="pe-4"><ChevronRight className="h-4 w-4 text-faint rtl:rotate-180" /></td>}
              </tr>
            )
          })}
        </tbody>
        {foot && <tfoot>{foot}</tfoot>}
      </table>
    </div>
  )
}

/* ---------- Record drawer ---------- */

export function Drawer({ open, onClose, title, sub, children, footer, badge }: { open: boolean; onClose: () => void; title: string; sub?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <div className="absolute inset-0 bg-[#111827]/30" onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal
            initial={{ x: 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 32, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="relative flex h-full w-full max-w-[480px] flex-col bg-card shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line p-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-[18px] font-semibold">{title}</h2>{badge}</div>
                {sub && <div className="mt-1 text-[13px] text-muted">{sub}</div>}
              </div>
              <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-muted hover:bg-page"><X className="h-5 w-5" /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-6">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line p-4">{footer}</div>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function KV({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-line rounded-[12px] border border-line text-[13px]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-4 px-3.5 py-2.5">
          <dt className="shrink-0 text-muted">{k}</dt>
          <dd className="min-w-0 text-end font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-6 first:mt-0">
      <h4 className="text-[13px] font-semibold">{children}</h4>
      {sub && <p className="text-[12px] text-muted">{sub}</p>}
    </div>
  )
}

/** Use the focus a screen was opened with as its starting filter. */
export function useFilter(fallback: string, allowed: string[]) {
  const ctx = useAffa()
  const start = ctx.focus && allowed.includes(ctx.focus) ? ctx.focus : fallback
  const [f, setF] = useState(start)
  useEffect(() => setF(start), [fallback])
  return [f, setF] as const
}

export const STATE_OPTIONS = ['ready', 'nocompany', 'loading', 'empty', 'nodata', 'error', 'denied']
