// The assistant. In this prototype it matches questions by rule against the sample records; no AI model is connected.
// It reads only what the role may open, and never saves anything without a confirmation.
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Sparkles, Send, Mic, X, ArrowRight, Check } from 'lucide-react'
import { useAffa, asker, canOpen, type Role, type ScreenKey, type NavOpts } from './context'
import { Button, inputCls } from './ui'
import { omr } from './data'
import { useSettings } from './settings'
import { customerStore, vehicleStore, supplierStore, type CustomerRec } from './registry'
import { partsStore } from './parts'
import { mjobStore, STAGE_LABEL } from './mechanicJob'
import { approvalStore, gmDoneStore, inboxCount } from './approvals'
import { ORDER_ROWS } from './rentalData'
import { enquiryStore } from './enquiries'
import { nextNo } from './store'
import { logAudit } from './auditLog'

type Link = { label: string; to: ScreenKey; opts?: NavOpts }
type Draft = { cls: string; customer: CustomerRec; from: number; to: number; free: string[] }
type Msg = { me?: boolean; text: string; links?: Link[]; draft?: Draft; done?: string }
type Partial3 = { cls?: string; customer?: CustomerRec; from?: number; to?: number }

const PAGES: [RegExp, ScreenKey, string][] = [
  [/approval/, 'G04', 'Approvals'], [/invoice/, 'F03', 'Invoices'], [/receivable/, 'F04', 'Receivables'], [/payable|bills?\b/, 'F05', 'Payables'], [/ledger|journal/, 'F07', 'Ledger'],
  [/payroll/, 'F14', 'Payroll accounting'], [/expense/, 'F15', 'Expense claims'], [/fleet health|replace/, 'W09', 'Fleet health'], [/fleet|vehicles|machines/, 'G03', 'Fleet'], [/calendar|allocation/, 'R10', 'Allocation calendar'],
  [/enquir|quote/, 'R05', 'Enquiries'], [/return/, 'R20', 'Returns'], [/timesheet/, 'R12', 'Timesheets'], [/customer/, 'R03', 'Customers'], [/supplier/, 'P09', 'Suppliers'], [/stock count/, 'ST06', 'Stock count'], [/stock|parts/, 'ST01', 'Stock'],
  [/job/, 'W03', 'Job board'], [/setting|polic/, 'AD05', 'Policy settings'], [/users?\b/, 'AD02', 'Users & roles'], [/profit/, 'G07', 'Profitability'],
]
const CLS: [RegExp, string][] = [[/excavator/, 'Excavator'], [/crane/, 'Mobile crane'], [/backhoe|jcb/, 'Backhoe loader'], [/roller/, 'Road roller'], [/forklift/, 'Forklift'], [/tar machine/, 'Tar machine']]
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const TODAY = Date.UTC(2027, 0, 20), DAY = 86400000
export const fmtDay = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
const orderDay = (s: string) => { const [d, m, y] = s.split(' '); return Date.UTC(Number(y ?? 2027), MON.indexOf(m.toLowerCase()), Number(d)) }

/** Every date written in the text, in order: "25 jan", "jan 25", "tomorrow", and "25 to 28 jan". */
export function parseDates(q: string): number[] {
  const s = q.toLowerCase().replace(/(\d{1,2})\s*(?:-|–|to|until)\s*(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*/g, '$1 $3 to $2 $3')
  const out: number[] = []
  const re = /(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*(?:\s+(20\d\d))?|\b(today|tomorrow)\b/g
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m[4]) { out.push(TODAY + (m[4] === 'tomorrow' ? DAY : 0)); continue }
    const d = Number(m[1]), mon = MON.indexOf(m[2]), t = Date.UTC(Number(m[3] ?? 2027), mon, d)
    if (new Date(t).getUTCMonth() === mon && d > 0) out.push(t)
  }
  const days = /for (\d{1,3}) days?/.exec(s)
  if (days && out.length === 1) out.push(out[0] + (Number(days[1]) - 1) * DAY)
  return out
}
/** Machines of a class with no order on any of the days, and not in the workshop, broken down or for sale. */
export function freeMachines(cls: string, from: number, to: number) {
  return vehicleStore.get().filter(v => v.cls === cls && !['workshop', 'breakdown', 'pending'].includes(v.status))
    .filter(v => !ORDER_ROWS.some(o => o.assets.includes(v.id) && orderDay(o.start) <= to && orderDay(o.end) >= from)).map(v => v.id)
}
const findCustomer = (q: string) => customerStore.get().find(c => {
  const words = c.name.toLowerCase().split(' ').filter(w => w.length > 3 && !['llc', 'builders', 'contracting'].includes(w))
  return q.includes(c.id.toLowerCase()) || words.some(w => q.includes(w))
})
const list = (x: string[]) => x.join(', ')
const n = (c: number, one: string, many = `${one}s`) => `${c} ${c === 1 ? one : many}`

