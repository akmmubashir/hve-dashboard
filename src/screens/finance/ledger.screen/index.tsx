import React, { useState } from 'react'
import { Undo2, Lock, Plus, ArrowRightLeft } from 'lucide-react'
import { IntercompanyModal } from '../../../shared/affa/financeFlows'
import { Card, Button, Pill, Segmented, Status, Field, inputCls } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F07Ledger(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [view, setView] = useState<'journals' | 'tb'>('journals')
  const [f, setF] = useFilter(filter, ['all', 'auto', 'manual', 'draft', 'reversed'])
  const [acct, setAcct] = useState<string | null>(null)
  const [open, setOpen] = useState<Jv | null>(null)
  const [reason, setReason] = useState('')
  const [reversed, setReversed] = useState<string[]>([])
  const [ic, setIc] = useState(false)

  const rows = JVS.map(j => reversed.includes(j.id) ? { ...j, s: 'reversed' } : j)
  const cnt = (k: string) => rows.filter(r => k === 'auto' ? r.src !== 'Manual' : k === 'manual' ? r.src === 'Manual' : r.s === k).length
  let shown = f === 'all' ? rows : rows.filter(r => f === 'auto' ? r.src !== 'Manual' : f === 'manual' ? r.src === 'Manual' : r.s === f)
  if (acct) shown = shown.filter(r => r.lines.some(l => l[0] === acct))
  const amt = (j: Jv) => j.lines.reduce((a, l) => a + l[1], 0)

  return (
    <FinFrame active="ledger" crumb="Ledger" state={state} title="General ledger" sub="Posted journals are locked. A wrong entry is corrected by a reversing journal, never edited."
      actions={<><Segmented options={[{ value: 'journals', label: 'Journals' }, { value: 'tb', label: 'Trial balance' }]} value={view} onChange={setView} />
        <Button icon={<ArrowRightLeft className="h-4 w-4" />} onClick={() => setIc(true)}>Intercompany</Button>
        <Button variant="success" icon={<Plus className="h-4 w-4" />} onClick={() => ctx.toast('New manual journal JV-2027-0624 opened as Draft. Posting needs a second approver.', 'info')}>Manual journal</Button></>}>
      {view === 'tb' ? (
        <Card pad={false}>
          <div className="p-6 pb-3"><h3 className="text-[16px] font-semibold">Trial balance · Jan 2027 to date</h3><p className="text-[12px] text-muted">Recognized · click an account to see its journals</p></div>
          <DataTable<Tb> rows={TB} rowKey={r => r.a} onRow={r => { setAcct(r.a); setF('all'); setView('journals') }} minW={640} cols={[
            { h: 'Account', r: r => <span className="font-medium">{r.a}</span> },
            { h: 'Debit', end: true, r: r => r.dr ? omr(r.dr, { bare: true }) : '' },
            { h: 'Credit', end: true, r: r => r.cr ? omr(r.cr, { bare: true }) : '' },
          ]} foot={<tr className="border-t-2 border-line font-semibold"><td className="px-6 py-3">Total · balanced</td><td className="tabular px-4 text-end">{omr(TB.reduce((a, r) => a + r.dr, 0), { bare: true })}</td><td className="tabular px-4 text-end">{omr(TB.reduce((a, r) => a + r.cr, 0), { bare: true })}</td><td /></tr>} />
        </Card>
      ) : <>
        <Card className="mb-6"><div className="grid gap-6 sm:grid-cols-3">
          <Fig label="Posted this period" v={rows.filter(r => r.s === 'locked').reduce((a, r) => a + amt(r), 0)} period={`Jan 2027 · ${rows.filter(r => r.s === 'locked').length} journals`} basis="Recognized" />
          <Fig label="Drafts awaiting approval" v={`${cnt('draft')}`} period="Must post or cancel before close" basis="Estimated" onClick={() => setF('draft')} />
          <Fig label="Reversed" v={`${cnt('reversed')}`} period="Jan 2027" basis="Recognized" onClick={() => setF('reversed')} />
        </div></Card>
        <Card pad={false}>
          <div className="space-y-3 p-6 pb-4">
            <CountTabs value={f} onChange={setF} items={[
              { key: 'all', label: 'All', count: rows.length },
              { key: 'auto', label: 'From operations', count: cnt('auto') },
              { key: 'manual', label: 'Manual', count: cnt('manual'), tone: 'workshop' },
              { key: 'draft', label: 'Draft', count: cnt('draft'), tone: 'workshop' },
              { key: 'reversed', label: 'Reversed', count: cnt('reversed'), tone: 'alert' },
            ]} />
            {(f !== 'all' || acct) && <FilterNote label={[f !== 'all' ? f : '', acct ?? ''].filter(Boolean).join(' · ')} onClear={() => { setF('all'); setAcct(null) }} />}
          </div>
          <DataTable<Jv> rows={shown} rowKey={r => r.id} onRow={j => { setOpen(j); setReason('') }} selected={open?.id} cols={[
            { h: 'Journal', r: r => <span className="font-semibold">{r.id}</span> },
            { h: 'Date', r: r => r.date },
            { h: 'Description', r: r => <><p className="font-medium">{r.text}</p><p className="text-[12px] text-muted">{r.src}</p></> },
            { h: 'Status', r: r => r.s === 'reversed' ? <Pill tone="red" icon={<Undo2 className="h-3 w-3" />}>Reversed</Pill> : <Status s={r.s} label={r.s === 'locked' ? 'Posted' : undefined} /> },
            { h: 'Amount', end: true, r: r => <b>{omr(amt(r))}</b> },
          ]} />
        </Card>
      </>}

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.id ?? ''} sub={open && `${open.date} · ${open.src}`}
        footer={open && open.s === 'locked' && <Button variant="danger" icon={<Undo2 className="h-4 w-4" />} disabled={!reason} onClick={() => { setReversed(r => [...r, open.id]); setOpen(null); ctx.toast(`Reversing journal JV-2027-0625 posted for ${open.id} on 20 Jan. Original kept.`) }}>Reverse journal</Button>}>
        {open && <>
          {open.s === 'locked' && <p className="mb-4 flex gap-2 rounded-[12px] bg-slate-tint p-3 text-[13px] text-slate"><Lock className="mt-0.5 h-4 w-4 shrink-0" />Posted and locked. No edit or delete.</p>}
          <SectionTitle sub="Debits equal credits">{open.text}</SectionTitle>
          <KV rows={open.lines.flatMap(([a, v, cr]) => [[`Dr ${a}`, omr(v)], [`Cr ${cr}`, omr(v)]] as [string, React.ReactNode][])} />
          {open.s === 'locked' && <div className="mt-5"><Field label="Reason for reversal" required><input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Posted to wrong branch" className={inputCls} /></Field></div>}
        </>}
      </Drawer>
      {ic && <IntercompanyModal onClose={() => setIc(false)} onDone={m => { setIc(false); ctx.toast(m) }} />}
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['all', 'auto', 'manual', 'draft', 'reversed'] },
}

