import React, { useState } from 'react'
import { Download, CalendarClock, FileSpreadsheet } from 'lucide-react'
import { Card, CardHeader, Button, Pill } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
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
  const r = REPORTS.flatMap(g => g.items).find(i => i.id === rep)!

  return (
    <FinFrame active="reports" crumb="Reports" state={state} allowConsolidated onCompany={setCompany} title="Reports"
      sub={cons ? 'Consolidated across AFFA Heavy Equipment and AFFA Logistics & Cranes · intercompany eliminated' : 'Per company · every figure states its period and basis'}
      actions={<><Button icon={<CalendarClock className="h-4 w-4" />} onClick={() => ctx.toast(`${r.name} scheduled monthly on the 3rd working day to ${ctx.role === 'gm' ? 'Nasser Al Said' : 'Fatma Al Lawati'}.`, 'info')}>Schedule</Button>
        <Button variant="success" icon={<Download className="h-4 w-4" />} onClick={() => ctx.toast(`${r.name} · Jan 2027 · ${company} exported to Excel.`)}>Export</Button></>}>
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
            <CardHeader title={r.name} sub={`Jan 2027 vs Dec 2026 · ${company} · OMR`} action={<Basis b={r.basis} />} />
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
            <div className="grid min-h-[320px] place-items-center p-6 text-center">
              <div className="max-w-sm">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-finance-tint text-finance"><FileSpreadsheet className="h-5 w-5" /></span>
                <p className="mt-3 text-[15px] font-semibold">{r.name} · Jan 2027</p>
                <p className="mt-1 text-[13px] text-muted">{r.desc}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button variant="success" onClick={() => ctx.toast(`${r.name} generated · ${company}.`)}>Run report</Button>
                  {r.go && <Button onClick={() => ctx.navigate(r.go!)}>Open live view</Button>}
                </div>
              </div>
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

type Rep = { id: string; name: string; basis: BasisKey; desc: string; go?: 'F04' | 'F05' | 'F07' | 'F08' | 'F09' | 'F06' | 'F11' }

const REPORTS: { group: string; items: Rep[] }[] = [
  { group: 'Financial statements', items: [
    { id: 'pl', name: 'Profit & loss', basis: 'Recognized', desc: '' },
    { id: 'bs', name: 'Balance sheet', basis: 'Book', desc: 'Assets, liabilities and equity at 31 Jan 2027.', go: 'F07' },
    { id: 'cf', name: 'Cash flow', basis: 'Collected', desc: 'Operating, investing and financing cash movements.', go: 'F06' },
    { id: 'tb', name: 'Trial balance', basis: 'Recognized', desc: 'Every account, debits equal credits.', go: 'F07' },
  ] },
  { group: 'Operations finance', items: [
    { id: 'asset', name: 'Profit per equipment', basis: 'Recognized', desc: 'Revenue less fuel, parts, labour and depreciation for each unit.', go: 'F08' },
    { id: 'cust', name: 'Customer profitability', basis: 'Invoiced', desc: 'Billed revenue, discounts and credit notes by customer.', go: 'F04' },
    { id: 'aging', name: 'Receivables aging', basis: 'Invoiced', desc: 'Open invoices by days past due.', go: 'F04' },
    { id: 'budget', name: 'Budget vs actual', basis: 'Recognized', desc: 'Every budget line with variance.', go: 'F11' },
  ] },
  { group: 'Compliance', items: [
    { id: 'vat', name: 'VAT return workings', basis: 'Invoiced', desc: 'Box-by-box detail for the Oman VAT return.', go: 'F09' },
    { id: 'pipeline', name: 'Unbilled usage', basis: 'Estimated', desc: 'Approved hours not yet invoiced, priced at contract rates.' },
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
