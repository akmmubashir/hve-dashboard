// The approvals everyone decides in Focus Point: what is waiting, the detail of each, and recording the decision.
import React, { useEffect, useState } from 'react'
import { Check, X, MessageSquareWarning, ShieldOff, ArrowUpRight, Paperclip, Info, Forward, Eye } from 'lucide-react'
import { Button, Pill, Status, Avatar, Modal, Field, Card, Segmented, inputCls } from './ui'
import { useAffa, ROLE_LABEL, canOpen, type Role, type ScreenKey } from './context'
import { useApprovals, approvalStore, decideReq, gmDoneStore, type Req, type Verb } from './approvals'
import { useStore } from './store'
import { applyApproval } from './applyApproval'
import { logAudit } from './auditLog'
import { roleLimit } from './rules'
import { useSettings } from './settings'
import { omr } from './data'
import { FORMAL, quoteTotals } from './formalKit'
import { tsStore } from './rentalStores'
import { TS, type Ts } from './timesheetData'

export type Decision = { id: string; verb: Verb }

export function useApprovalCenter(role: Role) {
  const ctx = useAffa()
  const gm = role === 'gm'
  const me = ROLE_LABEL[role]
  const reqs = useApprovals()
  const gmDone = useStore(gmDoneStore)
  const done: Record<string, Verb> = { ...(ctx.flags.amendmentApproved ? { 'INV-2027-0298': 'approve' as Verb } : {}), ...gmDone }
  const mine = reqs.filter(r => r.status === 'waiting' && r.approver === role).map(toItem)
  const d = ctx.flags.formalDiscount
  const { rateLimit } = useSettings()
  const formalRm = role === 'rm' && ctx.flags.formalStage === 'withRm' ? [{ ...formalItem(d), route: `Formal quotes need the Rental Manager. ${d}% is ${d > rateLimit ? `above your ${rateLimit}% limit, so after you it goes to the GM` : `within your ${rateLimit}% limit`}.` }] : []
  const tsDone = useStore(tsStore)
  const tsApprover = useSettings().timesheetApprover
  const tsItems: Item[] = role === 'rm' || (role === 're' && tsApprover === 're')
    ? TS.filter(t => t.status === 'pending' && (!tsDone[t.id] || tsDone[t.id] === 'checked') && !(t.id === 'TS-0084' && ctx.flags.timesheetApproved)).map(timesheetItem) : []
  const items: Item[] = gm ? [...(ctx.flags.formalStage === 'withGm' ? [formalItem(d)] : []), ...mine, ...ITEMS] : [...formalRm, ...tsItems, ...mine]
  const waiting = items.filter(i => !(gm && done[i.id] && ITEMS.some(x => x.id === i.id)))
  // Decided by this person, plus what they asked for themselves.
  const decidedReqs = reqs.filter(r => r.trail.slice(1).some(t => t.startsWith(me.person)) && !(r.status === 'waiting' && r.approver === role)).map(r => ({ ...toItem(r), verb: (r.status === 'approved' ? 'approve' : r.status === 'correction' ? 'correct' : r.status === 'rejected' ? 'reject' : 'forward') as Verb }))
  const decided = [...decidedReqs, ...(gm ? [...ITEMS.filter(i => done[i.id]).map(i => ({ ...i, verb: done[i.id] })), ...HISTORY] : [])]
  const asked = reqs.filter(r => r.by === me.person)

  /** Records a decision. Returns false when a correction request has no note yet. */
  const decide = (d: Decision, note: string): boolean => {
    const it = items.find(i => i.id === d.id)!
    if (d.verb === 'correct' && !note.trim()) return false
    let msg = ''
    if (it.req) { msg = decideReq(d.id, d.verb, me.person, note.trim()); if (approvalStore.get().find(r => r.id === d.id)?.status === 'approved') applyApproval(it.req) }
    else if (d.id.startsWith('TS-')) {
      tsStore.set(x => ({ ...x, [d.id]: d.verb === 'approve' ? 'approved' : d.verb === 'correct' ? 'correction' : 'rejected' }))
      if (d.id === 'TS-0084' && d.verb === 'approve') ctx.setFlag('timesheetApproved', true)
      msg = d.verb === 'approve' ? it.effects.approve : d.verb === 'correct' ? `${it.ref} went back to ${it.requester} with your note. They see it in Pending submissions.` : it.effects.reject
    }
    else if (d.id === FORMAL.quote) {
      const next = d.verb !== 'approve' ? 'rejected' : !gm && ctx.flags.formalDiscount > rateLimit ? 'withGm' : 'approved'
      ctx.setFlag('formalStage', next)
      msg = next === 'withGm' ? `Approved. ${ctx.flags.formalDiscount}% is above your limit, so ${FORMAL.quote} now goes to Nasser Al Said.` : d.verb === 'approve' ? it.effects.approve : it.effects.reject
    } else {
      msg = d.verb === 'approve' ? it.effects.approve : d.verb === 'forward' ? it.effects.forward! : d.verb === 'correct' ? `${it.ref} went back to ${it.requester} with your note. It stays open.` : it.effects.reject
      if (d.id === 'INV-2027-0298' && d.verb === 'approve') ctx.setFlag('amendmentApproved', true)
      gmDoneStore.set(x => ({ ...x, [d.id]: d.verb }))
    }
    logAudit({ who: me.personKey, name: me.person, kind: 'approval', action: d.verb === 'approve' ? `Approved ${it.type.toLowerCase()}` : d.verb === 'forward' ? 'Forwarded to Board' : d.verb === 'correct' ? 'Asked for a correction' : `Rejected ${it.type.toLowerCase()}`, rec: it.ref, diff: `${it.amountLabel}${note.trim() ? ` · ${note.trim()}` : ''}` })
    ctx.toast(msg, d.verb === 'approve' ? 'success' : 'info')
    return true
  }

  return { items, waiting, decided, asked, decide }
}

