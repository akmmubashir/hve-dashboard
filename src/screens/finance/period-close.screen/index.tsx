import React, { useState } from 'react'
import { CircleCheck, Circle, Lock, LockOpen, ArrowRight, TriangleAlert, Hourglass } from 'lucide-react'
import { Card, CardHeader, Button, Avatar, Status, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { useAffa, asker } from '../../../shared/affa/context'
import { closeStore, useCloseSteps } from '../../../shared/affa/closing'
import { usePeriod } from '../../../shared/affa/books'
import { raise, useApprovals } from '../../../shared/affa/approvals'
import { omr } from '../../../shared/affa/data'
import { FinFrame, CountTabs, FilterNote, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F13Close(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['all', 'open', 'done'])
  const steps = useCloseSteps()
  const { locked } = usePeriod()
  const reqs = useApprovals()
  const wait = reqs.find(r => r.status === 'waiting' && (r.link === 'lock:2027-01' || r.link === 'unlock:2027-01'))
  const [reopen, setReopen] = useState(false)
  const [why, setWhy] = useState('')
  const [tried, setTried] = useState(false)
  const fm = ctx.role === 'fm'
  const ask = (kind: 'lock' | 'unlock', reason: string) => {
    const r = raise({ ...asker(ctx.role), type: kind === 'lock' ? 'Period lock' : 'Period reopen', title: kind === 'lock' ? 'Lock January 2027' : 'Reopen January 2027', approver: 'gm', amount: 0, amountLabel: 'Jan 2027', route: 'Locking or reopening a period needs the GM.', reason, evidence: 'Period close', to: 'F13', link: `${kind}:2027-01`,
      approved: kind === 'lock' ? 'Approved. January 2027 is locked. Nothing can be posted into it.' : 'Approved. January 2027 is open for posting again.', rejected: kind === 'lock' ? 'Rejected. January 2027 stays open.' : 'Rejected. January 2027 stays locked.' })
    ctx.toast(kind === 'lock' ? `Lock request for Jan 2027 (${r.id}) sent to Nasser Al Said. Posting stops once it is approved.` : `${r.id} sent to Nasser Al Said. January stays locked until it is approved.`, 'info')
  }
  const done = steps.filter(s => s.done).length
  const shown = f === 'all' ? steps : steps.filter(s => (f === 'done' ? s.done : !s.done))
  const all = done === steps.length

  return (
    <FinFrame active="close" crumb="Period close" state={state} title="Period close · Jan 2027"
      sub={`${done} of ${steps.length} steps complete · target lock 05 Feb 2027 · locking stops any posting into January`}
      actions={wait ? <Button disabled icon={<Hourglass className="h-4 w-4" />}>{wait.type} with the GM · {wait.id}</Button>
        : locked ? <Button disabled={!fm} icon={<LockOpen className="h-4 w-4" />} onClick={() => setReopen(true)}>Request reopen</Button>
        : <Button variant="success" disabled={!all || !fm} icon={<Lock className="h-4 w-4" />} onClick={() => ask('lock', `All ${steps.length} close steps are done.`)}>{all ? 'Request lock' : `Lock period (${steps.length - done} left)`}</Button>}>
      {locked && <p className="mb-6 flex items-start gap-3 rounded-[14px] border border-slate-line bg-slate-tint px-4 py-3 text-[14px] text-slate"><Lock className="mt-0.5 h-5 w-5 shrink-0" />January 2027 is locked. Invoices, credit notes, journals, payroll and cash entries can’t be posted into it.</p>}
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
              {!s.done && fm && <Button size="sm" variant="ghost" onClick={() => { closeStore.set(t => [...t, s.k]); ctx.toast(`“${s.t}” marked done. ${steps.length - done - 1} left.`) }}>Mark done</Button>}
            </div>
          ))}
          {shown.length === 0 && <p className="border-t border-line px-6 py-10 text-center text-[13px] text-muted">Nothing in this filter.</p>}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Blocking the lock" sub="Each opens its own list" />
            {steps.filter(s => !s.done).map(s => (
              <button key={s.k} onClick={() => s.to && ctx.navigate(s.to)} className="mb-2 flex w-full items-start gap-2.5 rounded-[12px] bg-workshop-tint p-3 text-start text-[13px] text-workshop-ink hover:bg-workshop-tint">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /><span>{s.block}</span>
              </button>
            ))}
            {all && !locked && <p className="flex items-center gap-2 text-[13px] text-finance-ink"><CircleCheck className="h-4 w-4" />Nothing blocking — request the lock.</p>}
          </Card>
          <Card>
            <CardHeader title="Previous periods" />
            {[...(locked ? [['Jan 2027', 'Locked 20 Jan by Nasser Al Said']] : []), ['Dec 2026', 'Locked 08 Jan by Nasser Al Said'], ['Nov 2026', 'Locked 06 Dec · imported from Focus'], ['Oct 2026', 'Locked 05 Nov · imported from Focus']].map(([p, d]) => (
              <div key={p} className="flex items-center justify-between gap-3 border-b border-line py-2.5 text-[13px] last:border-b-0">
                <span><b>{p}</b><span className="block text-[12px] text-muted">{d}</span></span><Status s="locked" />
              </div>
            ))}
            <p className="mt-3 text-[12px] text-muted">Reopening a locked period needs GM approval and is logged in Audit.</p>
          </Card>
        </div>
      </div>
      <Modal open={reopen} onClose={() => setReopen(false)} title="Reopen January 2027?" sub="The GM decides. Entries made after reopening show in Audit."
        footer={<><Button onClick={() => setReopen(false)}>Cancel</Button><Button variant="primary" onClick={() => { setTried(true); if (why.trim()) { ask('unlock', why.trim()); setReopen(false); setWhy(''); setTried(false) } }}>Send to GM</Button></>}>
        <Field label="Reason" required error={tried && !why.trim() ? 'Say what still has to be posted.' : undefined}><textarea value={why} onChange={e => setWhy(e.target.value)} className={`${inputCls} h-20 py-2`} /></Field>
      </Modal>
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
