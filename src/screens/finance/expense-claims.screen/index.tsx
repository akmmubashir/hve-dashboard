import React, { useState } from 'react'
import { Plus, Receipt } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Modal, Field, inputCls, StateGate, type Tone } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { createStore, useStore, nextNo } from '../../../shared/affa/store'
import { raise, useApprovals, APPROVER_NAME, type Req } from '../../../shared/affa/approvals'
import { useSettings } from '../../../shared/affa/settings'
import { Attach } from '../../../shared/affa/registry'
import { logAudit } from '../../../shared/affa/auditLog'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>
type Claim = { id: string; by: string; date: string; what: string; cat: string; amount: number; job?: string; receipt: boolean; s: 'check' | 'sent' | 'ready' | 'paid' | 'returned'; req?: string; note?: string }
const claimStore = createStore<Claim[]>([
  { id: 'EXP-0117', by: 'Rajesh Kumar', date: '19 Jan', what: 'Taxi to Duqm breakdown', cat: 'Travel', amount: 38, job: 'JOB-0092', receipt: true, s: 'check' },
  { id: 'EXP-0116', by: 'Ahmed Al Balushi', date: '18 Jan', what: 'Client lunch, Nizwa Builders', cat: 'Meals', amount: 22.5, receipt: true, s: 'ready' },
  { id: 'EXP-0114', by: 'Maryam Al Zadjali', date: '14 Jan', what: 'Courier for urgent seals', cat: 'Courier', amount: 12, job: 'JOB-0092', receipt: true, s: 'paid' },
], 'claims')
const CATS = ['Travel', 'Fuel', 'Meals', 'Courier', 'Small tools', 'Other']
const LBL: Record<Claim['s'], [string, Tone]> = { check: ['Receipt check', 'amber'], sent: ['Waiting for approval', 'amber'], ready: ['Ready to pay', 'blue'], paid: ['Paid', 'green'], returned: ['Returned', 'red'] }
type F = 'all' | Claim['s']
/** A claim above the limit follows its approval request. */
const stage = (c: Claim, reqs: Req[]): Claim['s'] => {
  if (c.s !== 'sent') return c.s
  const r = reqs.find(x => x.id === c.req)
  return r?.status === 'approved' ? 'ready' : r?.status === 'rejected' || r?.status === 'correction' ? 'returned' : 'sent'
}

