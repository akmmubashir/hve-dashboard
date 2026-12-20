// The assistant's brain. There is no AI model behind it: it reads the sample records, understands what is asked by scoring
// intents, remembers what the conversation is about ("its service", "and their invoices") and prepares actions the person confirms.
// Everything it says comes from records the role may open.
import type { Role, ScreenKey, NavOpts, Flags } from './context'
import { canOpen } from './context'
import { omr } from './data'
import { vehicleStore, customerStore, supplierStore, type CustomerRec, type Vehicle } from './registry'
import { partsStore } from './parts'
import { mjobStore, STAGE_LABEL } from './mechanicJob'
import { approvalStore, inboxCount } from './approvals'
import { gmDoneStore } from './approvals'
import { ORDER_ROWS } from './rentalData'
import { allInvoices } from './invoices'
import { billingPlanStore } from './billingPlan'
import { payState } from './payments'
import { hireStore } from './hires'
import { enquiryStore } from './enquiries'
import { PAGES, CLS, TODAY, DAY, fmtDay, parseDates, freeMachines, findCustomer, list, n, brief } from './assistantKit'

export type Link = { label: string; to: ScreenKey; opts?: NavOpts }
export type Draft = { cls: string; customer: CustomerRec; from: number; to: number; free: string[] }
/** A guided question with answer chips, like the cards in the design. The person can tap, or just type the answer. */
export type Flow = { kind: 'enquiry'; cls?: string; customer?: CustomerRec; from?: number; to?: number }
export type Reply = {
  text: string; say?: string
  rows?: [string, string][]
  table?: { head: string[]; rows: string[][] }
  links?: Link[]; chips?: string[]; draft?: Draft; flow?: Flow
}
export type Memory = { vehicle?: Vehicle; customer?: CustomerRec; topic?: string; flow?: Flow | null; lastText?: string; lastSay?: string }
export type Env = { role: Role; name: string; flags: Flags; mode: 'off' | 'answers' | 'actions' }

const money = (r: Role) => r === 'gm' || r === 'fm'
const only = (role: Role, links: Link[]) => links.filter(l => canOpen(role, l.to))
const first = (s: string) => s.split(' ')[0]
const days = (d: string) => { const m = /(\d{1,2}) (\w{3}) (\d{4})/.exec(d); return m ? Math.round((Date.UTC(Number(m[3]), ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[2].toLowerCase()), Number(m[1])) - TODAY) / DAY) : 9999 }
const STATUS_WORD: Record<string, string> = { onrent: 'on rent', available: 'available', workshop: 'in the workshop', breakdown: 'broken down', pending: 'waiting for a decision', reserved: 'reserved' }

/** Chips the person can tap to start, by role. */
export const STARTERS: Partial<Record<Role, string[]>> = {
  gm: ['Brief me', 'What is waiting for me?', 'Which machines lose money?', 'Who is overdue?', 'Fleet status'],
  fm: ['Who is overdue?', 'Payments due', 'Draft invoices', 'What is waiting for me?'],
  rm: ['Returns due this week', 'Which excavators are free 25 to 28 Jan?', 'New enquiry', 'What is waiting for me?'],
  re: ['New enquiry', 'Which forklifts are free 25 to 28 Jan?', 'Returns due this week', 'Where is EX-024?'],
  wm: ['Which jobs are open?', 'Which parts are low?', 'Service due soon', 'What is waiting for me?'],
  ps: ['Which parts are low?', 'What is waiting for me?', 'Do we have hydraulic hose?', 'Open suppliers'],
  admin: ['Open policy settings', 'Open users', 'What can you do?'],
}
/** The four tiles on the home screen. */
export const TILES: Record<string, { emoji: string; title: string; sub: string; ask: string; need?: (r: Role) => boolean }[]> = {
  all: [
    { emoji: '🔎', title: 'Find a machine', sub: 'status, service, profit', ask: 'Fleet status' },
    { emoji: '📅', title: 'Free on a date', sub: 'who can I hire out', ask: 'Which excavators are free 25 to 28 Jan?' },
    { emoji: '📝', title: 'New enquiry', sub: 'I fill it in with you', ask: 'New enquiry', need: r => ['gm', 'rm', 're'].includes(r) },
    { emoji: '✅', title: 'What needs me', sub: 'approvals and actions', ask: 'What is waiting for me?' },
    { emoji: '💰', title: 'Money', sub: 'overdue, payments, invoices', ask: 'Who is overdue?', need: r => ['gm', 'fm', 'rm'].includes(r) },
    { emoji: '🛠️', title: 'Workshop', sub: 'jobs, parts, scrap', ask: 'Which jobs are open?', need: r => ['gm', 'wm', 'ps', 'rm'].includes(r) },
  ],
}

const fleetCounts = () => { const m: Record<string, number> = {}; for (const v of vehicleStore.get()) m[v.status] = (m[v.status] ?? 0) + 1; return m }

/** “EX-024”, “ex24”, “ex 24” and “excavator 24” all find the machine, as long as the prefix is one the fleet uses. */
export function findVehicle(q: string): Vehicle | undefined {
  const all = vehicleStore.get(), prefixes = new Set(all.map(v => v.id.split('-')[0].toLowerCase()))
  for (const m of q.matchAll(/\b([a-z]{2,3})[\s-]?(\d{1,3})\b/g)) {
    if (!prefixes.has(m[1])) continue
    const id = `${m[1]}-${m[2].padStart(3, '0')}`
    const v = all.find(x => x.id.toLowerCase() === id); if (v) return v
  }
  return undefined
}
/** Words the person might use for a machine class, a customer or a machine number. Used to resolve "it", "that machine", "them". */
function entities(q: string, mem: Memory) {
  let vehicle = findVehicle(q)
  let customer = findCustomer(q)
  const ref = /\b(it|its|that machine|this machine|that one)\b/.test(q), they = /\b(they|them|their|that customer)\b/.test(q)
  if (!vehicle && ref && mem.vehicle) vehicle = mem.vehicle
  if (!customer && they && mem.customer) customer = mem.customer
  return { vehicle, customer, cls: CLS.find(c => c[0].test(q))?.[1], dates: parseDates(q) }
}

