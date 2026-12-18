import React, { useState } from 'react'
import { Download, CalendarClock } from 'lucide-react'
import { Card, CardHeader, Button, Pill } from '../../../shared/affa/ui'
import { useAffa, canOpen } from '../../../shared/affa/context'
import { useStore } from '../../../shared/affa/store'
import { scheduleStore, budgetStore } from '../../../shared/affa/financeStores'
import { downloadCsv } from '../../../shared/affa/actions'
import { useVehicles } from '../../../shared/affa/registry'
import { useSheets } from '../../../shared/affa/billing'
import { TB } from '../ledger.screen'
import { BOXES } from '../tax-oman-vat.screen'
import { BASE } from '../budgets.screen'
import { CUSTOMERS } from '../receivables.screen'
import { LINES } from '../cash-bank.screen'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Basis, CONSOLIDATED, STATE_OPTIONS, type BasisKey } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F12Reports(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const [rep, setRep] = useState('pl')
  const [company, setCompany] = useState('')
  const cons = company === CONSOLIDATED
  const k = cons ? 1.32 : 1
  const units = useVehicles(), sheets = useSheets(ctx.flags), moves = useStore(budgetStore), plans = useStore(scheduleStore)
  const data = reportData(rep)
  const to = ctx.role === 'gm' ? 'Nasser Al Said' : 'Fatma Al Lawati'
  const planned = plans.find(p => p.id === rep)
  const r = REPORTS.flatMap(g => g.items).find(i => i.id === rep)!

  /** Every report is built from the same records its live page shows. */
  function reportData(id: string): { head: string[]; rows: (string | number)[][]; bold?: number[]; pct?: number[]; note: string } {
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
    const acc = (no: string) => { const l = TB.find(x => x.a.startsWith(no))!; return l.dr - l.cr }
    if (id === 'tb') { const rows = TB.map(l => [l.a, l.dr, l.cr]); return { head: ['Account', 'Debit', 'Credit'], rows: [...rows, ['Total', sum(TB.map(l => l.dr)), sum(TB.map(l => l.cr))]], bold: [rows.length], note: 'Balances at 20 Jan 2027, before journals still in draft.' } }
    if (id === 'bs') {
      const net = acc('1500') + acc('1590'), assets = acc('1100') + acc('1200') + net, owed = -acc('2100') - acc('2200'), eq = -acc('3000'), profit = assets - owed - eq
      return { head: ['Line', 'OMR'], rows: [['Cash & bank', acc('1100')], ['Receivables', acc('1200')], ['Equipment, net of depreciation', net], ['Total assets', assets], ['Payables', -acc('2100')], ['VAT owed', -acc('2200')], ['Equity & reserves', eq], ['Profit this year', profit], ['Total liabilities and equity', owed + eq + profit]], bold: [3, 8], note: 'From the trial balance at 20 Jan 2027.' }
    }
    if (id === 'cf') {
      const close = acc('1100'), inn = LINES.filter(l => l.amt > 0), out = LINES.filter(l => l.amt < 0), net = sum(LINES.map(l => l.amt))
      return { head: ['Movement', 'OMR'], rows: [['Cash & bank before these lines', close - net], ...inn.map(l => [`${l.date} · ${l.text}`, l.amt]), ...out.map(l => [`${l.date} · ${l.text}`, l.amt]), ['Cash & bank now', close]], bold: [0, LINES.length + 1], note: 'Bank lines still open between 11 and 18 Jan 2027.' }
    }
    if (id === 'asset') { const v = units.filter(u => u.own === 'Owned' && u.rev > 0).sort((a, b) => (b.profit ?? 0) - (a.profit ?? 0)); return { head: ['Machine', 'Revenue', 'Costs', 'Profit', 'Return'], rows: v.map(u => [`${u.id} · ${u.name}`, u.rev, u.rev - (u.profit ?? 0), u.profit ?? 0, u.value ? ((u.profit ?? 0) / u.value) * 100 : 0]), pct: [4], note: 'Since purchase. Return is profit ÷ purchase cost.' } }
    if (id === 'cust') return { head: ['Customer', 'Open invoices', 'Owed', 'Credit limit', 'Limit used'], rows: CUSTOMERS.map(c => [c.name, String(c.invoices), sum(c.b), c.limit, (sum(c.b) / c.limit) * 100]), pct: [4], note: 'Open invoices at 20 Jan 2027, VAT included.' }
    if (id === 'aging') return { head: ['Customer', '0–30 days', '31–60', '61–90', '90+', 'Total'], rows: [...CUSTOMERS.map(c => [c.name, ...c.b, sum(c.b)]), ['Total', ...[0, 1, 2, 3].map(i => sum(CUSTOMERS.map(c => c.b[i]))), sum(CUSTOMERS.flatMap(c => c.b))]], bold: [CUSTOMERS.length], note: 'By days since the invoice, at 20 Jan 2027.' }
    if (id === 'budget') return { head: ['Line', 'Budget', 'Actual', 'Better or worse'], rows: BASE.map(l => { const b = l.budget + (moves[l.name] ?? 0); return [l.name, b, l.actual, l.kind === 'rev' ? l.actual - b : b - l.actual] }), note: 'Approved budget transfers are included. A minus means worse than budget.' }
    if (id === 'vat') { const o = sum(BOXES.filter(b => b.side === 'out').map(b => b.vat)), n = sum(BOXES.filter(b => b.side === 'in').map(b => b.vat)); return { head: ['Box', 'Value', 'VAT'], rows: [...BOXES.map(b => [`${b.box} · ${b.d}`, b.v, b.vat]), ['Net VAT payable', '', o - n]], bold: [BOXES.length], note: 'Return for Q4 2026.' } }
    const ready = sheets.filter(s => s.group !== 'schedule' && s.rate > 0)
    return { head: ['Timesheet', 'Customer', 'Hours', 'Rate', 'Value'], rows: [...ready.map(s => [`${s.id} · ${s.a} · ${s.date}`, s.c, String(s.h), s.rate, s.h * s.rate]), ['Total', '', String(sum(ready.map(s => s.h))), '', sum(ready.map(s => s.h * s.rate))]], bold: [ready.length], note: 'Hours not invoiced yet, at contract rates.' }
  }

  return (
    <FinFrame active="reports" crumb="Reports" state={state} allowConsolidated onCompany={setCompany} title="Reports"
      sub={cons ? 'Consolidated across AFFA Heavy Equipment and AFFA Logistics & Cranes · intercompany eliminated' : 'Per company · every figure states its period and basis'}
      actions={<><Button icon={<CalendarClock className="h-4 w-4" />} onClick={() => { if (planned) { scheduleStore.set(x => x.filter(p => p.id !== rep)); ctx.toast(`${r.name} is no longer sent each month.`, 'info') } else { scheduleStore.set(x => [...x, { id: rep, name: r.name, to }]); ctx.toast(`${r.name} goes to ${to} on the 3rd working day of each month.`) } }}>{planned ? 'Stop monthly report' : 'Send monthly'}</Button>
        <Button variant="success" icon={<Download className="h-4 w-4" />} onClick={() => { const c = (v: string | number) => (typeof v === 'number' ? v.toFixed(3) : v); downloadCsv(`${r.name} Jan 2027`, rep === 'pl' ? [['Line', 'Jan 2027 OMR', 'Dec 2026 OMR'], ...PL.map(([a, j, d]) => [a, c(j * k), c(d * k)])] : [data.head, ...data.rows.map(x => x.map(c))]); ctx.toast(`${r.name} downloaded.`) }}>Export</Button></>}>
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card pad={false} className="self-start">
          {REPORTS.map(g => (
            <div key={g.group} className="border-b border-line p-3 last:border-b-0">
              <p className="px-2 pb-1.5 text-[12px] font-semibold text-muted">{g.group}</p>
              {g.items.map(i => (
                <button key={i.id} onClick={() => setRep(i.id)} className={`flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-start text-[13px] transition-colors ${rep === i.id ? 'bg-finance-tint font-semibold text-finance-ink' : 'hover:bg-page'}`}>
                  <span className="truncate">{i.name}</span><Basis b={i.basis} />
                </button>
              ))}
            </div>
          ))}
        </Card>

        <Card pad={false} className="min-w-0">
          <div className="border-b border-line p-6 pb-4">
            <CardHeader title={r.name} sub={`${rep === 'pl' ? 'Jan 2027 vs Dec 2026 · ' : ''}${company} · OMR`} action={<Basis b={r.basis} />} />
          </div>
          {rep === 'pl' ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px]">
                <thead><tr className="border-b border-line text-[12px] text-muted"><th className="px-6 py-2.5 text-start font-medium">Line</th><th className="px-4 text-end font-medium">Jan 2027</th><th className="px-4 text-end font-medium">Dec 2026</th><th className="px-6 text-end font-medium">Change</th></tr></thead>
                <tbody>
                  {PL.map(([name, jan, dec, bold, go]) => (
                    <tr key={name} onClick={go ? () => ctx.navigate(go) : undefined} className={`border-b border-line last:border-b-0 ${go ? 'cursor-pointer hover:bg-page/70' : ''} ${bold ? 'bg-page/60 font-semibold' : ''}`}>
                      <td className="px-6 py-2.5">{name}</td>
                      <td className="tabular px-4 text-end">{omr(jan * k, { bare: true })}</td>
                      <td className="tabular px-4 text-end text-muted">{omr(dec * k, { bare: true })}</td>
                      <td className={`tabular px-6 text-end ${jan >= dec ? 'text-finance-ink' : 'text-alert'}`}>{(((jan - dec) / Math.abs(dec)) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="px-6 py-3 text-[12px] text-muted">Click a line to open its source. Revenue Recognized on usage, not on invoice date.</p>
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-[13px]">
                <thead><tr className="border-b border-line text-[12px] text-muted">{data.head.map((h, i) => <th key={h} className={`px-6 py-2.5 font-medium ${i ? 'text-end' : 'text-start'}`}>{h}</th>)}</tr></thead>
                <tbody>{data.rows.map((row, k) => <tr key={k} className={`border-b border-line last:border-b-0 ${data.bold?.includes(k) ? 'bg-page/60 font-semibold' : ''}`}>{row.map((c, i) => <td key={i} className={`px-6 py-2.5 ${i ? 'tabular text-end' : ''}`}>{typeof c === 'number' ? (data.pct?.includes(i) ? `${c.toFixed(1)}%` : omr(c, { bare: true })) : c}</td>)}</tr>)}</tbody>
              </table></div>
              <div className="flex flex-wrap items-center gap-3 border-t border-line px-6 py-3 text-[12px] text-muted"><span className="min-w-0 flex-1">{data.note}{cons && ' AFFA Heavy Equipment only: the other company’s detail is not in this demo.'}</span>{r.go && canOpen(ctx.role, r.go) && <Button size="sm" onClick={() => ctx.navigate(r.go!)}>Open live view</Button>}</div>
            </div>
          )}
        </Card>
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-muted"><Pill tone="slate">Imported from Focus</Pill>Periods before Jan 2027 come from the migrated ledger and show “No data” where not imported, never zero.</p>
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
}

type Rep = { id: string; name: string; basis: BasisKey; go?: 'F04' | 'F05' | 'F07' | 'F08' | 'F09' | 'F06' | 'F11' }

const REPORTS: { group: string; items: Rep[] }[] = [
  { group: 'Financial statements', items: [
    { id: 'pl', name: 'Profit & loss', basis: 'Recognized' },
    { id: 'bs', name: 'Balance sheet', basis: 'Book', go: 'F07' },
    { id: 'cf', name: 'Cash flow', basis: 'Collected', go: 'F06' },
    { id: 'tb', name: 'Trial balance', basis: 'Recognized', go: 'F07' },
  ] },
  { group: 'Operations finance', items: [
    { id: 'asset', name: 'Profit per equipment', basis: 'Recognized', go: 'F08' },
    { id: 'cust', name: 'Customer balances', basis: 'Invoiced', go: 'F04' },
    { id: 'aging', name: 'Receivables aging', basis: 'Invoiced', go: 'F04' },
    { id: 'budget', name: 'Budget vs actual', basis: 'Recognized', go: 'F11' },
  ] },
  { group: 'Compliance', items: [
    { id: 'vat', name: 'VAT return workings', basis: 'Invoiced', go: 'F09' },
    { id: 'pipeline', name: 'Unbilled usage', basis: 'Estimated' },
  ] },
]

const PL: [string, number, number, boolean, ('F04' | 'F05' | 'F07' | 'F08' | 'F11')?][] = [
  ['Rental revenue', 76700, 72500, false, 'F04'],
  ['Salaries & operators', -21400, -21100, false, 'F07'],
  ['Spare parts', -8420, -7350, false, 'F05'],
  ['Fuel', -6200, -6600, false, 'F05'],
  ['Hired-in equipment', -4000, -2800, false, 'F05'],
  ['Depreciation', -9840, -9840, false, 'F08'],
  ['Workshop & other', -5790, -5980, false, 'F11'],
  ['Net profit · 27.4% margin', 21050, 18830, true],
]
