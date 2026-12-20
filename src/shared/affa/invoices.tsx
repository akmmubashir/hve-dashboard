// Customer invoices and credit notes: one list for Invoices, the billing queue, the amendment page and the dashboards.
import React, { useState } from 'react'
import { Info, Plus, Trash2 } from 'lucide-react'
import { Button, Field, inputCls, Modal } from './ui'
import { createStore, useStore, nextNo } from './store'
import { useAffa, asker, type Flags } from './context'
import { omr } from './data'
import { settingsStore, useSettings } from './settings'
import { postJournal, postingBlocked } from './books'
import { raise, useApprovals } from './approvals'
import { logAudit } from './auditLog'
import { Attach } from './registry'
import { Select } from '../../components/ui/select'

/** g: draft | approval | posted | overdue | paid | credit | cancelled. `against`: the invoice a credit note reduces. */
export type Inv = { id: string; c: string; contract: string; date: string; due: string; amt: number; s: string; g: string; note: string; lines: [string, number][]; against?: string; req?: string }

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

export const invoiceStore = createStore<{ added: Inv[]; patch: Record<string, Partial<Inv>> }>({ added: [], patch: {} }, 'invoices')
export const patchInv = (id: string, p: Partial<Inv>) => invoiceStore.set(x => ({ ...x, patch: { ...x.patch, [id]: { ...x.patch[id], ...p } } }))
export const isPosted = (i: Inv) => ['posted', 'overdue', 'paid'].includes(i.g)
export const r3 = (n: number) => Math.round(n * 1000) / 1000
export const vatOf = (n: number) => { const s = settingsStore.get(); return s.vat ? r3(n * s.vatRate / 100) : 0 }

/** Every invoice as it stands, for code that is not a screen. */
export const allInvoices = (): Inv[] => { const { added, patch } = invoiceStore.get(); return [...added, ...INVOICES].map(i => ({ ...i, ...patch[i.id] })) }

export function useInvoices(fl: Flags): Inv[] {
  const { added, patch } = useStore(invoiceStore)
  const reqs = useApprovals()
  return [...added, ...INVOICES].map(i => {
    let x = i
    if (i.id === 'INV-2027-0298') x = { ...i,
      amt: fl.amendmentApproved ? 2200 : 2500,
      lines: fl.amendmentApproved ? [...i.lines, ['Discount, breakdown compensation', -300]] : i.lines,
      s: fl.amendmentApproved ? 'approved' : fl.amendmentSubmitted ? 'pending' : 'draft',
      g: fl.amendmentApproved || !fl.amendmentSubmitted ? 'draft' : 'approval',
      note: fl.amendmentApproved ? 'Discount approved · ready to post' : fl.amendmentSubmitted ? 'Amendment with GM · −OMR 300.000' : 'Draft amendment · −OMR 300.000 discount' }
    x = { ...x, ...patch[i.id] }
    const r = x.req && reqs.find(q => q.id === x.req)
    if (r && x.g === 'approval' && (r.status === 'rejected' || r.status === 'correction')) x = { ...x, s: 'rejected', g: 'cancelled', note: r.status === 'rejected' ? `${x.note} · rejected by the GM` : `${x.note} · sent back, create it again` }
    return x
  })
}
/** Every credit note already made against an invoice, waiting ones included, as a positive amount. */
export const credited = (list: Inv[], id: string) => r3(-list.filter(i => i.against === id && i.g !== 'cancelled').reduce((a, i) => a + i.amt, 0))

/** Post a draft: it gets its dates, a journal, and can't be edited again. */
export function postInvoice(i: Inv): string {
  const vat = vatOf(i.amt)
  const jv = postJournal(`${i.id} ${i.c}`, 'Invoice posting', [['1200 Receivables', i.amt, '4000 Rental revenue'], ['1200 Receivables', vat, '2200 VAT output']])
  patchInv(i.id, { date: '20 Jan', due: '19 Feb', amt: i.amt, lines: i.lines, s: 'locked', g: 'posted', note: `Posted · ${jv}` })
  logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: 'Posted invoice', rec: i.id, diff: `${omr(i.amt)} + VAT ${omr(vat)} · ${jv}` })
  void import('./payments').then(m => m.syncPayments(i.contract))
  return `${i.id} posted at ${omr(r3(i.amt + vat))} incl. VAT. Journal ${jv}.`
}

/** Post a credit note that is within the limit, or that the GM has approved. */
export function postCredit(id: string): string {
  const cn = { ...invoiceStore.get().added.find(i => i.id === id)!, ...invoiceStore.get().patch[id] }
  const amt = -cn.amt
  const jv = postJournal(`${id} against ${cn.against}`, 'Credit note', [['4000 Rental revenue', amt, '1200 Receivables'], ['2200 VAT output', vatOf(amt), '1200 Receivables']])
  patchInv(id, { s: 'partial', g: 'credit', date: '20 Jan', note: `Against ${cn.against} · ${jv}` })
  logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: 'Posted credit note', rec: id, diff: `${omr(amt)} against ${cn.against} · ${jv}` })
  return jv
}

