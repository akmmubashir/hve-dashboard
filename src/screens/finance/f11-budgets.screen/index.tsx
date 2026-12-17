import React, { useState } from 'react'
import { Card, Button, Pill, Bar, Segmented } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F11Budgets(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['all', 'over', 'watch', 'ok'])
  const [branch, setBranch] = useState('All branches')
  const [open, setOpen] = useState<Line | null>(null)
  const pct = (l: Line) => l.actual / l.budget
  const band = (l: Line) => (l.kind === 'rev' ? (pct(l) >= 1 ? 'ok' : pct(l) >= 0.9 ? 'watch' : 'over') : pct(l) > 1.05 ? 'over' : pct(l) > 0.95 ? 'watch' : 'ok')
  const by = (b: string) => LINES.filter(l => band(l) === b)
  const shown = f === 'all' ? LINES : by(f)
  const exp = LINES.filter(l => l.kind === 'exp')

  return (
    <FinFrame active="budgets" crumb="Budgets" state={state} title="Budgets" sub="FY2027 v2 · approved by Nasser Al Said 28 Dec 2026 · actuals Recognized, month to date"
      actions={<Segmented size="sm" options={['All branches', 'Muscat', 'Sohar', 'Duqm'].map(b => ({ value: b, label: b }))} value={branch} onChange={setBranch} />}>
      <Card className="mb-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Fig big label="Revenue vs budget" v={76700} period="Jan 2027 · budget 72,000.000" basis="Recognized" tone="finance" extra={<Pill tone="green" className="!py-0.5 !text-[11px]">+6.5%</Pill>} />
          <Fig label="Expenses vs budget" v={exp.reduce((a, l) => a + l.actual, 0)} period={`Jan 2027 · budget ${omr(exp.reduce((a, l) => a + l.budget, 0), { bare: true })}`} basis="Recognized" tone="workshop" />
          <Fig label="Lines over budget" v={`${by('over').length}`} period="More than 5% over" basis="Recognized" tone="alert" onClick={() => setF('over')} />
          <Fig label="Full-year outturn" v={884000} period="FY2027 · budget 864,000.000" basis="Estimated" />
        </div>
      </Card>

      <Card pad={false}>
        <div className="space-y-3 p-6 pb-4">
          <CountTabs value={f} onChange={setF} items={[
            { key: 'all', label: 'All lines', count: LINES.length },
            { key: 'over', label: 'Over / short', count: by('over').length, tone: 'alert' },
            { key: 'watch', label: 'Watch', count: by('watch').length, tone: 'workshop' },
            { key: 'ok', label: 'On track', count: by('ok').length, tone: 'finance' },
          ]} />
          {(f !== 'all' || branch !== 'All branches') && <FilterNote label={[f !== 'all' ? f : '', branch !== 'All branches' ? branch : ''].filter(Boolean).join(' · ')} onClear={() => { setF('all'); setBranch('All branches') }} />}
        </div>
        <DataTable<Line> rows={shown} rowKey={r => r.name} onRow={setOpen} selected={open?.name} cols={[
          { h: 'Line', r: r => <><p className="font-medium">{r.name}</p><p className="text-[12px] text-muted">{r.kind === 'rev' ? 'Revenue' : 'Expense'} · owner {r.owner}</p></> },
          { h: 'Budget · Jan', end: true, r: r => omr(r.budget, { bare: true }) },
          { h: 'Actual · Recognized', end: true, r: r => <b>{omr(r.actual, { bare: true })}</b> },
          { h: 'Variance', end: true, r: r => { const v = r.actual - r.budget; const bad = r.kind === 'rev' ? v < 0 : v > 0; return <span className={bad ? 'font-medium text-alert' : 'text-finance-ink'}>{omr(v, { sign: true, bare: true })}</span> } },
          { h: 'Used', w: '150px', r: r => <span className="flex items-center gap-2"><Bar value={r.actual} max={r.budget} color={band(r) === 'over' ? '#DC2626' : band(r) === 'watch' ? '#D97706' : '#16A34A'} /><span className="tabular text-[12px] text-muted">{Math.round(pct(r) * 100)}%</span></span> },
        ]} />
      </Card>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} sub="Jan 2027 · largest postings" badge={open && <Basis b="Recognized" />}
        footer={open && <><Button onClick={() => ctx.navigate('F07')}>Open in Ledger</Button>{band(open) === 'over' && open.kind === 'exp' && <Button variant="success" onClick={() => ctx.toast(`Budget transfer request for ${open.name} sent to Nasser Al Said.`)}>Request budget transfer</Button>}</>}>
        {open && <>
          <KV rows={[['Budget', omr(open.budget)], ['Actual', omr(open.actual)], ['Variance', omr(open.actual - open.budget, { sign: true })], ['Owner', open.owner]]} />
          <SectionTitle sub="Click through to the source record in the ledger">Top postings</SectionTitle>
          <KV rows={open.top.map(([t, v]) => [t, omr(v)] as [string, React.ReactNode])} />
          {open.note && <p className="mt-4 rounded-[12px] bg-workshop-tint p-3 text-[13px] text-workshop-ink">{open.note}</p>}
        </>}
      </Drawer>
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['all', 'over', 'watch', 'ok'] },
}

type Line = { name: string; kind: 'rev' | 'exp'; budget: number; actual: number; owner: string; top: [string, number][]; note?: string }

const LINES: Line[] = [
  { name: 'Rental revenue', kind: 'rev', budget: 72000, actual: 76700, owner: 'Salim Al Harthy', top: [['INV-2027-0256 Duqm Marine Works', 5000], ['INV-2027-0301 Muscat Roads (draft)', 4280], ['INV-2027-0262 Al Batinah', 1840]] },
  { name: 'Salaries & operators', kind: 'exp', budget: 21800, actual: 21400, owner: 'Fatma Al Lawati', top: [['JV-2027-0602 Payroll accrual', 21400]] },
  { name: 'Depreciation', kind: 'exp', budget: 9840, actual: 9840, owner: 'Fatma Al Lawati', top: [['JV-2027-0598 Depreciation run', 9840]] },
  { name: 'Spare parts', kind: 'exp', budget: 7000, actual: 8420, owner: 'Rajesh Kumar', top: [['BILL-0442 Bahwan Equipment', 3657.143], ['BILL-0447 Muscat Workshop Supplies', 4538.095]], note: 'CR-012 repairs drove the overspend — see replacement review in Fleet.' },
  { name: 'Fuel', kind: 'exp', budget: 6500, actual: 6200, owner: 'Ahmed Al Balushi', top: [['BILL-0445 Oman Oil Marketing', 2490.857], ['JV-2027-0619 Fuel accrual (draft)', 2400]] },
  { name: 'Hired-in equipment', kind: 'exp', budget: 3200, actual: 4000, owner: 'Salim Al Harthy', top: [['BILL-0439 Sohar Cranes Hire', 4000]], note: 'EX-031 hired in to cover EX-024 downtime.' },
  { name: 'Workshop & other', kind: 'exp', budget: 5660, actual: 5790, owner: 'Rajesh Kumar', top: [['Utilities Jan', 186.85], ['Tyres BILL-0431', 1980]] },
]
