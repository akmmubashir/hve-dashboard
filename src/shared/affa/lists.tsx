import React from 'react'
import { Filter, X } from 'lucide-react'

/** Banner shown when a list was opened from a count elsewhere: says what it is filtered to, and clears it. */
export function FilterNote({ label, count, onClear }: { label: string; count: number; onClear: () => void }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[12px] border border-primary-line bg-primary-tint px-3 py-2 text-[13px] text-primary-strong">
      <Filter className="h-4 w-4" />
      <span>Filtered to <b>{label}</b> · {count} {count === 1 ? 'record' : 'records'}</span>
      <button onClick={onClear} className="ms-auto inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-medium hover:bg-card">
        <X className="h-3.5 w-3.5" />Clear filter
      </button>
    </div>
  )
}

/** Table header row in the AFFA style. `end` lists the column indexes that are right-aligned (numbers). */
export function THead({ cols, end = [] }: { cols: string[]; end?: number[] }) {
  return (
    <thead>
      <tr className="border-y border-line bg-page/60 text-[12px] text-muted">
        {cols.map((h, i) => (
          <th key={h + i} className={`whitespace-nowrap px-5 py-3 font-medium ${end.includes(i) ? 'text-end' : 'text-start'}`}>{h}</th>
        ))}
      </tr>
    </thead>
  )
}

/** A count that opens the filtered list it counts. */
export function CountLink({ n, onClick, tone = 'ink', title }: { n: number | string; onClick: () => void; tone?: 'ink' | 'alert' | 'workshop' | 'muted'; title?: string }) {
  const c = { ink: 'text-ink', alert: 'text-alert', workshop: 'text-workshop-ink', muted: 'text-muted' }[tone]
  return (
    <button
      title={title}
      onClick={e => { e.stopPropagation(); onClick() }}
      className={`tabular rounded-md px-1.5 py-0.5 font-semibold underline decoration-dotted decoration-1 underline-offset-4 transition-colors hover:bg-primary-tint hover:text-primary ${c}`}
    >
      {n}
    </button>
  )
}