export function draftReply(env: Env, mem: Memory, p: NonNullable<Memory['flow']>): Reply {
  const missing = [!p.cls && 'the machine', !p.customer && 'the customer', (!p.from || !p.to) && 'the dates'].filter(Boolean) as string[]
  if (missing.length) { mem.flow = p; return { text: `I still need ${list(missing)}.`, flow: p } }
  if (p.from! < TODAY) { mem.flow = { ...p, from: undefined, to: undefined }; return { text: 'The start date is in the past. Which dates do you need?', flow: mem.flow } }
  if (p.to! < p.from!) { mem.flow = { ...p, from: undefined, to: undefined }; return { text: 'The end date is before the start. Which dates do you need?', flow: mem.flow } }
  mem.flow = null
  const free = freeMachines(p.cls!, p.from!, p.to!)
  const held = p.customer!.credit === 'hold' ? ` ${p.customer!.name} is on credit hold, so it can’t become a rental until Finance releases it.` : ''
  const say = `${free.length ? `${brief(free)} ${free.length === 1 ? 'is' : 'are'} free on those dates.` : `No ${p.cls!.toLowerCase()} is free on those dates; hiring one in is possible.`}${held}`
  const spoken = free.length > 3 ? `${free.length} ${p.cls!.toLowerCase()}s are free on those dates, starting with ${free[0]}.${held}` : say
  return { text: `${say} Check this before I save it:`, say: `${spoken} Please check the details and confirm.`, draft: { cls: p.cls!, customer: p.customer!, from: p.from!, to: p.to!, free } }
}

type Handler = { score: (q: string, e: ReturnType<typeof entities>) => number; run: (q: string, e: ReturnType<typeof entities>, env: Env, mem: Memory) => Reply }
const has = (q: string, re: RegExp) => (re.test(q) ? 1 : 0)

