import React, { useState } from 'react'
import { FileMinus2, Download, Lock, Info, Pencil, HandCoins } from 'lucide-react'
import { Card, Status, Button, Pill } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F03Invoices(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const fl = ctx.flags
  const [f, setF] = useFilter(filter, KEYS)
  const [open, setOpen] = useState<Inv | null>(null)

  const rows: Inv[] = INVOICES.map(i => i.id !== 'INV-2027-0298' ? i : {
    ...i,
    amt: fl.amendmentApproved ? 2200 : 2500,
    s: fl.amendmentApproved ? 'approved' : fl.amendmentSubmitted ? 'pending' : 'draft',
    g: fl.amendmentApproved || !fl.amendmentSubmitted ? 'draft' : 'approval',
    note: fl.amendmentApproved ? 'Amendment approved by GM · ready to post' : fl.amendmentSubmitted ? 'Amendment with GM · −OMR 300.000' : 'Draft amendment · −OMR 300.000 discount',
  })
  const by = (g: string) => rows.filter(r => r.g === g)
  const shown = f === 'all' ? rows : by(f)
  const tot = (l: Inv[]) => l.reduce((a, r) => a + r.amt, 0)
  const posted = rows.filter(r => ['posted', 'overdue', 'paid'].includes(r.g))

  return (
    <FinFrame active="invoices" crumb="Invoices" state={state} title="Invoices"
      sub="Posted invoices are never edited or deleted — corrections go through a credit note."
      actions={<Button icon={<Download className="h-4 w-4" />} onClick={() => ctx.toast('Invoice register Jan 2027 exported (CSV, ex VAT and VAT columns).', 'info')}>Export</Button>}>
      <Card className="mb-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Fig big label="Invoiced this month" v={tot(posted)} period="Jan 2027 · ex VAT" basis="Invoiced" />
          <Fig label="Outstanding" v={tot(by('posted')) + tot(by('overdue'))} period="Invoiced, not collected" basis="Invoiced" onClick={() => setF('posted')} />
          <Fig label="Overdue" v={tot(by('overdue'))} period={`${by('overdue').length} invoices · at 20 Jan`} basis="Invoiced" tone="alert" onClick={() => setF('overdue')} />
          <Fig label="Drafts to post" v={tot(by('draft')) + tot(by('approval'))} period={`${by('draft').length + by('approval').length} drafts`} basis="Estimated" onClick={() => setF('draft')} />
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
          ]} />
          {f !== 'all' && <FilterNote label={TAB[f]} onClear={() => setF('all')} />}
        </div>
        <DataTable<Inv> rows={shown} rowKey={r => r.id} selected={open?.id}
          onRow={r => r.id === 'INV-2027-0298' ? ctx.navigate('F10') : setOpen(r)}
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
              {open.g !== 'paid' && <Button icon={<HandCoins className="h-4 w-4" />} onClick={() => ctx.navigate('F06')}>Match receipt</Button>}
              <Button variant="success" icon={<FileMinus2 className="h-4 w-4" />} onClick={() => ctx.toast(`Credit note drafted against ${open.id}. Routed for approval by amount.`)}>Create credit note</Button>
            </>
          : open.g === 'credit' ? <Button onClick={() => setOpen(null)}>Close</Button>
          : <Button variant="success" icon={<Pencil className="h-4 w-4" />} onClick={() => ctx.toast(`${open.id} opened in the invoice builder.`, 'info')}>Edit draft</Button>)}>
        {open && <>
          {isPosted(open) && <p className="mb-4 flex gap-2 rounded-[12px] border border-[#CBD5E1] bg-slate-tint p-3 text-[13px] text-slate"><Lock className="mt-0.5 h-4 w-4 shrink-0" />Posted {open.date}. No edit or delete — use a credit note to reduce it.</p>}
          <SectionTitle sub="One amount per equipment line">Lines · <Basis b={isPosted(open) ? 'Invoiced' : 'Estimated'} /></SectionTitle>
          <KV rows={[...open.lines.map(([l, v]) => [l, omr(v)] as [string, React.ReactNode]), ['Subtotal', omr(open.amt)], ['VAT 5%', omr(open.amt * 0.05)], ['Total', <b key="t">{omr(open.amt * 1.05)}</b>]]} />
          <SectionTitle>Status</SectionTitle>
          <KV rows={[['Issued', open.date], ['Due', open.due], ['Collected', open.g === 'paid' ? omr(open.amt * 1.05) : 'OMR 0.000']]} />
          <p className="mt-4 flex gap-2 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Drafts can be cancelled and stay in history; nothing is ever deleted.</p>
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
  filter: { control: 'select', options: ['all', 'draft', 'approval', 'posted', 'overdue', 'paid', 'credit'] },
}

