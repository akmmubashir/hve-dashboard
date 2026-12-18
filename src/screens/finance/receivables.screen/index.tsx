import React, { useState } from 'react'
import { Phone, Download, ShieldAlert, Eraser } from 'lucide-react'
import { WriteOffModal } from '../../../shared/affa/financeFlows'
import { Card, Button, Pill, Avatar } from '../../../shared/affa/ui'
import { StackBar } from '../../../shared/affa/charts'
import { useAffa, asker } from '../../../shared/affa/context'
import { useSettings } from '../../../shared/affa/settings'
import { createStore, useStore } from '../../../shared/affa/store'
import { raise, useApprovals } from '../../../shared/affa/approvals'
import { logAudit } from '../../../shared/affa/auditLog'
import { omr } from '../../../shared/affa/data'
import { askContact, downloadCsv, logContact, useContacts } from '../../../shared/affa/actions'
import { useCustomers } from '../../../shared/affa/registry'
import { FinFrame, Fig, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>
/** Written-off invoices: 'posted', or the approval request the write-off waits for. */
const writeOffStore = createStore<Record<string, string>>({}, 'writeoffs')

export default function F04Receivables(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['all', ...BUCKETS.map(b => b.k)])
  const [open, setOpen] = useState<Cust | null>(null)
  const [wo, setWo] = useState<Cust | null>(null)
  // Invoices written off here (or waiting on the GM): shown with their status in the statement.
  const st = useSettings()
  const custs = useCustomers(), notes = useContacts()
  const phoneOf = (n: string) => custs.find(c => c.name === n)?.phone
  const reqs = useApprovals()
  const woDone: Record<string, 'posted' | 'gm' | undefined> = Object.fromEntries(Object.entries(useStore(writeOffStore)).map(([inv, v]) => {
    const r = reqs.find(x => x.id === v)
    return [inv, v === 'posted' || r?.status === 'approved' ? 'posted' : r && r.status !== 'rejected' ? 'gm' : undefined]
  }))
  const total = CUSTOMERS.reduce((a, c) => a + c.b.reduce((x, y) => x + y, 0), 0)
  const idx = BUCKETS.findIndex(b => b.k === f)
  const shown = idx < 0 ? CUSTOMERS : CUSTOMERS.filter(c => c.b[idx] > 0)

  return (
    <FinFrame active="ar" crumb="Receivables" state={state} title="Receivables" sub="Invoiced, not collected · aged by due date at 20 Jan 2027">
      <Card className="mb-6">
        <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
          <Fig big label="Total receivables" v={total} period="At 20 Jan 2027" basis="Invoiced" onClick={() => setF('all')} />
          <Fig label="Overdue" v={total - CUSTOMERS.reduce((a, c) => a + c.b[0], 0)} period="Past due date" basis="Invoiced" tone="alert" />
          <Fig label="Collected this month" v={14620} period="1–20 Jan 2027" basis="Collected" tone="finance" />
          <Fig label="DSO" v="41 days" period="Rolling 90 days" basis="Invoiced" />
        </div>
        <div className="mt-6"><StackBar h={14} parts={BUCKETS.map((b, i) => ({ value: CUSTOMERS.reduce((a, c) => a + c.b[i], 0), color: b.c, label: b.l }))} /></div>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {BUCKETS.map((b, i) => {
            const v = CUSTOMERS.reduce((a, c) => a + c.b[i], 0)
            const n = CUSTOMERS.filter(c => c.b[i] > 0).length
            return (
              <button key={b.k} onClick={() => setF(b.k)} aria-pressed={f === b.k} className={`rounded-[12px] border p-3 text-start transition-colors ${f === b.k ? 'border-finance bg-finance-tint' : 'border-line hover:bg-page'}`}>
                <p className="flex items-center gap-1.5 text-[12px] text-muted"><span className="h-2 w-2 rounded-full" style={{ background: b.c }} />{b.l} days · {n} customer{n === 1 ? '' : 's'}</p>
                <p className="tabular mt-1 text-[16px] font-semibold">{omr(v)}</p>
              </button>
            )
          })}
        </div>
      </Card>

      <Card pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-6 pb-4">
          <div><h3 className="text-[16px] font-semibold">By customer</h3><p className="text-[12px] text-muted">OMR · incl. VAT as billed · <Basis b="Invoiced" /></p></div>
          {f !== 'all' && <FilterNote label={`Has ${BUCKETS[idx].l} days`} onClear={() => setF('all')} />}
        </div>
        <DataTable<Cust> rows={shown} rowKey={r => r.name} onRow={setOpen} selected={open?.name} cols={[
          { h: 'Customer', r: r => <span className="flex items-center gap-2.5"><Avatar name={r.name} color="#16A34A" size={28} /><span><span className="block font-medium">{r.name}</span><span className="text-[12px] text-muted">{r.invoices} open invoices</span></span></span> },
          ...BUCKETS.map((b, i) => ({ h: b.l, end: true, r: (r: Cust) => r.b[i] ? <span className={i === 3 ? 'font-semibold text-alert' : ''}>{omr(r.b[i], { bare: true })}</span> : <span className="text-faint">—</span> })),
          { h: 'Total', end: true, r: r => <b>{omr(r.b.reduce((a, x) => a + x, 0), { bare: true })}</b> },
          { h: 'Credit', r: r => <Pill tone={r.credit === 'Hold' ? 'red' : r.credit === 'Watch' ? 'amber' : 'green'}>{r.credit}</Pill> },
        ]} />
      </Card>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} sub="Customer statement · at 20 Jan 2027" badge={open && <Basis b="Invoiced" />}
        footer={open && <>
          <Button icon={<Phone className="h-4 w-4" />} onClick={() => { askContact({ id: open.name, name: open.name, phone: phoneOf(open.name), about: `Balance ${omr(open.b.reduce((a, x) => a + x, 0))}` }); setOpen(null) }}>Log call</Button>
          <Button icon={<Download className="h-4 w-4" />} onClick={() => { downloadCsv(`Statement ${open.name} 20 Jan 2027`, [['Customer', open.name], ['Invoice', 'Due', 'Amount incl. VAT (OMR)'], ...open.items.map(([id, d, v]) => [id, d, v.toFixed(3)]), ['Total open', '', open.b.reduce((a, x) => a + x, 0).toFixed(3)]]); logContact({ id: open.name, name: open.name, how: 'Email', note: 'Statement downloaded to send', by: asker(ctx.role).by }); ctx.toast('Statement downloaded and noted on the account. Attach it to your email; no mail server is connected.', 'info') }}>Download statement</Button>
          {st.writeOff && <Button variant="ghost" icon={<Eraser className="h-4 w-4" />} onClick={() => { setWo(open); setOpen(null) }}>Write off</Button>}
          {open.credit !== 'Hold' && <Button variant="danger" icon={<ShieldAlert className="h-4 w-4" />} onClick={() => { raise({ ...asker(ctx.role), type: 'Credit hold', title: `Put ${open.name} on credit hold`, approver: 'gm', amount: open.b.reduce((a, x) => a + x, 0), amountLabel: `${omr(open.b.reduce((a, x) => a + x, 0))} open`, route: 'Credit holds are confirmed by the GM.', reason: `${open.credit} customer with overdue invoices. Last payment ${open.last}.`, evidence: 'Customer statement', to: 'F04', approved: `Approved. New orders for ${open.name} are blocked.`, rejected: `Rejected. ${open.name} can still rent.` }); ctx.toast(`Credit hold on ${open.name} sent to Nasser Al Said for approval. New orders blocked once approved.`, 'warn') }}>Request credit hold</Button>}
        </>}>
        {open && <>
          <KV rows={[['Credit limit', omr(open.limit)], ['Balance', omr(open.b.reduce((a, x) => a + x, 0))], ['Last payment', open.last], ['Status', open.credit]]} />
          <SectionTitle sub="Click to open in Invoices">Open invoices</SectionTitle>
          <ul className="divide-y divide-line rounded-[12px] border border-line text-[13px]">
            {open.items.map(([id, due, v]) => (
              <li key={id}><button onClick={() => ctx.navigate('F03', { focus: id })} className="flex w-full justify-between gap-3 px-3.5 py-2.5 text-start hover:bg-page"><span><b>{id}</b><span className="block text-[12px] text-muted">{due}</span></span><span className="tabular">{woDone[id] ? <Pill tone={woDone[id] === 'gm' ? 'amber' : 'grey'}>{woDone[id] === 'gm' ? 'Write-off with GM' : 'Written off'}</Pill> : null} {omr(v)}</span></button></li>
            ))}
          </ul>
          {notes.some(n => n.name === open.name) && <><SectionTitle>Contact notes</SectionTitle><ul className="space-y-1.5 text-[13px]">{notes.filter(n => n.name === open.name).map((n, i) => <li key={i}><b>{n.how}</b> · {n.when} · {n.by}: {n.note}</li>)}</ul></>}
        </>}
      </Drawer>
      {wo && <WriteOffModal customer={wo.name} items={wo.items} onClose={() => setWo(null)} onDone={(ids, total, toGm) => {
        let mark = 'posted'
        if (toGm) mark = raise({ ...asker(ctx.role), type: 'Write-off', title: `Write off ${omr(total)} for ${wo.name}`, approver: 'gm', amount: total, amountLabel: omr(total), route: `Write-offs above ${omr(st.writeOffLimit)} go to the GM (Policy settings).`, reason: `Can’t be collected: ${ids.join(', ')}. Evidence attached.`, evidence: 'Customer statement', to: 'F04', approved: `Approved. ${omr(total)} posted to bad debt and ${wo.name} is blocked for new rentals.`, rejected: `Rejected. ${omr(total)} stays in receivables and Finance keeps collecting.` }).id
        writeOffStore.set(x => ({ ...x, ...Object.fromEntries(ids.map(i => [i, mark])) }))
        logAudit({ who: 'fatma', name: 'Fatma Al Lawati', kind: 'change', action: toGm ? 'Asked for a write-off' : 'Posted write-off', rec: ids.join(', '), diff: `${wo.name} · ${omr(total)}` })
        setWo(null)
        ctx.toast(toGm ? `Write-off ${omr(total)} on ${wo.name} sent to Nasser Al Said (above the ${omr(st.writeOffLimit)} limit). Balance stays in receivables until approved.` : `Write-off ${omr(total)} posted for ${wo.name}. Customer blocked for new rentals.`, toGm ? 'info' : 'success')
      }} />}
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['all', '0-30', '31-60', '61-90', '90+'] },
}

