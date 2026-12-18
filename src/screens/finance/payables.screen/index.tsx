import React, { useState } from 'react'
import { Banknote, PackageSearch } from 'lucide-react'
import { Card, Button, Pill } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { useSaved } from '../../../shared/affa/store'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F05Payables(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['all', 'due', 'overdue', 'grn', 'variance', 'scheduled'])
  const [open, setOpen] = useState<Bill | null>(null)
  const [sel, setSel] = useState<string[]>([])
  const [scheduled, setScheduled] = useSaved<string[]>('payRun', [])

  const rows = BILLS.map(b => scheduled.includes(b.id) ? { ...b, g: 'scheduled' as const } : b)
  const by = (g: string) => rows.filter(r => r.g === g)
  const shown = f === 'all' ? rows : by(f)
  const tot = (l: Bill[]) => l.reduce((a, r) => a + r.amt, 0)
  const payable = (b: Bill) => b.g === 'due' || b.g === 'overdue'
  const selTotal = tot(rows.filter(r => sel.includes(r.id)))

  return (
    <FinFrame active="ap" crumb="Payables" state={state} title="Payables" sub="Supplier bills, 3-way matched to PO and goods received before they can be paid."
      actions={<Button variant="success" icon={<Banknote className="h-4 w-4" />} disabled={!sel.length} onClick={() => { setScheduled(s => [...s, ...sel]); ctx.toast(`Payment run PR-2027-004 · ${sel.length} bills · ${omr(selTotal)} sent to Nasser Al Said. Paid from Bank Muscat 0123 once approved.`); setSel([]) }}>Propose payment run{sel.length ? ` · ${omr(selTotal)}` : ''}</Button>}>
      <Card className="mb-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Fig big label="Total payables" v={tot(rows)} period="At 20 Jan 2027 · incl. VAT" basis="Billed to us" />
          <Fig label="Due in 7 days" v={tot(by('due'))} period={`${by('due').length} bills · to 27 Jan`} basis="Billed to us" onClick={() => setF('due')} />
          <Fig label="Overdue" v={tot(by('overdue'))} period={`${by('overdue').length} bills`} basis="Billed to us" tone="alert" onClick={() => setF('overdue')} />
          <Fig label="Paid this month" v={22140} period="1–20 Jan 2027" basis="Paid" tone="finance" />
        </div>
      </Card>

      <Card pad={false}>
        <div className="space-y-3 p-6 pb-4">
          <CountTabs value={f} onChange={setF} items={[
            { key: 'all', label: 'All', count: rows.length },
            { key: 'due', label: 'Due this week', count: by('due').length, tone: 'workshop' },
            { key: 'overdue', label: 'Overdue', count: by('overdue').length, tone: 'alert' },
            { key: 'grn', label: 'Awaiting goods', count: by('grn').length },
            { key: 'variance', label: 'Price variance', count: by('variance').length, tone: 'alert' },
            { key: 'scheduled', label: 'In payment run', count: by('scheduled').length, tone: 'finance' },
          ]} />
          {f !== 'all' && <FilterNote label={TAB[f]} onClear={() => setF('all')} />}
        </div>
        <DataTable<Bill> rows={shown} rowKey={r => r.id} onRow={setOpen} selected={open?.id} cols={[
          { h: '', w: '40px', r: r => payable(r) ? <input type="checkbox" aria-label={`Select ${r.id}`} checked={sel.includes(r.id)} onClick={e => e.stopPropagation()} onChange={() => setSel(s => s.includes(r.id) ? s.filter(x => x !== r.id) : [...s, r.id])} className="h-4 w-4 accent-[#16A34A]" /> : null },
          { h: 'Bill', r: r => <><p className="font-semibold">{r.id}</p><p className="text-[12px] text-muted">{r.ref}</p></> },
          { h: 'Supplier', r: r => r.s },
          { h: 'Match', r: r => <Pill tone={r.match === 'Matched' ? 'green' : r.match === 'Awaiting GRN' ? 'grey' : 'red'}>{r.match}</Pill> },
          { h: 'Due', r: r => <span className={r.g === 'overdue' ? 'font-medium text-alert' : ''}>{r.due}</span> },
          { h: 'Amount', end: true, r: r => <b>{omr(r.amt)}</b> },
        ]} />
        <p className="border-t border-line px-6 py-3 text-[12px] text-muted">Only matched bills can join a payment run · runs above OMR 5,000.000 need GM approval.</p>
      </Card>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.id ?? ''} sub={open?.s} badge={open && <Basis b="Billed to us" />}
        footer={open && (open.g === 'grn' ? <Button icon={<PackageSearch className="h-4 w-4" />} onClick={() => ctx.navigate('P08')}>Open goods received</Button>
          : open.g === 'variance' ? <Button onClick={() => ctx.toast(`Variance on ${open.id} sent to Maryam Al Zadjali to resolve with ${open.s}.`, 'info')}>Send to Purchase</Button>
          : payable(open) ? <Button variant="success" onClick={() => { setSel(s => s.includes(open.id) ? s : [...s, open.id]); setOpen(null) }}>Add to payment run</Button> : null)}>
        {open && <>
          <SectionTitle sub="PO · goods received · bill">3-way match</SectionTitle>
          <KV rows={[['Purchase order', `${open.ref} · ${omr(open.po)}`], ['Goods received', open.g === 'grn' ? 'Not yet' : omr(open.po)], ['Bill amount', omr(open.amt)], ['Difference', <span key="d" className={open.amt - open.po > 0.0005 ? 'text-alert' : ''}>{omr(open.amt - open.po)}</span>], ['Due', open.due]]} />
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
  filter: { control: 'select', options: ['all', 'due', 'overdue', 'grn', 'variance', 'scheduled'] },
}

const TAB: Record<string, string> = { due: 'Due this week', overdue: 'Overdue', grn: 'Awaiting goods', variance: 'Price variance', scheduled: 'In payment run' }

type Bill = { id: string; s: string; ref: string; due: string; amt: number; po: number; match: string; g: 'due' | 'overdue' | 'grn' | 'variance' | 'scheduled' | 'later' }

const BILLS: Bill[] = [
  { id: 'BILL-0442', s: 'Bahwan Equipment (CAT parts)', ref: 'PO-0211', due: '22 Jan', amt: 3840, po: 3840, match: 'Matched', g: 'due' },
  { id: 'BILL-0445', s: 'Oman Oil Marketing', ref: 'PO-0214 · fuel Jan wk 2', due: '24 Jan', amt: 2615.4, po: 2615.4, match: 'Matched', g: 'due' },
  { id: 'BILL-0431', s: 'Al Maha Tyres LLC', ref: 'PO-0198', due: '12 Jan', amt: 1980, po: 1980, match: 'Matched', g: 'overdue' },
  { id: 'BILL-0448', s: 'Gulf Hydraulics LLC', ref: 'PO-0217 · seal kit JOB-0092', due: '04 Feb', amt: 412.75, po: 412.75, match: 'Awaiting GRN', g: 'grn' },
  { id: 'BILL-0439', s: 'Sohar Cranes Hire', ref: 'PO-0205 · EX-031 hired-in', due: '29 Jan', amt: 4200, po: 3900, match: 'Variance +OMR 300.000', g: 'variance' },
  { id: 'BILL-0446', s: 'Omantel Business', ref: 'Utility · Jan', due: '31 Jan', amt: 186.85, po: 186.85, match: 'Matched', g: 'later' },
  { id: 'BILL-0447', s: 'Muscat Workshop Supplies', ref: 'PO-0213', due: '03 Feb', amt: 4765, po: 4765, match: 'Matched', g: 'later' },
]