const REASONS = ['Breakdown compensation', 'Commercial goodwill', 'Rate correction', 'Quantity correction']
/** Credit note against a posted invoice: posted at once within the Finance Manager’s limit, otherwise with the GM. */
export function CreditNoteModal({ inv, list, onClose }: { inv: Inv; list: Inv[]; onClose: () => void }) {
  const ctx = useAffa()
  const lim = useSettings().discountLimit
  const left = r3(inv.amt - credited(list, inv.id))
  const [amt, setAmt] = useState('')
  const [reason, setReason] = useState('')
  const [file, setFile] = useState(false)
  const [tried, setTried] = useState(false)
  const n = r3(Number(amt) || 0)
  const errs = { amt: !(n > 0) ? 'Enter the amount to take off.' : n > left ? `Only ${omr(left)} is left to credit.` : undefined, reason: !reason ? 'Choose a reason.' : undefined, file: !file ? 'Attach evidence.' : undefined }
  const over = n > lim
  const save = () => {
    setTried(true)
    if (Object.values(errs).some(Boolean) || postingBlocked(ctx.toast)) return
    const id = nextNo('CN-2027', 12)
    const cn: Inv = { id, c: inv.c, contract: inv.contract, date: '—', due: '—', amt: -n, s: 'pending', g: 'approval', note: `Against ${inv.id} · with Nasser Al Said`, lines: [[reason, -n]], against: inv.id }
    if (over) {
      const r = raise({ ...asker(ctx.role), type: 'Invoice discount', title: `Credit note ${id}: ${omr(n)} off ${inv.id}, ${inv.c}`, approver: 'gm', amount: n, amountLabel: omr(n), route: `Credit notes above ${omr(lim)} go Finance Manager → GM (Approval rules).`, reason: `${reason}. Evidence attached.`, evidence: inv.id, to: 'F03', link: `cn:${id}`, approved: `Approved. ${id} is posted and ${inv.c} owes ${omr(n)} less, plus VAT.`, rejected: `Rejected. ${inv.id} stays as it was.` })
      cn.req = r.id
    }
    invoiceStore.set(x => ({ ...x, added: [cn, ...x.added] }))
    const jv = over ? '' : postCredit(id)
    onClose()
    ctx.toast(over ? `${id} is above your ${omr(lim)} limit, so ${cn.req} went to Nasser Al Said. Nothing is posted yet.` : `${id} posted for ${omr(n)} against ${inv.id}. Journal ${jv}.`, over ? 'info' : 'success')
  }
  return (
    <Modal open onClose={onClose} title={`Credit note against ${inv.id}`} sub={`${inv.c} · ${omr(left)} ex VAT can still be credited`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="success" onClick={save}>{over ? 'Send to GM' : 'Post credit note'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount ex VAT (OMR)" required error={tried ? errs.amt : undefined}><input value={amt} onChange={e => setAmt(e.target.value)} inputMode="decimal" className={inputCls} /></Field>
          <Field label="Reason" required error={tried ? errs.reason : undefined}><Select value={reason} onChange={e => setReason(e.target.value)} className={inputCls}><option value="">Choose…</option>{REASONS.map(r => <option key={r}>{r}</option>)}</Select></Field>
        </div>
        <Field label="Evidence" required error={tried ? errs.file : undefined}><Attach on={file} onClick={() => setFile(f => !f)} label="Attach report or customer email" done="Evidence attached" /></Field>
        {n > 0 && <p className="tabular flex gap-2 rounded-[12px] bg-page px-3 py-2.5 text-[13px]"><Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />{omr(n)} + VAT {omr(vatOf(n))} = {omr(r3(n + vatOf(n)))} less to collect.{over ? ` Above your ${omr(lim)} limit, so the GM decides.` : ''}</p>}
      </div>
    </Modal>
  )
}

/** Change the lines of an invoice that is not posted yet. */
export function EditDraftModal({ inv, onClose }: { inv: Inv; onClose: () => void }) {
  const ctx = useAffa()
  const [lines, setLines] = useState(inv.lines.map(([t, v]) => ({ t, v: String(v) })))
  const [tried, setTried] = useState(false)
  const total = r3(lines.reduce((a, l) => a + (Number(l.v) || 0), 0))
  const err = lines.some(l => !l.t.trim() || !(Math.abs(Number(l.v)) > 0)) ? 'Every line needs a description and an amount.' : total <= 0 ? 'The total must be above zero.' : ''
  const set = (i: number, p: Partial<{ t: string; v: string }>) => setLines(x => x.map((l, k) => (k === i ? { ...l, ...p } : l)))
  const save = () => {
    setTried(true)
    if (err) return
    patchInv(inv.id, { lines: lines.map(l => [l.t.trim(), r3(Number(l.v))]), amt: total })
    logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: 'Edited draft invoice', rec: inv.id, diff: `${omr(inv.amt)} → ${omr(total)}` })
    onClose(); ctx.toast(`${inv.id} saved at ${omr(total)} ex VAT.`)
  }
  return (
    <Modal open onClose={onClose} title={`Edit ${inv.id}`} sub={inv.c} width={640} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="success" onClick={save}>Save draft</Button></>}>
      <div className="space-y-2">
        <div className="grid grid-cols-[1fr_120px_32px] gap-2 text-[12px] font-medium text-muted"><span>Line</span><span className="text-end">Amount (OMR)</span><span /></div>
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-[1fr_120px_32px] items-center gap-2">
            <input aria-label={`Line ${i + 1}`} value={l.t} onChange={e => set(i, { t: e.target.value })} className={inputCls} />
            <input aria-label={`Amount ${i + 1}`} value={l.v} inputMode="decimal" onChange={e => set(i, { v: e.target.value })} className={`${inputCls} text-end`} />
            {lines.length > 1 ? <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => setLines(x => x.filter((_, k) => k !== i))} className="grid h-8 w-8 place-items-center rounded-[8px] text-muted hover:bg-page"><Trash2 className="h-4 w-4" /></button> : <span />}
          </div>
        ))}
        <div className="flex items-center justify-between pt-1"><Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setLines(x => [...x, { t: '', v: '' }])}>Add line</Button><span className="tabular text-[14px] font-semibold">{omr(total)} + VAT {omr(vatOf(total))}</span></div>
        {tried && err && <p role="alert" className="text-[13px] font-medium text-alert">{err}</p>}
      </div>
    </Modal>
  )
}