const HANDLERS: Record<string, Handler> = {
  help: {
    score: q => has(q, /what can you|help me|\bhelp\b|capabilit|what do you do|how do you work/) * 9,
    run: (_q, _e, env) => ({ text: `I can look things up, open screens and prepare records for you. Ask in plain words, type or use the microphone.${env.mode === 'actions' ? ' I can also start a new enquiry and fill it in with you.' : ''}`, say: 'I can look things up, open screens and prepare records. Just ask.', rows: [['Machines', 'where is EX-024, which are free, which lose money, service due'], ['Customers', 'who is overdue, credit holds, a customer’s orders'], ['Rental', 'returns due, orders ending, new enquiry'], ['Money', 'payments due, draft invoices, unbilled hours'], ['Workshop', 'open jobs, low parts, find a part, scrap waiting']], chips: STARTERS[env.role]?.slice(0, 3) }),
  },
  hello: {
    score: q => has(q, /^(hi|hello|hey|salam|marhaba|good (morning|afternoon|evening))\b/) * 10,
    run: (_q, _e, env) => ({ text: `Hello ${first(env.name)}. What would you like to know?`, chips: STARTERS[env.role]?.slice(0, 3) }),
  },
  thanks: {
    score: q => has(q, /^(thanks|thank you|shukran|great|perfect|ok thanks|cool)\b/) * 10,
    run: (_q, _e, env) => ({ text: 'Any time. Anything else?', chips: STARTERS[env.role]?.slice(0, 2) }),
  },
  enquiry: {
    score: q => has(q, /new enquiry|create (an? )?enquiry|log an? enquiry|enquiry for|new quote|book (a|an|the)\b/) * 10,
    run: (q, e, env, mem) => {
      if (env.mode === 'answers') return { text: 'Policy settings let me answer only, not create records.', links: only(env.role, [{ label: 'Enquiries', to: 'R05' }]) }
      if (!['gm', 'rm', 're'].includes(env.role)) return { text: 'Your role can’t create enquiries. A Rental Executive or the Rental Manager can.' }
      void q
      return draftReply(env, mem, { kind: 'enquiry', cls: e.cls, customer: e.customer, from: e.dates[0], to: e.dates[1] })
    },
  },
  approvals: {
    score: q => has(q, /waiting|approv|need(s)? me|my (inbox|tasks)|to do|pending/) * 8,
    run: (_q, _e, env) => {
      const c = inboxCount(env.role, approvalStore.get(), gmDoneStore.get(), env.flags)
      const mine = approvalStore.get().filter(r => r.status === 'waiting' && r.approver === env.role).slice(0, 4)
      return { text: c ? `${n(c, 'request')} waiting for your decision.` : 'Nothing is waiting for you. You are all caught up.', say: c ? `${c} requests are waiting for your decision.` : 'Nothing is waiting for you.', table: mine.length ? { head: ['Request', 'Amount', 'From'], rows: mine.map(r => [r.title, r.amountLabel, r.by]) } : undefined, links: only(env.role, [{ label: 'Open approvals', to: 'G04' }]) }
    },
  },
  fleet: {
    score: q => has(q, /fleet (status|summary|overview)|how many (machines|vehicles|units)|machines? (status|count)|what.s (on rent|available)/) * 9,
    run: (_q, _e, env) => {
      const m = fleetCounts(), tot = vehicleStore.get().length
      return { text: `${tot} machines in the fleet.`, say: `There are ${tot} machines. ${m.onrent ?? 0} on rent, ${m.available ?? 0} available, ${m.workshop ?? 0} in the workshop.`, rows: Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, c]) => [STATUS_WORD[k] ?? k, String(c)] as [string, string]), links: only(env.role, [{ label: 'Open fleet', to: 'G03' }]), chips: ['Which machines lose money?', 'Service due soon'] }
    },
  },
  vehicle: {
    score: (_q, e) => (e.vehicle ? 8 : 0),
    run: (q, e, env, mem) => {
      const v = e.vehicle!; mem.vehicle = v
      const ask = /profit|money|earn|revenue|roi|cost/.test(q), svc = /service|maintenance|repair/.test(q), ins = /insur|certificate|expire/.test(q)
      const rows: [string, string][] = ask && money(env.role) ? [['Revenue', omr(v.rev)], ['Cost', omr(v.cost)], ['Profit', omr(v.rev - v.cost)], ['Utilisation', `${v.util}%`]] : svc ? [['Next service', v.service.label + (v.service.overdue ? ' · overdue' : '')], ['Repairs', `${v.repairs} (${v.repairsYear} this year)`], ['Downtime', `${v.down} days`]] : ins ? [['Insurance expires', v.insurance], ['Inspection certificate', v.cert]] : [['Status', STATUS_WORD[v.status] ?? v.status], ['Where', v.where], ['Next service', v.service.label], ['Utilisation', `${v.util}%`], ...(money(env.role) && v.own === 'Owned' ? [['Profit to date', omr(v.profit ?? 0)] as [string, string]] : [])]
      return { text: ask && !money(env.role) ? 'Profit figures are not shown to your role.' : `${v.id} · ${v.name}`, say: `${v.id} ${v.name}: ${v.where}. Service ${v.service.label}.`, rows: ask && !money(env.role) ? undefined : rows, links: only(env.role, [{ label: `Open ${v.id}`, to: 'V01', opts: { focus: v.id } }]), chips: [`Service for ${v.id}`, `Profit of ${v.id}`, `Insurance for ${v.id}`].filter(c => !c.toLowerCase().includes(svc ? 'service' : ask ? 'profit' : ins ? 'insurance' : '~')) }
    },
  },
  free: {
    score: (q, e) => (e.cls && /free|available|any|which|have|spare/.test(q) ? 8 : 0),
    run: (_q, e, env) => {
      const from = e.dates[0] ?? TODAY, to = e.dates[1] ?? from, free = freeMachines(e.cls!, from, to)
      const when = from === to ? `on ${fmtDay(from)}` : `from ${fmtDay(from)} to ${fmtDay(to)}`
      return { text: `${free.length ? `${brief(free)} ${free.length === 1 ? 'is' : 'are'} free` : `No ${e.cls!.toLowerCase()} is free`} ${when}.`, say: free.length > 3 ? `${free.length} ${e.cls!.toLowerCase()}s are free ${when}, starting with ${free[0]}.` : undefined, links: only(env.role, [{ label: 'Open calendar', to: 'R10' }]), chips: free.length && ['gm', 'rm', 're'].includes(env.role) ? [`New enquiry for ${e.cls!.toLowerCase()}, ${fmtDay(from).slice(0, 6)} to ${fmtDay(to).slice(0, 6)}`] : undefined }
    },
  },
  losing: {
    score: q => has(q, /lose|loss|losing|unprofitable|not profitable|worst/) * 9,
    run: (_q, _e, env) => {
      if (!money(env.role)) return { text: 'Profit figures are not shown to your role.' }
      const bad = vehicleStore.get().filter(x => (x.profit ?? 0) < 0)
      return { text: bad.length ? `${n(bad.length, 'machine')} with a loss to date.` : 'No machine is losing money.', table: bad.length ? { head: ['Machine', 'Profit', 'Utilisation'], rows: bad.map(b => [`${b.id} ${b.name}`, omr(b.profit ?? 0), `${b.util}%`]) } : undefined, links: only(env.role, [{ label: 'Open fleet health', to: 'W09', opts: { focus: 'flagged' } }]) }
    },
  },
  best: {
    score: q => has(q, /best|top|most profitable|earn(s|ing) the most|highest/) * 8 * has(q, /machine|vehicle|unit|earn|profit|fleet/),
    run: (_q, _e, env) => {
      if (!money(env.role)) return { text: 'Profit figures are not shown to your role.' }
      const top = [...vehicleStore.get()].filter(v => v.profit != null).sort((a, b) => (b.profit ?? 0) - (a.profit ?? 0)).slice(0, 5)
      return { text: 'The five machines with the most profit to date.', table: { head: ['Machine', 'Profit', 'Utilisation'], rows: top.map(b => [`${b.id} ${b.name}`, omr(b.profit ?? 0), `${b.util}%`]) } }
    },
  },
  due: {
    score: q => has(q, /service due|due (for )?service|overdue service|needs? service|maintenance due|serviced? soon/) * 8,
    run: (_q, _e, env) => {
      const svc = vehicleStore.get().filter(v => v.service.overdue), ins = vehicleStore.get().filter(v => days(v.insurance) <= 45 || days(v.cert) <= 45)
      return { text: `${n(svc.length, 'machine')} overdue for service, ${n(ins.length, 'machine')} with insurance or inspection ending within 45 days.`, table: { head: ['Machine', 'Issue', 'When'], rows: [...svc.slice(0, 6).map(v => [v.id, 'Service overdue', v.service.label]), ...ins.slice(0, 6).map(v => [v.id, days(v.insurance) <= 45 ? 'Insurance' : 'Inspection', days(v.insurance) <= 45 ? v.insurance : v.cert])] }, links: only(env.role, [{ label: 'Open fleet health', to: 'W09' }]) }
    },
  },
  customer: {
    score: (q, e) => (e.customer && !/^open/.test(q) ? 8 : 0),
    run: (q, e, env, mem) => {
      const c = e.customer!; mem.customer = c
      const orders = ORDER_ROWS.filter(o => o.customer === c.name)
      const inv = allInvoices().filter(i => i.c === c.name && ['posted', 'overdue'].includes(i.g))
      if (/invoice|owe|bill/.test(q)) return { text: inv.length ? `${n(inv.length, 'open invoice')} for ${c.name}, ${omr(inv.reduce((a, i) => a + i.amt, 0))} before VAT.` : `${c.name} has no open invoice.`, table: inv.length ? { head: ['Invoice', 'Amount', 'Due'], rows: inv.slice(0, 5).map(i => [i.id, omr(i.amt), i.due]) } : undefined, links: only(env.role, [{ label: 'Open invoices', to: 'F03' }]) }
      return { text: c.name, say: `${c.name}: ${n(c.active, 'active order')}, ${c.credit === 'hold' ? 'on credit hold' : c.credit === 'watch' ? 'on credit watch' : 'credit is fine'}, ${omr(c.overdue)} overdue.`, rows: [['Active orders', String(c.active)], ['Credit', c.credit === 'hold' ? 'On hold' : c.credit === 'watch' ? 'On watch' : 'OK'], ['Limit used', `${omr(c.used)} of ${omr(c.limit)}`], ['Overdue', omr(c.overdue)], ['Owner', c.exec]], table: orders.length ? { head: ['Order', 'Machine', 'Ends'], rows: orders.slice(0, 4).map(o => [o.id, o.assets.join(', '), o.end]) } : undefined, links: only(env.role, [{ label: 'Open customer', to: 'CU01', opts: { focus: `customer:${c.id}` } }]), chips: [`Invoices for ${c.name.split(' ').slice(0, 2).join(' ')}`] }
    },
  },
  overdue: {
    score: q => has(q, /overdue|who owes|owe us|late pay|collect|receivable|debtors?/) * 8,
    run: (_q, _e, env) => {
      const late = customerStore.get().filter(c => c.overdue > 0).sort((a, b) => b.overdue - a.overdue)
      const total = late.reduce((a, c) => a + c.overdue, 0)
      return { text: `${n(late.length, 'customer')} overdue, ${omr(total)} in total.`, say: `${late.length} customers are overdue, ${omr(total)} in total. The largest is ${late[0]?.name}.`, table: { head: ['Customer', 'Overdue', 'Credit'], rows: late.slice(0, 5).map(c => [c.name, omr(c.overdue), c.credit === 'hold' ? 'Hold' : c.credit === 'watch' ? 'Watch' : 'OK']) }, links: only(env.role, [{ label: 'Open receivables', to: 'F04' }]) }
    },
  },
  hold: {
    score: q => has(q, /credit (hold|watch)|on hold|blocked customers?/) * 9,
    run: (_q, _e, env) => {
      const h = customerStore.get().filter(c => c.credit !== 'ok')
      return { text: `${n(h.length, 'customer')} on credit hold or watch.`, table: { head: ['Customer', 'Credit', 'Overdue'], rows: h.slice(0, 6).map(c => [c.name, c.credit === 'hold' ? 'Hold' : 'Watch', omr(c.overdue)]) }, links: only(env.role, [{ label: 'Open customers', to: 'R03' }]) }
    },
  },
  returns: {
    score: q => has(q, /return|ending|end soon|expir(e|ing) (order|contract)|finish(ing)? soon|due back/) * 8,
    run: (_q, _e, env) => {
      const rows = ORDER_ROWS.filter(o => o.expiring || o.status === 'overdue')
      return { text: rows.length ? `${n(rows.length, 'order')} ending soon or due back.` : 'No order ends in the next 7 days.', table: rows.length ? { head: ['Order', 'Customer', 'Ends'], rows: rows.slice(0, 6).map(o => [o.id, o.customer, o.end]) } : undefined, links: only(env.role, [{ label: 'Open returns', to: 'R20' }]) }
    },
  },
  orders: {
    score: q => has(q, /orders?|contracts?|direct hires?|on rent|rented out/) * 5,
    run: (_q, _e, env) => {
      const rows = [...hireStore.get().map(h => ({ id: h.ref, customer: h.customer, kind: 'Direct' })), ...ORDER_ROWS.filter(o => o.status === 'onrent').map(o => ({ id: o.id, customer: o.customer, kind: o.kind }))]
      return { text: `${n(rows.length, 'order')} are active or confirmed. Here are the latest.`, table: { head: ['Order', 'Customer', 'Type'], rows: rows.slice(0, 6).map(r => [r.id, r.customer, r.kind]) }, links: only(env.role, [{ label: 'Open orders', to: 'R08' }]) }
    },
  },
  payments: {
    score: q => has(q, /payments? due|collect|deposit|who (has )?paid|receipts?/) * 8,
    run: (_q, _e, env) => {
      const plans = billingPlanStore.get().map(p => ({ p, s: payState(p.ref) })).filter(x => x.s.nextDue > 0)
      return { text: plans.length ? `${n(plans.length, 'contract')} with a payment due, ${omr(plans.reduce((a, x) => a + x.s.nextDue, 0))} in total.` : 'No contract has a payment due.', table: plans.length ? { head: ['Contract', 'Customer', 'Due'], rows: plans.slice(0, 6).map(x => [x.p.ref, x.p.customer, omr(x.s.nextDue)]) } : undefined, links: only(env.role, [{ label: 'Open payments due', to: 'F16' }]) }
    },
  },
  invoices: {
    score: q => has(q, /draft invoice|unbilled|to invoice|invoices? (to|waiting)|not (yet )?invoiced/) * 9,
    run: (_q, _e, env) => {
      const draft = allInvoices().filter(i => i.g === 'draft'), unbilled = ORDER_ROWS.reduce((a, o) => a + (o.unbilled ?? 0), 0)
      return { text: `${n(draft.length, 'draft invoice')} to post, and ${omr(unbilled)} of hours not yet billed.`, rows: [['Draft invoices', String(draft.length)], ['Draft value', omr(draft.reduce((a, i) => a + i.amt, 0))], ['Unbilled hours', omr(unbilled)]], links: only(env.role, [{ label: 'Open invoices', to: 'F03' }]) }
    },
  },
  jobs: {
    score: q => has(q, /\bjobs?\b|workshop|mechanic|repairs?|breakdowns?/) * 6,
    run: (q, _e, env) => {
      const id = /job-?(\d{4})/.exec(q), all = mjobStore.get(), j = id && all.find(x => x.id === `JOB-${id[1]}`)
      if (j) return { text: `${j.id} on ${j.asset}: ${j.work}.`, rows: [['Stage', STAGE_LABEL[j.stage]], ['Priority', j.p], ['Operator', j.operator], ['Time worked', `${(j.minutes / 60).toFixed(1)} h`]], links: only(env.role, [{ label: 'Open job card', to: 'W14', opts: { focus: j.id } }]) }
      const open = all.filter(x => !['closed', 'declined'].includes(x.stage))
      return { text: open.length ? `${n(open.length, 'open job')} on the board.` : 'There are no open jobs.', table: open.length ? { head: ['Job', 'Machine', 'Stage'], rows: open.map(x => [x.id, x.asset, STAGE_LABEL[x.stage]]) } : undefined, links: only(env.role, [{ label: 'Open job board', to: 'W03' }]) }
    },
  },
  parts: {
    score: q => has(q, /parts?\b|stock|reorder|out of stock|spare|do we have|hose|filter|seal|bearing|pump|battery/) * 6,
    run: (q, _e, env) => {
      const stock = partsStore.get()
      const lowAsk = /\b(low|reorder|out of stock|running out)\b/.test(q)
      const find = (/(?:do we have|have we|find|search|stock of|any)\s+(.+?)\??$/.exec(q)?.[1] ?? (lowAsk ? '' : q.replace(/\b(parts?|stock|spares?|show|me|in|of)\b/g, ''))).replace(/\b(a|an|the|any|in stock)\b/g, '').trim()
      if (find && find.length > 2) {
        const hit = stock.filter(p => p.name.toLowerCase().includes(find) || p.no.toLowerCase().includes(find))
        return hit.length ? { text: `${n(hit.length, 'match', 'matches')} for “${find}”.`, table: { head: ['Part', 'In stock', 'Cost'], rows: hit.slice(0, 5).map(p => [p.name, String(p.qty), omr(p.cost)]) }, links: only(env.role, [{ label: 'Open stock', to: 'ST01' }]) } : { text: `I found no part matching “${find}”.`, links: only(env.role, [{ label: 'Open stock', to: 'ST01' }]) }
      }
      const low = stock.filter(p => p.qty - p.res <= ((p as { min?: number }).min ?? 2))
      return { text: low.length ? `${n(low.length, 'part')} at or below the reorder level.` : 'No part is low.', table: low.length ? { head: ['Part', 'Free', 'Cost'], rows: low.slice(0, 6).map(p => [p.name, String(p.qty - p.res), omr(p.cost)]) } : undefined, links: only(env.role, [{ label: 'Open stock', to: 'ST01' }]) }
    },
  },
  supplier: {
    score: q => (supplierStore.get().some(s => q.includes(s.name.toLowerCase().split(' ').slice(0, 2).join(' '))) ? 8 : 0),
    run: (q, _e, env) => {
      const s = supplierStore.get().find(x => q.includes(x.name.toLowerCase().split(' ').slice(0, 2).join(' ')))!
      return { text: `${s.name}: ${s.kind.toLowerCase()}, ${s.orders ? `${s.onTime}% on time` : 'no orders yet'}.`, links: only(env.role, [{ label: 'Open supplier', to: 'CU01', opts: { focus: `supplier:${s.id}` } }]) }
    },
  },
}


