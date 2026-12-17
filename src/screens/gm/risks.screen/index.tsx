import React, { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Segmented, type Tone } from '../../../shared/affa/ui'
import { THead, FilterNote } from '../../../shared/affa/lists'
import { useAffa, type ScreenKey, type NavOpts } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function G05Risks(props: Props) {
  const { state, category: catArg } = { ...args, ...props }
  const ctx = useAffa()
  const focusCat = ctx.focus?.startsWith('cat:') ? ctx.focus.slice(4) : null
  const [cat, setCat] = useState<string>(focusCat ?? catArg)
  const rows = RISKS.filter(r => cat === 'all' || r.cat === cat).sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev] || b.exposure - a.exposure)
  const high = RISKS.filter(r => r.sev === 'High')
  const exposure = high.reduce((a, r) => a + r.exposure, 0)

  return (
    <Shell role="gm" active="risks" context="All companies (consolidated)">
      <PageHeader title="Risks" sub={<>{high.length} high-severity risks with <b className="tabular text-ink">{omr(exposure)}</b> estimated exposure. Each has an owner and a next action.</>} />
      <ContextBar items={[{ label: 'Scope', value: 'All companies (consolidated)' }, { label: 'As at', value: '20 Jan 2027' }, { label: 'Exposure', value: 'Estimated, not booked' }]} />

      <StateGate state={state} emptyTitle="No open risks" emptyText="Risks are raised automatically from overdue receivables, loss-making assets, expiring documents and budget overruns.">
        <div className="mb-4">
          <Segmented size="sm" value={cat} onChange={setCat} options={CATS.map(c => ({ value: c.value, label: `${c.label} ${c.value === 'all' ? RISKS.length : RISKS.filter(r => r.cat === c.value).length}` }))} />
        </div>
        {focusCat && cat === focusCat && <FilterNote label={CATS.find(c => c.value === cat)?.label ?? cat} count={rows.length} onClear={() => setCat('all')} />}

        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-[14px]">
              <THead cols={['Risk', 'Severity', 'Exposure', 'Owner', 'Due', 'Next action']} end={[2]} />
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className="border-b border-line last:border-b-0">
                    <td className="px-5 py-4">
                      <p className="font-medium leading-5">{r.title}</p>
                      <p className="mt-0.5 text-[12px] text-muted">{r.id} · {CATS.find(c => c.value === r.cat)?.label} · {r.basis}</p>
                    </td>
                    <td className="px-5"><Pill tone={SEV_TONE[r.sev]}>{r.sev}</Pill></td>
                    <td className="tabular px-5 text-end font-semibold">{r.exposure ? omr(r.exposure) : <span className="text-[12px] font-normal text-muted">Not monetary</span>}</td>
                    <td className="px-5"><span className="flex items-center gap-2 whitespace-nowrap"><Avatar who={r.owner} size={26} /><span className="text-[13px]">{OWNER_NAME[r.owner]}</span></span></td>
                    <td className={`tabular whitespace-nowrap px-5 text-[13px] ${r.late ? 'font-semibold text-alert' : 'text-muted'}`}>{r.due}</td>
                    <td className="px-5"><Button size="sm" onClick={() => ctx.navigate(r.to, r.opts)}>{r.action}<ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <p className="mt-3 text-[12px] text-muted">Exposure is an estimate for prioritising, not a provision. Provisions are posted by Finance in Period close.</p>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  category: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  category: { control: 'select', options: ['all', 'credit', 'fleet', 'budget', 'compliance', 'data'] },
}

const CATS = [
  { value: 'all', label: 'All' },
  { value: 'credit', label: 'Credit' },
  { value: 'fleet', label: 'Fleet' },
  { value: 'budget', label: 'Budget' },
  { value: 'compliance', label: 'Compliance' },
  { value: 'data', label: 'Data' },
]

const SEV_TONE: Record<string, Tone> = { High: 'red', Medium: 'amber', Low: 'grey' }
const SEV_ORDER: Record<string, number> = { High: 0, Medium: 1, Low: 2 }
const OWNER_NAME: Record<string, string> = { fatma: 'Fatma Al Lawati', rajesh: 'Rajesh Kumar', salim: 'Salim Al Harthy', huda: 'Huda Al Kindi', maryam: 'Maryam Al Zadjali' }

type Risk = { id: string; cat: string; title: string; basis: string; sev: 'High' | 'Medium' | 'Low'; exposure: number; owner: string; due: string; late?: boolean; action: string; to: ScreenKey; opts?: NavOpts }

const RISKS: Risk[] = [
  { id: 'RSK-014', cat: 'credit', title: 'Duqm Marine Works overdue OMR 6,200.000, 34% of group overdue AR', basis: 'Invoiced, past due', sev: 'High', exposure: 6200, owner: 'fatma', due: '24 Jan 2027', action: 'Receivables', to: 'F01', opts: { focus: 'overdue' } },
  { id: 'RSK-011', cat: 'fleet', title: 'CR-012 loss-making: 42 repairs, lifetime −OMR 9,000.000', basis: 'Recognized, lifetime', sev: 'High', exposure: 9000, owner: 'rajesh', due: '18 Jan 2027', late: true, action: 'Vehicle 360', to: 'V01', opts: { focus: 'CR-012' } },
  { id: 'RSK-016', cat: 'budget', title: 'Sohar maintenance 18% over budget (OMR 7,080.000 vs 6,000.000)', basis: 'Jan 2027 · Recognized', sev: 'Medium', exposure: 1080, owner: 'rajesh', due: '31 Jan 2027', action: 'Workshop costs', to: 'W01' },
  { id: 'RSK-017', cat: 'compliance', title: '3 operator certificates expire within 14 days (crane 50T, 25T)', basis: 'Certificate register', sev: 'Medium', exposure: 0, owner: 'salim', due: '02 Feb 2027', action: 'Operators', to: 'R01' },
  { id: 'RSK-012', cat: 'fleet', title: 'EX-019 breakdown on site — off-hire since 18 Jan, Duqm', basis: 'Est. lost revenue at OMR 48.000/day', sev: 'Medium', exposure: 1440, owner: 'rajesh', due: '22 Jan 2027', action: 'Fleet · breakdown', to: 'G03', opts: { focus: 'status:breakdown' } },
  { id: 'RSK-018', cat: 'credit', title: '4 customers above credit limit with new orders this week', basis: 'Open orders + unpaid', sev: 'Medium', exposure: 3150, owner: 'fatma', due: '23 Jan 2027', action: 'Receivables', to: 'F01', opts: { focus: 'overdue' } },
  { id: 'RSK-019', cat: 'data', title: '212 Focus receivables lack a contract link — ageing may be understated', basis: 'Imported from Focus', sev: 'Low', exposure: 0, owner: 'huda', due: '15 Feb 2027', action: 'Migration status', to: 'AD07', opts: { focus: 'exceptions' } },
  { id: 'RSK-020', cat: 'compliance', title: 'Insurance for 2 hired-in units expires before contract end', basis: 'Hire-in agreements', sev: 'Low', exposure: 0, owner: 'maryam', due: '10 Feb 2027', action: 'Fleet · hired-in', to: 'G03', opts: { focus: 'status:hiredin' } },
]
