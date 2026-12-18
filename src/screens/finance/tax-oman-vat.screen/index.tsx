import React, { useState } from 'react'
import { ShieldCheck, CalendarClock, ExternalLink } from 'lucide-react'
import { Card, CardHeader, Button, Pill, Status } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Basis, FilterNote, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F09Tax(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['open', 'vatin', 'rate', 'credit', 'resolved'])
  const [fixed, setFixed] = useState<string[]>([])
  const [reviewed, setReviewed] = useState(false)
  const ex = EXC.map(e => fixed.includes(e.id) ? { ...e, k: 'resolved' } : e)
  const openEx = ex.filter(e => e.k !== 'resolved')
  const shown = f === 'open' ? openEx : ex.filter(e => e.k === f)
  const out = BOXES.filter(b => b.side === 'out').reduce((a, b) => a + b.vat, 0)
  const inp = BOXES.filter(b => b.side === 'in').reduce((a, b) => a + b.vat, 0)

  return (
    <FinFrame active="tax" crumb="Tax (Oman VAT)" state={state} period="Q4 2026 return · Jan 2027 accruing" title="Tax · Oman VAT"
      sub={<span className="flex flex-wrap items-center gap-2">VATIN OM1100045872 · standard rate 5% · quarterly returns <Pill tone={reviewed ? 'green' : 'amber'} icon={<CalendarClock className="h-3 w-3" />}>Q4 2026 due 30 Jan 2027</Pill></span>}
      actions={<Button variant="success" icon={<ShieldCheck className="h-4 w-4" />} disabled={openEx.length > 0 || reviewed} onClick={() => { setReviewed(true); ctx.toast('Q4 2026 return marked reviewed. File it on the Oman Tax Authority portal; the period-close step is ticked.') }}>{reviewed ? 'Reviewed' : openEx.length ? `Resolve ${openEx.length} exceptions first` : 'Mark return reviewed'}</Button>}>
      <div className="mb-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card pad={false}>
          <div className="p-6 pb-3"><CardHeader title="Return Q4 2026 (Oct–Dec)" sub="Output VAT on Invoiced supplies · input VAT on supplier bills" /></div>
          <DataTable rows={BOXES} rowKey={b => b.box} minW={560} cols={[
            { h: 'Box', r: b => <span className="text-muted">{b.box}</span> },
            { h: 'Description', r: b => <span className="font-medium">{b.d}</span> },
            { h: 'Value', end: true, r: b => omr(b.v, { bare: true }) },
            { h: 'VAT', end: true, r: b => <b>{omr(b.vat, { bare: true })}</b> },
          ]} foot={<tr className="border-t-2 border-line"><td className="px-6 py-3 text-muted">13</td><td className="px-4 font-semibold">Net VAT payable</td><td /><td className="tabular px-4 pe-6 text-end text-[16px] font-semibold">{omr(out - inp, { bare: true })}</td></tr>} />
        </Card>
        <Card>
          <div className="space-y-5">
            <Fig big label="Net VAT payable" v={out - inp} period="Q4 2026" basis="Invoiced" />
            <Fig label="Output VAT · Jan 2027 so far" v={3835} period="1–20 Jan 2027" basis="Invoiced" />
            <Fig label="Q1 2027 liability forecast" v={13200} period="Jan–Mar 2027" basis="Estimated" />
          </div>
          <Button className="mt-5 w-full" icon={<ExternalLink className="h-4 w-4" />} onClick={() => window.open('https://tms.taxoman.gov.om', '_blank', 'noopener')}>Tax Authority portal</Button>
        </Card>
      </div>

      <Card pad={false}>
        <div className="space-y-3 p-6 pb-4">
          <CardHeader title="Exceptions to resolve before filing" sub="Each one opens its source record" />
          <CountTabs value={f} onChange={setF} items={[
            { key: 'open', label: 'Open', count: openEx.length },
            { key: 'vatin', label: 'Missing customer VATIN', count: ex.filter(e => e.k === 'vatin').length, tone: 'alert' },
            { key: 'rate', label: 'Rate mismatch', count: ex.filter(e => e.k === 'rate').length, tone: 'workshop' },
            { key: 'credit', label: 'Credit note period', count: ex.filter(e => e.k === 'credit').length, tone: 'workshop' },
            { key: 'resolved', label: 'Resolved', count: fixed.length, tone: 'finance' },
          ]} />
          {f !== 'open' && <FilterNote label={f} onClear={() => setF('open')} />}
        </div>
        <DataTable rows={shown} rowKey={e => e.id} empty="No exceptions — the return can be marked reviewed." onRow={e => ctx.navigate(e.go)} cols={[
          { h: 'Record', r: e => <b>{e.id}</b> },
          { h: 'Issue', r: e => <><p className="font-medium">{e.issue}</p><p className="text-[12px] text-muted">{e.who}</p></> },
          { h: 'VAT', end: true, r: e => <span className="inline-flex items-center gap-1.5">{omr(e.vat)} <Basis b="Invoiced" /></span> },
          { h: '', end: true, r: e => e.k === 'resolved' ? <Status s="approved" label="Resolved" /> : <Button size="sm" onClick={ev => { ev.stopPropagation(); setFixed(x => [...x, e.id]); ctx.toast(`${e.id}: ${e.fix}`) }}>{e.fixLabel}</Button> },
        ]} />
      </Card>
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'open',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['open', 'vatin', 'rate', 'credit', 'resolved'] },
}

export const BOXES = [
  { box: '1(a)', d: 'Standard-rated supplies (5%)', v: 214600, vat: 10730, side: 'out' },
  { box: '1(b)', d: 'Zero-rated supplies', v: 8400, vat: 0, side: 'out' },
  { box: '2(a)', d: 'Imports under reverse charge', v: 12000, vat: 600, side: 'out' },
  { box: '6(a)', d: 'Purchases, standard rated', v: 128300, vat: 6415, side: 'in' },
  { box: '6(b)', d: 'Reverse charge input recovered', v: 12000, vat: 600, side: 'in' },
]

const EXC = [
  { id: 'INV-2026-1170', k: 'vatin', issue: 'Customer VATIN missing on tax invoice', who: 'Sohar Industrial Builders', vat: 110.5, go: 'F03' as const, fixLabel: 'Add VATIN', fix: 'VATIN OM1100082211 added from customer master; invoice reissued as copy.' },
  { id: 'INV-2026-1201', k: 'vatin', issue: 'Customer VATIN missing on tax invoice', who: 'Duqm Marine Works', vat: 160, go: 'F03' as const, fixLabel: 'Add VATIN', fix: 'VATIN added from customer master.' },
  { id: 'BILL-0398', k: 'rate', issue: 'Supplier charged 5% on zero-rated export freight', who: 'Gulf Hydraulics LLC', vat: 21.2, go: 'F05' as const, fixLabel: 'Exclude input', fix: 'Input VAT excluded from box 6(a); supplier asked for a corrected invoice.' },
  { id: 'CN-2027-0011', k: 'credit', issue: 'Credit note dated Jan 2027 against Q4 invoice', who: 'Sohar Industrial Builders', vat: -9, go: 'F03' as const, fixLabel: 'Keep in Q1', fix: 'Adjustment stays in Q1 2027, as the credit note date requires.' },
]
