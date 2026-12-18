import React, { useState } from 'react'
import { ClipboardCheck, EyeOff } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, StateGate, Breadcrumbs, inputCls } from '../../../shared/affa/ui'
import { THead } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useParts } from '../../../shared/affa/parts'
import { createStore, useStore, nextNo } from '../../../shared/affa/store'
import { raise, useApprovals, APPROVER_NAME } from '../../../shared/affa/approvals'
import { logAudit } from '../../../shared/affa/auditLog'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>
type Count = { id: string; date: string; by: string; lines: number; diffs: number; value: number; req?: string }
const countStore = createStore<Count[]>([{ id: 'SC-0012', date: '31 Dec 2026', by: 'Maryam Al Zadjali', lines: 14, diffs: 1, value: -38 }], 'counts')
const REASONS = ['Counted wrong before', 'Issued without record', 'Damaged', 'Missing', 'Found extra']

/** Blind count: the system quantity stays hidden until the counter submits, so nobody copies it. */
export default function ST06StockCount(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const parts = useParts()
  const reqs = useApprovals()
  const past = useStore(countStore)
  const [on, setOn] = useState(false)
  const [val, setVal] = useState<Record<string, string>>({})
  const [why, setWhy] = useState<Record<string, string>>({})
  const [checked, setChecked] = useState(false)
  const [err, setErr] = useState('')
  const filled = parts.filter(p => val[p.no] !== undefined && val[p.no] !== '')
  const valid = (v?: string) => v !== undefined && v !== '' && /^\d+$/.test(v)
  const diffs = parts.filter(p => valid(val[p.no]) && Number(val[p.no]) !== p.qty)
  const value = diffs.reduce((a, p) => a + (Number(val[p.no]) - p.qty) * p.cost, 0)
  const reset = () => { setOn(false); setVal({}); setWhy({}); setChecked(false); setErr('') }

  const check = () => {
    const bad = parts.find(p => !valid(val[p.no]))
    if (bad) { setErr(`Count every part; ${bad.no} is missing or not a whole number. Enter 0 if there are none.`); return }
    setErr(''); setChecked(true)
  }
  const submit = () => {
    if (diffs.some(p => !why[p.no])) { setErr('Choose a reason for every difference.'); return }
    const me = asker(ctx.role), id = nextNo('SC', 13)
    let req: string | undefined
    if (diffs.length) {
      const changes = encodeURIComponent(JSON.stringify(Object.fromEntries(diffs.map(p => [p.no, Number(val[p.no])]))))
      const r = raise({ ...me, type: 'Stock count difference', title: `${id}: ${diffs.length} part${diffs.length === 1 ? '' : 's'} differ from the system`, approver: 'fm', amount: Math.abs(value), amountLabel: omr(value, { sign: true }), route: 'Stock differences change the books, so the Finance Manager approves them.', reason: diffs.map(p => `${p.no} ${p.qty} → ${val[p.no]} (${why[p.no]})`).join('; '), evidence: 'Count sheet', to: 'ST06', link: `count:${id}:${changes}`, approved: `Approved. Stock now matches ${id} and ${omr(value, { sign: true })} is posted to stock adjustment.`, rejected: `Rejected. Stock stays as it was; count ${id} again.` })
      req = r.id
      ctx.toast(`${id} sent to ${APPROVER_NAME[r.approver]} as ${r.id}. Stock changes once it is approved.`, 'info')
    } else ctx.toast(`${id} closed: every part matches the system.`)
    countStore.set(x => [{ id, date: '20 Jan 2027', by: me.by, lines: parts.length, diffs: diffs.length, value, req }, ...x])
    logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Counted stock', rec: id, diff: `${diffs.length} differences · ${omr(value, { sign: true })}` })
    reset()
  }

  return (
    <Shell role="ps" active="count">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Stock', onClick: () => ctx.navigate('ST01') }, { label: 'Stock count' }]} />} title="Stock count" sub="Sohar main store"
        actions={on ? <><Button onClick={reset}>Cancel count</Button>{checked ? <><Button onClick={() => { setChecked(false); setErr('') }}>Count again</Button><Button variant="primary" onClick={submit}>{diffs.length ? 'Send differences for approval' : 'Close count'}</Button></> : <Button variant="primary" onClick={check}>Compare with system</Button>}</> : <Button variant="primary" icon={<ClipboardCheck className="h-4 w-4" />} onClick={() => setOn(true)}>Start count</Button>} />
      <StateGate state={state}>
        {on && <Card pad={false} className="mb-6">
          <div className="flex flex-wrap items-center gap-3 p-6 pb-4 text-[13px]">
            {checked ? <p className="font-medium">{diffs.length === 0 ? 'Everything matches.' : <>{diffs.length} difference{diffs.length === 1 ? '' : 's'} · {omr(value, { sign: true })}</>}</p> : <p className="flex items-center gap-2 text-muted"><EyeOff className="h-4 w-4" />System quantities stay hidden until you compare. {filled.length} of {parts.length} counted.</p>}
            {err && <p className="font-medium text-alert">{err}</p>}
          </div>
          <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-[14px]">
            <THead cols={checked ? ['Part', 'Bin', 'Counted', 'System', 'Difference', 'Reason'] : ['Part', 'Bin', 'Counted']} end={['System', 'Difference']} />
            <tbody>{parts.map(p => {
              const d = Number(val[p.no]) - p.qty
              return (
                <tr key={p.no} className={`h-14 border-b border-line last:border-b-0 ${checked && d ? 'bg-workshop-tint/40' : ''}`}>
                  <td className="px-4 ps-6"><p className="font-medium">{p.name}</p><p className="text-[12px] text-muted">{p.no}</p></td><td className="px-4 text-muted">{p.bin}</td>
                  <td className="px-4">{checked ? <span className="tabular">{val[p.no]}</span> : <input value={val[p.no] ?? ''} onChange={e => setVal({ ...val, [p.no]: e.target.value })} inputMode="numeric" aria-label={`Counted ${p.no}`} className={`${inputCls} !w-24`} />}</td>
                  {checked && <><td className="tabular px-4 text-end text-muted">{p.qty}</td><td className={`tabular px-4 text-end font-semibold ${d < 0 ? 'text-alert' : d > 0 ? 'text-finance-ink' : 'text-faint'}`}>{d > 0 ? `+${d}` : d || '—'}</td>
                    <td className="px-4 pe-6">{d !== 0 && <Select value={why[p.no] ?? ''} onChange={e => setWhy({ ...why, [p.no]: e.target.value })} aria-label={`Reason ${p.no}`} className={`${inputCls} !w-52`}><option value="">Choose…</option>{REASONS.map(r => <option key={r}>{r}</option>)}</Select>}</td></>}
                </tr>
              )
            })}</tbody>
          </table></div>
        </Card>}
        <Card pad={false}>
          <div className="p-6 pb-4"><CardHeader title="Past counts" /></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-[14px]">
            <THead cols={['Count', 'Date', 'By', 'Parts', 'Differences', 'Value', 'Status']} end={['Parts', 'Differences', 'Value']} />
            <tbody>{past.map(c => {
              const r = c.req ? reqs.find(x => x.id === c.req) : undefined
              return <tr key={c.id} className="h-14 border-b border-line last:border-b-0"><td className="px-4 ps-6 font-semibold">{c.id}</td><td className="px-4 text-muted">{c.date}</td><td className="px-4">{c.by}</td><td className="tabular px-4 text-end">{c.lines}</td><td className="tabular px-4 text-end">{c.diffs}</td><td className="tabular px-4 text-end">{omr(c.value, { sign: true })}</td><td className="px-4 pe-6">{!r || r.status === 'approved' ? <Pill tone="green">Closed</Pill> : r.status === 'rejected' ? <Pill tone="red">Rejected</Pill> : r.status === 'correction' ? <Pill tone="amber">Correction asked</Pill> : <Pill tone="amber">With Finance</Pill>}</td></tr>
            })}</tbody>
          </table></div>
        </Card>
      </StateGate>
    </Shell>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] } }
