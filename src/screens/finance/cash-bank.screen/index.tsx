import React, { useState } from 'react'
import { Link2, Plus, CircleCheck, Landmark, Wallet } from 'lucide-react'
import { CashEntryModal } from '../../../shared/affa/financeFlows'
import { Card, CardHeader, Button, Pill } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { useStore } from '../../../shared/affa/store'
import { bankStore } from '../../../shared/affa/financeStores'
import { postingBlocked } from '../../../shared/affa/books'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, Basis, FilterNote, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F06CashBank(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [acct, setAcct] = useState('BM-0123')
  const [f, setF] = useFilter(filter, ['open', 'unmatched', 'nojournal', 'differs', 'done'])
  const done = useStore(bankStore), setDone = bankStore.set
  const [pick, setPick] = useState<string | null>('SL-1')
  const [entry, setEntry] = useState<'receipt' | 'payment' | 'transfer' | 'expense' | null>(null)

  const openEntry = (k: 'receipt' | 'payment' | 'transfer' | 'expense') => { if (!postingBlocked(ctx.toast)) setEntry(k) }

  const lines = LINES.map(l => done.includes(l.id) ? { ...l, k: 'done' as const } : l)
  const openL = lines.filter(l => l.k !== 'done')
  const shown = f === 'open' ? openL : lines.filter(l => l.k === f)
  const cur = lines.find(l => l.id === pick && l.k !== 'done')
  const total = ACCOUNTS.reduce((a, x) => a + x.bal, 0)
  const match = (id: string, how: string) => { if (postingBlocked(ctx.toast)) return; setDone(d => [...d, id]); setPick(openL.find(l => l.id !== id)?.id ?? null); ctx.toast(how) }

  return (
    <FinFrame active="cash" crumb="Cash & bank" state={state} title="Cash & bank" sub="Balances by account and the statement lines still to reconcile before close."
      actions={<><Button onClick={() => openEntry('transfer')}>Cash ↔ bank</Button><Button onClick={() => openEntry('expense')}>Petty-cash expense</Button><Button onClick={() => openEntry('payment')}>Record payment</Button><Button variant="success" icon={<Plus className="h-4 w-4" />} onClick={() => openEntry('receipt')}>Record receipt</Button></>}>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <Card><Fig big label="Cash & bank" v={total} period="Balance 20 Jan 2027" basis="Book" /></Card>
        {ACCOUNTS.map(a => (
          <button key={a.id} onClick={() => setAcct(a.id)} className={`rounded-[16px] border bg-white p-5 text-start shadow-[var(--shadow-soft)] transition-colors ${acct === a.id ? 'border-finance ring-4 ring-finance/10' : 'border-line hover:bg-page'}`}>
            <p className="flex items-center gap-2 text-[12px] text-muted">{a.cash ? <Wallet className="h-3.5 w-3.5" /> : <Landmark className="h-3.5 w-3.5" />}{a.name}</p>
            <p className="tabular mt-1 text-[18px] font-semibold">{omr(a.bal)}</p>
            <p className="mt-1 text-[11px] text-muted">{a.sub}</p>
          </button>
        ))}
      </div>

      {acct !== 'BM-0123' ? (
        <Card className="text-center"><CircleCheck className="mx-auto h-8 w-8 text-finance" /><p className="mt-2 text-[15px] font-semibold">{ACCOUNTS.find(a => a.id === acct)?.name} is reconciled to 19 Jan</p><p className="text-[13px] text-muted">No open statement lines. Switch to Bank Muscat 0123 for the 6 open items.</p></Card>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <Card pad={false}>
            <div className="space-y-3 p-6 pb-4">
              <CardHeader title="Statement lines · Bank Muscat 0123" sub={`Statement to 19 Jan · ${openL.length} open · difference ${omr(openL.reduce((a, l) => a + l.amt, 0))}`} />
              <CountTabs value={f} onChange={setF} items={[
                { key: 'open', label: 'Open', count: openL.length },
                { key: 'unmatched', label: 'Unmatched receipt', count: lines.filter(l => l.k === 'unmatched').length, tone: 'workshop' },
                { key: 'nojournal', label: 'No journal', count: lines.filter(l => l.k === 'nojournal').length, tone: 'alert' },
                { key: 'differs', label: 'Amount differs', count: lines.filter(l => l.k === 'differs').length, tone: 'alert' },
                { key: 'done', label: 'Reconciled today', count: done.length, tone: 'finance' },
              ]} />
              {f !== 'open' && <FilterNote label={f} onClear={() => setF('open')} />}
            </div>
            {shown.length === 0 && <p className="border-t border-line px-6 py-10 text-center text-[13px] text-muted">{f === 'open' ? 'All lines reconciled — the close step can be ticked.' : 'No lines here.'}</p>}
            {shown.map(l => (
              <button key={l.id} onClick={() => l.k !== 'done' && setPick(l.id)} className={`flex w-full items-center gap-3 border-t border-line px-6 py-3 text-start text-[13px] ${pick === l.id && l.k !== 'done' ? 'bg-finance-tint/50' : 'hover:bg-page/60'}`}>
                <span className="tabular w-14 text-muted">{l.date}</span>
                <span className="min-w-0 flex-1"><span className="block font-medium">{l.text}</span><Pill tone={l.k === 'done' ? 'green' : l.k === 'unmatched' ? 'amber' : 'red'} className="mt-1">{KL[l.k]}</Pill></span>
                <span className={`tabular font-semibold ${l.amt < 0 ? '' : 'text-finance-ink'}`}>{omr(l.amt, { sign: true })}</span>
              </button>
            ))}
          </Card>

          <Card className="xl:sticky xl:top-0 xl:self-start">
            <CardHeader title="Match" sub="Suggested from open invoices, bills and journals" />
            {!cur ? <p className="text-[13px] text-muted">Pick an open statement line.</p> : <>
              <div className="rounded-[12px] bg-page p-3 text-[13px]"><p className="text-muted">{cur.date} · {cur.text}</p><p className="tabular mt-0.5 text-[18px] font-semibold">{omr(cur.amt, { sign: true })}</p><p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">Bank statement <Basis b={cur.amt > 0 ? 'Collected' : 'Paid'} /></p></div>
              <p className="mb-2 mt-4 text-[12px] font-medium text-muted">Suggestions</p>
              {cur.sugg.map(s => (
                <div key={s.ref} className="mb-2 flex items-center gap-3 rounded-[12px] border border-line p-3 text-[13px]">
                  <span className="min-w-0 flex-1"><b>{s.ref}</b><span className="block text-[12px] text-muted">{s.sub}</span></span>
                  <Button size="sm" variant="success" icon={<Link2 className="h-3.5 w-3.5" />} onClick={() => match(cur.id, `${cur.text} matched to ${s.ref}. ${openL.length - 1} line${openL.length - 1 === 1 ? '' : 's'} left.`)}>Match</Button>
                </div>
              ))}
              <Button className="mt-2 w-full" icon={<Plus className="h-4 w-4" />} onClick={() => match(cur.id, `Journal drafted for ${cur.text} (${omr(cur.amt)}) and matched. Posting needs a second approver.`)}>Create journal and match</Button>
            </>}
          </Card>
        </div>
      )}
      {entry && <CashEntryModal initial={entry} onClose={() => setEntry(null)} onDone={m => { setEntry(null); ctx.toast(m) }} />}
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'open',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['open', 'unmatched', 'nojournal', 'differs', 'done'] },
}