export default function F15Expenses(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  const reqs = useApprovals()
  const me = asker(ctx.role)
  const all = ['fm', 'gm', 'aud'].includes(ctx.role ?? 'fm')
  const finance = (ctx.role ?? 'fm') === 'fm'
  const rows = useStore(claimStore).filter(c => all || c.by === me.by)
  const [filter, setFilter] = useState<F>('all')
  const [sel, setSel] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [note, setNote] = useState('')
  const count = (s: Claim['s']) => rows.filter(c => stage(c, reqs) === s).length
  const shown = rows.filter(c => filter === 'all' || stage(c, reqs) === filter)
  const cur = rows.find(c => c.id === sel)
  const cs = cur && stage(cur, reqs)
  const own = cur?.by === me.by
  const put = (p: Partial<Claim>, msg: string, action: string) => { claimStore.set(x => x.map(c => (c.id === sel ? { ...c, ...p } : c))); logAudit({ who: me.byKey, name: me.by, kind: 'approval', action, rec: sel!, diff: omr(cur!.amount) }); setSel(null); setNote(''); ctx.toast(msg) }

  return (
    <Shell role="fm" active="expenses">
      <PageHeader title="Expense claims" sub={`${all ? 'Everyone’s claims' : 'Your own claims'}. Up to ${omr(st.expenseLimit)} needs a receipt check only; above it, an approval first.`}
        actions={ctx.role !== 'aud' && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>New claim</Button>} />
      <StateGate state={state} emptyTitle="No claims" emptyText="Claims appear here once someone submits one.">
        <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4"><CountChips<F> value={filter} onChange={setFilter} items={[{ value: 'all', label: 'All', count: rows.length }, ...(Object.keys(LBL) as Claim['s'][]).map(k => ({ value: k as F, label: LBL[k][0], count: count(k) }))]} /></div>
          {shown.length === 0 ? <NoMatch text={rows.length ? 'No claims at this stage.' : 'You have no claims yet.'} onClear={() => setFilter('all')} /> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-[14px]">
              <THead cols={['Claim', 'By', 'For', 'Type', 'Amount', 'Status']} end={['Amount']} />
              <tbody>{shown.map(c => { const s = stage(c, reqs); return (
                <tr key={c.id} onClick={() => setSel(c.id)} className="h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60"><td className="px-4 ps-6"><b>{c.id}</b><span className="block text-[12px] text-muted">{c.date}</span></td><td className="px-4">{c.by}</td><td className="px-4">{c.what}{c.job && <span className="block text-[12px] text-muted">{c.job}</span>}</td><td className="px-4 text-muted">{c.cat}</td><td className="tabular px-4 text-end">{omr(c.amount)}</td><td className="px-4 pe-6"><Pill tone={LBL[s][1]}>{LBL[s][0]}</Pill></td></tr>
              ) })}</tbody>
            </table></div>
          )}
        </Card>
      </StateGate>

      <Drawer open={!!cur} onClose={() => { setSel(null); setNote('') }} title={cur?.id ?? ''} sub={cur && `${cur.by} · ${cur.date}`} footer={cur && finance && <>
        {cs === 'check' && !own && <><Button disabled={!note.trim()} onClick={() => put({ s: 'returned', note: note.trim() }, `${cur.id} returned to ${cur.by}.`, 'Returned expense claim')}>Return</Button><Button variant="success" onClick={() => put({ s: 'ready' }, `${cur.id} is ready to pay.`, 'Checked expense claim')}>Receipt is correct</Button></>}
        {cs === 'ready' && !own && <Button variant="success" onClick={() => put({ s: 'paid' }, `${cur.id} paid from petty cash · ${omr(cur.amount)} posted to ${cur.cat}${cur.job ? ` and charged to ${cur.job}` : ''}.`, 'Paid expense claim')}>Pay from petty cash</Button>}
      </>}>
        {cur && <>
          <Facts rows={[['For', cur.what], ['Type', cur.cat], ['Amount', omr(cur.amount)], ['Job', cur.job ?? 'None'], ['Receipt', 'Attached'], ['Status', <Pill key="s" tone={LBL[cs!][1]}>{LBL[cs!][0]}</Pill>], ...(cur.req ? [['Approval', cur.req] as [string, string]] : [])]} />
          {cur.note && <p className="mt-4 rounded-[12px] bg-workshop-tint px-4 py-3 text-[13px] text-workshop-ink">{cur.note}</p>}
          {finance && cs === 'check' && !own && <div className="mt-5"><Field label="Note if you return it"><input value={note} onChange={e => setNote(e.target.value)} className={inputCls} /></Field></div>}
          {finance && own && cs !== 'paid' && <p className="mt-4 text-[13px] text-muted">This is your own claim, so someone else checks and pays it.</p>}
        </>}
      </Drawer>

      {adding && <ClaimModal limit={st.expenseLimit} onClose={() => setAdding(false)} onSave={c => {
        const id = nextNo('EXP', 118), over = c.amount > st.expenseLimit || ctx.role === 'fm'
        const boss = ctx.role === 're' ? 'rm' as const : ctx.role === 'ps' ? 'wm' as const : ctx.role === 'gm' ? 'fm' as const : 'gm' as const
        const r = over ? raise({ ...me, type: 'Expense claim', title: `${id}: ${c.what}`, approver: boss, amount: c.amount, amountLabel: omr(c.amount), route: ctx.role === 'fm' && c.amount <= st.expenseLimit ? 'Finance can’t check its own claims, so it goes to the GM.' : `Above the ${omr(st.expenseLimit)} limit in Policy settings.`, reason: `${c.cat}${c.job ? ` · ${c.job}` : ''}`, evidence: 'Receipt attached', to: 'F15', link: `claim:${id}`, approved: `Approved. Finance can pay ${id}.`, rejected: `Rejected. ${id} went back to ${me.by}.` }) : null
        claimStore.set(x => [{ ...c, id, by: me.by, date: '20 Jan', receipt: true, s: r ? 'sent' : 'check', req: r?.id }, ...x])
        setAdding(false); setFilter('all'); ctx.toast(r ? `${id} sent to ${APPROVER_NAME[r.approver]} for approval.` : `${id} sent to Finance for a receipt check.`)
      }} />}
    </Shell>
  )
}

function ClaimModal({ limit, onClose, onSave }: { limit: number; onClose: () => void; onSave: (c: Pick<Claim, 'what' | 'cat' | 'amount' | 'job'>) => void }) {
  const [what, setWhat] = useState(''), [cat, setCat] = useState('Travel'), [amt, setAmt] = useState(''), [job, setJob] = useState(''), [receipt, setReceipt] = useState(false), [tried, setTried] = useState(false)
  const n = Number(amt), okAmt = amt !== '' && n > 0
  const save = () => { setTried(true); if (what.trim() && okAmt && receipt) onSave({ what: what.trim(), cat, amount: n, job: job || undefined }) }
  return (
    <Modal open onClose={onClose} title="New expense claim" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Submit claim</Button></>}>
      <div className="space-y-4">
        <Field label="What was it for" required error={tried && !what.trim() ? 'Enter what you paid for.' : undefined}><input value={what} onChange={e => setWhat(e.target.value)} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" required><Select value={cat} onChange={e => setCat(e.target.value)} className={inputCls}>{CATS.map(c => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Amount (OMR)" required error={tried && !okAmt ? 'Enter an amount above zero.' : undefined} hint={okAmt && n > limit ? 'Above the limit: it needs approval first.' : undefined}><input value={amt} onChange={e => setAmt(e.target.value)} inputMode="decimal" className={inputCls} /></Field>
        </div>
        <Field label="Job or contract"><Select value={job} onChange={e => setJob(e.target.value)} className={inputCls}><option value="">None</option>{['JOB-0092', 'JOB-0088', 'CT-2027-0142', 'CT-2027-0139'].map(j => <option key={j}>{j}</option>)}</Select></Field>
        <Attach on={receipt} onClick={() => setReceipt(!receipt)} label="Attach the receipt" done="Receipt attached" />
        {tried && !receipt && <p className="flex gap-1.5 text-[12px] text-alert"><Receipt className="h-3.5 w-3.5" />A receipt is required.</p>}
      </div>
    </Modal>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] } }
