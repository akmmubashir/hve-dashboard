import React, { useEffect } from 'react'
import { TrendingUp, Wallet, PiggyBank, Landmark, Clock3, FilePen, Scale, HandCoins, CircleCheck, Circle, Lock, Sparkles, Phone, ArrowRight, Hourglass } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Pill, Status, StateGate, Button, Avatar } from '../../../shared/affa/ui'
import { StackBar } from '../../../shared/affa/charts'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function F01Finance(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const f = ctx.flags

  const go = (id: string) => document.getElementById(`f01-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  useEffect(() => {
    const map: Record<string, string> = { billing: 'billing', revenue: 'aging', costs: 'aging', profit: 'aging', cash: 'bank', overdue: 'aging' }
    if (ctx.focus && map[ctx.focus]) setTimeout(() => go(map[ctx.focus!]), 50)
  }, [ctx.focus])

  const queue = [
    f.timesheetApproved
      ? { id: 'TS-0084', c: 'Al Batinah Contracting LLC', a: 'JCB-031', h: '9.5 h', amt: 152 as number | null, flag: 'New · approved and locked by Salim Al Harthy', tone: 'indigo' as const, billable: true }
      : { id: 'TS-0084', c: 'Al Batinah Contracting LLC', a: 'JCB-031', h: '9.5 h', amt: null, flag: 'Awaiting Rental Manager approval — not billable yet', tone: 'grey' as const, billable: false },
    { id: 'TS-0079', c: 'Duqm Marine Works', a: 'EX-024', h: '9.0 h', amt: null, flag: 'Monthly contract — billed on schedule', tone: 'grey' as const, billable: false, schedule: true },
    { id: 'TS-0081', c: 'Muscat Roads & Bridges', a: 'RR-007', h: '16.0 h', amt: 256, flag: 'Missing customer signature', tone: 'red' as const, billable: false },
    { id: 'TS-0083', c: 'Sohar Industrial Builders', a: 'EX-031', h: '8.0 h', amt: 128, flag: 'Possible duplicate of TS-0082', tone: 'amber' as const, billable: false },
    { id: 'TS-0077', c: 'Al Wusta Infra Co', a: 'FL-008', h: '24.0 h', amt: 384, flag: 'Approved 15 Jan · ready', tone: 'green' as const, billable: true },
  ]
  const scope = queue.filter(q => q.billable).length

  return (
    <Shell role="fm" active="dashboard" context="AFFA Heavy Equipment LLC">
      <PageHeader title="Finance" sub="Fatma Al Lawati · books are per company — AFFA Heavy Equipment LLC selected" actions={<Button onClick={() => ctx.toast('Ledger export for AFFA Heavy Equipment LLC, Jan 2027 — permitted.', 'info')}>Export</Button>} />
      <ContextBar items={[{ label: 'Company', value: 'AFFA Heavy Equipment LLC' }, { label: 'Branches', value: 'Muscat, Sohar, Duqm' }, { label: 'Period', value: 'Jan 2027 (open)' }, { label: 'Compare', value: 'Dec 2026' }, { label: 'Refreshed', value: '20 Jan 09:30 GST' }]} />

      <StateGate state={state} emptyTitle="No company selected" emptyText="Finance books are kept per company. Pick a company in the context bar to see its figures.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          <KpiCard tint="finance" icon={<TrendingUp className="h-5 w-5" />} label="Revenue" value={omr(76700)} basis="Jan 2027 MTD · Recognized" delta={5.8} onClick={() => ctx.navigate('F12')} />
          <KpiCard tint="workshop" icon={<Wallet className="h-5 w-5" />} label="Expenses" value={omr(55650)} basis="Jan 2027 MTD · Recognized" delta={3.1} deltaGood="down" onClick={() => ctx.navigate('F12')} />
          <KpiCard tint="finance" icon={<PiggyBank className="h-5 w-5" />} label="Profit" value={omr(21050)} basis="Jan 2027 · 27.4% margin · Recognized" delta={12.6} onClick={() => ctx.navigate('G07')} />
          <KpiCard tint="fleet" icon={<Landmark className="h-5 w-5" />} label="Cash & bank" value={omr(33400)} basis="Balance 20 Jan · 6 unreconciled" onClick={() => ctx.navigate('F06')} />
          <KpiCard tint="primary" icon={<Clock3 className="h-5 w-5" />} label="Unbilled usage" value={f.timesheetApproved ? '133.5 h' : '124 h'} basis={`${omr(f.timesheetApproved ? 5112 : 4960)} · Estimated`} onClick={() => ctx.navigate('F02')} />
          <KpiCard tint="alert" icon={<FilePen className="h-5 w-5" />} label="Pending amendments" value={f.amendmentApproved ? '0' : '1'} basis={f.amendmentApproved ? 'INV-2027-0298 approved · ready to post' : f.amendmentSubmitted ? '−OMR 300.000 · with GM' : '−OMR 300.000 · Draft'} onClick={() => ctx.navigate('F10')} />
        </div>

        {/* Action centre */}
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Card pad={false} id="f01-billing" className="scroll-mt-4">
            <div className="p-6 pb-3"><CardHeader title="Billing queue" sub="Approved work not yet invoiced · flags missing sheets and duplicates" /></div>
            {queue.map(q => (
              <div key={q.id} className={`flex flex-wrap items-center gap-3 border-t border-line px-6 py-3 ${q.tone === 'indigo' ? 'bg-primary-tint/50' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{q.id} <span className="font-normal text-muted">· {q.a} · {q.c}</span></p>
                  <p className="mt-1"><Pill tone={q.tone} icon={q.tone === 'indigo' ? <Sparkles className="h-3 w-3" /> : !q.billable && q.amt === null && !('schedule' in q) ? <Hourglass className="h-3 w-3" /> : undefined}>{q.flag}</Pill></p>
                </div>
                <span className="tabular text-[14px]">{q.h}</span>
                <span className="tabular w-28 text-end text-[14px] font-medium">
                  {q.amt !== null ? omr(q.amt) : 'schedule' in q ? <span className="text-faint">On schedule</span> : <span className="text-faint" title="Not calculated until approved">— not yet</span>}
                </span>
              </div>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-3">
              <p className="text-[12px] text-muted">Only approved, clean sheets are built · amounts ex VAT, Estimated</p>
              <Button size="sm" variant="primary" disabled={!scope} onClick={() => ctx.toast(`Draft invoices created from ${scope} approved sheet${scope === 1 ? '' : 's'}. Flagged sheets left in the queue.`)}>Build invoices ({scope} sheet{scope === 1 ? '' : 's'})</Button>
            </div>
          </Card>

          <Card pad={false}>
            <div className="p-6 pb-3"><CardHeader title="Invoice approval queue" sub="Drafts and amendments · ex VAT · Invoiced on posting" /></div>
            {[
              { id: 'INV-2027-0298', c: 'Duqm Marine Works', note: f.amendmentApproved ? 'Amendment approved by Nasser Al Said · ready to post' : f.amendmentSubmitted ? 'Amendment with GM · above your OMR 250.000 limit' : 'Draft · management discount −OMR 300.000 to review', amt: f.amendmentApproved ? 2200 : 2500, s: f.amendmentApproved ? 'approved' : f.amendmentSubmitted ? 'pending' : 'draft', go: true },
              { id: 'INV-2027-0301', c: 'Muscat Roads & Bridges', note: '3 lines · approved timesheets', amt: 4280, s: 'draft', go: false },
              { id: 'INV-2027-0302', c: 'Al Wusta Infra Co', note: 'Mobilization only', amt: 640, s: 'draft', go: false },
            ].map(r => (
              <button key={r.id} onClick={() => r.go ? ctx.navigate('F10') : ctx.toast(`${r.id} opens in the invoice builder.`, 'info')} className="flex w-full items-center gap-3 border-t border-line px-6 py-3 text-start hover:bg-page/60">
                <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{r.id} <span className="font-normal text-muted">· {r.c}</span></p><p className="text-[12px] text-muted">{r.note}</p></div>
                <span className="tabular text-[14px] font-medium">{omr(r.amt)}</span>
                <Status s={r.s} />
                <ArrowRight className="h-4 w-4 text-faint rtl:rotate-180" />
              </button>
            ))}
          </Card>

          <Card>
            <CardHeader title="Collections due this week" sub="Invoiced, not collected · by due date" />
            {[['Duqm Marine Works', 'INV-2027-0256', 5000, 'Due Thu 21 Jan'], ['Al Batinah Contracting LLC', 'INV-2027-0262', 1840, 'Due Sat 23 Jan'], ['Sohar Industrial Builders', 'INV-2027-0249', 2210, 'Overdue 6 days']].map(r => (
              <div key={r[1] as string} className="flex items-center gap-3 border-b border-line py-3 text-[13px] last:border-b-0">
                <Avatar name={r[0] as string} color="#16A34A" size={30} />
                <span className="min-w-0 flex-1"><span className="font-medium">{r[0]}</span><span className={`block text-[12px] ${(r[3] as string).startsWith('Overdue') ? 'text-alert' : 'text-muted'}`}>{r[1]} · {r[3]}</span></span>
                <span className="tabular font-semibold">{omr(r[2] as number)}</span>
                <Button size="sm" variant="ghost" icon={<Phone className="h-3.5 w-3.5" />} onClick={() => ctx.toast(`Calling accounts at ${r[0]} — logged to ${r[1]}.`, 'info')}>Call</Button>
              </div>
            ))}
          </Card>

          <Card id="f01-bank" className="scroll-mt-4">
            <CardHeader title="Bank reconciliation exceptions" sub="6 unreconciled · Bank Muscat 0123 · 3 shown" icon={<span className="grid h-9 w-9 place-items-center rounded-full bg-workshop-tint text-workshop"><Scale className="h-4 w-4" /></span>} />
            {[['18 Jan', 'Transfer in — ref DMW/JAN', 2400, 'Unmatched receipt'], ['17 Jan', 'Bank charges', -12.5, 'No journal'], ['15 Jan', 'Cheque 004412', -940, 'Amount differs by OMR 0.500']].map(r => (
              <div key={r[1] as string} className="flex items-center gap-3 border-b border-line py-3 text-[13px] last:border-b-0">
                <span className="tabular w-14 text-muted">{r[0]}</span>
                <span className="min-w-0 flex-1"><span className="font-medium">{r[1]}</span><span className="block text-[12px] text-workshop">{r[3]}</span></span>
                <span className="tabular font-semibold">{omr(r[2] as number)}</span>
                <Button size="sm" icon={<HandCoins className="h-3.5 w-3.5" />} onClick={() => ctx.toast('Match proposed — confirm in Cash & bank.', 'info')}>Match</Button>
              </div>
            ))}
          </Card>
        </div>

        {/* Balances and close */}
        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Card className="scroll-mt-4 xl:col-span-2" id="f01-aging">
            <CardHeader title="Receivables & payables" sub="Invoiced, not collected · aging by due date · at 20 Jan 2027" />
            <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
              <div><p className="text-[12px] text-muted">Total receivables</p><p className="tabular text-[28px] font-semibold">{omr(34000)}</p></div>
              <div><p className="text-[12px] text-muted">Overdue</p><p className="tabular text-[20px] font-semibold text-alert">{omr(16300)}</p></div>
              <div><p className="text-[12px] text-muted">Payables (supplier bills, unpaid)</p><p className="tabular text-[20px] font-semibold">{omr(18000)}</p></div>
            </div>
            <div className="mt-5"><StackBar h={14} parts={AGING.map(a => ({ value: a.v, color: a.c, label: a.l }))} /></div>
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {AGING.map(a => (
                <button key={a.l} onClick={() => ctx.toast(`Receivables ${a.l} days — filtered customer list.`, 'info')} className="rounded-[12px] border border-line p-3 text-start hover:bg-page">
                  <p className="flex items-center gap-1.5 text-[12px] text-muted"><span className="h-2 w-2 rounded-full" style={{ background: a.c }} />{a.l} days</p>
                  <p className="tabular mt-1 text-[15px] font-semibold">{omr(a.v)}</p>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Period close · Jan 2027" sub="4 of 7 complete" />
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-page"><div className="h-full w-[57%] rounded-full bg-finance" /></div>
            <ul className="space-y-2.5 text-[13px]">
              {CLOSE.map(([t, d]) => (
                <li key={t} className="flex items-center gap-2.5">{d ? <CircleCheck className="h-4 w-4 text-finance" /> : <Circle className="h-4 w-4 text-faint" />}<span className={d ? 'text-muted' : 'font-medium'}>{t}</span></li>
              ))}
            </ul>
            <Button className="mt-4 w-full" icon={<Lock className="h-4 w-4" />} onClick={() => ctx.navigate('F13')}>Finish close · 3 steps left</Button>
          </Card>
        </div>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
}

const AGING = [
  { l: '0–30', v: 17700, c: '#16A34A' },
  { l: '31–60', v: 9100, c: '#D97706' },
  { l: '61–90', v: 4800, c: '#EA580C' },
  { l: '90+', v: 2400, c: '#DC2626' },
]

const CLOSE: [string, boolean][] = [
  ['Post all approved invoices', true],
  ['Depreciation run', true],
  ['Payroll accounting', true],
  ['Inventory valuation', true],
  ['Bank reconciliation (6 open)', false],
  ['Intercompany matching', false],
  ['VAT return review (Oman)', false],
]
