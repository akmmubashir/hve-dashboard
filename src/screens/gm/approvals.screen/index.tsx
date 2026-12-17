import React, { useMemo, useState } from 'react'
import { Check, X, MessageSquareWarning, ShieldOff, ArrowUpRight, Paperclip, Info, Forward } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Status, Avatar, StateGate, Segmented, Modal } from '../../../shared/affa/ui'
import { FilterNote } from '../../../shared/affa/lists'
import { useAffa, type ScreenKey } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { FORMAL, quoteTotals } from '../../../shared/affa/formalKit'

type Props = Partial<typeof args>
type Decision = { id: string; verb: 'approve' | 'reject' | 'forward' }

export default function G04Approvals(props: Props) {
  const { state, selected: selectedArg } = { ...args, ...props }
  const ctx = useAffa()
  const branchFocus = ctx.focus?.startsWith('branch:') ? ctx.focus.slice(7) : null
  const [branch, setBranch] = useState<string | null>(branchFocus)
  const [tab, setTab] = useState<'waiting' | 'decided'>('waiting')
  const [done, setDone] = useState<Record<string, Decision['verb']>>(ctx.flags.amendmentApproved ? { 'INV-2027-0298': 'approve' } : {})
  const [sel, setSel] = useState<string>(ctx.focus && !branchFocus ? ctx.focus : selectedArg)
  const [confirm, setConfirm] = useState<Decision | null>(null)

  // Flow 8: the formal quote Q-0181 lands here once the RM has approved a discount above their limit.
  const items = useMemo(() => [...(ctx.flags.formalStage === 'withGm' || done[FORMAL.quote] ? [formalItem(ctx.flags.formalDiscount)] : []), ...ITEMS], [ctx.flags.formalStage, ctx.flags.formalDiscount, done])
  const waiting = useMemo(() => items.filter(i => !done[i.id] && (!branch || i.branch === branch)), [items, done, branch])
  const decided = [...items.filter(i => done[i.id]).map(i => ({ ...i, verb: done[i.id] })), ...HISTORY]
  const list = tab === 'waiting' ? waiting : decided
  const item = items.find(i => i.id === sel && !done[i.id]) ?? waiting[0]

  const decide = (d: Decision) => {
    const it = items.find(i => i.id === d.id)!
    setDone(x => ({ ...x, [d.id]: d.verb }))
    if (d.id === 'INV-2027-0298' && d.verb === 'approve') ctx.setFlag('amendmentApproved', true)
    if (d.id === FORMAL.quote) ctx.setFlag('formalStage', d.verb === 'approve' ? 'approved' : 'rejected')
    setConfirm(null)
    ctx.toast(d.verb === 'approve' ? it.effects.approve : d.verb === 'forward' ? it.effects.forward! : it.effects.reject, d.verb === 'approve' ? 'success' : 'info')
  }

  return (
    <Shell role="gm" active="approvals" context="All companies (consolidated)">
      <PageHeader title="Approvals" sub="Requests above the requester’s limit route to you. Limits stay with your user, whatever company you have in scope." />

      <StateGate state={state} emptyTitle="Nothing waiting on you" emptyText="New requests above a requester’s limit land here. Decided items stay under Decided.">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented size="sm" value={tab} onChange={setTab} options={[{ value: 'waiting', label: `Waiting on me ${waiting.length}` }, { value: 'decided', label: `Decided ${decided.length}` }]} />
          <p className="text-[12px] text-muted">Your limit: <b className="tabular text-ink">OMR 50,000.000</b> per request · above it, requests go to the Board.</p>
        </div>
        {branch && <FilterNote label={`${branch} branch`} count={waiting.length} onClear={() => setBranch(null)} />}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Card pad={false} className="self-start">
            {list.length === 0 && <p className="p-10 text-center text-[14px] text-muted">{tab === 'waiting' ? 'Nothing waiting on you in this filter.' : 'No decisions yet this period.'}</p>}
            <ul>
              {list.map(i => {
                const active = tab === 'waiting' && item?.id === i.id
                const self = i.who === 'nasser'
                return (
                  <li key={i.id}>
                    <button onClick={() => tab === 'waiting' && setSel(i.id)} className={`flex w-full items-start gap-3 border-b border-line px-5 py-4 text-start last:border-b-0 ${active ? 'bg-primary-tint/50' : tab === 'waiting' ? 'hover:bg-page/60' : 'cursor-default'}`}>
                      <Avatar who={i.who} size={32} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-medium leading-5">{i.title}</p>
                        <p className="mt-0.5 text-[12px] text-muted">{i.requester} · {i.branch} · {i.age}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="tabular text-[13px] font-semibold">{i.amountLabel}</span>
                        {'verb' in i ? <Status s={i.verb === 'reject' ? 'rejected' : 'approved'} label={i.verb === 'forward' ? 'Forwarded' : undefined} /> : self ? <Pill tone="slate" icon={<ShieldOff className="h-3 w-3" />}>Yours</Pill> : i.amount > GM_LIMIT ? <Pill tone="red">Above your limit</Pill> : <Status s="pending" />}
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </Card>

          {tab === 'waiting' && item && <Detail item={item} onDecide={d => setConfirm(d)} onOpen={to => { if (to === 'R13') ctx.setRole('re'); ctx.navigate(to, to === 'V01' ? { focus: 'CR-012' } : undefined) }} />}
        </div>
      </StateGate>

      {confirm && (() => {
        const it = items.find(i => i.id === confirm.id)!
        const label = confirm.verb === 'approve' ? 'Approve' : confirm.verb === 'forward' ? 'Forward to Board' : 'Reject'
        return (
          <Modal open onClose={() => setConfirm(null)} title={`${label} ${it.ref}?`} sub={`${it.company} · ${it.branch}`}
            footer={<>
              <Button onClick={() => setConfirm(null)}>Cancel</Button>
              <Button variant={confirm.verb === 'reject' ? 'danger' : 'primary'} onClick={() => decide(confirm)}>{label}</Button>
            </>}>
            <p className="flex gap-2 text-[14px] text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{confirm.verb === 'approve' ? it.effects.approve : confirm.verb === 'forward' ? it.effects.forward : it.effects.reject}</p>
            <p className="mt-3 text-[12px] text-muted">Recorded in Audit with your name, time and the amount at decision.</p>
          </Modal>
        )
      })()}
    </Shell>
  )
}

function Detail({ item, onDecide, onOpen }: { item: Item; onDecide: (d: Decision) => void; onOpen: (to: ScreenKey) => void }) {
  const self = item.who === 'nasser'
  const above = item.amount > GM_LIMIT
  const pct = Math.min(100, (item.amount / Math.max(item.amount, GM_LIMIT)) * 100)
  return (
    <Card className="self-start">
      <div className="flex items-start gap-3">
        <Avatar who={item.who} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-muted">{item.type} · {item.ref}</p>
          <h2 className="text-[18px] font-semibold leading-6">{item.title}</h2>
          <p className="mt-1 text-[13px] text-muted">Raised by {item.requester} · {item.company} · {item.branch} · {item.age}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-[12px] bg-page p-3"><p className="text-[12px] text-muted">Amount</p><p className="tabular text-[16px] font-semibold">{item.amountLabel}</p></div>
        <div className="rounded-[12px] bg-page p-3"><p className="text-[12px] text-muted">{item.reqRole} limit</p><p className="tabular text-[16px] font-semibold">{item.reqLimit}</p></div>
        <div className={`rounded-[12px] p-3 ${above ? 'bg-alert-tint' : 'bg-page'}`}><p className="text-[12px] text-muted">Your limit</p><p className={`tabular text-[16px] font-semibold ${above ? 'text-alert' : ''}`}>{omr(GM_LIMIT)}</p></div>
      </div>
      {item.amount > 0 && (
        <div className="mt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-page"><div className={`h-full rounded-full ${above ? 'bg-alert' : 'bg-primary'}`} style={{ width: `${pct}%` }} /></div>
          <p className="mt-1 text-[12px] text-muted">{above ? `${omr(item.amount - GM_LIMIT)} over your limit — you can forward it, not approve it.` : `${((item.amount / GM_LIMIT) * 100).toFixed(1)}% of your limit.`}</p>
        </div>
      )}

      <div className="mt-5 space-y-2 text-[14px]">
        <p className="font-semibold">Why it’s with you</p>
        <p className="text-muted">{item.route}</p>
        <p className="pt-2 font-semibold">Requester’s reason</p>
        <p className="text-muted">{item.reason}</p>
      </div>

      <button onClick={() => onOpen(item.to)} className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-primary hover:underline">
        <Paperclip className="h-4 w-4" />{item.evidence}<ArrowUpRight className="h-3.5 w-3.5" />
      </button>

      {self ? (
        <div className="mt-5 flex gap-2 rounded-[12px] border border-[#CBD5E1] bg-slate-tint px-3 py-3 text-[13px] text-slate">
          <ShieldOff className="mt-0.5 h-4 w-4 shrink-0" />You raised this request, so you can’t approve it. It waits for the second director, Said Al Busaidi.
        </div>
      ) : (
        <div className="mt-6 space-y-2 border-t border-line pt-5">
          {above ? (
            <Button variant="primary" className="w-full justify-start" icon={<Forward className="h-4 w-4" />} onClick={() => onDecide({ id: item.id, verb: 'forward' })}>Forward to Board — {item.effects.forwardShort}</Button>
          ) : (
            <Button variant="primary" className="w-full justify-start" icon={<Check className="h-4 w-4" />} onClick={() => onDecide({ id: item.id, verb: 'approve' })}>Approve — {item.effects.approveShort}</Button>
          )}
          <Button variant="danger" className="w-full justify-start" icon={<X className="h-4 w-4" />} onClick={() => onDecide({ id: item.id, verb: 'reject' })}>Reject — {item.effects.rejectShort}</Button>
          <Button variant="ghost" className="w-full justify-start" icon={<MessageSquareWarning className="h-4 w-4" />} onClick={() => onDecide({ id: item.id, verb: 'reject' })}>Request correction — goes back to {item.requester.split(' ')[0]}, stays open</Button>
        </div>
      )}
    </Card>
  )
}

export const args = {
  state: 'ready',
  selected: 'INV-2027-0298',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  selected: { control: 'select', options: ['INV-2027-0298', 'Q-0177', 'PO-0219', 'SCR-0031', 'CAPEX-0012', 'WO-0044', 'HI-0019'] },
}

const GM_LIMIT = 50000

type Item = {
  id: string; ref: string; type: string; title: string; who: string; requester: string; reqRole: string; reqLimit: string
  company: string; branch: string; age: string; amount: number; amountLabel: string; route: string; reason: string; evidence: string; to: ScreenKey
  effects: { approve: string; approveShort: string; reject: string; rejectShort: string; forward?: string; forwardShort?: string }
}

const HE = 'AFFA Heavy Equipment LLC'

const ITEMS: Item[] = [
  { id: 'INV-2027-0298', ref: 'INV-2027-0298', type: 'Invoice discount', title: 'Discount −OMR 300.000 on Duqm Marine Works invoice', who: 'fatma', requester: 'Fatma Al Lawati', reqRole: 'Finance Manager', reqLimit: 'OMR 250.000', company: HE, branch: 'Duqm', age: 'Today 09:14', amount: 300, amountLabel: 'OMR 300.000',
    route: 'Invoice discounts above OMR 250.000 go Finance Manager → GM.', reason: 'Breakdown compensation: EX-024 off-hire 1.5 days during hydraulic repair (JOB-0092).', evidence: 'Amendment evidence & versions', to: 'F10',
    effects: { approve: 'Approved. INV-2027-0298 revised to OMR 2,200.000 and released to Fatma for posting. Revenue −OMR 300.000, VAT −OMR 15.000.', approveShort: 'invoice revised to OMR 2,200.000', reject: 'Rejected. INV-2027-0298 stays at OMR 2,500.000 as a draft with Fatma.', rejectShort: 'invoice stays at OMR 2,500.000' } },
  { id: 'Q-0177', ref: 'Q-0177', type: 'Rate below minimum', title: 'Quote 8% below minimum rate for Sohar Industrial Builders', who: 'salim', requester: 'Salim Al Harthy', reqRole: 'Rental Manager', reqLimit: 'Up to 10%', company: HE, branch: 'Sohar', age: '1 day', amount: 0, amountLabel: '−8% · OMR 41.400/day',
    route: 'Within the Rental Manager’s 10% limit, but Salim raised it himself — no one approves their own request, so it moves up to you.', reason: '3-month JCB booking; customer has 6 active orders and pays on time.', evidence: 'Customer history', to: 'R01',
    effects: { approve: 'Approved. Q-0177 can be sent at OMR 41.400/day; the rate exception is logged against the quote.', approveShort: 'quote can be sent at OMR 41.400/day', reject: 'Rejected. Q-0177 returns to Salim at the minimum rate OMR 45.000/day.', rejectShort: 'quote returns at minimum rate' } },
  { id: 'PO-0219', ref: 'PO-0219', type: 'Emergency purchase', title: 'Emergency purchase of hydraulic pump, OMR 1,840.000', who: 'maryam', requester: 'Maryam Al Zadjali', reqRole: 'Workshop Manager', reqLimit: 'OMR 200.000', company: HE, branch: 'Duqm', age: '2 days', amount: 1840, amountLabel: 'OMR 1,840.000',
    route: 'Emergency purchases above OMR 200.000 go Workshop Manager → Branch GM. Duqm has no branch GM, so it comes to you.', reason: 'EX-019 down on site; single local supplier with stock (Al Ghaith Hydraulics).', evidence: 'Requisition & quotes', to: 'P01',
    effects: { approve: 'Approved. PO-0219 is released to Al Ghaith Hydraulics and OMR 1,840.000 is committed to Duqm maintenance.', approveShort: 'PO sent to supplier, cost committed', reject: 'Rejected. No PO is raised; the requisition returns to Maryam.', rejectShort: 'no PO raised' } },
  { id: 'SCR-0031', ref: 'SCR-0031', type: 'Scrap disposal', title: '8 scrap disposals · 412 kg, est. recovery OMR 612.000', who: 'rajesh', requester: 'Rajesh Kumar', reqRole: 'Store Manager', reqLimit: 'Any amount needs GM', company: HE, branch: 'Sohar', age: '6 days', amount: 612, amountLabel: 'OMR 612.000',
    route: 'Every scrap disposal needs GM approval after the Store Manager.', reason: 'Yard B clean-up: worn buckets, tracks and a write-off engine block.', evidence: 'Scrap items & photos', to: 'P01',
    effects: { approve: 'Approved. 8 items move to “Ready for sale”; book values are written off on sale, not now.', approveShort: '8 items ready for sale', reject: 'Rejected. Items stay in Yard B scrap inventory.', rejectShort: 'items stay in Yard B' } },
  { id: 'CAPEX-0012', ref: 'CAPEX-0012', type: 'Capital purchase', title: 'Replace CR-012 with new 50T mobile crane', who: 'rajesh', requester: 'Rajesh Kumar', reqRole: 'Workshop Manager', reqLimit: 'OMR 0.000 capex', company: HE, branch: 'Sohar', age: '12 days', amount: 92000, amountLabel: 'OMR 92,000.000',
    route: 'Capital purchases above OMR 50,000.000 need the Board. You review and forward — your limit can’t be bypassed by splitting or re-routing.', reason: 'CR-012: 10 yrs, 42 repairs, lifetime −OMR 9,000.000. Replacement review flagged by system.', evidence: 'CR-012 Vehicle 360', to: 'V01',
    effects: { approve: '', approveShort: '', reject: 'Rejected. CR-012 stays in the fleet; the replacement review closes.', rejectShort: 'CR-012 stays in fleet', forward: 'Forwarded to the Board with your recommendation. CAPEX-0012 shows as “With Board”.', forwardShort: 'Board decides above OMR 50,000.000' } },
  { id: 'WO-0044', ref: 'WO-0044', type: 'Write-off', title: 'Write off Al Wusta Trading balance, OMR 640.000', who: 'fatma', requester: 'Fatma Al Lawati', reqRole: 'Finance Manager', reqLimit: 'OMR 500.000', company: HE, branch: 'Muscat', age: '3 days', amount: 640, amountLabel: 'OMR 640.000',
    route: 'Write-offs above OMR 500.000 go Finance Manager → GM.', reason: 'Customer liquidated Oct 2026; balance imported from Focus, 410 days overdue.', evidence: 'Receivables ageing', to: 'F01',
    effects: { approve: 'Approved. OMR 640.000 posted to bad-debt expense in Jan 2027; the customer is blocked for new rentals.', approveShort: 'OMR 640.000 to bad debt, customer blocked', reject: 'Rejected. Balance stays in receivables and collection continues.', rejectShort: 'balance stays in receivables' } },
  { id: 'HI-0019', ref: 'HI-0019', type: 'Hire-in extension', title: 'Extend hire-in of EX-031 by 30 days, OMR 2,100.000', who: 'nasser', requester: 'Nasser Al Said', reqRole: 'GM / Director', reqLimit: 'OMR 50,000.000', company: HE, branch: 'Muscat', age: '1 day', amount: 2100, amountLabel: 'OMR 2,100.000',
    route: 'You raised this. Self-approval is blocked for every role.', reason: 'Sohar Port contract extended; no owned excavator free until 15 Feb.', evidence: 'Contracts using EX-031', to: 'R19',
    effects: { approve: '', approveShort: '', reject: 'Withdrawn. EX-031 returns to its owner on 31 Jan.', rejectShort: 'EX-031 returns on 31 Jan' } },
]

const HISTORY = [
  { ...ITEMS[2], id: 'PO-0211', ref: 'PO-0211', title: 'Tyres for TM-003, OMR 960.000', age: '14 Jan', amountLabel: 'OMR 960.000', verb: 'approve' as const },
  { ...ITEMS[1], id: 'Q-0169', ref: 'Q-0169', title: 'Quote 15% below minimum for Majan Steel', age: '11 Jan', amountLabel: '−15%', verb: 'reject' as const },
]

function formalItem(discount: number): Item {
  const t = quoteTotals(discount)
  return {
    id: FORMAL.quote, ref: FORMAL.quote, type: 'Rate below minimum', title: `${discount}% discount on 3-month quote for ${FORMAL.customer}`, who: 'ahmed', requester: 'Ahmed Al Balushi', reqRole: 'Rental Manager', reqLimit: 'Up to 10%',
    company: HE, branch: 'Sohar', age: 'Today 11:05', amount: t.disc, amountLabel: `−${discount}% · ${omr(t.disc)}`,
    route: `Formal quotes need the Rental Manager. ${discount}% is above the RM’s 10% limit, so after Salim Al Harthy approved it, it comes to you.`,
    reason: 'New customer for a 3-month backhoe + roller job on the Saham bypass; competitor quoted about 10% lower.', evidence: 'Quote Q-0181', to: 'R13',
    effects: {
      approve: `Approved. ${FORMAL.quote} can be sent to ${FORMAL.customer} at ${omr(t.total)} incl. VAT. Ahmed sees “Send quote” on My work. Nothing is reserved until the contract exists.`, approveShort: `quote can be sent at ${omr(t.total)}`,
      reject: `Returned. ${FORMAL.quote} goes back to Ahmed to change the discount and send again.`, rejectShort: 'back to Ahmed to revise',
    },
  }
}
