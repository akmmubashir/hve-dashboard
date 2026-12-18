import React, { useState } from 'react'
import { Undo2, Lock, Plus, ArrowRightLeft, Repeat, Trash2 } from 'lucide-react'
import { IntercompanyModal } from '../../../shared/affa/financeFlows'
import { Card, Button, Pill, Segmented, Status, Field, inputCls, Modal, Toggle } from '../../../shared/affa/ui'
import { useAffa, asker } from '../../../shared/affa/context'
import { createStore, useStore, nextNo } from '../../../shared/affa/store'
import { raise, useApprovals, APPROVER_NAME } from '../../../shared/affa/approvals'
import { logAudit } from '../../../shared/affa/auditLog'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F07Ledger(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [view, setView] = useState<'journals' | 'tb' | 'recurring'>('journals')
  const [f, setF] = useFilter(filter, ['all', 'auto', 'manual', 'draft', 'reversed'])
  const [acct, setAcct] = useState<string | null>(null)
  const [open, setOpen] = useState<Saved | null>(null)
  const [reason, setReason] = useState('')
  const book = useStore(ledgerStore)
  const reqs = useApprovals()
  const me = asker(ctx.role)
  const [making, setMaking] = useState(false)
  const statusOf = (j: Saved) => (!j.req ? j.s : { approved: 'locked', rejected: 'cancelled', correction: 'draft', waiting: 'draft' }[reqs.find(r => r.id === j.req)?.status ?? 'waiting'])
  const post = (d: { text: string; lines: Jv['lines']; src: string; reverseOn?: string }) => {
    const id = nextJv(), total = d.lines.reduce((a, l) => a + l[1], 0)
    const r = raise({ ...me, type: 'Journal', title: `${id}: ${d.text}`, approver: 'gm', amount: total, amountLabel: omr(total), route: 'A manual journal needs a second person.', reason: d.lines.map(l => `Dr ${l[0]} · Cr ${l[2]}`).join('; '), evidence: d.src, to: 'F07', link: `journal:${id}`, approved: `${id} is posted.${d.reverseOn ? ` It reverses itself on ${d.reverseOn}.` : ''}`, rejected: `${id} is cancelled. Nothing was posted.` })
    ledgerStore.set(b => ({ ...b, added: [{ id, date: '20 Jan', text: d.text, src: d.src, s: 'draft', lines: d.lines, req: r.id, reverseOn: d.reverseOn }, ...b.added] }))
    logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Drafted journal', rec: id, diff: `${d.text} · ${omr(total)}` })
    ctx.toast(`${id} is a draft until ${APPROVER_NAME[r.approver]} approves it.`, 'info')
  }
  const [ic, setIc] = useState(false)

  const rows: Saved[] = [...book.added.map(j => ({ ...j, s: statusOf(j) })), ...JVS].map(j => (book.reversed.includes(j.id) ? { ...j, s: 'reversed' } : j))
  const cnt = (k: string) => rows.filter(r => k === 'auto' ? r.src !== 'Manual' : k === 'manual' ? r.src === 'Manual' : r.s === k).length
  let shown = f === 'all' ? rows : rows.filter(r => f === 'auto' ? r.src !== 'Manual' : f === 'manual' ? r.src === 'Manual' : r.s === f)
  if (acct) shown = shown.filter(r => r.lines.some(l => l[0] === acct))
  const amt = (j: Jv) => j.lines.reduce((a, l) => a + l[1], 0)

  return (
    <FinFrame active="ledger" crumb="Ledger" state={state} title="General ledger" sub="Posted journals are locked. A wrong entry is corrected by a reversing journal, never edited."
      actions={<><Segmented options={[{ value: 'journals', label: 'Journals' }, { value: 'tb', label: 'Trial balance' }, { value: 'recurring', label: 'Recurring' }]} value={view} onChange={setView} />
        <Button icon={<ArrowRightLeft className="h-4 w-4" />} onClick={() => setIc(true)}>Intercompany</Button>
        <Button variant="success" icon={<Plus className="h-4 w-4" />} onClick={() => setMaking(true)}>Manual journal</Button></>}>
      {view === 'recurring' ? (
        <Card pad={false}>
          <div className="p-6 pb-3"><h3 className="text-[16px] font-semibold">Recurring journals</h3><p className="text-[12px] text-muted">Each run makes a draft for approval. One run per month.</p></div>
          <DataTable<Rec> rows={[...RECURRING, ...book.recurring]} rowKey={r => r.id} minW={760} cols={[
            { h: 'Journal', r: r => <><p className="font-medium">{r.text}</p><p className="text-[12px] text-muted">Dr {r.dr} · Cr {r.cr}</p></> },
            { h: 'When', r: r => r.when }, { h: 'Ends', r: r => r.ends }, { h: 'Amount', end: true, r: r => omr(r.amt) },
            { h: 'January', end: true, r: r => book.ran.includes(r.id) ? <Pill tone="green">Made</Pill> : ctx.role === 'fm' ? <Button size="sm" icon={<Repeat className="h-3.5 w-3.5" />} onClick={() => { ledgerStore.set(b => ({ ...b, ran: [...b.ran, r.id] })); post({ text: `${r.text} · Jan 2027`, lines: [[r.dr, r.amt, r.cr]], src: 'Manual' }) }}>Run</Button> : <Pill tone="grey">Not run</Pill> },
          ]} />
        </Card>
      ) : view === 'tb' ? (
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
          <DataTable<Saved> rows={shown} rowKey={r => r.id} onRow={j => { setOpen(j); setReason('') }} selected={open?.id} cols={[
            { h: 'Journal', r: r => <span className="font-semibold">{r.id}</span> },
            { h: 'Date', r: r => r.date },
            { h: 'Description', r: r => <><p className="font-medium">{r.text}</p><p className="text-[12px] text-muted">{r.src}</p></> },
            { h: 'Status', r: r => r.s === 'reversed' ? <Pill tone="red" icon={<Undo2 className="h-3 w-3" />}>Reversed</Pill> : r.s === 'cancelled' ? <Pill tone="grey">Cancelled</Pill> : <Status s={r.s} label={r.s === 'locked' ? 'Posted' : undefined} /> },
            { h: 'Amount', end: true, r: r => <b>{omr(amt(r))}</b> },
          ]} />
        </Card>
      </>}

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.id ?? ''} sub={open && `${open.date} · ${open.src}`}
        footer={open && open.s === 'locked' && <Button variant="danger" icon={<Undo2 className="h-4 w-4" />} disabled={!reason} onClick={() => { const rid = nextJv(); ledgerStore.set(b => ({ ...b, reversed: [...b.reversed, open.id], added: [{ id: rid, date: '20 Jan', text: `Reversal of ${open.id}: ${reason}`, src: 'Manual', s: 'locked', lines: open.lines.map(l => [l[2], l[1], l[0]] as [string, number, string]) }, ...b.added] })); logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Reversed journal', rec: open.id, diff: reason }); setOpen(null); ctx.toast(`${rid} posted. It reverses ${open.id}, which stays in the books.`) }}>Reverse journal</Button>}>
        {open && <>
          {open.s === 'locked' && <p className="mb-4 flex gap-2 rounded-[12px] bg-slate-tint p-3 text-[13px] text-slate"><Lock className="mt-0.5 h-4 w-4 shrink-0" />Posted and locked. No edit or delete.</p>}
          {open.s === 'draft' && open.req && <p className="mb-4 rounded-[12px] bg-workshop-tint p-3 text-[13px] text-workshop-ink">{open.req} is waiting for approval.</p>}
          {open.reverseOn && <p className="mb-4 text-[13px] text-muted">Reverses itself on {open.reverseOn}.</p>}
          <SectionTitle sub="Debits equal credits">{open.text}</SectionTitle>
          <KV rows={open.lines.flatMap(([a, v, cr]) => [[`Dr ${a}`, omr(v)], [`Cr ${cr}`, omr(v)]] as [string, React.ReactNode][])} />
          {open.s === 'locked' && <div className="mt-5"><Field label="Reason for reversal" required><input value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Posted to wrong branch" className={inputCls} /></Field></div>}
        </>}
      </Drawer>
      {making && <JournalModal onClose={() => setMaking(false)} onSave={(d, rec) => { if (rec) ledgerStore.set(b => ({ ...b, recurring: [...b.recurring, rec], ran: [...b.ran, rec.id] })); setMaking(false); setView('journals'); setF('all'); post(d) }} />}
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
type Saved = Jv & { req?: string; reverseOn?: string }
type Rec = { id: string; text: string; dr: string; cr: string; amt: number; when: string; ends: string }
const ledgerStore = createStore<{ added: Saved[]; reversed: string[]; recurring: Rec[]; ran: string[] }>({ added: [], reversed: [], recurring: [], ran: [] }, 'ledger')
const nextJv = () => nextNo('JV-2027', 632)
const RECURRING: Rec[] = [
  { id: 'REC-01', text: 'Yard rent, Sohar', dr: '6900 Other expenses', cr: '2150 Accruals', amt: 1200, when: '25th of each month', ends: 'Dec 2027' },
  { id: 'REC-02', text: 'Fleet insurance, monthly share', dr: '6900 Other expenses', cr: '1400 Prepayments', amt: 860, when: 'Last day of each month', ends: 'Aug 2027' },
]
const ACCOUNTS = ['1100 Cash & bank', '1200 Receivables', '1400 Prepayments', '1500 Equipment at cost', '1590 Accumulated depreciation', '2100 Payables', '2150 Accruals', '2200 VAT output', '4000 Rental revenue', '4200 Other income', '5100 Fuel', '5200 Spare parts', '6100 Salaries', '6400 Depreciation', '6900 Other expenses']
type Line = { a: string; dr: string; cr: string }
/** Double entry: any number of lines, posted only when debits equal credits. */
function JournalModal({ onClose, onSave }: { onClose: () => void; onSave: (d: { text: string; lines: Jv['lines']; src: string; reverseOn?: string }, rec?: Rec) => void }) {
  const [text, setText] = useState(''), [rev, setRev] = useState(false), [rec, setRec] = useState(false), [tried, setTried] = useState(false)
  const [lines, setLines] = useState<Line[]>([{ a: '', dr: '', cr: '' }, { a: '', dr: '', cr: '' }])
  const num = (s: string) => Math.round((Number(s) || 0) * 1000) / 1000
  const dr = num(String(lines.reduce((a, l) => a + num(l.dr), 0))), cr = num(String(lines.reduce((a, l) => a + num(l.cr), 0)))
  const err = !text.trim() ? 'Say what this journal is for.' : lines.some(l => !l.a) ? 'Choose an account on every line.' : lines.some(l => num(l.dr) < 0 || num(l.cr) < 0 || (num(l.dr) > 0) === (num(l.cr) > 0)) ? 'Each line needs a debit or a credit, not both.' : dr !== cr ? `Debits and credits differ by ${omr(Math.abs(dr - cr))}.` : rec && lines.length > 2 ? 'A recurring journal has two lines.' : ''
  const save = () => {
    setTried(true)
    if (err) return
    // Pair debits with credits so each stored line keeps both sides.
    const D = lines.filter(l => num(l.dr)).map(l => ({ a: l.a, v: num(l.dr) })), C = lines.filter(l => num(l.cr)).map(l => ({ a: l.a, v: num(l.cr) })), out: Jv['lines'] = []
    for (let i = 0, k = 0; i < D.length && k < C.length;) { const v = Math.min(D[i].v, C[k].v); out.push([D[i].a, v, C[k].a]); D[i].v = num(String(D[i].v - v)); C[k].v = num(String(C[k].v - v)); if (!D[i].v) i++; if (!C[k].v) k++ }
    onSave({ text: text.trim(), lines: out, src: 'Manual', reverseOn: rev ? '01 Feb 2027' : undefined }, rec ? { id: nextNo('REC', 3, 2), text: text.trim(), dr: out[0][0], cr: out[0][2], amt: dr, when: '20th of each month', ends: 'Until stopped' } : undefined)
  }
  const set = (i: number, p: Partial<Line>) => setLines(x => x.map((l, k) => (k === i ? { ...l, ...p } : l)))
  return (
    <Modal open onClose={onClose} title="Manual journal" sub="A draft until a second person approves it" width={680} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="success" onClick={save}>Send for approval</Button></>}>
      <div className="space-y-4">
        <Field label="Description" required><input value={text} onChange={e => setText(e.target.value)} className={inputCls} /></Field>
        <div className="space-y-2">
          <div className="grid grid-cols-[1fr_110px_110px_32px] gap-2 text-[12px] font-medium text-muted"><span>Account</span><span className="text-end">Debit</span><span className="text-end">Credit</span><span /></div>
          {lines.map((l, i) => <div key={i} className="grid grid-cols-[1fr_110px_110px_32px] items-center gap-2">
            <select aria-label={`Account ${i + 1}`} value={l.a} onChange={e => set(i, { a: e.target.value })} className={inputCls}><option value="">Choose…</option>{ACCOUNTS.map(a => <option key={a}>{a}</option>)}</select>
            <input aria-label={`Debit ${i + 1}`} inputMode="decimal" value={l.dr} onChange={e => set(i, { dr: e.target.value, cr: '' })} className={`${inputCls} text-end`} /><input aria-label={`Credit ${i + 1}`} inputMode="decimal" value={l.cr} onChange={e => set(i, { cr: e.target.value, dr: '' })} className={`${inputCls} text-end`} />
            {lines.length > 2 ? <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => setLines(x => x.filter((_, k) => k !== i))} className="grid h-8 w-8 place-items-center rounded-[8px] text-muted hover:bg-page"><Trash2 className="h-4 w-4" /></button> : <span />}
          </div>)}
          <div className="grid grid-cols-[1fr_110px_110px_32px] items-center gap-2 text-[14px] font-semibold"><Button size="sm" className="justify-self-start" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setLines(x => [...x, { a: '', dr: '', cr: '' }])}>Add line</Button><span className="tabular text-end">{omr(dr, { bare: true })}</span><span className={`tabular text-end ${dr !== cr ? 'text-alert' : ''}`}>{omr(cr, { bare: true })}</span><span /></div>
        </div>
        <div className="flex flex-wrap gap-6"><span className="flex items-center gap-2 text-[14px]"><Toggle on={rev} onChange={setRev} label="Reverse on 01 Feb 2027" />Reverse on 01 Feb 2027</span><span className="flex items-center gap-2 text-[14px]"><Toggle on={rec} onChange={setRec} label="Repeat every month" />Repeat every month</span></div>
        {tried && err && <p role="alert" className="text-[13px] font-medium text-alert">{err}</p>}
      </div>
    </Modal>
  )
}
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