type Jv = { id: string; date: string; text: string; src: string; s: string; lines: [string, number, string][] }
type Tb = { a: string; dr: number; cr: number }

const JVS: Jv[] = [
  { id: 'JV-2027-0611', date: '16 Jan', text: 'INV-2027-0256 Duqm Marine Works', src: 'Invoice posting', s: 'locked', lines: [['1200 Receivables', 5250, '4000 Rental revenue / 2200 VAT output']] },
  { id: 'JV-2027-0598', date: '15 Jan', text: 'Depreciation Jan 2027', src: 'Depreciation run', s: 'locked', lines: [['6400 Depreciation', 9840, '1590 Accumulated depreciation']] },
  { id: 'JV-2027-0602', date: '15 Jan', text: 'Payroll Jan 2027 accrual', src: 'Payroll', s: 'locked', lines: [['6100 Salaries', 21400, '2300 Payroll payable']] },
  { id: 'JV-2027-0607', date: '17 Jan', text: 'BILL-0442 Bahwan Equipment', src: 'Bill posting', s: 'locked', lines: [['5200 Spare parts', 3657.143, '2100 Payables']] },
  { id: 'JV-2027-0615', date: '18 Jan', text: 'Intercompany crane hire — Logistics & Cranes', src: 'Manual', s: 'locked', lines: [['5300 Hired-in equipment', 1200, '2900 Intercompany payable']] },
  { id: 'JV-2027-0619', date: '19 Jan', text: 'Fuel accrual wk 3', src: 'Manual', s: 'draft', lines: [['5100 Fuel', 2400, '2150 Accruals']] },
  { id: 'JV-2027-0588', date: '08 Jan', text: 'Duplicate scrap sale entry', src: 'Manual', s: 'reversed', lines: [['1100 Cash', 186, '4200 Other income']] },
]

const TB: Tb[] = [
  { a: '1100 Cash & bank', dr: 33400, cr: 0 },
  { a: '1200 Receivables', dr: 34000, cr: 0 },
  { a: '1500 Equipment at cost', dr: 1284000, cr: 0 },
  { a: '1590 Accumulated depreciation', dr: 0, cr: 512300 },
  { a: '2100 Payables', dr: 0, cr: 18000 },
  { a: '2200 VAT output', dr: 0, cr: 3835 },
  { a: '3000 Equity & reserves', dr: 0, cr: 796215 },
  { a: '4000 Rental revenue', dr: 0, cr: 76700 },
  { a: '5100 Fuel', dr: 6200, cr: 0 },
  { a: '5200 Spare parts', dr: 8420, cr: 0 },
  { a: '6100 Salaries', dr: 21400, cr: 0 },
  { a: '6400 Depreciation', dr: 9840, cr: 0 },
  { a: '6900 Other expenses', dr: 9790, cr: 0 },
]
