import React, { useState } from 'react'
import { FileMinus2, Download, Lock, Info, Pencil, HandCoins, Undo2, BookCheck } from 'lucide-react'
import { Card, Status, Button, Pill } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useInvoices, isPosted, credited, postInvoice, patchInv, vatOf, r3, CreditNoteModal, EditDraftModal, type Inv } from '../../../shared/affa/invoices'
import { postingBlocked } from '../../../shared/affa/books'
import { PaymentModal } from '../../../shared/affa/PaymentModal'
import { logAudit } from '../../../shared/affa/auditLog'
import { downloadCsv } from '../../../shared/affa/actions'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F03Invoices(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, KEYS)
  const [openId, setOpen] = useState<string | null>(ctx.focus && /^(INV|CN)-/.test(ctx.focus) ? ctx.focus : null)
  const [modal, setModal] = useState<'credit' | 'edit' | null>(null)
  const [payFor, setPayFor] = useState<Inv | null>(null)

  const rows = useInvoices(ctx.flags)
  const open = rows.find(r => r.id === openId) ?? null
  const fm = ctx.role === 'fm'
  const by = (g: string) => rows.filter(r => r.g === g)
  const shown = f === 'all' ? rows : by(f)
  const tot = (l: Inv[]) => l.reduce((a, r) => a + r.amt, 0)
  // Posted credit notes reduce what the customer still owes.
  const due = (l: Inv[]) => tot(l) + tot(rows.filter(r => r.g === 'credit' && l.some(i => i.id === r.against)))
  const drafts = [...by('draft'), ...by('approval').filter(r => !r.against)]
  const posted = rows.filter(r => ['posted', 'overdue', 'paid'].includes(r.g))

  return (
    <FinFrame active="invoices" crumb="Invoices" state={state} title="Invoices"
      sub="Posted invoices are never edited or deleted — corrections go through a credit note."
      actions={<Button icon={<Download className="h-4 w-4" />} onClick={() => { downloadCsv('AAFA invoices Jan 2027', [['Number', 'Customer', 'Contract', 'Issued', 'Due', 'Status', 'Amount ex VAT (OMR)', 'VAT (OMR)', 'Total (OMR)'], ...shown.map(r => [r.id, r.c, r.contract, r.date, r.due, LBL[r.s], r.amt.toFixed(3), vatOf(r.amt).toFixed(3), r3(r.amt + vatOf(r.amt)).toFixed(3)])]); ctx.toast(`${shown.length} invoices downloaded as CSV.`) }}>Export</Button>}>
      <Card className="mb-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Fig big label="Invoiced this month" v={tot(posted)} period="Jan 2027 · ex VAT" basis="Invoiced" />
          <Fig label="Outstanding" v={due([...by('posted'), ...by('overdue')])} period="Invoiced, not collected" basis="Invoiced" onClick={() => setF('posted')} />
          <Fig label="Overdue" v={due(by('overdue'))} period={`${by('overdue').length} invoices · at 20 Jan`} basis="Invoiced" tone="alert" onClick={() => setF('overdue')} />
          <Fig label="Drafts to post" v={tot(drafts)} period={`${drafts.length} drafts`} basis="Estimated" onClick={() => setF('draft')} />
        </div>
      </Card>

      <Card pad={false}>
        <div className="space-y-3 p-6 pb-4">
          <CountTabs value={f} onChange={setF} items={[
            { key: 'all', label: 'All', count: rows.length },
            { key: 'draft', label: 'Draft', count: by('draft').length },
            { key: 'approval', label: 'With approver', count: by('approval').length, tone: 'workshop' },
            { key: 'posted', label: 'Posted · unpaid', count: by('posted').length, tone: 'finance' },
            { key: 'overdue', label: 'Overdue', count: by('overdue').length, tone: 'alert' },
            { key: 'paid', label: 'Paid', count: by('paid').length, tone: 'finance' },
            { key: 'credit', label: 'Credit notes', count: by('credit').length },
            ...(by('cancelled').length ? [{ key: 'cancelled', label: 'Cancelled', count: by('cancelled').length }] : []),
          ]} />
          {f !== 'all' && <FilterNote label={TAB[f]} onClear={() => setF('all')} />}
        </div>
        <DataTable<Inv> rows={shown} rowKey={r => r.id} selected={open?.id}
          onRow={r => r.id === 'INV-2027-0298' ? ctx.navigate('F10') : setOpen(r.id)}
          cols={[
            { h: 'Number', r: r => <span className="font-semibold">{r.id}</span> },
            { h: 'Customer', r: r => <><p className="font-medium">{r.c}</p><p className="text-[12px] text-muted">{r.note}</p></> },
            { h: 'Issued', r: r => r.date },
            { h: 'Due', r: r => <span className={r.g === 'overdue' ? 'font-medium text-alert' : ''}>{r.due}</span> },
            { h: 'Status', r: r => <Status s={r.s} label={LBL[r.s]} /> },
            { h: 'Amount ex VAT', end: true, r: r => <span className="font-medium">{omr(r.amt)}</span> },
          ]} />
      </Card>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.id ?? ''} sub={open && `${open.c} · ${open.contract}`} badge={open && <Status s={open.s} label={LBL[open.s]} />}
        footer={open && (isPosted(open)
          ? <>
              {open.g !== 'paid' && fm && <Button icon={<HandCoins className="h-4 w-4" />} onClick={() => setPayFor(open)}>Record payment</Button>}
              {fm ? credited(rows, open.id) < open.amt && <Button variant="success" icon={<FileMinus2 className="h-4 w-4" />} onClick={() => !postingBlocked(ctx.toast) && setModal('credit')}>Create credit note</Button> : <Button onClick={() => setOpen(null)}>Close</Button>}
            </>
          : !fm || open.g === 'credit' || open.g === 'cancelled' || open.against ? <Button onClick={() => setOpen(null)}>Close</Button>
          : open.g === 'approval' ? <Button icon={<Undo2 className="h-4 w-4" />} onClick={() => { patchInv(open.id, { s: 'draft', g: 'draft', note: 'Taken back to draft' }); ctx.toast(`${open.id} is a draft again. You can edit it.`, 'info') }}>Take back to draft</Button>
          : <>
              <Button variant="ghost" onClick={() => { patchInv(open.id, { s: 'rejected', g: 'cancelled', note: 'Cancelled draft' }); logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: 'Cancelled draft invoice', rec: open.id, diff: omr(open.amt) }); setOpen(null); ctx.toast(`${open.id} cancelled. It stays in history.`, 'info') }}>Cancel draft</Button>
              <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setModal('edit')}>Edit draft</Button>
              <Button variant="success" icon={<BookCheck className="h-4 w-4" />} onClick={() => { if (!postingBlocked(ctx.toast)) ctx.toast(postInvoice(open)) }}>Post invoice</Button>
            </>)}>
        {open && <>
          {isPosted(open) && <p className="mb-4 flex gap-2 rounded-[12px] border border-slate-line bg-slate-tint p-3 text-[13px] text-slate"><Lock className="mt-0.5 h-4 w-4 shrink-0" />Posted {open.date}. No edit or delete — use a credit note to reduce it.</p>}
          <SectionTitle sub="One amount per equipment line">Lines · <Basis b={isPosted(open) ? 'Invoiced' : 'Estimated'} /></SectionTitle>
          <KV rows={[...open.lines.map(([l, v]) => [l, omr(v)] as [string, React.ReactNode]), ['Subtotal', omr(open.amt)], ['VAT', omr(vatOf(open.amt))], ['Total', <b key="t">{omr(r3(open.amt + vatOf(open.amt)))}</b>]]} />
          <SectionTitle>Status</SectionTitle>
          <KV rows={[['Issued', open.date], ['Due', open.due], ['Collected', open.g === 'paid' ? omr(r3(open.amt + vatOf(open.amt))) : 'OMR 0.000'], ...(credited(rows, open.id) ? [['Credited', omr(credited(rows, open.id))] as [string, string]] : []), ['Note', open.note]]} />
          <p className="mt-4 flex gap-2 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Drafts can be cancelled and stay in history; nothing is ever deleted.</p>
        </>}
      </Drawer>
      {open && modal === 'credit' && <CreditNoteModal inv={open} list={rows} onClose={() => setModal(null)} />}
      {open && modal === 'edit' && <EditDraftModal inv={open} onClose={() => setModal(null)} />}
      {payFor && <PaymentModal contract={payFor.contract} customer={payFor.c} onClose={() => setPayFor(null)} />}
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['all', 'draft', 'approval', 'posted', 'overdue', 'paid', 'credit'] },
}

const KEYS = ['all', 'draft', 'approval', 'posted', 'overdue', 'paid', 'credit', 'cancelled']
const TAB: Record<string, string> = { draft: 'Draft', approval: 'With approver', posted: 'Posted · unpaid', overdue: 'Overdue', paid: 'Paid', credit: 'Credit notes', cancelled: 'Cancelled' }
const LBL: Record<string, string> = { draft: 'Draft', pending: 'With GM', approved: 'Approved', locked: 'Posted', overdue: 'Overdue', received: 'Paid', partial: 'Credit note', rejected: 'Cancelled' }