export function ApprovalDetail({ item, role, onDecide, onOpen }: { item: Item; role: Role; onDecide: (d: Decision) => void; onOpen: (to: ScreenKey) => void }) {
  const gm = role === 'gm'
  const self = gm && item.who === 'nasser'
  const GM_LIMIT = useSettings().gmLimit
  const above = gm && item.amount > GM_LIMIT
  const pct = Math.min(100, (item.amount / Math.max(item.amount, GM_LIMIT)) * 100)
  return (
    <div>
      <div className="flex items-start gap-3">
        <Avatar who={item.who} size={40} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-muted">{item.type} · {item.ref}</p>
          <h2 className="text-[18px] font-semibold leading-6">{item.title}</h2>
          <p className="mt-1 text-[13px] text-muted">Raised by {item.requester} · {item.company} · {item.branch} · {item.age}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {item.facts ? item.facts.map(([k, v]) => <div key={k} className="rounded-[12px] bg-page p-3"><p className="text-[12px] text-muted">{k}</p><p className="tabular text-[15px] font-semibold">{v}</p></div>) : <>
        <div className="rounded-[12px] bg-page p-3"><p className="text-[12px] text-muted">Amount</p><p className="tabular text-[16px] font-semibold">{item.amountLabel}</p></div>
        <div className="rounded-[12px] bg-page p-3"><p className="text-[12px] text-muted">{item.reqRole} limit</p><p className="tabular text-[16px] font-semibold">{item.reqLimit}</p></div>
        <div className={`rounded-[12px] p-3 ${above ? 'bg-alert-tint' : 'bg-page'}`}><p className="text-[12px] text-muted">Your limit</p><p className={`tabular text-[16px] font-semibold ${above ? 'text-alert' : ''}`}>{gm ? omr(GM_LIMIT) : roleLimit(role)}</p></div>
        </>}
      </div>
      {gm && item.amount > 0 && (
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

      {item.req && item.req.trail.length > 1 && <p className="mt-3 text-[12px] text-muted">{item.req.trail.join(' → ')}</p>}

      <button disabled={!canOpen(role, item.to)} onClick={() => onOpen(item.to)} className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-primary hover:underline">
        <Paperclip className="h-4 w-4" />{item.evidence}<ArrowUpRight className="h-3.5 w-3.5" />
      </button>

      {self ? (
        <div className="mt-5 flex gap-2 rounded-[12px] border border-slate-line bg-slate-tint px-3 py-3 text-[13px] text-slate">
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
          <Button variant="ghost" className="w-full justify-start" icon={<MessageSquareWarning className="h-4 w-4" />} onClick={() => onDecide({ id: item.id, verb: 'correct' })}>Request correction — goes back to {item.requester.split(' ')[0]}, stays open</Button>
        </div>
      )}
    </div>
  )
}



const VERB: Record<Verb, string> = { approve: 'Approve', forward: 'Forward to Board', correct: 'Send back', reject: 'Reject' }

/** Approvals & decisions: the waiting list with View details and Approve on every line; the decision is confirmed in a window, never on another page. */
export function ApprovalsSection({ role, focusId, tab: tabArg, branch: branchArg }: { role: Role; focusId?: string; tab?: string; branch?: string }) {
  const ctx = useAffa()
  const { waiting: all, decided, asked, decide } = useApprovalCenter(role)
  const gm = role === 'gm'
  const { gmLimit } = useSettings()
  const [tab, setTab] = useState<'waiting' | 'decided' | 'asked'>(tabArg === 'asked' ? 'asked' : 'waiting')
  const [branch, setBranch] = useState<string | null>(branchArg ?? null)
  const [open, setOpen] = useState<{ id: string; step: 'view' | Verb } | null>(null)
  const [note, setNote] = useState('')
  const [noteErr, setNoteErr] = useState(false)
  const waiting = all.filter(i => !branch || i.branch === branch)
  const item = open ? all.find(i => i.id === open.id) : undefined

  // Arriving from the dock, the bell or a link on one request opens its details.
  useEffect(() => { if (focusId && all.some(i => i.id === focusId)) setOpen({ id: focusId, step: 'view' }) }, [focusId])
  const close = () => { setOpen(null); setNote(''); setNoteErr(false) }
  const confirm = (verb: Verb) => { if (!item) return; if (decide({ id: item.id, verb }, note.trim())) close(); else setNoteErr(true) }
  const canAct = (i: Item) => !(gm && i.who === 'nasser')
  const above = (i: Item) => gm && i.amount > gmLimit

  return (
    <Card pad={false} id="approvals">
      <div className="flex flex-wrap items-center gap-3 px-5 pb-2 pt-5">
        <div className="me-auto"><h3 className="text-[15px] font-semibold">Approvals <span className="text-muted">· {waiting.length} waiting</span></h3><p className="text-[12px] text-muted">{gm ? <>Your limit: <b className="tabular text-ink">{omr(gmLimit)}</b> per request · above it, requests go to the Board.</> : <>Your limit: <b className="text-ink">{roleLimit(role)}</b> · above it, requests also go to the GM.</>}</p></div>
        <Segmented size="sm" value={tab} onChange={setTab} options={[{ value: 'waiting', label: `Waiting on me ${waiting.length}` }, { value: 'decided', label: `Decided ${decided.length}` }, { value: 'asked', label: `I asked for ${asked.length}` }]} />
      </div>
      {branch && <p className="mx-5 mb-2 flex items-center gap-2 text-[12px] text-muted">Showing the {branch} branch only <button onClick={() => setBranch(null)} className="font-medium text-primary hover:underline">Clear</button></p>}

      {tab === 'waiting' && (
        <ul className="divide-y divide-line px-2 pb-2">
          {waiting.length === 0 && <li className="p-8 text-center text-[13px] text-muted">Nothing waiting on you{branch ? ' in this branch' : ''}.</li>}
          {waiting.map(i => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
              <Avatar who={i.who} size={32} />
              <div className="min-w-0 flex-1 basis-60"><p className="text-[14px] font-medium leading-5">{i.title}</p><p className="mt-0.5 text-[12px] text-muted">{i.type} · {i.requester} · {i.branch} · {i.age}</p></div>
              <span className="tabular text-[13px] font-semibold">{i.amountLabel}</span>
              <div className="flex gap-2">
                <Button size="sm" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => setOpen({ id: i.id, step: 'view' })}>View details</Button>
                {canAct(i) && (above(i)
                  ? <Button size="sm" variant="primary" icon={<Forward className="h-3.5 w-3.5" />} onClick={() => setOpen({ id: i.id, step: 'forward' })}>Forward</Button>
                  : <Button size="sm" variant="primary" icon={<Check className="h-3.5 w-3.5" />} onClick={() => setOpen({ id: i.id, step: 'approve' })}>Approve</Button>)}
              </div>
            </li>
          ))}
        </ul>
      )}
      {tab === 'decided' && (
        <ul className="divide-y divide-line px-2 pb-2">
          {decided.length === 0 && <li className="p-8 text-center text-[13px] text-muted">No decisions yet this period.</li>}
          {decided.map(i => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
              <Avatar who={i.who} size={32} />
              <div className="min-w-0 flex-1 basis-60"><p className="text-[14px] font-medium leading-5">{i.title}</p><p className="mt-0.5 text-[12px] text-muted">{i.requester} · {i.branch} · {i.age}</p></div>
              <span className="tabular text-[13px] font-semibold">{i.amountLabel}</span>
              <Status s={i.verb === 'reject' ? 'rejected' : i.verb === 'correct' ? 'pending' : 'approved'} label={i.verb === 'forward' ? 'Passed on' : i.verb === 'correct' ? 'Correction asked' : undefined} />
            </li>
          ))}
        </ul>
      )}
      {tab === 'asked' && (
        <ul className="divide-y divide-line px-2 pb-2">
          {asked.length === 0 && <li className="p-8 text-center text-[13px] text-muted">You haven’t asked for an approval yet. Requests you send from any screen are followed here.</li>}
          {asked.map(r => (
            <li key={r.id} className="flex flex-wrap items-start gap-3 px-3 py-3">
              <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{r.title}</p><p className="mt-0.5 text-[12px] text-muted">{r.id} · {r.trail.join(' → ')}{r.status === 'waiting' ? ` → waiting on ${ROLE_LABEL[r.approver].person}` : ''}</p></div>
              <span className="tabular text-[13px] font-semibold">{r.amountLabel}</span>
              {r.status === 'correction' ? <Pill tone="amber">Correction asked</Pill> : <Status s={r.status === 'waiting' ? 'pending' : r.status} />}
              <Button size="sm" onClick={() => ctx.navigate(r.to, { focus: r.focus, tab: r.tab })}>Open record</Button>
            </li>
          ))}
        </ul>
      )}

      {open && item && (open.step === 'view' ? (
        <Modal open onClose={close} title={item.ref} sub={`${item.company} · ${item.branch}`} width={680}
          footer={<Button onClick={close}>Close</Button>}>
          <ApprovalDetail item={item} role={role} onDecide={d => setOpen({ id: item.id, step: d.verb })} onOpen={to => { close(); ctx.navigate(to, item.req ? { focus: item.req.focus, tab: item.req.tab } : to === 'V01' ? { focus: 'CR-012' } : undefined) }} />
        </Modal>
      ) : (
        <Modal open onClose={close} title={`${VERB[open.step]} ${item.ref}?`} sub={`${item.company} · ${item.branch}`}
          footer={<>
            <Button onClick={() => { setOpen({ id: item.id, step: 'view' }); setNoteErr(false) }}>Back to details</Button>
            <Button variant={open.step === 'reject' ? 'danger' : 'primary'} onClick={() => confirm(open.step as Verb)}>{VERB[open.step]}</Button>
          </>}>
          <p className="text-[15px] font-semibold">{item.title}</p>
          <p className="mb-3 mt-0.5 text-[12px] text-muted">{item.type} · {item.amountLabel} · from {item.requester}</p>
          <p className="flex gap-2 text-[14px] text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{open.step === 'approve' ? item.effects.approve : open.step === 'forward' ? item.effects.forward : open.step === 'correct' ? `${item.requester} gets your note, changes the request and sends it again.` : item.effects.reject}</p>
          {open.step !== 'approve' && <div className="mt-4"><Field label={open.step === 'correct' ? 'What should change' : 'Note'} required={open.step === 'correct'} error={noteErr && !note.trim() ? `Tell ${item.requester.split(' ')[0]} what to change.` : undefined}><textarea value={note} onChange={e => setNote(e.target.value)} className={`${inputCls} h-20 py-2`} /></Field></div>}
          <p className="mt-3 text-[12px] text-muted">Recorded in Audit with your name, time and the amount at decision.</p>
        </Modal>
      ))}
    </Card>
  )
}

