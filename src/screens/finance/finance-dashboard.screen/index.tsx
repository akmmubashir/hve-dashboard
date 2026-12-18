import React, { useEffect } from 'react'
import { TrendingUp, Wallet, PiggyBank, Landmark, Clock3, FilePen, Scale, HandCoins, CircleCheck, Circle, Lock, Sparkles, Phone, ArrowRight, Hourglass } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { HeroCard, FigureCard } from '../../../shared/affa/hero'
import { Card, CardHeader, KpiCard, Pill, Status, StateGate, Button, Avatar } from '../../../shared/affa/ui'
import { StackBar } from '../../../shared/affa/charts'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useStore } from '../../../shared/affa/store'
import { useInvoices, vatOf } from '../../../shared/affa/invoices'
import { useSheets, buildInvoices, billedStore, billedHours } from '../../../shared/affa/billing'
import { useCloseSteps } from '../../../shared/affa/closing'
import { usePeriod } from '../../../shared/affa/books'
import { bankStore } from '../../../shared/affa/financeStores'
import { useCustomers } from '../../../shared/affa/registry'
import { askContact, downloadCsv } from '../../../shared/affa/actions'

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

  const sheets = useSheets(f)
  const ready = sheets.filter(s => s.group === 'ready')
  const queue = [...ready, ...sheets.filter(s => s.group !== 'ready')].slice(0, 7)
  const drafts = useInvoices(f).filter(i => (i.g === 'draft' || i.g === 'approval') && !i.against)
  const amend = drafts.find(d => d.id === 'INV-2027-0298')
  const steps = useCloseSteps(), done = steps.filter(s => s.done).length
  const { locked } = usePeriod()
  const billed = billedHours(useStore(billedStore))
  const openH = (f.timesheetApproved ? 133.5 : 124) - billed.h, openV = (f.timesheetApproved ? 5112 : 4960) - billed.v
  const matched = useStore(bankStore)
  const bank = BANK.filter(b => !matched.includes(b[4]))
  const custs = useCustomers()

  return (
    <Shell role="fm" active="dashboard" context="AFFA Heavy Equipment LLC">
      <PageHeader title="Finance" sub="Fatma Al Lawati · books are per company — AFFA Heavy Equipment LLC selected" actions={<Button onClick={() => { downloadCsv('AFFA finance Jan 2027', [['Figure', 'OMR', 'Basis'], ['Revenue', '76700.000', 'Recognized'], ['Expenses', '55650.000', 'Recognized'], ['Profit', '21050.000', 'Recognized'], ['Cash and bank', '33400.000', 'Book'], ['Receivables', '34000.000', 'Invoiced'], ['Payables', '18000.000', 'Billed to us'], [], ['Draft invoice', 'Customer', 'Amount ex VAT', 'VAT'], ...drafts.map(d => [d.id, d.c, d.amt.toFixed(3), vatOf(d.amt).toFixed(3)])]); ctx.toast('Finance summary downloaded as CSV.') }}>Export</Button>} />
      <ContextBar items={[{ label: 'Company', value: 'AFFA Heavy Equipment LLC' }, { label: 'Branches', value: 'Muscat, Sohar, Duqm' }, { label: 'Period', value: locked ? 'Jan 2027 (locked)' : 'Jan 2027 (open)' }, { label: 'Compare', value: 'Dec 2026' }, { label: 'Refreshed', value: '20 Jan 09:30 GST' }]} />

      <StateGate state={state} emptyTitle="No company selected" emptyText="Finance books are kept per company. Pick a company in the context bar to see its figures.">
        <div className="mb-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
          <HeroCard title="Revenue" sub="Last 12 months · OMR thousands · tap a month" value={omr(76700)} note="This month so far · 5.8% above last month" labels={["Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan"]} data={[61, 63, 62, 66, 68, 65, 70, 72, 71, 73, 72.5, 76.7]} format={v => v.toFixed(1) + 'K'} onOpen={() => ctx.navigate('F12')} />
          <FigureCard title="Profit this month" value={omr(21050)} note="After all costs, 27.4% of revenue" action="Open reports" onAction={() => ctx.navigate('F12')} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          <KpiCard tint="workshop" icon={<Wallet className="h-5 w-5" />} label="Expenses" value={omr(55650)} basis="Jan 2027 MTD · Recognized" delta={3.1} deltaGood="down" onClick={() => ctx.navigate('F12')} />
          <KpiCard tint="fleet" icon={<Landmark className="h-5 w-5" />} label="Cash & bank" value={omr(33400)} basis={`Balance 20 Jan · ${6 - matched.length} unreconciled`} onClick={() => ctx.navigate('F06')} />
          <KpiCard tint="primary" icon={<Clock3 className="h-5 w-5" />} label="Unbilled usage" value={`${openH} h`} basis={`${omr(openV)} · Estimated`} onClick={() => ctx.navigate('F02')} />
          <KpiCard tint="alert" icon={<FilePen className="h-5 w-5" />} label="Pending amendments" value={f.amendmentApproved ? '0' : '1'} basis={!amend ? 'INV-2027-0298 posted' : f.amendmentApproved ? 'INV-2027-0298 approved · ready to post' : f.amendmentSubmitted ? '−OMR 300.000 · with GM' : '−OMR 300.000 · Draft'} onClick={() => ctx.navigate('F10')} />
        </div>

        {/* Action centre */}
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <Card pad={false} id="f01-billing" className="scroll-mt-4">
            <div className="p-6 pb-3"><CardHeader title="Billing queue" sub="Approved work not yet invoiced · flags missing sheets and duplicates" /></div>
            {queue.map(q => (
              <button key={q.id} onClick={() => ctx.navigate('F02', { focus: q.group })} className={`flex w-full flex-wrap items-center gap-3 border-t border-line px-6 py-3 text-start hover:bg-page/60 ${q.isNew ? 'bg-primary-tint/50' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold">{q.id} <span className="font-normal text-muted">· {q.a} · {q.c}</span></p>
                  <p className="mt-1"><Pill tone={q.isNew ? 'indigo' : q.group === 'ready' ? 'green' : q.group === 'flagged' ? 'red' : 'grey'} icon={q.isNew ? <Sparkles className="h-3 w-3" /> : q.group === 'awaiting' ? <Hourglass className="h-3 w-3" /> : undefined}>{q.flag}</Pill></p>
                </div>
                <span className="tabular text-[14px]">{q.h.toFixed(1)} h</span>
                <span className="tabular w-28 text-end text-[14px] font-medium">
                  {q.group === 'schedule' ? <span className="text-faint">On schedule</span> : q.group === 'awaiting' ? <span className="text-faint" title="Not calculated until approved">— not yet</span> : omr(q.h * q.rate)}
                </span>
              </button>
            ))}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-3">
              <p className="text-[12px] text-muted">Only approved, clean sheets are built · amounts ex VAT, Estimated</p>
              <Button size="sm" variant="primary" disabled={!ready.length || ctx.role !== 'fm'} onClick={() => { const ids = buildInvoices(ready); ctx.toast(`Drafts ${ids.join(', ')} made from ${ready.length} approved sheets. Flagged sheets stay in the queue.`) }}>Build invoices ({ready.length} sheet{ready.length === 1 ? '' : 's'})</Button>
            </div>
          </Card>

          <Card pad={false}>
            <div className="p-6 pb-3"><CardHeader title="Invoice approval queue" sub="Drafts and amendments · ex VAT · Invoiced on posting" /></div>
            {drafts.length === 0 && <p className="border-t border-line px-6 py-8 text-center text-[13px] text-muted">No drafts left to post.</p>}
            {drafts.slice(0, 6).map(r => (
              <button key={r.id} onClick={() => r.id === 'INV-2027-0298' ? ctx.navigate('F10') : ctx.navigate('F03', { focus: r.id })} className="flex w-full items-center gap-3 border-t border-line px-6 py-3 text-start hover:bg-page/60">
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
                <Button size="sm" variant="ghost" icon={<Phone className="h-3.5 w-3.5" />} onClick={() => askContact({ id: r[1] as string, name: r[0] as string, phone: custs.find(c => c.name === r[0])?.phone, about: `${r[1]} · ${omr(r[2] as number)} · ${r[3]}` })}>Call</Button>
              </div>
            ))}
          </Card>

          <Card id="f01-bank" className="scroll-mt-4">
            <CardHeader title="Bank reconciliation exceptions" sub={`${6 - matched.length} unreconciled · Bank Muscat 0123`} icon={<span className="grid h-9 w-9 place-items-center rounded-full bg-workshop-tint text-workshop"><Scale className="h-4 w-4" /></span>} />
            {bank.length === 0 && <p className="text-[13px] text-muted">These lines are matched. Open Cash &amp; bank for the rest.</p>}
            {bank.map(r => (
              <div key={r[1] as string} className="flex items-center gap-3 border-b border-line py-3 text-[13px] last:border-b-0">
                <span className="tabular w-14 text-muted">{r[0]}</span>
                <span className="min-w-0 flex-1"><span className="font-medium">{r[1]}</span><span className="block text-[12px] text-workshop">{r[3]}</span></span>
                <span className="tabular font-semibold">{omr(r[2] as number)}</span>
                <Button size="sm" icon={<HandCoins className="h-3.5 w-3.5" />} onClick={() => ctx.navigate('F06')}>Match</Button>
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
                <button key={a.l} onClick={() => ctx.navigate('F04', { focus: a.l.replace('–', '-') })} className="rounded-[12px] border border-line p-3 text-start hover:bg-page">
                  <p className="flex items-center gap-1.5 text-[12px] text-muted"><span className="h-2 w-2 rounded-full" style={{ background: a.c }} />{a.l} days</p>
                  <p className="tabular mt-1 text-[15px] font-semibold">{omr(a.v)}</p>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title="Period close · Jan 2027" sub={locked ? 'Locked' : `${done} of ${steps.length} complete`} />
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-page"><div className="h-full rounded-full bg-finance" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
            <ul className="space-y-2.5 text-[13px]">
              {steps.map(({ t, done: d }) => (
                <li key={t} className="flex items-center gap-2.5">{d ? <CircleCheck className="h-4 w-4 text-finance" /> : <Circle className="h-4 w-4 text-faint" />}<span className={d ? 'text-muted' : 'font-medium'}>{t}</span></li>
              ))}
            </ul>
            <Button className="mt-4 w-full" icon={<Lock className="h-4 w-4" />} onClick={() => ctx.navigate('F13')}>{locked ? 'Open period close' : done === steps.length ? 'Request the lock' : `Finish close · ${steps.length - done} steps left`}</Button>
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

const BANK: [string, string, number, string, string][] = [
  ['18 Jan', 'Transfer in — ref DMW/JAN', 2400, 'Unmatched receipt', 'SL-1'],
  ['17 Jan', 'Bank charges', -12.5, 'No journal', 'SL-2'],
  ['15 Jan', 'Cheque 004412', -940, 'Amount differs by OMR 0.500', 'SL-3'],
]
