import React, { useState } from 'react'
import { Truck, Check, TriangleAlert, MapPin } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Thumb, type Tone } from '../../../shared/affa/ui'
import { CountChips, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useView, ViewBar, ViewToggle, RecordCards } from '../../../shared/affa/view'
import { useAffa } from '../../../shared/affa/context'
import { useSaved } from '../../../shared/affa/store'
import { ASSETS, IMG, type AssetId } from '../../../shared/affa/data'
import { usePayState } from '../../../shared/affa/payments'
import { useHires } from '../../../shared/affa/hires'
import { usePayments } from '../../../shared/affa/payments'
import { useBillingPlans, advanceDue } from '../../../shared/affa/billingPlan'
import { FORMAL, LINES, DEFAULT_ALLOC, formalAllocStore } from '../../../shared/affa/formalKit'
import { OP_COLOR } from '../../../shared/affa/rentalData'

type Props = Partial<typeof args>
type F = 'today' | 'blocked' | 'transit' | 'delivered'

export default function R14Dispatch(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [done, setDone] = useSaved<string[]>('dispatched', [])
  const [sel, setSel] = useState<Job | null>(null)
  const [view, setView] = useView('dispatch', 'cards')
  // Flow 8: CT-2027-0151 joins the board once its vehicles are allocated. A mandatory deposit blocks it until Finance records the receipt.
  const depState = usePayState(FORMAL.contract)
  const formalJobs: Job[] = ctx.flags.formalStage === 'allocated' ? formalDispatch(ctx.flags.depositMandatory && !depState.depositIn) : []
  // Flow 1: the direct hire confirmed in R16 waits here for its truck.
  const plans = useBillingPlans(), hires = useHires(), payments = usePayments()
  const hireList = hires.length ? hires.map(h => ({ ref: h.ref, asset: h.asset, customer: h.customer, site: h.site })) : ctx.flags.directHireConfirmed ? [{ ref: 'DH-0391', asset: DH_JOB.asset as string, customer: DH_JOB.customer, site: DH_JOB.site }] : []
  const dhJobs: Job[] = hireList.map(h => {
    const plan = plans.find(p => p.ref === h.ref), got = payments.filter(p => p.ref === h.ref).reduce((a, p) => a + p.amt, 0)
    const job: Job = { ...DH_JOB, id: 'dh' + h.ref.slice(3), asset: h.asset, order: h.ref, customer: h.customer, site: h.site }
    return plan && plan.terms === 'upfront' && (plan.status === 'new' || got < advanceDue(plan)) ? { ...job, stage: 'blocked', block: `${h.ref} is paid up front. Dispatch waits for the payment. Finance records it on the contract.`, checks: [['Pre-dispatch check passed', true], ['Direct hire confirmed', true], ['Up-front payment not received', false]] } : job
  })
  const rows = [...dhJobs, ...formalJobs, ...JOBS].map(j => (done.includes(j.id) ? { ...j, stage: 'transit' as const } : j))
  const shown = rows.filter(j => (filter === 'today' ? j.stage !== 'delivered' : j.stage === filter))

  return (
    <Shell role="re" active="dispatch" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Dispatch" sub="Machines leaving the yard today. Nothing goes out without a passed pre-dispatch check and a confirmed order." />
      <StateGate state={state} emptyTitle="Nothing to dispatch today" emptyText="Confirmed orders starting tomorrow will show here from 16:00.">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <CountChips<F> value={filter} onChange={setFilter} items={[
            { value: 'today', label: 'To dispatch', count: rows.filter(j => j.stage !== 'delivered').length },
            { value: 'blocked', label: 'Blocked', count: rows.filter(j => j.stage === 'blocked').length, tone: 'alert' },
            { value: 'transit', label: 'In transit', count: rows.filter(j => j.stage === 'transit').length },
            { value: 'delivered', label: 'Delivered today', count: rows.filter(j => j.stage === 'delivered').length },
          ]} />
          <ViewToggle value={view} onChange={setView} />
        </div>
        {shown.length === 0 ? <Card><NoMatch text="Nothing in this view." onClear={() => setFilter('today')} /></Card> : view === 'list' ? (
          <Card pad={false}><div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[14px]">
              <thead><tr className="border-b border-line bg-page/60 text-[12px] text-muted">{['Machine', 'Order', 'Customer', 'Site · leaves', 'Checks', 'Operator', 'Stage', ''].map(h => <th key={h} className="px-4 py-3 text-start font-medium first:ps-6 last:pe-6">{h}</th>)}</tr></thead>
              <tbody>
                {shown.map(j => (
                  <tr key={j.id} onClick={() => setSel(j)} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                    <td className="px-4 ps-6"><span className="flex items-center gap-3"><Thumb src={ASSETS[j.asset as AssetId]?.img ?? IMG.backhoe} size={32} /><b>{j.asset}</b></span></td>
                    <td className="px-4 font-medium">{j.order}</td>
                    <td className="px-4 text-muted">{j.customer}</td>
                    <td className="px-4 text-[13px]">{j.site} · <span className="tabular">{j.time}</span></td>
                    <td className="px-4 text-[13px]">{j.checks.filter(c => c[1]).length}/{j.checks.length} passed</td>
                    <td className="px-4 text-[13px]">{j.op ?? <span className="text-muted">Equipment only</span>}</td>
                    <td className="px-4"><Pill tone={STG[j.stage].tone}>{STG[j.stage].label}</Pill></td>
                    <td className="px-4 pe-6 text-end">{j.stage === 'ready' ? <Button size="sm" variant="primary" icon={<Truck className="h-3.5 w-3.5" />} onClick={e => { e.stopPropagation(); setDone(d => [...d, j.id]); ctx.toast(`${j.asset} dispatched to ${j.site}.`) }}>Dispatch</Button> : j.stage === 'blocked' ? <Button size="sm" onClick={e => { e.stopPropagation(); setSel(j) }}>Resolve</Button> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div></Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.map(j => (
              <Card key={j.id} className="flex flex-col">
                <button onClick={() => setSel(j)} className="flex items-start gap-3 text-start">
                  <Thumb src={ASSETS[j.asset as AssetId]?.img ?? IMG.backhoe} size={40} />
                  <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{j.asset} → {j.order}</span><span className="block truncate text-[13px] text-muted">{j.customer}</span></span>
                  <Pill tone={STG[j.stage].tone}>{STG[j.stage].label}</Pill>
                </button>
                <p className="mt-3 flex items-center gap-1.5 text-[13px] text-muted"><MapPin className="h-3.5 w-3.5" />{j.site} · <span className="tabular">{j.time}</span></p>
                <ul className="mt-3 space-y-1.5 text-[13px]">
                  {j.checks.map(([label, ok]) => <li key={label} className={`flex items-center gap-2 ${ok ? '' : 'font-medium text-alert'}`}>{ok ? <Check className="h-3.5 w-3.5 text-finance" /> : <TriangleAlert className="h-3.5 w-3.5" />}{label}</li>)}
                </ul>
                <div className="mt-auto flex items-center gap-2 pt-4">
                  {j.op ? <span className="flex items-center gap-2 text-[13px]"><Avatar name={j.op} color={OP_COLOR[j.opKey ?? '']} size={24} />{j.op}</span> : <span className="text-[13px] text-muted">Equipment only</span>}
                  {j.stage === 'ready' && <Button size="sm" variant="primary" className="ms-auto" icon={<Truck className="h-3.5 w-3.5" />} onClick={() => { setDone(d => [...d, j.id]); ctx.toast(`${j.asset} dispatched to ${j.site}. Start meter and photos captured; billing starts on delivery.`) }}>Dispatch</Button>}
                  {j.stage === 'blocked' && <Button size="sm" className="ms-auto" onClick={() => setSel(j)}>Resolve</Button>}
                </div>
              </Card>
            ))}
          </div>
        )}
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel ? `${sel.asset} → ${sel.order}` : ''} sub={sel?.customer}
        footer={sel && <><Button onClick={() => ctx.navigate('V01')}>Vehicle 360</Button><Button variant="primary" onClick={() => (sel.order === FORMAL.contract ? ctx.navigate('R18') : ctx.navigate('R19', sel.order === 'DH-0391' ? { focus: 'DH-0391' } : undefined))}>Open order</Button></>}>
        {sel && <div className="space-y-4">
          {sel.block && <p className="rounded-[12px] bg-alert-tint px-4 py-3 text-[13px] text-alert-ink">{sel.block}</p>}
          <Facts rows={[['Site', sel.site], ['Leaves yard', sel.time], ['Transport', sel.transport], ['Operator', sel.op ?? 'Equipment only']]} />
        </div>}
      </Drawer>
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'today' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['today', 'blocked', 'transit', 'delivered'] },
}

const STG: Record<Job['stage'], { label: string; tone: Tone }> = { ready: { label: 'Ready', tone: 'green' }, blocked: { label: 'Blocked', tone: 'red' }, transit: { label: 'In transit', tone: 'blue' }, delivered: { label: 'Delivered', tone: 'grey' } }

type Job = { id: string; asset: AssetId | string; order: string; customer: string; site: string; time: string; transport: string; op?: string; opKey?: string; stage: 'ready' | 'blocked' | 'transit' | 'delivered'; checks: [string, boolean][]; block?: string }

const JOBS: Job[] = [
  { id: 'd1', asset: 'JCB-031', order: 'DH-0389', customer: 'Al Batinah Contracting LLC', site: 'Sohar Port Expansion', time: '06:30', transport: 'Low-bed LB-04 · driver Saeed', op: 'Sunil Thomas', opKey: 'sunil', stage: 'ready', checks: [['Pre-dispatch check passed', true], ['Order confirmed', true], ['Deposit not required', true]] },
  { id: 'd2', asset: 'EX-031', order: 'Q-0177', customer: 'Sohar Industrial Builders', site: 'Sohar Freezone Block C', time: '07:00', transport: 'Low-bed LB-02', op: 'Khalid Al Hinai', opKey: 'khalid', stage: 'blocked', checks: [['Pre-dispatch check passed', true], ['Quote not yet approved', false], ['Customer on credit hold', false]], block: 'Q-0177 awaits RM approval and the customer is on credit hold (OMR 2,310.000 overdue). Dispatch unlocks after both clear.' },
  { id: 'd3', asset: 'FL-008', order: 'DH-0388', customer: 'Nizwa Builders Est.', site: 'Nizwa Souq Car Park', time: '05:45', transport: 'Flatbed FB-07', stage: 'transit', checks: [['Pre-dispatch check passed', true], ['Start meter 1,887.0 · 2 photos', true]] },
  { id: 'd4', asset: 'RR-007', order: 'CT-2027-0128', customer: 'Batinah Coastal Road JV', site: 'Saham Bypass Km 14', time: '05:00', transport: 'Low-bed LB-01', stage: 'delivered', checks: [['Delivered 06:20 · signed by site engineer', true]] },
]

function formalDispatch(depositMandatory: boolean): Job[] {
  const checks: [string, boolean][] = [['Pre-dispatch check passed', true], ['Contract signed · LPO 4471', true], depositMandatory ? ['Deposit OMR 1,000.000 not received', false] : ['Deposit not required', true]]
  const block = depositMandatory ? `${FORMAL.contract} needs its OMR 1,000.000 deposit before anything leaves the yard. Finance records the payment on the contract; dispatch unlocks by itself.` : undefined
  const stage = depositMandatory ? 'blocked' as const : 'ready' as const
  return [
    ...LINES.map((l, i) => { const d = DEFAULT_ALLOC[l.id], al = formalAllocStore.get(); const opKey = al.op[l.id] ?? d?.op ?? '', op = al.opName[l.id] ?? d?.opName ?? '—'; const m = 6 * 60 + i * 30; return { id: `f${i + 1}`, asset: al.unit[l.id] ?? d?.unit ?? 'Assigned', order: FORMAL.contract, customer: FORMAL.customer, site: FORMAL.site, time: `${new Date(l.from).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, transport: i === 0 ? 'Low-bed LB-03 · Muscat → site' : `Low-bed LB-0${(i % 3) + 1}`, op, opKey, stage, checks, block } }),
  ]
}

const DH_JOB: Job = { id: 'dh391', asset: 'EX-019', order: 'DH-0391', customer: 'Al Batinah Contracting LLC', site: 'Sohar Port Expansion', time: '21 Jan 07:00', transport: 'Low-bed LB-02 · Muscat → Sohar', op: 'Khalid Al Hinai', opKey: 'khalid', stage: 'ready', checks: [['Pre-dispatch check passed', true], ['Direct hire confirmed', true], ['Deposit not required', true]] }