export function AssistantButton({ role }: { role: Role }) {
  const st = useSettings()
  const [open, setOpen] = useState(false)
  if (st.assistant === 'off') return null
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Assistant" className="flex h-10 items-center gap-1.5 rounded-[12px] px-2.5 text-[13px] font-medium text-primary hover:bg-primary-tint"><Sparkles className="h-5 w-5" /><span className="hidden 2xl:inline">Ask</span></button>
      {open && <Panel role={role} onClose={() => setOpen(false)} />}
    </>
  )
}

const ASK: Partial<Record<Role, string[]>> = {
  gm: ['What is waiting for me?', 'Which machines lose money?', 'Who is overdue?'], fm: ['Who is overdue?', 'What is waiting for me?', 'Open payroll'],
  rm: ['Which excavators are free 25 to 28 Jan?', 'What is waiting for me?', 'New enquiry: forklift for Nizwa, 25 to 28 Jan'], re: ['Which forklifts are free 25 to 28 Jan?', 'New enquiry: forklift for Nizwa, 25 to 28 Jan', 'Where is EX-024?'],
  wm: ['Which jobs are open?', 'Which parts are low?', 'What is waiting for me?'], ps: ['Which parts are low?', 'What is waiting for me?', 'Open suppliers'], admin: ['Open policy settings', 'Open users'],
}

