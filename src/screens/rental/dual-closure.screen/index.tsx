import React, { useState } from 'react'
import { Truck, Search, Gauge, Camera, CircleCheck, Circle, Receipt, Banknote, Wallet, Handshake, Lock, Info, ShieldCheck, Clock3, PackageX, Plus, HandCoins } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Status, StateGate, Breadcrumbs, Modal, Field, inputCls, Segmented } from '../../../shared/affa/ui'
import { useAffa, asker } from '../../../shared/affa/context'
import { raise, useApprovals, linked, APPROVER_NAME } from '../../../shared/affa/approvals'
import { omr, IMG } from '../../../shared/affa/data'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>

export default function R24DualClosure(props: Props) {
  const { state, financialSettled } = { ...args, ...props }
  const ctx = useAffa()
  const [released, setReleased] = useState(true)
  const finDone = financialSettled
  // Damage found at return inspection: Finance adds it to the bill by hand (no automatic damage charging).
  const [chargeOpen, setChargeOpen] = useState(false)
  const [charge, setCharge] = useState<{ amount: number; from: 'deposit' | 'invoice' } | null>(null)
  const [refunded, setRefunded] = useState(false)
  const [photos, setPhotos] = useState(false)
  const reopen = linked(useApprovals(), 'reopen:CT-2027-0142')
  const [asking, setAsking] = useState(false)
  const deposit = 500
  const deducted = charge?.from === 'deposit' ? charge.amount : 0
  const refund = deposit - deducted
  const finalInvoice = 3600 + (charge?.from === 'invoice' ? charge.amount : 0)

  const ops = [
    { Icon: Truck, label: 'Returned to yard', detail: 'EX-024 · 31 Jan 2027 11:20 · Duqm yard', done: true },
    { Icon: Search, label: 'Return inspection done', detail: 'Rajesh Kumar · 12-point checklist · 1 bucket tooth missing (lost part)', done: true },
    { Icon: Gauge, label: 'Meter at return', detail: '4,812 h (dispatch 4,503 h · 309 h used)', done: true },
    { Icon: CircleCheck, label: 'Released to fleet', detail: released ? 'Available for new bookings from 31 Jan 14:00' : 'Awaiting release', done: released },
  ]
  const fin = [
    { Icon: Receipt, label: 'Final invoice', value: omr(finalInvoice), done: true, note: charge?.from === 'invoice' ? `INV-2027-0312 · incl. damage line ${omr(charge.amount)}` : 'INV-2027-0312 · posted' },
    { Icon: Banknote, label: 'Received', value: omr(finDone ? finalInvoice : 2400), done: finDone, note: finDone ? 'Fully collected' : 'Bank transfer 02 Feb' },
    { Icon: Clock3, label: 'Outstanding', value: omr(finDone ? 0 : finalInvoice - 2400), done: finDone, note: finDone ? '—' : 'Due 15 Feb · 0–30 days' },
    { Icon: PackageX, label: 'Damage & lost parts', value: charge ? omr(charge.amount) : '—', done: !!charge, note: charge ? (charge.from === 'deposit' ? 'Bucket tooth · taken from deposit' : 'Bucket tooth · on final invoice') : 'Bucket tooth missing at return — not charged yet' },
    { Icon: Wallet, label: 'Deposit reconciliation', value: omr(deposit), done: refunded, note: refunded ? `Refunded ${omr(refund)}${deducted ? ` · ${omr(deducted)} kept for damage` : ''}` : charge ? `Refund due ${omr(refund)} — Finance releases it` : 'Hold until damage is settled (policy)' },
    { Icon: Handshake, label: 'Supplier payment (EX-031 hire)', value: omr(285), done: true, note: 'Gulf Plant Rentals · paid 28 Jan' },
  ]

  return (
    <Shell role="rm" active="returns" context="AAFA Heavy Equipment LLC · Duqm">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Contracts', onClick: () => ctx.navigate('R08', { focus: 'formal' }) }, { label: 'CT-2027-0142', onClick: () => ctx.navigate('R19') }, { label: 'Return & closure' }]} />}
        title={<span className="flex flex-wrap items-center gap-3">CT-2027-0142 closure <Pill tone={reopen?.status === 'approved' ? 'indigo' : finDone ? 'green' : 'amber'}>{reopen?.status === 'approved' ? 'Reopened' : finDone ? 'Fully closed' : 'Partially closed'}</Pill></span>}
        sub="Duqm Marine Works · Duqm SEZ Phase 3 · lines EX-024 and RR-007"
        actions={<Button icon={<Lock className="h-4 w-4" />} disabled={reopen?.status === 'waiting' || reopen?.status === 'approved'} onClick={() => setAsking(true)}>{reopen?.status === 'waiting' ? `Reopen with ${APPROVER_NAME[reopen.approver]}` : reopen?.status === 'approved' ? 'Reopened' : 'Request reopen'}</Button>}
      />

      <div className={`mb-6 flex items-start gap-3 rounded-[14px] border px-4 py-3 text-[14px] ${finDone ? 'border-finance-line bg-finance-tint' : 'border-rental-line bg-rental-tint'}`}>
        <Info className={`mt-0.5 h-5 w-5 shrink-0 ${finDone ? 'text-finance' : 'text-rental'}`} />
        <p><b>Contract fully closes only when both are complete.</b> Operational closure lets EX-024 be booked again while payment is still pending.</p>
      </div>

      {reopen && reopen.status !== 'waiting' && <p className={`mb-6 rounded-[14px] border px-4 py-3 text-[14px] ${reopen.status === 'approved' ? 'border-primary-line bg-primary-tint' : 'border-alert-line bg-alert-tint'}`}><b>{reopen.status === 'approved' ? 'Reopened for correction.' : 'The reopen request was not approved.'}</b> Reason given: {reopen.reason}</p>}

      <StateGate state={state}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><p className="text-[12px] font-medium text-rental">Operational</p><h3 className="text-[18px] font-semibold">Return, inspection, release</h3></div>
              <Status s={released ? 'approved' : 'pending'} label={released ? 'Complete' : 'In progress'} />
            </div>
            <ol className="space-y-4">
              {ops.map(s => (
                <li key={s.label} className="flex gap-3">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${s.done ? 'bg-finance-tint text-finance' : 'bg-page text-faint'}`}><s.Icon className="h-4 w-4" /></span>
                  <div className="min-w-0"><p className="flex items-center gap-1.5 text-[14px] font-medium">{s.label}{s.done ? <CircleCheck className="h-4 w-4 text-finance" /> : <Circle className="h-4 w-4 text-faint" />}</p><p className="text-[12px] text-muted">{s.detail}</p></div>
                </li>
              ))}
            </ol>
            <p className="mb-2 mt-6 text-[12px] font-medium text-muted">Handover vs return — compared side by side</p>
            <div className="grid grid-cols-2 gap-3">
              {[['Handover · 01 Jan', 'Bucket teeth 5/5'], ['Return · 31 Jan', 'Bucket teeth 4/5 · 1 missing']].map(([t, n], i) => (
                <figure key={t} className="overflow-hidden rounded-[12px] border border-line">
                  <img src={IMG.bucket} alt={t} className="aspect-[4/3] w-full object-cover" style={i ? { filter: 'brightness(0.92) saturate(0.9)' } : undefined} />
                  <figcaption className="px-3 py-2 text-[12px]"><span className="font-medium">{t}</span><br /><span className="text-muted">{n}</span></figcaption>
                </figure>
              ))}
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              {!released && <Button variant="primary" icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { setReleased(true); ctx.toast('EX-024 released to fleet — Available.') }}>Release to fleet</Button>}
              <Button icon={<Camera className="h-4 w-4" />} onClick={() => setPhotos(true)}>All 24 photos</Button>
            </div>
          </Card>

          <Card className="flex flex-col">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><p className="text-[12px] font-medium text-finance">Financial</p><h3 className="text-[18px] font-semibold">Billing, collection, settlement</h3></div>
              <Status s={finDone ? 'approved' : 'pending'} label={finDone ? 'Complete' : 'Pending'} />
            </div>
            <div className="divide-y divide-line">
              {fin.map(f => (
                <div key={f.label} className="flex items-center gap-3 py-3">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${f.done ? 'bg-finance-tint text-finance' : 'bg-workshop-tint text-workshop'}`}><f.Icon className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{f.label}</p><p className="text-[12px] text-muted">{f.note}</p></div>
                  <p className={`tabular text-[15px] font-semibold ${f.label === 'Outstanding' && !finDone ? 'text-alert' : ''}`}>{f.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-[12px] bg-page p-4">
              <div className="mb-2 flex justify-between text-[12px] text-muted"><span>Collected of final invoice</span><span className="tabular font-semibold text-ink">{finDone ? '100%' : '66.7%'}</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-card"><div className="h-full rounded-full bg-finance" style={{ width: finDone ? '100%' : '66.7%' }} /></div>
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              {!charge && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setChargeOpen(true)}>Add damage charge</Button>}
              {charge && !refunded && <Button icon={<HandCoins className="h-4 w-4" />} onClick={() => { setRefunded(true); ctx.toast(`Deposit refund ${omr(refund)} sent to Fatma Al Lawati for payment to Duqm Marine Works.${deducted ? ` ${omr(deducted)} kept against the damage.` : ''}`) }}>Release deposit {omr(refund)}</Button>}
              <Button variant="primary" onClick={() => ctx.navigate('F03')}>Chase {omr(finalInvoice - 2400)}</Button>
              <Button onClick={() => ctx.navigate('F10')}>Invoice history</Button>
            </div>
          </Card>
        </div>
      </StateGate>

      {asking && <ReopenModal onClose={() => setAsking(false)} onSend={why => {
        const rm = ctx.role === 'rm'
        const r = raise({ ...asker(ctx.role), type: 'Reopen contract', title: 'Reopen the closure of CT-2027-0142', approver: rm ? 'fm' : 'rm', next: rm ? undefined : 'fm', amount: 0, amountLabel: 'Closure', route: 'Reopening a closed contract needs the Rental Manager and the Finance Manager.', reason: why, evidence: 'Return and closure record', to: 'R24', link: 'reopen:CT-2027-0142', approved: 'Approved. CT-2027-0142 is open for correction.', rejected: 'Rejected. The closure stands.' })
        setAsking(false); ctx.toast(`${r.id} sent to ${APPROVER_NAME[r.approver]}${r.next ? `, then ${APPROVER_NAME[r.next]}` : ''}. The closure stands until it is approved.`, 'info')
      }} />}
      {chargeOpen && <DamageCharge deposit={deposit} onClose={() => setChargeOpen(false)} onSave={c => { setChargeOpen(false); if (c.amount > 100) { ctx.toast(`${omr(c.amount)} is above the standard price — sent to Fatma Al Lawati to approve. The deposit stays on hold.`, 'warn'); return } setCharge(c); ctx.toast(c.from === 'deposit' ? `${omr(c.amount)} for the bucket tooth taken from the deposit. Refund due ${omr(deposit - c.amount)}.` : `Damage line ${omr(c.amount)} added to INV-2027-0312.`) }} />}

      <Modal open={photos} onClose={() => setPhotos(false)} title="Handover and return photos" sub="EX-024 · 12 at handover (01 Jan), 12 at return (31 Jan)" width={720}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {['Front', 'Rear', 'Left', 'Right', 'Bucket', 'Cab', 'Tracks', 'Meter'].map((v, i) => (
            <figure key={v} className="overflow-hidden rounded-[10px] border border-line">
              <img src={v === 'Bucket' ? IMG.bucket : v === 'Meter' ? IMG.meter : IMG.excavator} alt={`${v} at return`} className="aspect-[4/3] w-full object-cover" />
              <figcaption className="px-2 py-1 text-[11px]"><span className="font-medium">{v}</span> · {i % 2 ? 'Return' : 'Handover'}</figcaption>
            </figure>
          ))}
        </div>
      </Modal>
    </Shell>
  )
}

function ReopenModal({ onClose, onSend }: { onClose: () => void; onSend: (why: string) => void }) {
  const [why, setWhy] = useState(''), [tried, setTried] = useState(false)
  return (
    <Modal open onClose={onClose} title="Request reopen" sub="CT-2027-0142 · Rental Manager and Finance Manager both approve" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { setTried(true); if (why.trim()) onSend(why.trim()) }}>Send request</Button></>}>
      <Field label="What needs correcting" required error={tried && !why.trim() ? 'Say what has to be corrected.' : undefined}><textarea value={why} onChange={e => setWhy(e.target.value)} className={`${inputCls} h-24 py-2`} /></Field>
    </Modal>
  )
}

