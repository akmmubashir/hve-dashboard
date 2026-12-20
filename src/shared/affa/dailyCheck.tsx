import React from 'react'
import { CircleCheck, TriangleAlert, ClipboardCheck } from 'lucide-react'
import { createStore, useStore } from './store'

/** The operator's walk-round before starting work. One tap per item: fine, or a problem. */
export const CHECKS = ['Fuel level', 'Engine oil and coolant', 'Hydraulic hoses — no leaks', 'Tyres or tracks', 'Lights, horn and mirrors', 'Seat belt and fire extinguisher', 'Brakes and steering']
type State = { day: string; asset: string; marks: Record<string, 'ok' | 'bad'>; sent: boolean }
export const checkStore = createStore<State>({ day: '', asset: '', marks: {}, sent: false }, 'dailyCheck')
export const TODAY = '2027-01-20'

export function DailyCheck({ asset, mobile, onReport, onSent }: { asset: string; mobile?: boolean; onReport: () => void; onSent?: (bad: number) => void }) {
  const st = useStore(checkStore)
  const mine = st.day === TODAY && st.asset === asset ? st : { day: TODAY, asset, marks: {}, sent: false }
  const set = (patch: Partial<State>) => checkStore.set({ ...mine, ...patch })
  const bad = CHECKS.filter(c => mine.marks[c] === 'bad').length
  const marked = CHECKS.filter(c => mine.marks[c]).length
  const big = mobile ? 'min-h-12 text-[16px]' : 'min-h-10 text-[13px]'
  if (mine.sent) {
    return (
      <div className={`rounded-[22px] border p-5 ${bad ? 'border-workshop-line bg-workshop-tint' : 'border-finance-line bg-finance-tint'}`}>
        <p className="flex items-center gap-2 text-[16px] font-semibold">{bad ? <TriangleAlert className="h-5 w-5 text-workshop" /> : <CircleCheck className="h-5 w-5 text-finance" />}{bad ? `Check sent · ${bad} problem${bad > 1 ? 's' : ''} found` : 'Check sent · all fine'}</p>
        <p className="mt-1 text-[13px] text-muted">{asset} · today 07:05. {bad ? 'Report the issue so the Workshop can send a mechanic.' : 'Have a safe day.'}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {bad > 0 && <button onClick={onReport} className={`rounded-xl bg-alert px-4 font-semibold text-white ${big}`}>Report the issue</button>}
          <button onClick={() => set({ sent: false, marks: {} })} className={`rounded-xl border border-border bg-card px-4 font-medium ${big}`}>Check again</button>
        </div>
      </div>
    )
  }
  return (
    <div className="rounded-[22px] border border-line/70 bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[16px] font-semibold"><ClipboardCheck className="h-5 w-5 text-primary" />Start-of-day check</p>
        <span className="tabular text-[12px] text-muted">{marked} of {CHECKS.length}</span>
      </div>
      <p className="mt-0.5 text-[13px] text-muted">Walk round {asset}. Tap OK, or Problem if something is wrong.</p>
      <ul className="mt-3 divide-y divide-line">
        {CHECKS.map(c => (
          <li key={c} className="flex flex-wrap items-center gap-2 py-2.5">
            <span className={`min-w-0 flex-1 ${mobile ? 'text-[16px]' : 'text-[14px]'}`}>{c}</span>
            <span className="flex gap-1.5">
              <button aria-pressed={mine.marks[c] === 'ok'} onClick={() => set({ marks: { ...mine.marks, [c]: 'ok' } })} className={`rounded-xl border px-4 font-medium ${big} ${mine.marks[c] === 'ok' ? 'border-finance bg-finance text-white' : 'border-border bg-card text-ink'}`}>OK</button>
              <button aria-pressed={mine.marks[c] === 'bad'} onClick={() => set({ marks: { ...mine.marks, [c]: 'bad' } })} className={`rounded-xl border px-4 font-medium ${big} ${mine.marks[c] === 'bad' ? 'border-alert bg-alert text-white' : 'border-border bg-card text-ink'}`}>Problem</button>
            </span>
          </li>
        ))}
      </ul>
      <button disabled={marked < CHECKS.length} onClick={() => { set({ sent: true }); onSent?.(bad) }} className={`mt-3 w-full rounded-xl bg-primary px-4 font-semibold text-white shadow-sm shadow-primary/30 disabled:opacity-50 ${mobile ? 'h-14 text-[17px]' : 'h-11 text-[14px]'}`}>{marked < CHECKS.length ? `Mark ${CHECKS.length - marked} more` : 'Send the check'}</button>
    </div>
  )
}

/** One tap for the usual morning: everything fine. The operator can still change any row afterwards. */
export function markAllOk(asset: string) {
  const cur = checkStore.get()
  const base = cur.day === TODAY && cur.asset === asset ? cur : { day: TODAY, asset, marks: {}, sent: false }
  checkStore.set({ ...base, sent: false, marks: Object.fromEntries(CHECKS.map(c => [c, 'ok' as const])) })
}

/** Just the seven check rows, for a form that has its own send button (the operator's start of day: check and meter in one). */
export function CheckRows({ asset, mobile }: { asset: string; mobile?: boolean }) {
  const st = useStore(checkStore)
  const mine = st.day === TODAY && st.asset === asset ? st : { day: TODAY, asset, marks: {}, sent: false }
  const mark = (c: string, v: 'ok' | 'bad') => {
    const cur = checkStore.get()
    const base = cur.day === TODAY && cur.asset === asset ? cur : { day: TODAY, asset, marks: {}, sent: false }
    checkStore.set({ ...base, sent: false, marks: { ...base.marks, [c]: v } })
  }
  const big = mobile ? 'min-h-12 text-[16px]' : 'min-h-10 text-[13px]'
  return (
    <ul className="divide-y divide-line">
      {CHECKS.map(c => (
        <li key={c} className="flex flex-wrap items-center gap-2 py-2.5">
          <span className={`min-w-0 flex-1 ${mobile ? 'text-[16px]' : 'text-[14px]'}`}>{c}</span>
          <span className="flex gap-1.5">
            <button type="button" aria-pressed={mine.marks[c] === 'ok'} onClick={() => mark(c, 'ok')} className={`rounded-xl border px-4 font-medium ${big} ${mine.marks[c] === 'ok' ? 'border-finance bg-finance text-white' : 'border-border bg-card text-ink'}`}>OK</button>
            <button type="button" aria-pressed={mine.marks[c] === 'bad'} onClick={() => mark(c, 'bad')} className={`rounded-xl border px-4 font-medium ${big} ${mine.marks[c] === 'bad' ? 'border-alert bg-alert text-white' : 'border-border bg-card text-ink'}`}>Problem</button>
          </span>
        </li>
      ))}
    </ul>
  )
}