function Panel({ role, onClose }: { role: Role; onClose: () => void }) {
  const ctx = useAffa()
  const st = useSettings()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [pending, setPending] = useState<Partial3 | null>(null)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs])
  const canCreate = ['gm', 'rm', 're'].includes(role)
  const go = (l: Link) => { onClose(); ctx.navigate(l.to, l.opts) }
  const only = (links: Link[]) => links.filter(l => canOpen(role, l.to))

  const draftReply = (p: Partial3): Msg => {
    const missing = [!p.cls && 'the machine', !p.customer && 'the customer', (!p.from || !p.to) && 'the start and end dates'].filter(Boolean) as string[]
    if (missing.length) { setPending(p); return { text: `I still need ${list(missing)}. For example: “excavator for Nizwa Builders, 25 to 28 Jan”.` } }
    if (p.from! < TODAY) { setPending({ ...p, from: undefined, to: undefined }); return { text: 'The start date is in the past. Which dates do you need?' } }
    if (p.to! < p.from!) { setPending({ ...p, from: undefined, to: undefined }); return { text: 'The end date is before the start date. Which dates do you need?' } }
    setPending(null)
    const free = freeMachines(p.cls!, p.from!, p.to!)
    const held = p.customer!.credit === 'hold' ? ` ${p.customer!.name} is on credit hold, so it can’t become a rental until Finance releases it.` : ''
    return { text: `${free.length ? `${list(free)} ${free.length === 1 ? 'is' : 'are'} free on those dates.` : `No ${p.cls!.toLowerCase()} is free on those dates; hiring one in is possible.`}${held} Check this before I save it:`, draft: { cls: p.cls!, customer: p.customer!, from: p.from!, to: p.to!, free } }
  }

  const answer = (raw: string): Msg => {
    const q = raw.toLowerCase(), dates = parseDates(q), cls = CLS.find(c => c[0].test(q))?.[1], cust = findCustomer(q)
    const money = role === 'gm' || role === 'fm'
    if (pending && !/^open |\?$/.test(q)) return draftReply({ cls: cls ?? pending.cls, customer: cust ?? pending.customer, from: dates[0] ?? pending.from, to: dates[1] ?? pending.to })
    if (/new enquiry|create|log an? enquiry|enquiry for|book/.test(q)) {
      if (st.assistant === 'answers') return { text: 'Policy settings allow me to answer only, not to create records.', links: only([{ label: 'Enquiries', to: 'R05' }]) }
      if (!canCreate) return { text: 'Your role can’t create enquiries. A Rental Executive or the Rental Manager can.' }
      return draftReply({ cls, customer: cust, from: dates[0], to: dates[1] })
    }
    if (/waiting|approv/.test(q) && !/^open/.test(q)) {
      const c = inboxCount(role, approvalStore.get(), gmDoneStore.get(), ctx.flags)
      return { text: c ? `${n(c, 'request')} waiting for your decision.` : 'Nothing is waiting for you.', links: only([{ label: 'Open approvals', to: 'G04' }]) }
    }
    const unit = /\b([a-z]{2,3})-?(\d{3})\b/.exec(q), v = unit && vehicleStore.get().find(x => x.id.toLowerCase() === `${unit[1]}-${unit[2]}`)
    if (v) return { text: `${v.id} ${v.name}: ${v.where}. Service: ${v.service.label}.${money && v.own === 'Owned' ? ` Profit to date ${omr(v.profit ?? 0)}.` : ''}`, links: only([{ label: `Open ${v.id}`, to: 'V01', opts: { focus: v.id } }]) }
    if (cls && /free|available|which|any/.test(q)) {
      const from = dates[0] ?? TODAY, to = dates[1] ?? from, free = freeMachines(cls, from, to)
      return { text: `${free.length ? `${list(free)} ${free.length === 1 ? 'is' : 'are'} free` : `No ${cls.toLowerCase()} is free`} ${from === to ? `on ${fmtDay(from)}` : `from ${fmtDay(from)} to ${fmtDay(to)}`}.`, links: only([{ label: 'Open calendar', to: 'R10' }]) }
    }
    if (/lose|loss|losing/.test(q)) {
      if (!money) return { text: 'Profit figures are not shown to your role.' }
      const bad = vehicleStore.get().filter(x => (x.profit ?? 0) < 0)
      return { text: `${n(bad.length, 'machine')} with a loss to date: ${bad.map(b => `${b.id} (${omr(b.profit ?? 0)})`).join(', ')}.`, links: only([{ label: 'Open fleet health', to: 'W09', opts: { focus: 'flagged' } }]) }
    }
    if (cust && !/^open/.test(q)) return { text: `${cust.name}: ${n(cust.active, 'active order')}, ${cust.credit === 'hold' ? 'on credit hold' : cust.credit === 'watch' ? 'on credit watch' : 'credit OK'}, ${omr(cust.overdue)} overdue.`, links: only([{ label: 'Open customer', to: 'CU01', opts: { focus: `customer:${cust.id}` } }]) }
    if (/overdue|owe/.test(q)) {
      const late = customerStore.get().filter(c => c.overdue > 0).sort((a, b) => b.overdue - a.overdue)
      return { text: `${n(late.length, 'customer')} overdue. The largest: ${late.slice(0, 3).map(c => `${c.name} ${omr(c.overdue)}`).join(', ')}.`, links: only([{ label: 'Open receivables', to: 'F04' }, { label: 'Open customers', to: 'R03' }]).slice(0, 1) }
    }
    if (/low|reorder|out of stock/.test(q)) {
      const low = partsStore.get().filter(p => p.qty - p.res <= ((p as { min?: number }).min ?? st.lowStock))
      return { text: low.length ? `${n(low.length, 'part')} at or below the reorder level: ${list(low.slice(0, 4).map(p => p.name))}${low.length > 4 ? ' and more' : ''}.` : 'No part is low.', links: only([{ label: 'Open stock', to: 'ST01' }]) }
    }
    if (/jobs?\b/.test(q) && !/^open/.test(q)) {
      const open = mjobStore.get().filter(j => !['closed', 'declined'].includes(j.stage))
      return { text: open.length ? `With Anil now: ${open.map(j => `${j.id} on ${j.asset} (${STAGE_LABEL[j.stage].toLowerCase()})`).join('; ')}. The job board has the rest.` : 'Anil has no open jobs.', links: only([{ label: 'Open job board', to: 'W03' }]) }
    }
    const sup = supplierStore.get().find(s => q.includes(s.name.toLowerCase().split(' ').slice(0, 2).join(' ')))
    if (sup) return { text: `${sup.name}: ${sup.kind.toLowerCase()}, ${sup.orders ? `${sup.onTime}% on time` : 'no orders yet'}.`, links: only([{ label: 'Open supplier', to: 'CU01', opts: { focus: `supplier:${sup.id}` } }]) }
    const page = PAGES.find(p => p[0].test(q))
    if (page) return canOpen(role, page[1]) ? { text: `Here is ${page[2]}.`, links: [{ label: `Open ${page[2].toLowerCase()}`, to: page[1] }] } : { text: `Your role can’t open ${page[2].toLowerCase()}.` }
    return { text: 'I can’t answer that yet. Ask about a machine, a customer, free machines on a date, low parts, open jobs or approvals.' }
  }
  const send = (q: string) => { if (!q.trim()) return; const a = answer(q.trim()); setMsgs(m => [...m, { me: true, text: q.trim() }, a]); setText('') }

  const save = (i: number, d: Draft) => {
    const id = nextNo('Q', 180), me = asker(role)
    const exec = role === 're' ? me.by : d.customer.exec
    enquiryStore.set(x => [{ id, customer: d.customer.name, need: `${d.cls}${d.free.length ? ` · ${d.free[0]} is free` : ' · none free, hire in'}`, site: 'Not given yet', dates: `${fmtDay(d.from)} – ${fmtDay(d.to)}`, stage: 'Enquiry', follow: 'Today', exec, value: null, log: [['20 Jan 2027', `Created by ${me.by} with the assistant`]] }, ...x])
    logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Created enquiry with the assistant', rec: id, diff: `${d.cls} for ${d.customer.name}` })
    setMsgs(m => [...m.map((x, k) => (k === i ? { ...x, draft: undefined, done: `Saved as ${id}` } : x)), { text: `${id} is saved and assigned to ${exec}.`, links: [{ label: 'Open enquiries', to: 'R05' }] }])
  }
  const speak = () => {
    const w = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any }
    const R = w.SpeechRecognition ?? w.webkitSpeechRecognition
    if (!R) { ctx.toast('This browser has no voice input. Type instead.', 'warn'); return }
    const r = new R(); r.lang = ctx.lang === 'ar' ? 'ar-OM' : 'en-US'
    r.onresult = (e: any) => setText(e.results[0][0].transcript)
    r.onerror = () => ctx.toast('Nothing was heard. Try again or type.', 'warn')
    r.start()
  }

  // Drawn at the page root: inside the top bar its blur effect would cut the panel off.
  return createPortal(
    <div dir={ctx.lang === 'ar' ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex justify-end text-ink" role="dialog" aria-modal aria-label="Assistant">
      <div className="absolute inset-0 bg-[#111827]/30" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-[420px] flex-col bg-white shadow-2xl">
        <div className="flex items-start gap-3 border-b border-line p-5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-tint text-primary"><Sparkles className="h-4 w-4" /></span>
          <div className="min-w-0 flex-1"><h2 className="text-[16px] font-semibold">Assistant</h2><p className="text-[12px] text-muted">Prototype: rule-based answers from the sample records. No AI model is connected.</p></div>
          <button onClick={onClose} aria-label="Close assistant" className="rounded-lg p-1.5 text-muted hover:bg-page"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
          {msgs.length === 0 && <div className="space-y-2"><p className="text-[13px] text-muted">Try one of these:</p>{(ASK[role] ?? []).filter(a => st.assistant === 'actions' || !a.startsWith('New enquiry')).map(a => <button key={a} onClick={() => send(a)} className="block w-full rounded-[12px] border border-line px-3 py-2.5 text-start text-[14px] hover:bg-page">{a}</button>)}</div>}
          {msgs.map((m, i) => (
            <div key={i} className={m.me ? 'flex justify-end' : ''}>
              <div className={`max-w-[92%] rounded-[14px] px-3.5 py-2.5 text-[14px] ${m.me ? 'bg-primary text-white' : 'bg-page'}`}>
                <p>{m.text}</p>
                {m.draft && <div className="mt-3 rounded-[12px] border border-line bg-white p-3">
                  <dl className="space-y-1 text-[13px]">{([['Customer', m.draft.customer.name], ['Machine', m.draft.cls], ['From', fmtDay(m.draft.from)], ['To', fmtDay(m.draft.to)]] as const).map(r => <div key={r[0]} className="flex justify-between gap-3"><dt className="text-muted">{r[0]}</dt><dd className="text-end font-medium">{r[1]}</dd></div>)}</dl>
                  <div className="mt-3 flex gap-2"><Button size="sm" variant="primary" icon={<Check className="h-3.5 w-3.5" />} onClick={() => save(i, m.draft!)}>Create enquiry</Button><Button size="sm" onClick={() => setMsgs(x => x.map((y, k) => (k === i ? { ...y, draft: undefined, done: 'Not saved' } : y)))}>Cancel</Button></div>
                </div>}
                {m.done && <p className="mt-2 text-[12px] font-medium text-muted">{m.done}</p>}
                {m.links?.map(l => <button key={l.label} onClick={() => go(l)} className="mt-2 flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">{l.label}<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" /></button>)}
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
        <form onSubmit={e => { e.preventDefault(); send(text) }} className="flex items-center gap-2 border-t border-line p-4">
          <input autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Ask or type a request" aria-label="Message to assistant" className={inputCls} />
          {st.assistantVoice && <Button icon={<Mic className="h-4 w-4" />} onClick={speak}>Speak</Button>}
          <button type="submit" aria-label="Send" disabled={!text.trim()} className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-primary text-white disabled:opacity-40"><Send className="h-4 w-4 rtl:-scale-x-100" /></button>
        </form>
      </aside>
    </div>,
    document.body,
  )
}