/** Add a damage or lost-part charge by hand. Standard part price needs no approval; above it, the Finance Manager approves (Policy settings). */
function DamageCharge({ deposit, onClose, onSave }: { deposit: number; onClose: () => void; onSave: (c: { amount: number; from: 'deposit' | 'invoice' }) => void }) {
  const [amount, setAmount] = useState('100.000')
  const [from, setFrom] = useState<'deposit' | 'invoice'>('deposit')
  const n = Number(amount) || 0
  const standard = 100
  const over = n > standard
  return (
    <Modal open onClose={onClose} title="Add damage charge" sub="CT-2027-0142 · EX-024 · found at return inspection" width={600}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={n <= 0} onClick={() => onSave({ amount: n, from })}>{over ? 'Send to Finance Manager' : 'Add charge'}</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What"><Select className={inputCls}>{['Lost part — bucket tooth', 'Damage — misuse', 'Missing attachment', 'Cleaning'].map(r => <option key={r}>{r}</option>)}</Select></Field>
          <Field label="Amount (OMR)" hint={`Standard price list: ${omr(standard)} fitted`}><input value={amount} onChange={e => setAmount(e.target.value)} className={inputCls} /></Field>
        </div>
        <div>
          <p className="mb-1.5 text-[12px] font-medium text-muted">Take it from</p>
          <Segmented size="sm" value={from} onChange={setFrom} options={[{ value: 'deposit', label: `Deposit ${omr(deposit)}` }, { value: 'invoice', label: 'Final invoice' }]} />
        </div>
        <div className="rounded-[12px] bg-page p-3 text-[12px] text-muted">
          <p className="font-medium text-ink">Evidence attached</p>
          <p>Handover photo 01 Jan (5/5 teeth) · return photo 31 Jan (4/5) · inspection by Rajesh Kumar</p>
          <p className="mt-1">Who pays: lost parts and misuse → customer; normal wear → AAFA (Policy settings, Deposit & damage).</p>
        </div>
        {over && <p className="rounded-[12px] border border-workshop-line bg-workshop-tint px-3 py-2 text-[12px] text-workshop-ink">Above the standard price — needs Fatma Al Lawati (Finance Manager) to approve before it reaches the customer.</p>}
      </div>
    </Modal>
  )
}

export const args = {
  state: 'ready',
  financialSettled: false,
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] },
  financialSettled: { control: 'boolean' },
}
