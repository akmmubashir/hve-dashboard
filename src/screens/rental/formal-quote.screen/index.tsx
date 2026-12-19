import React, { useState } from 'react'
import {
  Search, ShieldCheck, CalendarDays, CircleCheck, TriangleAlert, Info, Save, Send, Clock3, UserCheck, ArrowRight,
  Upload, X, Undo2, Mail, FileSignature, Percent, Forward,
} from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, Segmented, Field, inputCls, Avatar, StateGate, Breadcrumbs, Modal } from '../../../shared/affa/ui'
import { useAffa, formalAtLeast } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useStore } from '../../../shared/affa/store'
import { lostStore } from '../../../shared/affa/rentalStores'
import { logAudit } from '../../../shared/affa/auditLog'
import { useAvailability } from '../../../shared/affa/equipmentNeed'
import { FORMAL, LINES, TRANSPORT, rmLimit, quoteTotals, approvalRoute, STAGE_LABEL, FormalStepper, LineRow } from '../../../shared/affa/formalKit'
import { Select } from '../../../components/ui/select'
import { SitePicker } from '../../../shared/affa/sites'
import { useCustomers } from '../../../shared/affa/registry'

type Props = Partial<typeof args>

/** R13 — Formal rental: enquiry, availability check, quote, approval and customer acceptance (flow 8). */
export default function R13FormalQuote(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const custList = useCustomers()
  const [fqCust, setFqCust] = useState(() => custList.find(c => c.name === FORMAL.customer)?.id ?? custList[0]?.id ?? '')
  const [fqSite, setFqSite] = useState('')
  const stage = ctx.flags.formalStage
  const discount = ctx.flags.formalDiscount
  const setStage = (s: typeof stage) => ctx.setFlag('formalStage', s)
  const [type, setType] = useState<'affa' | 'customer' | 'equipment'>('affa')
  const [acceptOpen, setAcceptOpen] = useState(false)
  const [lpo, setLpo] = useState(false)
  const [acceptErr, setAcceptErr] = useState(false)
  const [declined, setDeclined] = useState(false)
  const lost = useStore(lostStore)
  const avail = useAvailability()
  const free = (cls: string) => avail(/road roller/i.test(cls) ? 'Road roller' : 'Backhoe loader', Date.UTC(2027, 1, 1), Date.UTC(2027, 3, 30))

  const t = quoteTotals(discount)
  const route = approvalRoute(discount)
  const editable = stage === 'none' || stage === 'draft' || stage === 'rejected'
  const needsGm = route.length > 1
  const rm = ctx.role === 'rm'

  const submit = () => {
    setStage('withRm')
    ctx.toast(`${FORMAL.quote} sent to Salim Al Harthy (RM)${needsGm ? ', then Nasser Al Said (GM) — discount above the RM’s ' + rmLimit() + '% limit' : ''}. Nothing is reserved yet.`, 'info')
  }
  const rmApprove = () => {
    if (needsGm) { setStage('withGm'); ctx.toast(`RM approved ${FORMAL.quote}. ${discount}% is above the RM’s ${rmLimit()}% limit, so it moves to the GM.`, 'info') }
    else { setStage('approved'); ctx.toast(`${FORMAL.quote} approved by Salim Al Harthy. Ready to send to ${FORMAL.customer}.`) }
  }
  const accept = () => {
    if (!lpo) { setAcceptErr(true); return }
    setAcceptOpen(false)
    setStage('accepted')
    ctx.toast(`${FORMAL.customer} accepted ${FORMAL.quote}. Create the contract next — vehicles are assigned after it exists.`)
  }

  return (
    <Shell role="re" active="enquiries" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Enquiries', onClick: () => ctx.navigate('R05') }, { label: stage === 'none' ? 'New enquiry' : `${FORMAL.enquiry} · ${FORMAL.quote}` }]} />}
        title={stage === 'none' ? 'New formal rental' : `${FORMAL.quote} · ${FORMAL.customer}`}
        sub="Enquiry → quote → approvals → customer acceptance → contract. The enquiry checks availability only; vehicles are assigned after the contract is created."
        actions={stage !== 'none' && <Pill tone={stage === 'rejected' || stage === 'lost' ? 'red' : formalAtLeast(stage, 'accepted') ? 'green' : stage === 'draft' ? 'grey' : 'amber'}>{STAGE_LABEL[stage]}</Pill>}
      />

      <StateGate state={state}>
        <FormalStepper stage={stage} />

        {stage === 'lost' && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-alert-line bg-alert-tint px-4 py-3 text-[13px] text-alert-ink">
            <X className="h-5 w-5 shrink-0" /><p className="min-w-0 flex-1"><b>Lost: {lost.reason}.</b> {lost.note}</p>
            <Button size="sm" onClick={() => { setStage('draft'); ctx.toast(`${FORMAL.quote} is a draft again. It needs a new approval before it goes out.`, 'info') }}>Quote again</Button>
          </div>
        )}
        {stage === 'rejected' && (
          <div className="mb-6 flex items-start gap-3 rounded-[14px] border border-alert-line bg-alert-tint px-4 py-3 text-[13px] text-alert-ink">
            <Undo2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div><p className="font-semibold">Returned by Nasser Al Said (GM)</p><p>“{discount}% is too deep for a 3-month job with a new customer. Keep it within 10% or add a longer term.” Change the discount and send it again.</p></div>
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <Card>
              <CardHeader title={`Enquiry ${FORMAL.enquiry}`} sub="Logged from a call by Ahmed Al Balushi · 19 Jan 2027 10:40" />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Customer" required>
                  <div className="relative">
                    <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                    <Select value={fqCust} disabled={!editable} aria-label="Customer" searchable onChange={e => { setFqCust(e.target.value); setFqSite('') }} className={`${inputCls} ps-9 pe-28`}>{custList.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                    <span className="absolute end-2 top-1/2 -translate-y-1/2"><Pill tone="green" icon={<ShieldCheck className="h-3 w-3" />}>Credit OK</Pill></span>
                  </div>
                </Field>
                <SitePicker customerId={fqCust} value={fqSite || FORMAL.site} disabled={!editable} onChange={v => setFqSite(v)} />
                <Field label="Contact name" required><input defaultValue={FORMAL.contact} disabled={!editable} className={inputCls} /></Field>
                <Field label="Contact email" required><input defaultValue={FORMAL.email} disabled={!editable} className={inputCls} /></Field>
                <Field label="From" required><div className="relative"><CalendarDays className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input defaultValue={`${FORMAL.from} · 07:00`} disabled={!editable} className={`${inputCls} ps-9`} /></div></Field>
                <Field label="To" required><div className="relative"><CalendarDays className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input defaultValue={`${FORMAL.to} · 17:00`} disabled={!editable} className={`${inputCls} ps-9`} /></div></Field>
              </div>
              <div className="mt-5">
                <p className="mb-1.5 text-[12px] font-medium text-muted">Rental type <span className="text-faint">· set per line; types enabled in Settings</span></p>
                <Segmented value={type} onChange={v => editable && setType(v)} options={[{ value: 'affa', label: 'With AFFA operator' }, { value: 'customer', label: 'Customer operator' }, { value: 'equipment', label: 'Equipment only' }]} />
              </div>
            </Card>

            <Card>
              <CardHeader title="Availability check" sub={`Equipment class, ${FORMAL.from} – ${FORMAL.to}. Checked, not reserved.`} />
              <div className="space-y-2.5">
                {LINES.map(l => (
                  <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-[14px] border border-line p-3">
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">{l.cls}</p><p className="text-[12px] text-muted">{free(l.cls).free.length ? `Free for the whole period: ${free(l.cls).free.slice(0, 4).join(', ')}` : l.note}</p></div>
                    {free(l.cls).free.length >= 1 ? <Pill tone="green" icon={<CircleCheck className="h-3 w-3" />}>{free(l.cls).free.length} of {free(l.cls).total} free</Pill> : <Pill tone="amber" icon={<TriangleAlert className="h-3 w-3" />}>None free · hire in</Pill>}
                  </div>
                ))}
              </div>
              <p className="mt-3 flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-rental-ink"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />A quote holds nothing. If a free unit is hired by someone else while this waits for approval, another unit of the same class is assigned when the contract is created.</p>
              {formalAtLeast(stage, 'withRm') && !formalAtLeast(stage, 'contract') && (
                <p className="mt-3 flex gap-2 rounded-[12px] border border-workshop-line bg-workshop-tint px-3 py-2.5 text-[12px] text-workshop-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />Since the quote went out, JCB-031 was booked by direct hire DH-0393 (paid up front, 01–03 Feb). 1 backhoe is still free: JCB-036 in Muscat.</p>
              )}
            </Card>

            <Card>
              <CardHeader title="Quote lines" sub="Standard monthly rate card · Sohar · valid 7 days" />
              <div className="space-y-3">{LINES.map(l => <LineRow key={l.id} l={l} />)}</div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <Field label="Discount on rental" hint={`RM can approve up to ${rmLimit()}%. Above that, the GM approves too.`}>
                  <div className="relative">
                    <Percent className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                    <input type="number" min={0} max={30} value={discount} disabled={!editable} onChange={e => ctx.setFlag('formalDiscount', Math.max(0, Math.min(30, Number(e.target.value) || 0)))} className={`${inputCls} pe-9`} aria-label="Discount percent" />
                  </div>
                </Field>
                <Field label="Terms shown on quote">
                  <Select disabled={!editable} defaultValue="Monthly in advance · 30 days" className={inputCls}>
                    {['Monthly in advance · 30 days', 'Monthly in arrears · 30 days', 'Fortnightly · 15 days'].map(o => <option key={o}>{o}</option>)}
                  </Select>
                </Field>
              </div>
              <ul className="mt-4 space-y-1 text-[12px] text-muted">
                <li>• Transport: low-bed both ways for each machine · {omr(TRANSPORT)}</li>
                <li>• Fuel is AFFA’s cost. Customer invoice shows one amount per line; operator charge is internal.</li>
                <li>• Early return: the day of return is billed; the reduction starts the next day.</li>
              </ul>
            </Card>
          </div>

          <aside className="space-y-6 xl:sticky xl:top-0 xl:self-start">
            <Card>
              <CardHeader title="Quote total" sub="Estimated · pipeline, not revenue" />
              <div className="space-y-2 text-[13px]">
                <div className="flex justify-between"><span className="text-muted">Rental, {FORMAL.months} months</span><span className="tabular">{omr(t.rental)}</span></div>
                <div className="flex justify-between"><span className="text-muted">Discount {discount}%</span><span className="tabular">{omr(-t.disc)}</span></div>
                <div className="flex justify-between"><span className="text-muted">Transport</span><span className="tabular">{omr(TRANSPORT)}</span></div>
                <div className="flex justify-between"><span className="text-muted">VAT 5% (Oman)</span><span className="tabular">{omr(t.vat)}</span></div>
                <div className="flex justify-between border-t border-line pt-2 text-[16px] font-semibold"><span>Total</span><span className="tabular">{omr(t.total)}</span></div>
              </div>
              <div className="mt-4 rounded-[12px] bg-page p-3 text-[12px]">
                <p className="font-medium text-ink">Approval route</p>
                <p className="mt-1 text-muted">{route.join(' → ')} {needsGm ? `· ${discount}% is above the RM’s ${rmLimit()}% limit` : '· within the RM’s limit'}</p>
                <p className="mt-1 text-muted">Credit: {omr(FORMAL.creditUsed)} used of {omr(FORMAL.creditLimit)} — no Finance check needed.</p>
              </div>
              {editable && (
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button onClick={() => { setStage('draft'); ctx.toast(`${FORMAL.quote} saved as draft. Nothing is reserved.`, 'info') }} icon={<Save className="h-4 w-4" />}>Save draft</Button>
                  <Button variant="primary" onClick={submit} icon={<Send className="h-4 w-4" />}>Send for approval</Button>
                </div>
              )}
            </Card>

            {formalAtLeast(stage, 'withRm') && (
              <Card>
                <CardHeader title="Approvals" sub="Nobody approves their own request" />
                <ol className="space-y-3 text-[13px]">
                  <Step who="salim" name="Salim Al Harthy · Rental Manager" done={formalAtLeast(stage, 'withGm')} current={stage === 'withRm'} />
                  {needsGm && <Step who="nasser" name="Nasser Al Said · GM" done={formalAtLeast(stage, 'approved')} current={stage === 'withGm'} />}
                </ol>
                {stage === 'withRm' && (
                  rm
                    ? <Button variant="primary" className="mt-4 w-full" icon={<UserCheck className="h-4 w-4" />} onClick={rmApprove}>Approve as Rental Manager</Button>
                    : <Button className="mt-4 w-full" icon={<UserCheck className="h-4 w-4" />} onClick={() => { ctx.setRole('rm'); ctx.toast('Viewing as Salim Al Harthy (Rental Manager).', 'info') }}>Switch to Salim (RM) to approve</Button>
                )}
                {stage === 'withGm' && <Button className="mt-4 w-full" icon={<Forward className="h-4 w-4" />} onClick={() => { ctx.setRole('gm'); ctx.navigate('G04', { focus: FORMAL.quote }) }}>Open in GM approvals</Button>}
              </Card>
            )}

            {formalAtLeast(stage, 'approved') && (
              <Card>
                <CardHeader title="Customer" sub={`${FORMAL.contact} · ${FORMAL.email}`} />
                {stage === 'approved' && <Button variant="primary" className="w-full" icon={<Mail className="h-4 w-4" />} onClick={() => { if (ctx.role !== 're') ctx.setRole('re'); setStage('sent'); ctx.toast(`${FORMAL.quote} emailed to ${FORMAL.contact} as PDF. Valid until 27 Jan 2027.`) }}>Send quote to customer</Button>}
                {stage === 'sent' && (
                  <div className="space-y-2">
                    <p className="text-[13px] text-muted">Sent 20 Jan 2027 · valid until 27 Jan. Record the customer’s answer.</p>
                    <Button variant="primary" className="w-full" icon={<FileSignature className="h-4 w-4" />} onClick={() => setAcceptOpen(true)}>Record acceptance</Button>
                    <Button variant="ghost" className="w-full" icon={<X className="h-4 w-4" />} onClick={() => setDeclined(true)}>Customer declined</Button>
                  </div>
                )}
                {formalAtLeast(stage, 'accepted') && (
                  <div className="space-y-3">
                    <p className="flex items-center gap-2 text-[13px] font-medium text-finance"><CircleCheck className="h-4 w-4" />Accepted · LPO 4471 attached</p>
                    <Button variant="primary" className="w-full" icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => ctx.navigate('R18')}>{formalAtLeast(stage, 'contract') ? `Open ${FORMAL.contract}` : 'Create contract'}</Button>
                  </div>
                )}
              </Card>
            )}
          </aside>
        </div>
      </StateGate>

      <Modal open={acceptOpen} onClose={() => setAcceptOpen(false)} title={`Record acceptance of ${FORMAL.quote}`} sub={FORMAL.customer}
        footer={<><Button onClick={() => setAcceptOpen(false)}>Cancel</Button><Button variant="primary" onClick={accept}>Mark accepted</Button></>}>
        <div className="space-y-4">
          <Field label="Accepted by" required><input defaultValue={FORMAL.contact} className={inputCls} /></Field>
          <Field label="Date" required><input defaultValue="21 Jan 2027" className={inputCls} /></Field>
          <Field label="Customer LPO or signed quote" required error={acceptErr && !lpo ? 'Attach the LPO or the signed quote — it is the proof of acceptance.' : undefined}>
            <button onClick={() => { setLpo(true); setAcceptErr(false) }} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-3 text-[13px] ${lpo ? 'border-finance bg-finance-tint text-finance-ink' : acceptErr ? 'border-alert text-alert' : 'border-border text-muted hover:bg-page'}`}>
              {lpo ? <><CircleCheck className="h-4 w-4" />LPO-4471-BCRJV.pdf · 182 KB</> : <><Upload className="h-4 w-4" />Attach file</>}
            </button>
          </Field>
        </div>
      </Modal>
      {declined && <DeclinedModal onClose={() => setDeclined(false)} onSave={(reason, note) => {
        lostStore.set({ reason, note }); setDeclined(false); setStage('lost')
        logAudit({ who: ctx.role === 'rm' ? 'salim' : 'ahmed', name: ctx.role === 'rm' ? 'Salim Al Harthy' : 'Ahmed Al Balushi', kind: 'change', action: 'Marked quote lost', rec: FORMAL.quote, diff: reason })
        ctx.toast(`${FORMAL.quote} is marked lost: ${reason.toLowerCase()}.`, 'info')
      }} />}
    </Shell>
  )
}

const REASONS = ['Price too high', 'Went to another supplier', 'Machine not free in time', 'Project delayed or cancelled', 'Other']
function DeclinedModal({ onClose, onSave }: { onClose: () => void; onSave: (reason: string, note: string) => void }) {
  const [reason, setReason] = useState(''), [note, setNote] = useState(''), [tried, setTried] = useState(false)
  return (
    <Modal open onClose={onClose} title="Customer declined" sub={`${FORMAL.quote} · ${FORMAL.customer}`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { setTried(true); if (reason && (reason !== 'Other' || note.trim())) onSave(reason, note.trim()) }}>Mark as lost</Button></>}>
      <div className="space-y-4">
        <Field label="Reason" required error={tried && !reason ? 'Pick the reason the customer gave.' : undefined}><Select value={reason} onChange={e => setReason(e.target.value)} className={inputCls}><option value="">Choose a reason</option>{REASONS.map(r => <option key={r}>{r}</option>)}</Select></Field>
        <Field label="Note" required={reason === 'Other'} error={tried && reason === 'Other' && !note.trim() ? 'Say what the reason was.' : undefined}><textarea value={note} onChange={e => setNote(e.target.value)} className={`${inputCls} h-20 py-2`} /></Field>
      </div>
    </Modal>
  )
}

function Step({ who, name, done, current }: { who: string; name: string; done: boolean; current: boolean }) {
  return (
    <li className="flex items-center gap-3">
      <Avatar who={who} size={28} />
      <span className="min-w-0 flex-1 font-medium">{name}</span>
      {done ? <Pill tone="green" icon={<CircleCheck className="h-3 w-3" />}>Approved</Pill> : current ? <Pill tone="amber" icon={<Clock3 className="h-3 w-3" />}>Waiting</Pill> : <Pill tone="grey">Next</Pill>}
    </li>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] } }