/** A raised request, shown in the same layout as the sample ones. */
export function toItem(r: Req): Item {
  return {
    req: r, id: r.id, ref: r.id, type: r.type, title: r.title, who: r.byKey, requester: r.by, reqRole: ROLE_LABEL[r.byRole].en, reqLimit: roleLimit(r.byRole), company: r.company, branch: r.branch, age: r.age,
    amount: r.amount, amountLabel: r.amountLabel, route: r.route, reason: r.reason, evidence: r.evidence, to: r.to,
    effects: { approve: r.next ? `Approved by you. ${r.id} then goes to ${ROLE_LABEL[r.next].person}.` : r.approved, approveShort: r.next ? `then ${ROLE_LABEL[r.next].en}` : short(r.approved), reject: r.rejected, rejectShort: short(r.rejected) },
  }
}
/** First part of the effect text, for the button. */
const short = (t: string) => { const x = t.replace(/^(Approved|Rejected|Returned)\.\s*/, '').split(/[.;] /)[0].replace(/\.$/, ''); return /^([A-Z]{2}|January)/.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1) }

export type Item = {
  req?: Req
  id: string; ref: string; type: string; title: string; who: string; requester: string; reqRole: string; reqLimit: string
  company: string; branch: string; age: string; amount: number; amountLabel: string; route: string; reason: string; evidence: string; to: ScreenKey
  effects: { approve: string; approveShort: string; reject: string; rejectShort: string; forward?: string; forwardShort?: string }
  /** When set, the detail shows these facts instead of the amount and limit boxes (timesheets have no money limit). */
  facts?: [string, string][]
}