const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const sum = (x: number[]) => x.reduce((a, b) => a + b, 0)
const FLEET = () => vehicleStore.get()
const near = (d: string, k: number) => days(d) <= k

/** What deserves attention right now, ranked. Each line is a fact computed from the records, with a question that opens it up. */
export function insights(env: Env): { text: string; ask: string; weight: number }[] {
  const out: { text: string; ask: string; weight: number }[] = []
  const inbox = inboxCount(env.role, approvalStore.get(), gmDoneStore.get(), env.flags)
  if (inbox) out.push({ text: `${n(inbox, 'request')} waiting for your decision`, ask: 'What is waiting for me?', weight: 90 })
  const svc = FLEET().filter(v => v.service.overdue)
  if (svc.length && ['gm', 'wm', 'rm'].includes(env.role)) out.push({ text: `${n(svc.length, 'machine')} overdue for service: ${list(svc.slice(0, 3).map(v => v.id))}`, ask: 'Service due soon', weight: 80 })
  const late = customerStore.get().filter(c => c.overdue > 0)
  if (late.length && ['gm', 'fm', 'rm'].includes(env.role)) out.push({ text: `${omr(sum(late.map(c => c.overdue)))} overdue from ${n(late.length, 'customer')}`, ask: 'Who is overdue?', weight: 75 })
  const ending = ORDER_ROWS.filter(o => o.expiring || o.status === 'overdue')
  if (ending.length && ['gm', 'rm', 're'].includes(env.role)) out.push({ text: `${n(ending.length, 'order')} ending soon or overdue to return`, ask: 'Returns due this week', weight: 70 })
  const idle = FLEET().filter(v => v.status === 'available' && v.util < 40)
  if (idle.length && ['gm', 'rm', 're'].includes(env.role)) out.push({ text: `${n(idle.length, 'machine')} sitting idle with low use`, ask: 'Which machines are idle?', weight: 60 })
  const unb = sum(ORDER_ROWS.map(o => o.unbilled ?? 0))
  if (unb && ['gm', 'fm'].includes(env.role)) out.push({ text: `${omr(unb)} of hours not billed yet`, ask: 'Draft invoices', weight: 55 })
  const open = mjobStore.get().filter(j => !['closed', 'declined'].includes(j.stage))
  if (open.length && ['gm', 'wm', 'rm'].includes(env.role)) out.push({ text: `${n(open.length, 'job')} open in the workshop`, ask: 'Which jobs are open?', weight: 50 })
  const ins = FLEET().filter(v => near(v.insurance, 30) || near(v.cert, 30))
  if (ins.length && ['gm', 'wm'].includes(env.role)) out.push({ text: `${n(ins.length, 'machine')} with insurance or inspection ending within 30 days`, ask: 'Insurance expiring', weight: 45 })
  return out.sort((a, b) => b.weight - a.weight)
}