const KEYS = ['all', 'draft', 'approval', 'posted', 'overdue', 'paid', 'credit']
const TAB: Record<string, string> = { draft: 'Draft', approval: 'With approver', posted: 'Posted · unpaid', overdue: 'Overdue', paid: 'Paid', credit: 'Credit notes' }
const LBL: Record<string, string> = { draft: 'Draft', pending: 'With GM', approved: 'Approved', locked: 'Posted', overdue: 'Overdue', received: 'Paid', partial: 'Credit note' }
const isPosted = (i: Inv) => ['posted', 'overdue', 'paid'].includes(i.g)

type Inv = { id: string; c: string; contract: string; date: string; due: string; amt: number; s: string; g: string; note: string; lines: [string, number][] }

const INVOICES: Inv[] = [
  { id: 'INV-2027-0298', c: 'Duqm Marine Works', contract: 'CT-2027-0142', date: '16 Jan', due: '15 Feb', amt: 2500, s: 'draft', g: 'draft', note: '', lines: [['EX-024 · 16–31 Jan', 2000], ['RR-007 · 16–31 Jan', 500]] },
  { id: 'INV-2027-0301', c: 'Muscat Roads & Bridges', contract: 'CT-2027-0131', date: '—', due: '—', amt: 4280, s: 'draft', g: 'draft', note: '3 lines · approved timesheets', lines: [['TM-003 · 1–15 Jan', 2160], ['RR-007 · 1–15 Jan', 1440], ['Mobilization', 680]] },
  { id: 'INV-2027-0302', c: 'Al Wusta Infra Co', contract: 'DH-0388', date: '—', due: '—', amt: 640, s: 'pending', g: 'approval', note: 'Mobilization only · with Salim Al Harthy', lines: [['Mobilization FL-008', 640]] },
  { id: 'INV-2027-0256', c: 'Duqm Marine Works', contract: 'CT-2027-0142', date: '07 Jan', due: '21 Jan', amt: 5000, s: 'locked', g: 'posted', note: 'Monthly · 1–15 Jan', lines: [['EX-024 · 1–15 Jan', 4000], ['RR-007 · 1–15 Jan', 1000]] },
  { id: 'INV-2027-0262', c: 'Al Batinah Contracting LLC', contract: 'DH-0381', date: '09 Jan', due: '23 Jan', amt: 1840, s: 'locked', g: 'posted', note: 'Direct hire · 115 h', lines: [['JCB-031 · 115 h × 16.000', 1840]] },
  { id: 'INV-2027-0249', c: 'Sohar Industrial Builders', contract: 'CT-2026-0388', date: '30 Dec', due: '14 Jan', amt: 2210, s: 'overdue', g: 'overdue', note: 'Overdue 6 days', lines: [['EX-031 · Dec', 2210]] },
  { id: 'INV-2026-1187', c: 'Muscat Roads & Bridges', contract: 'CT-2026-0402', date: '12 Nov', due: '12 Dec', amt: 2400, s: 'overdue', g: 'overdue', note: 'Overdue 39 days · promised 25 Jan', lines: [['RR-007 · Nov', 2400]] },
  { id: 'INV-2027-0240', c: 'Al Wusta Infra Co', contract: 'DH-0372', date: '03 Jan', due: '17 Jan', amt: 1260, s: 'received', g: 'paid', note: 'Collected 15 Jan · NBO transfer', lines: [['FL-008 · 78.75 h', 1260]] },
  { id: 'INV-2027-0231', c: 'Al Batinah Contracting LLC', contract: 'DH-0365', date: '02 Jan', due: '16 Jan', amt: 980, s: 'received', g: 'paid', note: 'Collected 12 Jan · cheque', lines: [['JCB-031 · 61.25 h', 980]] },
  { id: 'CN-2027-0011', c: 'Sohar Industrial Builders', contract: 'CT-2026-0388', date: '11 Jan', due: '—', amt: -180, s: 'partial', g: 'credit', note: 'Against INV-2026-1170 · rate correction', lines: [['Rate correction EX-031', -180]] },
]
