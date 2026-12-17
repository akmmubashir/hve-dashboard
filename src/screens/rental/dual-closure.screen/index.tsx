import React, { useState } from 'react'
import { Truck, Search, Gauge, Camera, CircleCheck, Circle, Receipt, Banknote, Wallet, Handshake, Lock, Info, ShieldCheck, Clock3 } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Status, StateGate, Breadcrumbs } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function R24DualClosure(props: Props) {
  const { state, financialSettled } = { ...args, ...props }
  const ctx = useAffa()
  const [released, setReleased] = useState(true)
  const finDone = financialSettled

  const ops = [
    { Icon: Truck, label: 'Returned to yard', detail: 'EX-024 · 31 Jan 2027 11:20 · Duqm yard', done: true },
    { Icon: Search, label: 'Return inspection passed', detail: 'Rajesh Kumar · 12-point checklist · no missing attachments', done: true },
    { Icon: Gauge, label: 'Meter at return', detail: '4,812 h (dispatch 4,503 h · 309 h used)', done: true },
    { Icon: CircleCheck, label: 'Released to fleet', detail: released ? 'Available for new bookings from 31 Jan 14:00' : 'Awaiting release', done: released },
  ]
  const fin = [
    { Icon: Receipt, label: 'Final invoice', value: omr(3600), done: true, note: 'INV-2027-0312 · posted' },
    { Icon: Banknote, label: 'Received', value: omr(finDone ? 3600 : 2400), done: finDone, note: finDone ? 'Fully collected' : 'Bank transfer 02 Feb' },
    { Icon: Clock3, label: 'Outstanding', value: omr(finDone ? 0 : 1200), done: finDone, note: finDone ? '—' : 'Due 15 Feb · 0–30 days' },
    { Icon: Wallet, label: 'Deposit reconciliation', value: omr(500), done: finDone, note: finDone ? 'Refunded in full' : 'Hold until final invoice settles (policy)' },
    { Icon: Handshake, label: 'Supplier payment (EX-031 hire)', value: omr(285), done: true, note: 'Gulf Plant Rentals · paid 28 Jan' },
  ]

  return (
    <Shell role="rm" active="returns" context="AFFA Heavy Equipment LLC · Duqm">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Contracts', onClick: () => ctx.navigate('R01') }, { label: 'CT-2027-0142', onClick: () => ctx.navigate('R19') }, { label: 'Return & closure' }]} />}
        title={<span className="flex flex-wrap items-center gap-3">CT-2027-0142 closure <Pill tone={finDone ? 'green' : 'amber'}>{finDone ? 'Fully closed' : 'Partially closed'}</Pill></span>}
        sub="Duqm Marine Works · Duqm SEZ Phase 3 · lines EX-024 and RR-007"
        actions={<Button icon={<Lock className="h-4 w-4" />} onClick={() => ctx.toast('Reopening a closed contract needs RM + FM authorization.', 'warn')}>Request reopen</Button>}
      />

      <div className={`mb-6 flex items-start gap-3 rounded-[14px] border px-4 py-3 text-[14px] ${finDone ? 'border-[#BBF7D0] bg-finance-tint' : 'border-[#BFDBFE] bg-rental-tint'}`}>
        <Info className={`mt-0.5 h-5 w-5 shrink-0 ${finDone ? 'text-finance' : 'text-rental'}`} />
        <p><b>Contract fully closes only when both are complete.</b> Operational closure lets EX-024 be booked again while payment is still pending.</p>
      </div>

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
              {[['Handover · 01 Jan', 'Bucket teeth 5/5'], ['Return · 31 Jan', 'Bucket teeth 5/5 · normal wear']].map(([t, n], i) => (
                <figure key={t} className="overflow-hidden rounded-[12px] border border-line">
                  <img src={IMG.bucket} alt={t} className="aspect-[4/3] w-full object-cover" style={i ? { filter: 'brightness(0.92) saturate(0.9)' } : undefined} />
                  <figcaption className="px-3 py-2 text-[12px]"><span className="font-medium">{t}</span><br /><span className="text-muted">{n}</span></figcaption>
                </figure>
              ))}
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              {!released && <Button variant="primary" icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { setReleased(true); ctx.toast('EX-024 released to fleet — Available.') }}>Release to fleet</Button>}
              <Button icon={<Camera className="h-4 w-4" />}>All 24 photos</Button>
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
              <div className="h-2.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-finance" style={{ width: finDone ? '100%' : '66.7%' }} /></div>
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <Button variant="primary" onClick={() => ctx.navigate('F01', { focus: 'collections' })}>Chase OMR 1,200.000</Button>
              <Button onClick={() => ctx.navigate('F10')}>Invoice history</Button>
            </div>
          </Card>
        </div>
      </StateGate>
    </Shell>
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