const MORE: Record<string, Handler> = {
  briefing: {
    score: q => has(q, /brief me|briefing|daily (summary|report)|summary of (the )?day|what.s (happening|going on|new)|good (morning|afternoon|evening)|catch me up|overview|how are we doing|how is (the )?business/) * 12,
    run: (_q, _e, env) => {
      const ins = insights(env)
      if (!ins.length) return { text: `All quiet, ${first(env.name)}. Nothing needs you right now.`, say: 'All quiet. Nothing needs you right now.' }
      const top = ins.slice(0, 5)
      const say = `Here is your day. ${top.slice(0, 3).map(i => i.text).join('. ')}.`
      return { text: `Here is where things stand, ${first(env.name)}.`, say, table: { head: ['Needs attention', ''], rows: top.map(i => [i.text, '→']) }, chips: top.slice(0, 3).map(i => i.ask) }
    },
  },
  idle: {
    score: q => has(q, /idle|under.?used|low utili[sz]ation|not (being )?used|sitting|standing|parked|which machines? (are )?available/) * 9,
    run: (_q, _e, env) => {
      const av = FLEET().filter(v => v.status === 'available').sort((a, b) => a.util - b.util)
      const low = av.filter(v => v.util < 40)
      return { text: av.length ? `${n(av.length, 'machine')} available now${low.length ? `, ${low.length} with use under 40%` : ''}.` : 'Every machine is out or in the workshop.', say: av.length ? `${av.length} machines are available. ${low.length ? `${low.length} of them are barely used, the lowest is ${low[0].id} at ${low[0].util} percent.` : ''}` : 'Nothing is idle.', table: av.length ? { head: ['Machine', 'Class', 'Use'], rows: av.slice(0, 6).map(v => [v.id, v.cls, `${v.util}%`]) } : undefined, links: only(env.role, [{ label: 'Open fleet', to: 'G03' }]) }
    },
  },
  utilisation: {
    score: q => has(q, /utili[sz]ation|how busy|fleet use|average use|usage rate/) * 9,
    run: (_q, _e, env) => {
      const all = FLEET(), avg = Math.round(sum(all.map(v => v.util)) / Math.max(1, all.length))
      const by: Record<string, number[]> = {}; for (const v of all) (by[v.cls] ??= []).push(v.util)
      const rows = Object.entries(by).map(([c, u]) => [c, `${Math.round(sum(u) / u.length)}%`, String(u.length)]).sort((a, b) => parseInt(b[1]) - parseInt(a[1]))
      return { text: `Fleet use averages ${avg}%.`, say: `Fleet use averages ${avg} percent. ${rows[0][0]} is the busiest at ${rows[0][1]}, and ${rows[rows.length - 1][0]} the quietest at ${rows[rows.length - 1][1]}.`, table: { head: ['Class', 'Use', 'Units'], rows }, links: only(env.role, [{ label: 'Open fleet health', to: 'W09' }]) }
    },
  },
  money: {
    score: q => has(q, /revenue|income|turnover|how much (did|have) we (make|earn)|total profit|fleet profit|margin|earnings/) * 8,
    run: (_q, _e, env) => {
      if (!money(env.role)) return { text: 'Revenue and profit figures are not shown to your role.' }
      const own = FLEET().filter(v => v.own === 'Owned'), rev = sum(own.map(v => v.rev)), cost = sum(own.map(v => v.cost)), prof = rev - cost
      const by: Record<string, number> = {}; for (const v of own) by[v.cls] = (by[v.cls] ?? 0) + (v.profit ?? v.rev - v.cost)
      const best = Object.entries(by).sort((a, b) => b[1] - a[1])
      return { text: `Owned fleet: ${omr(rev)} revenue, ${omr(prof)} profit (${pct(prof, rev)}% margin).`, say: `The owned fleet has earned ${omr(rev)}, with ${omr(prof)} profit, a ${pct(prof, rev)} percent margin. ${best[0][0]} earns the most.`, rows: [['Revenue', omr(rev)], ['Cost', omr(cost)], ['Profit', omr(prof)], ['Margin', `${pct(prof, rev)}%`]], table: { head: ['Class', 'Profit'], rows: best.slice(0, 5).map(([c, v]) => [c, omr(v)]) }, links: only(env.role, [{ label: 'Open profitability', to: 'G07' }]) }
    },
  },
  classes: {
    score: (q, e) => (e.cls && /how many|count|number of/.test(q) ? 9 : has(q, /by (class|type)|each class|breakdown of (the )?fleet/) * 8),
    run: (_q, e, env) => {
      const all = FLEET(), by: Record<string, { t: number; on: number; av: number; ws: number }> = {}
      for (const v of all) { const c = (by[v.cls] ??= { t: 0, on: 0, av: 0, ws: 0 }); c.t++; if (v.status === 'onrent') c.on++; else if (v.status === 'available') c.av++; else if (v.status === 'workshop' || v.status === 'breakdown') c.ws++ }
      const one = e.cls && by[e.cls]
      if (one) return { text: `${one.t} ${e.cls!.toLowerCase()}${one.t === 1 ? '' : 's'}: ${one.on} on rent, ${one.av} available, ${one.ws} in the workshop.`, say: `You have ${one.t} ${e.cls!.toLowerCase()}s. ${one.on} are on rent, ${one.av} available and ${one.ws} in the workshop.`, chips: [`Which ${e.cls!.toLowerCase()}s are free?`] }
      return { text: `${all.length} machines across ${Object.keys(by).length} classes.`, table: { head: ['Class', 'Total', 'On rent', 'Free'], rows: Object.entries(by).sort((a, b) => b[1].t - a[1].t).map(([c, x]) => [c, String(x.t), String(x.on), String(x.av)]) } }
    },
  },
  compare: {
    score: q => has(q, /compare|versus|\bvs\b|difference between/) * 11,
    run: (q, _e, env) => {
      const vs = q.split(/\band\b|\bvs\b|\bversus\b|\bwith\b|,/).map(x => findVehicle(x.trim())).filter(Boolean) as Vehicle[]
      if (vs.length < 2) return { text: 'Tell me two machines to compare, for example “compare EX-024 and EX-031”.' }
      const [a, b] = vs, m = money(env.role)
      const rows: string[][] = [['Status', STATUS_WORD[a.status] ?? a.status, STATUS_WORD[b.status] ?? b.status], ['Use', `${a.util}%`, `${b.util}%`], ['Downtime', `${a.down} d`, `${b.down} d`], ['Repairs', String(a.repairs), String(b.repairs)], ['Next service', a.service.label, b.service.label], ...(m ? [['Profit', omr(a.profit ?? a.rev - a.cost), omr(b.profit ?? b.rev - b.cost)]] : [])]
      const better = a.util === b.util ? '' : `${a.util > b.util ? a.id : b.id} is used more.`
      return { text: `${a.id} against ${b.id}.`, say: `${a.id} is at ${a.util} percent use and ${b.id} at ${b.util}. ${better}`, table: { head: ['', a.id, b.id], rows } }
    },
  },
  topCustomers: {
    score: q => has(q, /top customers?|biggest customers?|best customers?|largest customers?|main customers?|who (rents|hires) the most/) * 10,
    run: (_q, _e, env) => {
      const by: Record<string, { v: number; o: number }> = {}; for (const o of ORDER_ROWS) { const c = (by[o.customer] ??= { v: 0, o: 0 }); c.v += o.value; c.o++ }
      const top = Object.entries(by).sort((a, b) => b[1].v - a[1].v).slice(0, 5)
      return { text: `Your five biggest customers by order value.`, say: `${top[0][0]} is your biggest customer with ${omr(top[0][1].v)} across ${n(top[0][1].o, 'order')}. Then ${top[1]?.[0]} and ${top[2]?.[0]}.`, table: { head: ['Customer', 'Orders', 'Value'], rows: top.map(([c, x]) => [c, String(x.o), omr(x.v)]) }, links: only(env.role, [{ label: 'Open customers', to: 'R03' }]) }
    },
  },
  old: {
    score: q => has(q, /oldest|old machines?|aging|ageing|replace soon|end of life|oldest first/) * 9,
    run: (_q, _e, env) => {
      const old = [...FLEET()].sort((a, b) => a.year - b.year).slice(0, 5)
      return { text: `The five oldest machines, with what they have cost to repair.`, say: `The oldest is ${old[0].id}, from ${old[0].year}, with ${old[0].repairs} repairs on record.`, table: { head: ['Machine', 'Year', 'Repairs', 'Downtime'], rows: old.map(v => [v.id, String(v.year), String(v.repairs), `${v.down} d`]) }, links: only(env.role, [{ label: 'Open fleet health', to: 'W09' }]) }
    },
  },
  insuranceDue: {
    score: q => has(q, /insurance|inspection|certificate|expir/) * 7 * (has(q, /service/) ? 0 : 1),
    run: (_q, _e, env) => {
      const rows = FLEET().filter(v => near(v.insurance, 60) || near(v.cert, 60)).sort((a, b) => Math.min(days(a.insurance), days(a.cert)) - Math.min(days(b.insurance), days(b.cert)))
      return { text: rows.length ? `${n(rows.length, 'machine')} with insurance or inspection ending within 60 days.` : 'No insurance or inspection ends in the next 60 days.', say: rows.length ? `${rows.length} machines have paperwork ending soon. First is ${rows[0].id}.` : 'Nothing is ending in the next 60 days.', table: rows.length ? { head: ['Machine', 'Insurance', 'Inspection'], rows: rows.slice(0, 6).map(v => [v.id, v.insurance, v.cert]) } : undefined, links: only(env.role, [{ label: 'Open fleet', to: 'G03' }]) }
    },
  },
  pipeline: {
    score: q => has(q, /enquir(y|ies)|pipeline|leads?|follow.?ups?/) * 7 * (has(q, /new enquiry|create|log/) ? 0 : 1),
    run: (_q, _e, env) => {
      const mine = enquiryStore.get()
      return { text: mine.length ? `${n(mine.length, 'enquiry', 'enquiries')} created with the assistant or the form, newest ${mine[0].id} for ${mine[0].customer}.` : 'The enquiry list is on the Enquiries screen.', links: only(env.role, [{ label: 'Open enquiries', to: 'R05' }]), chips: ['New enquiry'] }
    },
  },
  repeat: {
    score: q => has(q, /^(again|repeat|say that again|what did you say|pardon|sorry)\b/) * 12,
    run: (_q, _e, _env, mem) => ({ text: mem.lastText ?? 'I have not said anything yet.', say: mem.lastSay ?? mem.lastText }),
  },
  shorter: {
    score: q => has(q, /^(shorter|summari[sz]e|in short|tl;?dr|just the number|short version)\b/) * 12,
    run: (_q, _e, _env, mem) => ({ text: mem.lastSay ?? mem.lastText ?? 'Ask me something first.', say: mem.lastSay ?? mem.lastText }),
  },
}
const ALL: Record<string, Handler> = { ...HANDLERS, ...MORE }
const SUGGEST: Record<string, string> = { fleet: 'Fleet status', approvals: 'What is waiting for me?', overdue: 'Who is overdue?', losing: 'Which machines lose money?', returns: 'Returns due this week', jobs: 'Which jobs are open?', parts: 'Which parts are low?', payments: 'Payments due', due: 'Service due soon' }