export function timesheetItem(t: Ts): Item {
  const first = t.op.split(' ')[0]
  return {
    id: t.id, ref: t.id, type: 'Timesheet', title: `Approve ${t.id}: ${t.op} · ${t.asset} · ${t.hours} h`, who: t.who, requester: t.op, reqRole: 'Operator', reqLimit: '—',
    company: HE, branch: 'Sohar', age: t.date, amount: 0, amountLabel: `${t.hours} h · ${t.date}`,
    facts: [['Hours', `${t.hours} h`], ['Meter', t.meter], ['Evidence', t.evidence]],
    route: `Operator timesheets are approved by the Rental Manager. ${t.customer} · ${t.order}.`,
    reason: `${t.op} worked ${t.asset} for ${t.customer} on ${t.date} and signed the sheet.`, evidence: 'Open the timesheet', to: 'R12',
    effects: {
      approve: `${t.id} approved and locked. ${t.hours} h go to the Finance billing queue.`, approveShort: `locks it, ${t.hours} h to billing`,
      reject: `${t.id} returned to ${first} with your reason.`, rejectShort: `back to ${first}`,
    },
  }
}

const HE = 'AFFA Heavy Equipment LLC'

export const ITEMS: Item[] = [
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

export const HISTORY = [
  { ...ITEMS[2], id: 'PO-0211', ref: 'PO-0211', title: 'Tyres for TM-003, OMR 960.000', age: '14 Jan', amountLabel: 'OMR 960.000', verb: 'approve' as const },
  { ...ITEMS[1], id: 'Q-0169', ref: 'Q-0169', title: 'Quote 15% below minimum for Majan Steel', age: '11 Jan', amountLabel: '−15%', verb: 'reject' as const },
]

export function formalItem(discount: number): Item {
  const t = quoteTotals(discount)
  return {
    id: FORMAL.quote, ref: FORMAL.quote, type: 'Rate below minimum', title: `${discount}% discount on 3-month quote for ${FORMAL.customer}`, who: 'ahmed', requester: 'Ahmed Al Balushi', reqRole: 'Rental Manager', reqLimit: 'Up to 10%',
    company: HE, branch: 'Sohar', age: 'Today 11:05', amount: t.disc, amountLabel: `−${discount}% · ${omr(t.disc)}`,
    route: `Formal quotes need the Rental Manager. ${discount}% is above the RM’s 10% limit, so after Salim Al Harthy approved it, it comes to you.`,
    reason: 'New customer for a 3-month backhoe + roller job on the Saham bypass; competitor quoted about 10% lower.', evidence: 'Quote Q-0181', to: 'R13',
    effects: {
      approve: `Approved. ${FORMAL.quote} can be sent to ${FORMAL.customer} at ${omr(t.total)} incl. VAT. ${discount > 10 ? 'Above the Rental Manager’s 10% limit, so the GM approves next; Ahmed sees “Send quote” on My work once that is in.' : 'Ahmed sees “Send quote” on My work.'} Nothing is reserved until the contract exists.`, approveShort: `quote can be sent at ${omr(t.total)}`,
      reject: `Returned. ${FORMAL.quote} goes back to Ahmed to change the discount and send again.`, rejectShort: 'back to Ahmed to revise',
    },
  }
}
