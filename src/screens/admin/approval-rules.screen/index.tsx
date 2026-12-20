import React, { useState } from 'react'
import { Lock, ArrowRight, Pencil, CalendarClock, Info } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Modal, Field, Tabs, inputCls } from '../../../shared/affa/ui'
import { THead, CountLink } from '../../../shared/affa/lists'
import { useAffa, asker } from '../../../shared/affa/context'
import { useStore } from '../../../shared/affa/store'
import { useSettings } from '../../../shared/affa/settings'
import { raise, useApprovals, gmDoneStore } from '../../../shared/affa/approvals'
import { RULES, ROUTE_ROLES, limitText, showLimit, ruleSchedule, useRuleVersions, useRoutes, withRoute, TODAY, type Rule } from '../../../shared/affa/rules'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>

export default function AD03ApprovalRules(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  const reqs = useApprovals()
  const done = useStore(gmDoneStore)
  const sched = useStore(ruleSchedule)
  const vers = useRuleVersions()
  const routes = useRoutes()
  const [edit, setEdit] = useState<Rule | null>(null)
  const admin = ctx.role === 'admin'
  const asked = (r: Rule) => (r.key ? reqs.find(q => q.status === 'waiting' && q.link?.startsWith(`rule:${r.key}:`)) : undefined)
  const isOpen = (id: string) => !done[id] && !(id === 'INV-2027-0298' && ctx.flags.amendmentApproved)

  return (
    <Shell role="admin" active="rules" context="AAFA Heavy Equipment LLC">
      <PageHeader title="Approval rules" sub="Who approves what, up to which amount. Changes take effect from a date and never re-route requests already open." />

      <StateGate state={state} emptyTitle="No approval rules" emptyText="Without rules every request goes to the GM.">
        <Card className="mb-6">
          <p className="mb-3 text-[14px] font-semibold">Fixed controls</p>
          <ul className="grid gap-2 text-[13px] md:grid-cols-3">
            {LOCKED.map(l => (
              <li key={l} className="flex gap-2 rounded-[12px] bg-slate-tint p-3 text-slate"><Lock className="mt-0.5 h-4 w-4 shrink-0" />{l}</li>
            ))}
          </ul>
        </Card>

        <Card pad={false}>
          {!admin && <p className="flex gap-2 border-b border-line px-5 py-3 text-[13px] text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0" />The Administrator changes limits here; you approve each change before it counts.</p>}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <THead cols={['Transaction', 'Route', 'Limits', 'Open now', 'Version', '']} end={[3]} />
              <tbody>
                {RULES.map(base => {
                  const r = withRoute(base, routes)
                  const n = r.open.filter(isOpen).length + reqs.filter(q => q.status === 'waiting' && q.type === r.name).length
                  const wait = asked(r), later = sched.find(s => s.key === r.key), ver = vers[r.name]
                  return (
                    <tr key={r.name} className="border-b border-line last:border-b-0">
                      <td className="px-5 py-4 font-medium">{r.name}</td>
                      <td className="px-5"><span className="flex flex-wrap items-center gap-1.5 text-[13px]">{r.route.map((s, i) => <React.Fragment key={s}>{i > 0 && <ArrowRight className="h-3.5 w-3.5 text-faint rtl:rotate-180" />}<Pill tone={i === r.route.length - 1 ? 'indigo' : 'grey'}>{s}</Pill></React.Fragment>)}</span></td>
                      <td className="tabular px-5 py-3 text-[13px] text-muted">
                        {limitText(r, st)}
                        {wait && <span className="mt-1 flex items-center gap-1 text-workshop-ink"><CalendarClock className="h-3.5 w-3.5" />New limit {showLimit(r, Number(wait.link!.split(':')[2]))} · {wait.id} with the GM</span>}
                        {later && <span className="mt-1 flex items-center gap-1 text-primary"><CalendarClock className="h-3.5 w-3.5" />{showLimit(r, later.value)} from {later.date}</span>}
                      </td>
                      <td className="px-5 text-end">{n ? (ctx.role === 'gm' ? <CountLink n={n} onClick={() => ctx.navigate('G04')} /> : n) : <span className="text-muted">0</span>}</td>
                      <td className="px-5 text-[13px] text-muted">v{ver?.v ?? r.v} · {ver?.since ?? '01 Jan 2027'}</td>
                      <td className="px-5 text-end">{admin && <Button size="sm" variant="ghost" disabled={!!wait || !!reqs.find(q => q.status === 'waiting' && q.link?.startsWith(`route:${encodeURIComponent(r.name)}:`))} icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEdit(r)}>Edit</Button>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </StateGate>
      {edit && <EditRule rule={edit} now={edit.key ? st[edit.key] : 0} onClose={() => setEdit(null)} onRoute={(first, above, date, reason) => {
        const r = raise({ ...asker(ctx.role), type: 'Approval rule change', title: `${edit.name}: route ${edit.route.join(' → ')} → ${first} → ${above}`, approver: 'gm', amount: 0, amountLabel: 'Route', route: 'Every change to an approval route needs the GM.', reason, evidence: 'Approval rules', to: 'AD03', link: `route:${encodeURIComponent(edit.name)}:${first}|${above}:${date}`,
          approved: `Approved. ${edit.name} now goes ${first} → ${above} from ${date}.`, rejected: `Rejected. ${edit.name} keeps its route.` })
        setEdit(null); ctx.toast(`${r.id} sent to Nasser Al Said. The old route counts until it is approved.`, 'info')
      }} onSend={(value, date, reason) => {
        const r = raise({ ...asker(ctx.role), type: 'Approval rule change', title: `${edit.name}: ${edit.first} limit ${showLimit(edit, st[edit.key!])} → ${showLimit(edit, value)}`, approver: 'gm', amount: 0, amountLabel: `${showLimit(edit, st[edit.key!])} → ${showLimit(edit, value)}`,
          route: 'Every change to an approval limit needs the GM.', reason, evidence: 'Approval rules', to: 'AD03', link: `rule:${edit.key}:${value}:${date}`,
          approved: `Approved. ${edit.first} approves ${edit.name.toLowerCase()} up to ${showLimit(edit, value)} from ${date}.`, rejected: `Rejected. The limit stays at ${showLimit(edit, st[edit.key!])}.` })
        setEdit(null); ctx.toast(`${r.id} sent to Nasser Al Said. The old limit counts until it is approved.`, 'info')
      }} />}
    </Shell>
  )
}

function EditRule({ rule, now, onClose, onSend, onRoute }: { rule: Rule; now: number; onClose: () => void; onSend: (value: number, date: string, reason: string) => void; onRoute: (first: string, above: string, date: string, reason: string) => void }) {
  const [what, setWhat] = useState(rule.key ? 'Limit' : 'Route')
  const [first, setFirst] = useState(rule.route[0])
  const [above, setAbove] = useState(rule.route[1])
  const [value, setValue] = useState(String(now))
  const [date, setDate] = useState(TODAY)
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const n = Number(value)
  const bad = value === '' || !(n >= 0) ? 'Enter 0 or more.' : rule.unit === 'pct' && n > 100 ? 'Enter 100% or less.' : n === now ? 'This is the limit today. Enter a different one.' : undefined
  const routeBad = first === above ? 'The first approver and the escalation must be different.' : first === rule.route[0] && above === rule.route[1] ? 'This is the route today. Pick a different one.' : undefined
  const send = () => { setTried(true); if (!reason.trim()) return; if (what === 'Route') { if (!routeBad) onRoute(first, above, date, reason.trim()) } else if (!bad) onSend(n, date, reason.trim()) }
  return (
    <Modal open onClose={onClose} title={`Change “${rule.name}”`} sub={rule.key ? `Today: ${rule.route.join(' → ')} · ${rule.first} up to ${showLimit(rule, now)}` : `Today: ${rule.route.join(' → ')} · ${rule.fixed}`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={send}>Send to GM</Button></>}>
      <div className="space-y-4">
        {rule.key && <Tabs tabs={['Limit', 'Route']} value={what} onChange={setWhat} />}
        {what === 'Route' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First approver" required><Select value={first} onChange={e => setFirst(e.target.value)} className={inputCls}>{ROUTE_ROLES.map(r => <option key={r[0]}>{r[0]}</option>)}</Select></Field>
            <Field label="If above their limit, goes to" required error={tried ? routeBad : undefined}><Select value={above} onChange={e => setAbove(e.target.value)} className={inputCls}>{ROUTE_ROLES.map(r => <option key={r[0]}>{r[0]}</option>)}</Select></Field>
            <Field label="Starts on" required><Select value={date} onChange={e => setDate(e.target.value)} className={inputCls}><option>{TODAY}</option><option>01 Feb 2027</option><option>01 Mar 2027</option></Select></Field>
          </div>
        ) : (<>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`New ${rule.first} limit (${rule.unit === 'pct' ? '%' : 'OMR'})`} required error={tried ? bad : undefined}><input value={value} onChange={e => setValue(e.target.value)} inputMode="decimal" className={inputCls} /></Field>
          <Field label="Starts on" required><Select value={date} onChange={e => setDate(e.target.value)} className={inputCls}><option>{TODAY}</option><option>01 Feb 2027</option><option>01 Mar 2027</option></Select></Field>
        </div>
        </>)}
        <Field label="Reason" required error={tried && !reason.trim() ? 'Say why. It stays in the history.' : undefined}><textarea value={reason} onChange={e => setReason(e.target.value)} className={`${inputCls} h-20 py-2`} /></Field>
        <p className="flex gap-2 rounded-[12px] bg-primary-tint px-3 py-2.5 text-[13px] text-primary-strong"><Info className="mt-0.5 h-4 w-4 shrink-0" />Requests already open keep the limit they were sent under.</p>
      </div>
    </Modal>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] } }

const LOCKED = [
  'No one approves a request they raised — it moves to the next approver.',
  'A request above the approver’s limit can only be forwarded, never approved.',
  'Splitting one purchase into smaller ones to stay under a limit is flagged in Audit.',
]