/** A customer whose name shares a word with the question, allowing a small spelling slip. */
function fuzzyCustomer(q: string): CustomerRec | undefined {
  const words = q.split(/[^a-z]+/).filter(w => w.length >= 4)
  const ed = (a: string, b: string): number => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length] }
  return customerStore.get().find(c => c.name.toLowerCase().split(/[^a-z]+/).filter(x => x.length >= 4).some(x => words.some(w => ed(w, x) <= (x.length > 6 ? 2 : 1))))
}
/** What is said aloud. A person would not read a table out; they would give the answer and the one or two facts that matter. */
export function speech(r: Reply): string {
  if (r.say) return r.say
  let t = r.text
  if (r.table && r.table.rows.length) {
    const rows = r.table.rows.slice(0, 3).map(x => x.filter(c => c && c !== '→').slice(0, 2).join(', '))
    t += ` ${r.table.rows.length > 3 ? 'The first three are' : 'They are'}: ${rows.join('; ')}.`
  } else if (r.rows && r.rows.length <= 5) t += ` ${r.rows.slice(0, 3).map(x => `${x[0]} ${x[1]}`).join('. ')}.`
  if (r.chips?.length === 1) t += ` Want me to ${r.chips[0].replace(/\?$/, '').toLowerCase()}?`
  return t
}
/** Reads one message and answers. Updates the memory so the next message can say “it” or “their invoices”. */
export function think(raw: string, env: Env, mem: Memory): Reply {
  const r = thinkRaw(raw, env, mem)
  const s = speech(r)
  if (!/^(again|repeat|say that again|what did you say|pardon|sorry|shorter|summari|in short|tl;?dr|just the number|short version)\b/i.test(raw.trim())) { mem.lastText = r.text; mem.lastSay = s }
  return { ...r, say: s }
}
function thinkRaw(raw: string, env: Env, mem: Memory): Reply {
  const q = raw.toLowerCase().trim().replace(/[?!.]+$/g, '')
  const e = entities(q, mem)
  // A guided question is open: a typed answer fills in what it can.
  if (mem.flow && !/^(open|what|who|which|where|how)\b/.test(q)) {
    const f = mem.flow
    return draftReply(env, mem, { ...f, cls: e.cls ?? f.cls, customer: e.customer ?? f.customer, from: e.dates[0] ?? f.from, to: e.dates[1] ?? f.to })
  }
  const page = PAGES.find(p => p[0].test(q))
  if (/^(open|go to|show me|take me to)\b/.test(q) && page) return canOpen(env.role, page[1]) ? { text: `Opening ${page[2].toLowerCase()}.`, links: [{ label: `Open ${page[2].toLowerCase()}`, to: page[1] }] } : { text: `Your role can’t open ${page[2].toLowerCase()}.` }
  const scored = Object.entries(ALL).map(([k, h]) => [k, h.score(q, e)] as const).filter(s => s[1] > 0).sort((a, b) => b[1] - a[1])
  if (scored.length) {
    const [k] = scored[0]
    mem.topic = k
    return ALL[k].run(q, e, env, mem)
  }
  // “And for …” / “what about …” keeps the last topic.
  if (mem.topic && /^(and|what about|how about|also)\b/.test(q) && ALL[mem.topic]) return ALL[mem.topic].run(q, e, env, mem)
  if (page) return canOpen(env.role, page[1]) ? { text: `Here is ${page[2]}.`, links: [{ label: `Open ${page[2].toLowerCase()}`, to: page[1] }] } : { text: `Your role can’t open ${page[2].toLowerCase()}.` }
  const guess = fuzzyCustomer(q)
  if (guess) { mem.customer = guess; return { text: `Did you mean ${guess.name}?`, say: `Did you mean ${guess.name}?`, chips: [`${guess.name}`] } }
  const tries = (STARTERS[env.role] ?? []).slice(0, 3)
  return { text: 'I didn’t catch that. I can look up machines, customers, free dates, money, jobs and parts, or open a screen. Try one of these.', say: 'I didn’t catch that. Try one of the suggestions.', chips: tries.length ? tries : Object.values(SUGGEST).slice(0, 3) }
}