const KL = { unmatched: 'Unmatched receipt', nojournal: 'No journal', differs: 'Amount differs', done: 'Reconciled' }

const ACCOUNTS = [
  { id: 'BM-0123', name: 'Bank Muscat 0123', bal: 24850.25, sub: 'Current · 6 open lines', cash: false },
  { id: 'NBO-4471', name: 'NBO 4471', bal: 7920, sub: 'Collections · reconciled', cash: false },
  { id: 'PC', name: 'Petty cash', bal: 629.75, sub: 'Sohar 380.000 · Duqm 249.750', cash: true },
]

type Line = { id: string; date: string; text: string; amt: number; k: 'unmatched' | 'nojournal' | 'differs' | 'done'; sugg: { ref: string; sub: string }[] }

export const LINES: Line[] = [
  { id: 'SL-1', date: '18 Jan', text: 'Transfer in — ref DMW/JAN', amt: 2400, k: 'unmatched', sugg: [{ ref: 'INV-2026-1201 (part)', sub: 'Duqm Marine Works · open 3,200.000' }, { ref: 'On account', sub: 'Hold as unapplied cash for Duqm Marine Works' }] },
  { id: 'SL-2', date: '17 Jan', text: 'Bank charges', amt: -12.5, k: 'nojournal', sugg: [{ ref: 'Bank charges 6810', sub: 'Recurring rule · monthly' }] },
  { id: 'SL-3', date: '15 Jan', text: 'Cheque 004412', amt: -940, k: 'differs', sugg: [{ ref: 'PAY-0318 · 940.500', sub: 'Al Maha Tyres · differs by 0.500' }] },
  { id: 'SL-4', date: '14 Jan', text: 'POS settlement — Sohar yard', amt: 186, k: 'unmatched', sugg: [{ ref: 'Cash sale CS-0042', sub: 'Scrap sale · 186.000' }] },
  { id: 'SL-5', date: '13 Jan', text: 'Transfer in — SIB/1170', amt: 1500, k: 'unmatched', sugg: [{ ref: 'INV-2026-1140 (part)', sub: 'Sohar Industrial Builders · open 2,800.000' }] },
  { id: 'SL-6', date: '11 Jan', text: 'Card fee — POS terminal', amt: -4.2, k: 'nojournal', sugg: [{ ref: 'Bank charges 6810', sub: 'Recurring rule · monthly' }] },
]
