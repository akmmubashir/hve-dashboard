import React, { useState } from 'react'
import { CircleCheck, Circle, Lock, ArrowRight, TriangleAlert } from 'lucide-react'
import { Card, CardHeader, Button, Pill, Avatar, Status } from '../../../shared/affa/ui'
import { useAffa, type ScreenKey } from '../../../shared/affa/context'
import { useSaved } from '../../../shared/affa/store'
import { omr } from '../../../shared/affa/data'
import { FinFrame, CountTabs, FilterNote, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F13Close(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['all', 'open', 'done'])
  const [ticked, setTicked] = useSaved<string[]>('closeSteps', [])
  const steps = STEPS.map(s => ticked.includes(s.k) ? { ...s, done: true } : s)
  const done = steps.filter(s => s.done).length
  const shown = f === 'all' ? steps : steps.filter(s => (f === 'done' ? s.done : !s.done))
  const all = done === steps.length

  return (
    <FinFrame active="close" crumb="Period close" state={state} title="Period close · Jan 2027"
      sub={`${done} of ${steps.length} steps complete · target lock 05 Feb 2027 · locking stops any posting into January`}
      actions={<Button variant="success" disabled={!all} icon={<Lock className="h-4 w-4" />} onClick={() => ctx.toast('Lock request for Jan 2027 sent to Nasser Al Said. Postings into January stop once he approves.')}>{all ? 'Request lock' : `Lock period (${steps.length - done} left)`}</Button>}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card pad={false}>
          <div className="space-y-3 p-6 pb-4">
            <div className="h-2 overflow-hidden rounded-full bg-page"><div className="h-full rounded-full bg-finance transition-[width] duration-300 ease-out" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
            <CountTabs value={f} onChange={setF} items={[
              { key: 'all', label: 'All steps', count: steps.length },
              { key: 'open', label: 'Open', count: steps.length - done, tone: 'workshop' },
              { key: 'done', label: 'Done', count: done, tone: 'finance' },
            ]} />
            {f !== 'all' && <FilterNote label={f} onClear={() => setF('all')} />}
          </div>
          {shown.map(s => (
            <div key={s.k} className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-4 sm:flex-nowrap">
              {s.done ? <CircleCheck className="h-5 w-5 shrink-0 text-finance" /> : <Circle className="h-5 w-5 shrink-0 text-faint" />}
              <div className="min-w-0 flex-1">
                <p className={`text-[14px] ${s.done ? 'text-muted' : 'font-semibold'}`}>{s.t}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted">
                  <span className="inline-flex items-center gap-1.5"><Avatar who={s.who} size={18} />{s.whoName}</span>
                  <span>· {s.done ? s.when : s.block}</span>
                  {s.amt !== undefined && <span className="inline-flex items-center gap-1">· {omr(s.amt)} <Basis b={s.basis!} /></span>}
                </p>
              </div>
              {!s.done && s.to && <Button size="sm" onClick={() => ctx.navigate(s.to!)}>{s.cta}<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" /></Button>}
              {!s.done && <Button size="sm" variant="ghost" onClick={() => { setTicked(t => [...t, s.k]); ctx.toast(`“${s.t}” marked done. ${steps.length - done - 1} left.`) }}>Mark done</Button>}
            </div>
          ))}
          {shown.length === 0 && <p className="border-t border-line px-6 py-10 text-center text-[13px] text-muted">Nothing in this filter.</p>}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Blocking the lock" sub="Each opens its own list" />
            {steps.filter(s => !s.done).map(s => (
              <button key={s.k} onClick={() => s.to && ctx.navigate(s.to)} className="mb-2 flex w-full items-start gap-2.5 rounded-[12px] bg-workshop-tint p-3 text-start text-[13px] text-workshop-ink hover:bg-[#FFEDD5]">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /><span>{s.block}</span>
              </button>
            ))}
            {all && <p className="flex items-center gap-2 text-[13px] text-finance-ink"><CircleCheck className="h-4 w-4" />Nothing blocking — request the lock.</p>}
          </Card>
          <Card>
            <CardHeader title="Previous periods" />
            {[['Dec 2026', 'Locked 08 Jan by Nasser Al Said'], ['Nov 2026', 'Locked 06 Dec · imported from Focus'], ['Oct 2026', 'Locked 05 Nov · imported from Focus']].map(([p, d]) => (
              <div key={p} className="flex items-center justify-between gap-3 border-b border-line py-2.5 text-[13px] last:border-b-0">
                <span><b>{p}</b><span className="block text-[12px] text-muted">{d}</span></span><Status s="locked" />
              </div>
            ))}
            <p className="mt-3 text-[12px] text-muted">Reopening a locked period needs GM approval and is logged in Audit.</p>
          </Card>
        </div>
      </div>
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['all', 'open', 'done'] },
}

type Step = { k: string; t: string; done: boolean; who: string; whoName: string; when?: string; block?: string; to?: ScreenKey; cta?: string; amt?: number; basis?: 'Invoiced' | 'Recognized' | 'Collected' | 'Estimated' }

const STEPS: Step[] = [
  { k: 'inv', t: 'Post all approved invoices', done: true, who: 'fatma', whoName: 'Fatma Al Lawati', when: 'Done 18 Jan', amt: 18450, basis: 'Invoiced' },
  { k: 'dep', t: 'Depreciation run', done: true, who: 'fatma', whoName: 'Fatma Al Lawati', when: 'JV-2027-0598 · 15 Jan', amt: 9840, basis: 'Recognized' },
  { k: 'pay', t: 'Payroll accounting', done: true, who: 'fatma', whoName: 'Fatma Al Lawati', when: 'JV-2027-0602 · 15 Jan', amt: 21400, basis: 'Recognized' },
  { k: 'stock', t: 'Inventory valuation', done: true, who: 'maryam', whoName: 'Maryam Al Zadjali', when: 'Signed off 19 Jan' },
  { k: 'bank', t: 'Bank reconciliation', done: false, who: 'fatma', whoName: 'Fatma Al Lawati', block: '6 unreconciled lines on Bank Muscat 0123', to: 'F06', cta: 'Reconcile' },
  { k: 'ic', t: 'Intercompany matching', done: false, who: 'fatma', whoName: 'Fatma Al Lawati', block: 'JV-2027-0615 crane hire not yet confirmed by AFFA Logistics & Cranes', to: 'F07', cta: 'Open journal', amt: 1200, basis: 'Recognized' },
  { k: 'vat', t: 'VAT return review (Oman)', done: false, who: 'fatma', whoName: 'Fatma Al Lawati', block: '4 VAT exceptions on the Q4 2026 return', to: 'F09', cta: 'Review VAT' },
]
