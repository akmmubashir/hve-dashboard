import React, { useState } from 'react'
import { Download } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Tabs, StateGate, Segmented, Thumb, Bar } from '../../../shared/affa/ui'
import { THead, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { downloadCsv } from '../../../shared/affa/actions'
import { useVehicles } from '../../../shared/affa/registry'
import { DEPTS, CONTRACTS, costOf, type ContractProfit } from '../../../shared/affa/profitData'

type Props = Partial<typeof args>
const TABS = ['Departments', 'Contracts', 'Vehicles']
const margin = (c: ContractProfit) => Math.round(((c.rev - costOf(c)) / c.rev) * 1000) / 10

export default function G07Profitability(props: Props) {
  const { state, tab: tabArg } = { ...args, ...props }
  const ctx = useAffa()
  const [tab, setTab] = useState(TABS.includes(ctx.tab ?? '') ? ctx.tab! : tabArg)
  const [only, setOnly] = useState<'all' | 'loss' | 'below'>('all')
  const [by, setBy] = useState<'profit' | 'roi'>('profit')
  const [sel, setSel] = useState<ContractProfit | null>(null)
  const units = useVehicles().filter(v => v.own === 'Owned' && v.rev > 0)
  const roi = (v: (typeof units)[number]) => ((v.profit ?? 0) / v.value) * 100
  const ranked = [...units].sort((a, b) => (by === 'profit' ? (b.profit ?? 0) - (a.profit ?? 0) : roi(b) - roi(a)))
  const contracts = CONTRACTS.filter(c => only === 'all' || (only === 'loss' ? c.rev < costOf(c) : margin(c) < c.est)).sort((a, b) => margin(a) - margin(b))
  const rev = DEPTS.reduce((a, d) => a + d.rev, 0), cost = DEPTS.reduce((a, d) => a + d.cost, 0)
  const top = Math.max(...units.map(v => Math.abs(v.profit ?? 0)), 1)

  return (
    <Shell role="gm" active="profit">
      <PageHeader title="Profitability" sub="Which departments, contracts and machines make money, and which do not"
        actions={<Button icon={<Download className="h-4 w-4" />} onClick={() => {
          const f3 = (n: number) => n.toFixed(3)
          downloadCsv(`profit ${tab} Jan 2027`, tab === 'Departments' ? [['Department', 'Head', 'Revenue OMR', 'Cost OMR', 'Budget OMR', 'People'], ...DEPTS.map(d => [d.name, d.head, f3(d.rev), f3(d.cost), f3(d.budget), d.people])]
            : tab === 'Contracts' ? [['Contract', 'Customer', 'Revenue OMR', 'Cost OMR', 'Margin %', 'Quoted margin %'], ...contracts.map(c => [c.id, c.customer, f3(c.rev), f3(costOf(c)), margin(c), c.est])]
              : [['Machine', 'Name', 'Profit to date OMR', 'ROI %', 'Utilization %', 'Repairs'], ...ranked.map(v => [v.id, v.name, f3(v.profit ?? 0), roi(v).toFixed(1), v.util, v.repairs])])
          ctx.toast(`${tab} downloaded.`)
        }}>Export</Button>} />
      <StateGate state={state}>
        <div className="mb-6"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>

        {tab === 'Departments' && <Card pad={false}><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-[14px]">
          <THead cols={['Department', 'Revenue', 'Cost', 'Budget', 'Over or under', 'People', 'Main measure']} end={['Revenue', 'Cost', 'Budget', 'Over or under', 'People']} />
          <tbody>{DEPTS.map(d => (
            <tr key={d.name} onClick={() => ctx.navigate('CU01', { focus: `department:${d.name}` })} className="h-16 cursor-pointer border-b border-line hover:bg-page/60">
              <td className="px-4 ps-6"><p className="font-semibold">{d.name}</p><p className="text-[12px] text-muted">{d.head}</p></td>
              <td className="tabular px-4 text-end">{d.rev ? omr(d.rev) : '—'}</td><td className="tabular px-4 text-end">{omr(d.cost)}</td><td className="tabular px-4 text-end text-muted">{omr(d.budget)}</td>
              <td className={`tabular px-4 text-end font-medium ${d.cost > d.budget ? 'text-alert' : 'text-finance-ink'}`}>{omr(d.cost - d.budget, { sign: true })}</td><td className="tabular px-4 text-end">{d.people}</td><td className="px-4 pe-6 text-muted">{d.kpi}</td>
            </tr>
          ))}</tbody>
          <tfoot><tr className="h-14 font-semibold"><td className="px-4 ps-6">Group · profit {omr(rev - cost)}</td><td className="tabular px-4 text-end">{omr(rev)}</td><td className="tabular px-4 text-end">{omr(cost)}</td><td className="tabular px-4 text-end">{omr(DEPTS.reduce((a, d) => a + d.budget, 0))}</td><td className="tabular px-4 text-end">{omr(cost - DEPTS.reduce((a, d) => a + d.budget, 0), { sign: true })}</td><td className="tabular px-4 text-end">{DEPTS.reduce((a, d) => a + d.people, 0)}</td><td /></tr></tfoot>
        </table></div></Card>}

        {tab === 'Contracts' && <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4"><Segmented size="sm" value={only} onChange={setOnly} options={[{ value: 'all', label: `All ${CONTRACTS.length}` }, { value: 'below', label: `Below quoted margin ${CONTRACTS.filter(c => margin(c) < c.est).length}` }, { value: 'loss', label: `Loss ${CONTRACTS.filter(c => c.rev < costOf(c)).length}` }]} /></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-[14px]">
            <THead cols={['Contract', 'Revenue', 'Cost', 'Profit', 'Margin', 'Quoted margin']} end={['Revenue', 'Cost', 'Profit', 'Margin', 'Quoted margin']} />
            <tbody>{contracts.map(c => (
              <tr key={c.id} onClick={() => setSel(c)} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                <td className="px-4 ps-6"><p className="font-semibold">{c.id}</p><p className="text-[12px] text-muted">{c.customer} · {c.type}</p></td>
                <td className="tabular px-4 text-end">{omr(c.rev)}</td><td className="tabular px-4 text-end">{omr(costOf(c))}</td><td className={`tabular px-4 text-end font-semibold ${c.rev < costOf(c) ? 'text-alert' : ''}`}>{omr(c.rev - costOf(c))}</td>
                <td className="px-4 text-end"><Pill tone={margin(c) < 0 ? 'red' : margin(c) < c.est ? 'amber' : 'green'}>{margin(c).toFixed(1)}%</Pill></td><td className="tabular px-4 pe-6 text-end text-muted">{c.est}%</td>
              </tr>
            ))}</tbody>
          </table></div>
        </Card>}

        {tab === 'Vehicles' && <Card pad={false}>
          <div className="flex flex-wrap items-center gap-3 p-4 sm:p-6 sm:pb-4"><Segmented size="sm" value={by} onChange={setBy} options={[{ value: 'profit', label: 'By profit' }, { value: 'roi', label: 'By ROI' }]} /><p className="text-[12px] text-muted">Lifetime, owned machines. Hired-in machines are measured by margin, not ROI.</p></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-[14px]">
            <THead cols={['#', 'Machine', 'Profit to date', '', 'ROI', 'Utilization', 'Repairs']} end={['Profit to date', 'ROI', 'Utilization', 'Repairs']} />
            <tbody>{ranked.map((v, i) => (
              <tr key={v.id} onClick={() => ctx.navigate('V01', { focus: v.id })} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                <td className="tabular w-12 px-4 ps-6 text-muted">{i + 1}</td>
                <td className="px-4"><span className="flex items-center gap-3"><Thumb src={v.img} size={34} /><span><span className="block font-semibold">{v.id}</span><span className="block text-[12px] text-muted">{v.name} · {v.branch}</span></span></span></td>
                <td className={`tabular px-4 text-end font-semibold ${(v.profit ?? 0) < 0 ? 'text-alert' : ''}`}>{omr(v.profit ?? 0)}</td>
                <td className="w-40 px-4"><Bar value={Math.abs(v.profit ?? 0)} max={top} color={(v.profit ?? 0) < 0 ? '#DC2626' : '#16A34A'} /></td>
                <td className="tabular px-4 text-end">{roi(v).toFixed(1)}%</td><td className="tabular px-4 text-end">{v.util}%</td><td className="tabular px-4 pe-6 text-end">{v.repairs}</td>
              </tr>
            ))}</tbody>
          </table></div>
        </Card>}
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.id ?? ''} sub={sel && `${sel.customer} · to date · Recognized`} footer={sel && <Button variant="primary" onClick={() => ctx.navigate(sel.id === 'CT-2027-0142' ? 'R19' : 'R08', sel.type === 'Direct' ? { focus: 'direct' } : undefined)}>Open contract</Button>}>
        {sel && <>
          <Facts rows={[['Revenue', omr(sel.rev)], ['Operators', omr(-sel.operator)], ['Machine (depreciation or hire-in)', omr(-sel.machine)], ['Repairs', omr(-sel.repair)], ['Transport', omr(-sel.transport)], ['Profit', <b key="p" className={sel.rev < costOf(sel) ? 'text-alert' : ''}>{omr(sel.rev - costOf(sel))}</b>], ['Margin', `${margin(sel).toFixed(1)}% · quoted ${sel.est}%`]]} />
          {sel.note && <p className="mt-4 rounded-[12px] bg-workshop-tint px-4 py-3 text-[13px] text-workshop-ink">{sel.note}</p>}
        </>}
      </Drawer>
    </Shell>
  )
}

export const args = { state: 'ready', tab: 'Departments' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] }, tab: { control: 'select', options: TABS } }
