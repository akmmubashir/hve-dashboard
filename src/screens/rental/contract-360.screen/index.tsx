import React, { useState } from 'react'
import {
  PenSquare, Replace, CalendarPlus, Undo2, Receipt, Banknote, Hourglass, Wallet, Percent, Gauge, Camera,
  HardHat, TriangleAlert, Link2, FileText, Download, Clock3, CircleCheck, ArrowRight, Wrench, CalendarX,
} from 'lucide-react'
import { ReplaceModal, ExtendModal, CancelModal, EarlyReturnModal, amendStore, type Amendment } from '../../../shared/affa/contractChanges'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { PayStrip } from '../../../shared/affa/PaymentModal'
import { usePayState } from '../../../shared/affa/payments'
import { Card, CardHeader, KpiCard, Button, Status, Pill, Avatar, Tabs, Thumb, StateGate, Breadcrumbs, Bar, Imported, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { useAffa, asker } from '../../../shared/affa/context'
import { raise, useApprovals, APPROVER_NAME } from '../../../shared/affa/approvals'
import { useStore } from '../../../shared/affa/store'
import { omr, IMG } from '../../../shared/affa/data'
import { useHires } from '../../../shared/affa/hires'
import { dhExtStore } from '../../../shared/affa/rentalStores'
import { useSettings } from '../../../shared/affa/settings'
import { logAudit } from '../../../shared/affa/auditLog'

type Props = Partial<typeof args>

const TABS = ['Overview', 'Lines & allocation', 'Timesheets', 'Billing', 'Amendments', 'Breakdowns', 'Documents', 'Activity']

export default function R19Contract360(props: Props) {
  const { state, tab: tabArg } = { ...args, ...props }
  const ctx = useAffa()
  const [tab, setTab] = useState(ctx.tab ?? tabArg)
  const dh = ctx.flags.directHireConfirmed
  const hires = useHires()
  const [change, setChange] = useState<'replace' | 'extend' | 'cancel' | 'early' | null>(null)
  const reqs = useApprovals()
  // Each change shows the state of its own approval request.
  const added: Amendment[] = useStore(amendStore).map(a => {
    const r = reqs.find(x => x.id === a.req)
    if (!r) return a
    const last = r.trail[r.trail.length - 1]
    return { ...a, status: r.status === 'waiting' || r.status === 'correction' ? 'pending' : r.status, by: r.status === 'waiting' ? `Waiting on ${APPROVER_NAME[r.approver]} · ${r.id}` : r.status === 'correction' ? last : last.replace(/ (approved|rejected).*/, '') }
  })
  const submitChange = (a: Amendment, msg: string) => { 
    const renewal = a.title.startsWith('Renewal')
    const r = raise({ ...asker(ctx.role), type: 'Contract change', title: `${a.title} · CT-2027-0142`, branch: 'Duqm', approver: 'rm', next: renewal ? 'gm' : undefined, amount: 0, amountLabel: `From ${a.eff}`, route: 'Changes to an active contract go to the Rental Manager; new rates also go to the GM.', reason: a.after, evidence: 'Contract CT-2027-0142', to: 'R19', tab: 'Amendments', approved: `Approved. “${a.title}” applies from ${a.eff}.`, rejected: `Rejected. CT-2027-0142 stays as it was: ${a.before}.` })
    amendStore.set(x => [{ ...a, v: `v${4 + x.length}`, req: r.id }, ...x]); setChange(null); setTab('Amendments')
    ctx.toast(`${msg} Request ${r.id} is with ${APPROVER_NAME[r.approver]}.`)
  }

  if (dh && ctx.focus && (ctx.focus === 'DH-0391' || hires.some(h => h.ref === ctx.focus))) return <DirectHireRecord ref0={ctx.focus} />

  return (
    <Shell role="rm" active="contracts" context="AAFA Heavy Equipment LLC · Duqm">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Contracts', onClick: () => ctx.navigate('R08', { focus: 'formal' }) }, { label: 'CT-2027-0142' }]} />}
        title={<span className="flex flex-wrap items-center gap-3">CT-2027-0142 · Duqm Marine Works <Status s="onrent" label="Active · On rent" /><Pill tone="violet">Formal · Monthly</Pill></span>}
        sub="Duqm SEZ Phase 3 · 01 Jan – 31 Jan 2027 · 2 lines · Rate version v2 (approved 03 Jan by Salim Al Harthy)"
        actions={<>
          <Button icon={<PenSquare className="h-4 w-4" />} onClick={() => setTab('Amendments')}>Amend</Button>
          <Button icon={<Replace className="h-4 w-4" />} onClick={() => setChange('replace')}>Replace / upgrade</Button>
          <Button icon={<CalendarPlus className="h-4 w-4" />} onClick={() => setChange('extend')}>Extend</Button>
          <Button icon={<CalendarX className="h-4 w-4" />} onClick={() => setChange('cancel')}>Cancel line</Button>
          <Button icon={<Undo2 className="h-4 w-4" />} onClick={() => setChange('early')}>Early return</Button>
          <Button variant="primary" icon={<Undo2 className="h-4 w-4" />} onClick={() => { ctx.setFlag('returnStarted', true); ctx.navigate('R24') }}>Return</Button>
        </>}
      />

      {dh && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-primary-line bg-primary-tint px-4 py-3 text-[13px]">
          <Link2 className="h-4 w-4 text-primary" />
          <span><b>DH-0391</b> (Al Batinah Contracting LLC, direct hire) was created as a contract record with the same billing flow. This page shows CT-2027-0142.</span>
          <Button size="sm" className="ms-auto" onClick={() => ctx.navigate('R19', { focus: 'DH-0391' })}>Open DH-0391</Button>
        </div>
      )}

      <StateGate state={state}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
          <KpiCard tint="rental" icon={<Receipt className="h-5 w-5" />} label="Invoiced" value={omr(20000)} basis="Contract to date · Invoiced" onClick={() => setTab('Billing')} />
          <KpiCard tint="finance" icon={<Banknote className="h-5 w-5" />} label="Collected" value={omr(15000)} basis="Receipts allocated" onClick={() => setTab('Billing')} />
          <KpiCard tint="alert" icon={<Hourglass className="h-5 w-5" />} label="Outstanding" value={omr(5000)} basis="INV-2027-0298 draft not included" onClick={() => ctx.navigate('F03')} />
          <KpiCard tint="workshop" icon={<Wallet className="h-5 w-5" />} label="Recognized cost" value={omr(13000)} basis="Excl. depreciation OMR 2,000.000" onClick={() => setTab('Breakdowns')} />
          <KpiCard tint="fleet" icon={<Percent className="h-5 w-5" />} label="Margin" value="25.0%" basis="Operating profit OMR 5,000.000" onClick={() => setTab('Billing')} />
        </div>

        <div className="mt-6"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>

        <div className="mt-6">
          {(tab === 'Overview' || tab === 'Lines & allocation') && (
            <div className="grid gap-6 xl:grid-cols-2">
              <LineCard
                img={IMG.excavator} id="EX-024" title="Excavator CAT 320 · Owned" kind="With AAFA operator"
                rows={[['Operator', <span key="o" className="flex items-center gap-2"><Avatar who="rashdi" size={22} />Mohammed Al Rashdi</span>], ['Rate', 'OMR 3,200.000 / month · min 208 h'], ['Approved this month', '146 h · 26 h breakdown deducted'], ['Unbilled approved', '0 h']]}
                status={<><Status s="onrent" /><Pill tone="amber" icon={<Wrench className="h-3 w-3" />}>Under repair · JOB-0092</Pill></>}
                foot={<Button size="sm" onClick={() => ctx.navigate('V01')}>Vehicle 360 <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" /></Button>}
              />
              <LineCard
                img={IMG.roller} id="RR-007" title="Road Roller · Owned" kind="Equipment only"
                rows={[['Custodian on site', 'Ahmed Al Balushi (Rental Executive)'], ['Rate', 'OMR 1,450.000 / month · rent only'], ['Meter schedule', 'Every 3 days — next reading due Thu 21 Jan'], ['Billing basis', 'From first reading 4,640 h (02 Jan)']]}
                status={<Status s="onrent" />}
                foot={
                  <div className="w-full">
                    <p className="mb-2 text-[12px] font-medium text-muted">Recent meter readings</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[['15 Jan', '4,771 h'], ['18 Jan', '4,795 h'], ['Due 21 Jan', '—']].map(([d, v], i) => (
                        <div key={d} className={`overflow-hidden rounded-[10px] border ${i === 2 ? 'border-dashed border-border' : 'border-line'}`}>
                          {i < 2 ? <img src={IMG.meter} alt={`Meter ${d}`} className="aspect-[4/3] w-full object-cover" /> : <div className="grid aspect-[4/3] place-items-center bg-page"><Camera className="h-5 w-5 text-faint" /></div>}
                          <p className="px-2 py-1 text-[11px]"><span className="text-muted">{d}</span> · <span className="tabular font-semibold">{v}</span></p>
                        </div>
                      ))}
                    </div>
                  </div>
                }
              />
            </div>
          )}

          {(tab === 'Overview' || tab === 'Amendments') && (
            <Card className="mt-6">
              <CardHeader title="Amendments" sub="Dated changes — approved versions are immutable; past billing is never overwritten" />
              <ol className="relative space-y-5 border-s-2 border-line ps-6">
                {[...added, ...AMENDS].map(a => (
                  <li key={a.v} className="relative">
                    <span className="absolute -start-[33px] top-0.5 grid h-5 w-5 place-items-center rounded-full bg-card ring-2 ring-primary"><span className="h-2 w-2 rounded-full bg-primary" /></span>
                    <div className="flex flex-wrap items-center gap-2"><p className="text-[14px] font-semibold">{a.v} · {a.title}</p><Status s={a.status} /></div>
                    <p className="text-[12px] text-muted">Effective {a.eff} · {a.status === 'pending' ? a.by : `${a.status === 'rejected' ? 'rejected' : 'approved'} by ${a.by}`}</p>
                    <div className="mt-2 grid max-w-2xl grid-cols-2 gap-2 text-[13px]">
                      <div className="rounded-[10px] bg-alert-tint/60 px-3 py-2"><p className="text-[11px] font-medium text-muted">Before</p><p className="line-through decoration-alert-line">{a.before}</p></div>
                      <div className="rounded-[10px] bg-finance-tint px-3 py-2"><p className="text-[11px] font-medium text-muted">After</p><p className="font-medium">{a.after}</p></div>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {(tab === 'Overview' || tab === 'Breakdowns') && (
            <Card className="mt-6">
              <CardHeader title="Breakdowns" sub="Downtime and billing deduction recorded separately from repair cost" icon={<span className="grid h-9 w-9 place-items-center rounded-full bg-alert-tint text-alert"><TriangleAlert className="h-4 w-4" /></span>} />
              <div className="grid gap-4 md:grid-cols-[160px_1fr]">
                <img src={IMG.leak} alt="Hydraulic leak photo from operator" className="aspect-square w-full rounded-[12px] object-cover" />
                <div>
                  <p className="text-[15px] font-semibold">EX-024 hydraulic leak · 12–14 Jan 2027</p>
                  <p className="mt-1 text-[14px] text-muted">Reported by Mohammed Al Rashdi with 3 photos. <b className="text-ink">26 h downtime deducted</b> from the customer bill. Replacement <b className="text-ink">EX-031</b> (hired-in) linked to this line 12–14 Jan. Permanent pump replacement under JOB-0092.</p>
                  <div className="mt-3 grid max-w-lg grid-cols-3 gap-2 text-[12px]">
                    <div className="rounded-[10px] bg-page p-2"><p className="text-muted">Billing deduction</p><p className="tabular font-semibold">26 h</p></div>
                    <div className="rounded-[10px] bg-page p-2"><p className="text-muted">Repair cost</p><p className="tabular font-semibold">OMR 742.400</p></div>
                    <div className="rounded-[10px] bg-page p-2"><p className="text-muted">Lost revenue</p><p className="tabular font-semibold">OMR 400.000 <span className="font-normal text-muted">est.</span></p></div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => ctx.navigate('W14')}>Open JOB-0092</Button>
                    <Button size="sm" variant="ghost" onClick={() => ctx.navigate('V01')}>EX-031 replacement</Button>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {tab === 'Timesheets' && (
            <Card pad={false}>
              <div className="p-6 pb-3"><CardHeader title="Timesheets" sub="Approved sheets are locked" /></div>
              {[['TS-0071', '15 Jan', 'EX-024', '10.0 h', 'locked'], ['TS-0079', '17 Jan', 'EX-024', '9.0 h', 'locked'], ['TS-0088', '19 Jan', 'EX-024', '8.0 h', 'pending']].map(r => (
                <div key={r[0]} className="flex h-14 items-center gap-4 border-t border-line px-6 text-[14px]">
                  <span className="w-24 font-semibold">{r[0]}</span><span className="w-20 text-muted">{r[1]}</span><span className="w-20">{r[2]}</span><span className="tabular w-16">{r[3]}</span><span className="ms-auto"><Status s={r[4]} /></span>
                </div>
              ))}
            </Card>
          )}

          {tab === 'Billing' && (
            <Card pad={false}>
              <div className="p-6 pb-3"><CardHeader title="Invoices" sub="Invoiced vs collected — contract value is not earned revenue" /></div>
              {[['INV-2027-0211', '05 Jan', 'Dec usage', 12000, 12000, 'approved'], ['INV-2027-0256', '15 Jan', '1–15 Jan', 8000, 3000, 'partial'], ['INV-2027-0298', 'Draft', '16–31 Jan', 2500, 0, 'draft']].map(r => (
                <button key={r[0] as string} onClick={() => r[0] === 'INV-2027-0298' && ctx.navigate('F10')} className="flex h-14 w-full items-center gap-4 border-t border-line px-6 text-start text-[14px] hover:bg-page/60">
                  <span className="w-32 font-semibold">{r[0]}</span><span className="w-20 text-muted">{r[1]}</span><span className="hidden w-24 text-muted sm:block">{r[2]}</span>
                  <span className="tabular ms-auto">{omr(r[3] as number)}</span><span className="tabular hidden w-36 text-end text-muted md:block">paid {omr(r[4] as number)}</span>
                  <Status s={r[5] as string} label={r[5] === 'approved' ? 'Paid' : undefined} />
                </button>
              ))}
            </Card>
          )}

          {tab === 'Documents' && (
            <Card>
              <CardHeader title="Documents" />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {['Signed contract v2.pdf', 'Dispatch checklist EX-024.pdf', 'Handover photos (12)', 'Customer PO 7781.pdf', 'Insurance certificate.pdf', 'Rate card 2027.pdf'].map(d => (
                  <div key={d} className="flex items-center gap-3 rounded-[12px] border border-line p-3 text-[13px]"><FileText className="h-5 w-5 text-primary" /><span className="min-w-0 flex-1 truncate">{d}</span><Download className="h-4 w-4 text-muted" /></div>
                ))}
              </div>
            </Card>
          )}

          {tab === 'Activity' && (
            <Card>
              <CardHeader title="Activity" sub="Every entry shows who made it" />
              <ul className="space-y-3 text-[13px]">
                {[['20 Jan 09:14', 'Fatma Al Lawati', 'Drafted amendment on INV-2027-0298 (−OMR 300.000)'], ['18 Jan 11:02', 'Ahmed Al Balushi', 'Entered RR-007 meter 4,795 h with photo'], ['14 Jan 16:40', 'Rajesh Kumar', 'EX-024 temporary fix · EX-031 returned'], ['03 Jan 10:22', 'Salim Al Harthy', 'Approved rate version v2']].map(r => (
                  <li key={r[0]} className="flex flex-wrap gap-x-3"><span className="tabular w-28 text-muted">{r[0]}</span><span className="font-medium">{r[1]}</span><span className="text-muted">{r[2]}</span></li>
                ))}
                <li className="flex flex-wrap items-center gap-x-3"><span className="tabular w-28 text-muted">12 Dec 2026</span><span className="font-medium">System</span><span className="text-muted">Customer record created</span><Imported /></li>
              </ul>
            </Card>
          )}
        </div>
      </StateGate>
      {change === 'replace' && <ReplaceModal onClose={() => setChange(null)} onSubmit={submitChange} />}
      {change === 'extend' && <ExtendModal onClose={() => setChange(null)} onSubmit={submitChange} />}
      {change === 'cancel' && <CancelModal onClose={() => setChange(null)} onSubmit={submitChange} />}
      {change === 'early' && <EarlyReturnModal onClose={() => setChange(null)} onSubmit={submitChange} />}
    </Shell>
  )
}

/** 21 Jan is day 1; `days` is the whole hire. */
const dhEnd = (days: number) => new Date(2027, 0, 20 + days).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

function DirectHireRecord({ ref0 }: { ref0: string }) {
  const ctx = useAffa()
  const h = useHires().find(x => x.ref === ref0)
  const who = h?.customer ?? 'Al Batinah Contracting LLC', site = h?.site ?? 'Sohar Port Expansion', asset = h?.asset ?? 'EX-019'
  const st = useSettings()
  const extra = useStore(dhExtStore).days, days = (h?.days ?? 3) + extra
  const pay = usePayState(ref0)
  const waiting = useApprovals().find(r => r.link?.startsWith('dhext:') && r.status === 'waiting')
  const [extend, setExtend] = useState(false)
  const value = Math.round((days * 120 + 165) * (st.vat ? 100 + st.vatRate : 100) * 10) / 1000
  return (
    <Shell role="rm" active="contracts" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Orders', onClick: () => ctx.navigate('R08', { focus: 'direct' }) }, { label: ref0 }]} />}
        title={<span className="flex flex-wrap items-center gap-3">{ref0} · {who} <Status s="reserved" label="Confirmed · Reserved" /><Pill tone="blue">Direct · Daily</Pill></span>}
        sub={`${site} · 21 Jan 07:00 – ${dhEnd(days)} 17:00 · 1 line · created by Ahmed Al Balushi, 20 Jan 2027`}
        actions={<>
          <Button icon={<CalendarPlus className="h-4 w-4" />} disabled={!!waiting} onClick={() => setExtend(true)}>{waiting ? `Extension with ${APPROVER_NAME[waiting.approver]}` : 'Extend'}</Button>
          <Button variant="primary" icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => ctx.navigate('R14', { focus: 'today' })}>Dispatch</Button>
        </>}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-primary-line bg-primary-tint px-4 py-3 text-[13px]">
        <Link2 className="h-4 w-4 text-primary" />
        <span>Direct hires create the same contract record as formal contracts — billing, receipts and history use one flow.</span>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <KpiCard tint="rental" icon={<Receipt className="h-5 w-5" />} label="Invoiced" value={pay.invoiced ? omr(pay.invoiced) : 'No invoices yet'} basis="Billing starts after dispatch" />
        <KpiCard tint="finance" icon={<Banknote className="h-5 w-5" />} label="Collected" value={pay.received ? omr(pay.received) : '—'} basis={pay.received ? 'Payments recorded by Finance' : 'No receipts recorded'} />
        <KpiCard tint="primary" icon={<Wallet className="h-5 w-5" />} label="Estimated value" value={omr(value)} basis={`${days} days × OMR 120.000 + transport + mobilization${st.vat ? ' + VAT' : ''}`} />
        <KpiCard tint="workshop" icon={<Clock3 className="h-5 w-5" />} label="Timesheets" value="0" basis="First sheet due 21 Jan" />
      </div>
      <div className="mt-4"><PayStrip contract={ref0} customer={who} /></div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <LineCard
          img={IMG.excavator} id={asset} title="Excavator CAT 320 · Owned · transfer from Muscat" kind="With AAFA operator"
          rows={[['Operator', <span key="o" className="flex items-center gap-2"><Avatar who="khalid" size={22} />Khalid Al Hinai</span>], ['Rate', 'OMR 120.000 / day · day of return billed'], ['Transport', 'Lowbed both ways · OMR 120.000'], ['Deposit', ctx.flags.depositMandatory ? 'OMR 500.000 · mandatory (policy v7)' : 'Not taken (optional)']]}
          status={<Status s="reserved" />}
          foot={<Button size="sm" onClick={() => ctx.navigate('V01')}>Vehicle 360 <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" /></Button>}
        />
        <Card>
          <CardHeader title="Activity" sub="Every entry shows who made it" />
          <ul className="space-y-3 text-[13px]">
            {[...(extra ? [['20 Jan', 'Ahmed Al Balushi', `Extended by ${extra} day${extra === 1 ? '' : 's'} to ${dhEnd(days)}`]] : []), ['20 Jan 10:41', 'Ahmed Al Balushi', 'Confirmed direct hire at standard rate'], ['20 Jan 10:41', 'System', 'EX-019 reserved 21–23 Jan · EX-024 conflict avoided'], ['20 Jan 10:38', 'Ahmed Al Balushi', 'Contact Rashid Al Saadi added (email)']].map(r => (
              <li key={r[2]} className="flex flex-wrap gap-x-3"><span className="tabular w-28 text-muted">{r[0]}</span><span className="font-medium">{r[1]}</span><span className="text-muted">{r[2]}</span></li>
            ))}
          </ul>
        </Card>
      </div>
      {extend && <ExtendDh days={days} base={h?.days ?? 3} onClose={() => setExtend(false)} />}
    </Shell>
  )
}

function ExtendDh({ days, base, onClose }: { days: number; base: number; onClose: () => void }) {
  const ctx = useAffa()
  const st = useSettings()
  const [more, setMore] = useState('1'), [tried, setTried] = useState(false)
  const n = Number(more), bad = !Number.isInteger(n) || n < 1, total = days + (bad ? 0 : n), over = total > st.dhMaxDays
  const save = () => {
    setTried(true)
    if (bad) return
    onClose()
    if (!over) {
      dhExtStore.set({ days: total - base })
      const me = asker(ctx.role)
      logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Extended direct hire', rec: ref0, diff: `${dhEnd(days)} → ${dhEnd(total)}` })
      ctx.toast(`DH-0391 now ends ${dhEnd(total)}. EX-019 stays reserved at the standard rate.`)
      return
    }
    const r = raise({ ...asker(ctx.role), type: 'Direct hire over limit', title: `Extend DH-0391 to ${total} days`, approver: 'rm', amount: n * 120, amountLabel: omr(n * 120), route: `Direct hires above ${st.dhMaxDays} days need the Rental Manager (Policy settings).`, reason: `${n} more days asked by the customer`, evidence: 'DH-0391', to: 'R19', focus: 'DH-0391', link: `dhext:DH-0391:${total - 3}`, approved: `Approved. DH-0391 now ends ${dhEnd(total)}.`, rejected: `Rejected. DH-0391 still ends ${dhEnd(days)}.` })
    ctx.toast(`${total} days is above the ${st.dhMaxDays}-day limit. ${r.id} went to ${APPROVER_NAME[r.approver]}.`, 'info')
  }
  return (
    <Modal open onClose={onClose} title="Extend DH-0391" sub={`Ends ${dhEnd(days)} now · EX-019`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{over ? 'Send for approval' : 'Extend hire'}</Button></>}>
      <div className="space-y-4">
        <Field label="Extra days" required error={tried && bad ? 'Enter a whole number of days, 1 or more.' : undefined}><input value={more} onChange={e => setMore(e.target.value)} inputMode="numeric" className={inputCls} /></Field>
        {!bad && <p className="rounded-[12px] bg-page px-4 py-3 text-[13px]">New end date <b>{dhEnd(total)}</b> · {omr(n * 120)} more before VAT.{over && ` ${total} days is above the ${st.dhMaxDays}-day limit for direct hires.`}</p>}
      </div>
    </Modal>
  )
}

function LineCard({ img, id, title, kind, rows, status, foot }: { img: string; id: string; title: string; kind: string; rows: [string, React.ReactNode][]; status: React.ReactNode; foot: React.ReactNode }) {
  return (
    <Card className="flex flex-col">
      <div className="flex items-start gap-4">
        <Thumb src={img} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><p className="text-[16px] font-semibold">{id}</p><Pill tone={kind === 'Equipment only' ? 'slate' : 'blue'} icon={kind === 'Equipment only' ? <Gauge className="h-3 w-3" /> : <HardHat className="h-3 w-3" />}>{kind}</Pill></div>
          <p className="text-[13px] text-muted">{title}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{status}</div>
        </div>
      </div>
      <dl className="mt-4 divide-y divide-line text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-end font-medium">{v}</dd></div>
        ))}
      </dl>
      <div className="mt-auto flex pt-4">{foot}</div>
    </Card>
  )
}

export const args = {
  state: 'ready',
  tab: 'Overview',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'nodata', 'error', 'denied'] },
  tab: { control: 'select', options: TABS },
}

const AMENDS = [
  { v: 'v3', title: 'Breakdown replacement line', eff: '12 Jan 2027', by: 'Salim Al Harthy', status: 'approved', before: 'Line 1: EX-024 only', after: 'EX-031 (hired-in) linked 12–14 Jan, then returned' },
  { v: 'v2', title: 'Rate revision — RR-007', eff: '03 Jan 2027', by: 'Salim Al Harthy · Nasser Al Said', status: 'locked', before: 'OMR 1,600.000 / month', after: 'OMR 1,450.000 / month (equipment only)' },
]
