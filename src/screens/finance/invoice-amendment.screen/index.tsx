import React, { useState } from 'react'
import { Paperclip, ArrowRight, Send, FileMinus2, Lock, Info, CircleCheck, Clock3, Ban, ShieldCheck } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Status, Pill, Avatar, StateGate, Breadcrumbs, Field, inputCls } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useInvoices, isPosted, credited, postInvoice, patchInv, CreditNoteModal } from '../../../shared/affa/invoices'
import { postingBlocked } from '../../../shared/affa/books'
import { useSettings } from '../../../shared/affa/settings'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>

export default function F10Amendment(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const [reason, setReason] = useState('Breakdown compensation')
  const [attached, setAttached] = useState(true)
  const [credit, setCredit] = useState(false)
  const all = useInvoices(ctx.flags)
  const inv = all.find(i => i.id === 'INV-2027-0298')!
  const posted = isPosted(inv)
  const lim = useSettings().discountLimit
  const submitted = ctx.flags.amendmentSubmitted
  const approved = ctx.flags.amendmentApproved

  const orig = 2500, disc = -300, rev = orig + disc
  const within = -disc <= lim
  const vatO = orig * 0.05, vatR = rev * 0.05

  return (
    <Shell role="fm" active="invoices" context="AAFA Heavy Equipment LLC">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Finance', onClick: () => ctx.navigate('F01') }, { label: 'Invoices' }, { label: 'INV-2027-0298' }]} />}
        title={<span className="flex flex-wrap items-center gap-3">INV-2027-0298 · {posted ? 'Invoice' : 'Draft amendment'} {posted ? <Status s="locked" label={`Posted ${inv.date}`} /> : approved ? <Status s="approved" /> : submitted ? <Status s="pending" label="With GM" /> : <Status s="draft" />}</span>}
        sub="Duqm Marine Works · CT-2027-0142 · 16–31 Jan 2027 · original version kept in history"
      />

      {posted && (
        <div className="mb-6 flex items-start gap-3 rounded-[14px] border border-slate-line bg-slate-tint px-4 py-3 text-[14px] text-slate">
          <Lock className="mt-0.5 h-5 w-5 shrink-0" />
          <p><b>This invoice is posted and cannot be changed or deleted.</b> To reduce it further, make a credit note: revenue, VAT and the receivable drop in a separate posting.</p>
        </div>
      )}

      <StateGate state={state}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            <Card pad={false}>
              <div className="p-6 pb-3"><CardHeader title="Original vs revised" sub="One amount per equipment line, as the customer sees it · OMR" /></div>
              <div className="grid md:grid-cols-2">
                <Side title="Original · v1" tone="muted" lines={[['EX-024 Excavator CAT 320 · 16–31 Jan', 2000], ['RR-007 Road Roller · 16–31 Jan', 500]]} sub={orig} vat={vatO} />
                <Side title={posted ? 'Posted · v2' : 'Revised · v2'} tone="new" lines={[['EX-024 Excavator CAT 320 · 16–31 Jan', 2000], ['RR-007 Road Roller · 16–31 Jan', 500], ['Management discount — breakdown compensation', disc]]} sub={rev} vat={vatR} />
              </div>
              <div className="grid grid-cols-3 gap-3 border-t border-line p-6 text-center">
                <div><p className="text-[12px] text-muted">Effect on total (ex VAT)</p><p className="tabular text-[18px] font-semibold text-alert">{omr(disc)}</p></div>
                <div><p className="text-[12px] text-muted">VAT effect (5%)</p><p className="tabular text-[18px] font-semibold text-alert">{omr(vatR - vatO)}</p></div>
                <div><p className="text-[12px] text-muted">New total (ex VAT)</p><p className="tabular text-[18px] font-semibold">{omr(rev)}</p></div>
              </div>
            </Card>

            <Card>
              <CardHeader title="Reason & evidence" sub="Required before it can be submitted" />
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Reason" required error={!reason ? 'Choose a reason.' : undefined}>
                  <Select value={reason} onChange={e => setReason(e.target.value)} disabled={submitted || posted} className={inputCls}>
                    <option value="">Select…</option>
                    {['Breakdown compensation', 'Commercial goodwill', 'Rate correction', 'Quantity correction'].map(r => <option key={r}>{r}</option>)}
                  </Select>
                </Field>
                <Field label="Attachment" required error={!attached ? 'Attach evidence.' : undefined}>
                  <button onClick={() => setAttached(a => !a)} disabled={submitted || posted} className={`${inputCls} flex items-center gap-2 text-start`}>
                    <Paperclip className="h-4 w-4 text-muted" />{attached ? 'JOB-0092 downtime report + customer email.pdf' : 'Add file'}
                  </button>
                </Field>
                <div className="md:col-span-2">
                  <Field label="Note to approver"><textarea disabled={submitted || posted} defaultValue="EX-024 off-hire 12–14 Jan (26 h already deducted). Customer asked for goodwill for the remaining disruption; GM agreed in principle on call 19 Jan." className={`${inputCls} h-20 py-2`} /></Field>
                </div>
              </div>
            </Card>
          </div>

          <aside className="space-y-6 xl:sticky xl:top-0 xl:self-start">
            <Card>
              <CardHeader title={within ? 'Approval · within your limit' : 'Approval route · FM → GM'} sub="Amount vs your limit · Jan 2027 · ex VAT" />
              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-[10px] bg-page p-2.5"><p className="text-muted">This change</p><p className="tabular text-[14px] font-semibold">OMR 300.000</p></div>
                <div className="rounded-[10px] bg-page p-2.5"><p className="text-muted">FM limit</p><p className="tabular text-[14px] font-semibold">{omr(lim)}</p></div>
              </div>
              <ol className="mt-4 space-y-3">
                {[
                  { who: 'fatma', name: 'Fatma Al Lawati', role: 'Finance Manager · requester', s: 'done' },
                  ...(within ? [] : [{ who: 'nasser', name: 'Nasser Al Said', role: 'GM · above FM limit', s: approved ? 'done' : submitted ? 'waiting' : 'next' }]),
                ].map(st => (
                  <li key={st.name} className="flex items-center gap-3">
                    <Avatar who={st.who} size={32} />
                    <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">{st.name}</span><span className="block text-[12px] text-muted">{st.role}</span></span>
                    {st.s === 'done' ? <CircleCheck className="h-5 w-5 text-finance" /> : st.s === 'waiting' ? <Clock3 className="h-5 w-5 text-workshop" /> : <ArrowRight className="h-4 w-4 text-faint rtl:rotate-180" />}
                  </li>
                ))}
              </ol>
              <p className="mt-3 flex gap-2 text-[12px] text-muted"><Ban className="mt-0.5 h-3.5 w-3.5 shrink-0" />You can’t approve your own request, and switching role or company doesn’t change the limit.</p>
              <div className="mt-4">
                {posted ? (
                  <Button variant="primary" className="w-full" icon={<FileMinus2 className="h-4 w-4" />} disabled={credited(all, inv.id) >= inv.amt} onClick={() => !postingBlocked(ctx.toast) && setCredit(true)}>Create credit note</Button>
                ) : approved ? (
                  <Button variant="success" className="w-full" icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { if (!postingBlocked(ctx.toast)) ctx.toast(postInvoice(inv)) }}>Post invoice</Button>
                ) : submitted ? (
                  ctx.role === 'gm' ? <Button className="w-full" onClick={() => ctx.navigate('FP01')}>Open it in Focus Point</Button> : <p className="text-[12px] text-muted">It is in Nasser Al Said’s Focus Point.</p>
                ) : within ? (
                  <Button variant="primary" className="w-full" disabled={!reason || !attached} icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { ctx.setFlag('amendmentSubmitted', true); ctx.setFlag('amendmentApproved', true); patchInv(inv.id, { note: 'Discount within the Finance Manager’s limit · ready to post' }); ctx.toast(`Discount applied: ${omr(-disc)} is within your ${omr(lim)} limit. You can post the invoice now.`) }}>Apply discount</Button>
                ) : (
                  <Button variant="primary" className="w-full" disabled={!reason || !attached} icon={<Send className="h-4 w-4" />} onClick={() => { ctx.setFlag('amendmentSubmitted', true); ctx.toast('Sent to Nasser Al Said. Draft stays locked until he decides.') }}>Submit for approval</Button>
                )}
              </div>
            </Card>
            <Card>
              <CardHeader title="Version history" />
              <ul className="space-y-2.5 text-[13px]">
                <li className="flex justify-between gap-2"><span><b>v1</b> calculated from 2 approved sources</span><span className="text-muted">16 Jan</span></li>
                <li className="flex justify-between gap-2"><span><b>v2</b> discount added by Fatma</span><span className="text-muted">20 Jan 09:14</span></li>
              </ul>
              <p className="mt-3 flex gap-2 rounded-[10px] bg-page p-2.5 text-[12px] text-muted"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />No delete on invoices. Corrections after posting use a credit note or reversal.</p>
            </Card>
          </aside>
        </div>
      </StateGate>
      {credit && <CreditNoteModal inv={inv} list={all} onClose={() => setCredit(false)} />}
    </Shell>
  )
}

function Side({ title, tone, lines, sub, vat }: { title: string; tone: 'muted' | 'new'; lines: [string, number][]; sub: number; vat: number }) {
  return (
    <div className={`p-6 ${tone === 'muted' ? 'border-b border-line md:border-b-0 md:border-e' : 'bg-finance-tint/40'}`}>
      <p className="mb-3 text-[12px] font-semibold text-muted">{title}</p>
      {lines.map(([l, v]) => (
        <div key={l} className={`flex justify-between gap-3 py-1.5 text-[13px] ${v < 0 ? 'font-medium text-alert' : ''}`}><span>{l}</span><span className="tabular shrink-0">{omr(v, { bare: true })}</span></div>
      ))}
      <div className="mt-2 space-y-1 border-t border-line pt-2 text-[13px]">
        <div className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular">{omr(sub)}</span></div>
        <div className="flex justify-between"><span className="text-muted">VAT 5%</span><span className="tabular">{omr(vat)}</span></div>
        <div className="flex justify-between font-semibold"><span>Total</span><span className="tabular">{omr(sub + vat)}</span></div>
      </div>
    </div>
  )
}

export const args = {
  state: 'ready',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] },
}