const BUCKETS = [
  { k: '0-30', l: '0–30', c: '#16A34A' },
  { k: '31-60', l: '31–60', c: '#D97706' },
  { k: '61-90', l: '61–90', c: '#EA580C' },
  { k: '90+', l: '90+', c: '#DC2626' },
]

type Cust = { name: string; b: number[]; invoices: number; credit: 'OK' | 'Watch' | 'Hold'; limit: number; last: string; items: [string, string, number][] }

export const CUSTOMERS: Cust[] = [
  { name: 'Duqm Marine Works', b: [7900, 3200, 0, 0], invoices: 3, credit: 'OK', limit: 20000, last: '12 Jan · OMR 4,200.000', items: [['INV-2027-0256', 'Due 21 Jan', 5250], ['INV-2026-1201', 'Due 30 Dec · 21 days late', 3200], ['INV-2027-0233', 'Due 31 Jan', 2650]] },
  { name: 'Al Batinah Contracting LLC', b: [4300, 1900, 0, 0], invoices: 3, credit: 'OK', limit: 12000, last: '12 Jan · OMR 1,029.000', items: [['INV-2027-0262', 'Due 23 Jan', 1932], ['INV-2027-0219', 'Due 29 Jan', 2368], ['INV-2026-1194', 'Due 15 Dec · 36 days late', 1900]] },
  { name: 'Sohar Industrial Builders', b: [2300, 2210, 2800, 0], invoices: 4, credit: 'Watch', limit: 8000, last: '28 Nov · OMR 1,500.000', items: [['INV-2027-0249', 'Due 14 Jan · 6 days late', 2210], ['INV-2026-1140', 'Due 10 Nov · 71 days late', 2800], ['INV-2027-0257', 'Due 28 Jan', 2300]] },
  { name: 'Muscat Roads & Bridges', b: [1900, 1790, 2000, 2400], invoices: 5, credit: 'Hold', limit: 6000, last: '02 Oct · OMR 900.000', items: [['INV-2026-1187', 'Due 12 Dec · 39 days late', 2400], ['INV-2026-1102', 'Due 28 Oct · 84 days late', 2000], ['INV-2026-0988', 'Due 02 Sep · 140 days late', 2400]] },
  { name: 'Al Wusta Infra Co', b: [1300, 0, 0, 0], invoices: 1, credit: 'OK', limit: 5000, last: '15 Jan · OMR 1,323.000', items: [['INV-2027-0266', 'Due 30 Jan', 1300]] },
]
