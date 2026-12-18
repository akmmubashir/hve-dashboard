import React, { useState } from 'react'
import { Scale, Settings2, TriangleAlert } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Thumb, Modal, Field, inputCls, Segmented } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useVehicles, type Vehicle } from '../../../shared/affa/registry'
import { useSettings, type Settings } from '../../../shared/affa/settings'
import { createStore, useStore } from '../../../shared/affa/store'
import { raise, useApprovals, APPROVER_NAME } from '../../../shared/affa/approvals'

type Props = Partial<typeof args>
type F = 'all' | 'flagged' | 'ok'
type Choice = 'keep' | 'overhaul' | 'sell' | 'replace'
const LABEL: Record<Choice, string> = { keep: 'Keep', overhaul: 'Overhaul', sell: 'Sell', replace: 'Replace' }
/** Last decision per machine: kept by the manager, or the GM request it waits for. */
const reviewStore = createStore<Record<string, { choice: Choice; req?: string }>>({}, 'reviews')

/** Why a machine is up for review, by the limits in Policy settings. Age alone is never a reason. */
export function reviewReasons(v: Vehicle, st: Settings): string[] {
  if (v.own !== 'Owned') return []
  return [
    v.repairsYear >= st.reviewRepairs && `${v.repairsYear} repairs this year`,
    v.downYear >= st.reviewDownDays && `${v.downYear} days down this year`,
    st.reviewLoss && (v.profit ?? 0) < 0 && `Lost ${omr(-(v.profit ?? 0))} so far`,
  ].filter(Boolean) as string[]
}
const perHour = (v: Vehicle) => (v.meter ? v.cost / v.meter : 0)

export default function W09FleetHealth(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  const all = useVehicles().filter(v => v.own === 'Owned')
  const reqs = useApprovals()
  const done = useStore(reviewStore)
  const [filter, setFilter] = useState<F>(filterArg as F)
  const [review, setReview] = useState<Vehicle | null>(all.find(v => v.id === ctx.focus) ?? null)
  const flagged = (v: Vehicle) => reviewReasons(v, st).length > 0
  const shown = all.filter(v => filter === 'all' || (filter === 'flagged') === flagged(v)).sort((a, b) => reviewReasons(b, st).length - reviewReasons(a, st).length || perHour(b) - perHour(a))

  return (
    <Shell role="wm" active="health">
      <PageHeader title="Fleet health" sub={`Up for review: ${st.reviewRepairs} or more repairs or ${st.reviewDownDays} or more days down in a year${st.reviewLoss ? ', or a loss to date' : ''}`}
        actions={['gm', 'admin'].includes(ctx.role ?? '') && <Button icon={<Settings2 className="h-4 w-4" />} onClick={() => ctx.navigate('AD05', { tab: 'workshop' })}>Review limits</Button>} />
      <StateGate state={state} emptyTitle="No owned machines" emptyText="Registered machines appear here with their repair history.">
        <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4"><CountChips<F> value={filter} onChange={setFilter} items={[{ value: 'all', label: 'All owned', count: all.length }, { value: 'flagged', label: 'Replace or keep?', count: all.filter(flagged).length, tone: 'alert' }, { value: 'ok', label: 'Healthy', count: all.filter(v => !flagged(v)).length }]} /></div>
          {shown.length === 0 ? <NoMatch text="No machines in this view." onClear={() => setFilter('all')} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-[14px]">
                <THead cols={['Machine', 'Age', 'Repairs this year', 'Days down', 'Cost per hour', 'Profit to date', 'Why', '']} end={['Age', 'Repairs this year', 'Days down', 'Cost per hour', 'Profit to date']} />
                <tbody>{shown.map(v => {
                  const why = reviewReasons(v, st), d = done[v.id], r = d?.req ? reqs.find(x => x.id === d.req) : undefined
                  return (
                    <tr key={v.id} onClick={() => ctx.navigate('V01', { focus: v.id })} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6"><span className="flex items-center gap-3"><Thumb src={v.img} size={36} /><span><span className="block font-semibold">{v.id}</span><span className="block text-[12px] text-muted">{v.name} · {v.branch}</span></span></span></td>
                      <td className="tabular px-4 text-end text-muted">{2027 - v.year} y</td>
                      <td className={`tabular px-4 text-end ${v.repairsYear >= st.reviewRepairs ? 'font-semibold text-alert' : ''}`}>{v.repairsYear}</td>
                      <td className={`tabular px-4 text-end ${v.downYear >= st.reviewDownDays ? 'font-semibold text-alert' : ''}`}>{v.downYear}</td>
                      <td className="tabular whitespace-nowrap px-4 text-end">{omr(perHour(v))}</td>
                      <td className={`tabular whitespace-nowrap px-4 text-end ${(v.profit ?? 0) < 0 ? 'font-semibold text-alert' : ''}`}>{omr(v.profit ?? 0)}</td>
                      <td className="px-4 text-[13px]">{why.length ? why.join(' · ') : <span className="text-muted">—</span>}</td>
                      <td className="px-4 pe-6 text-end">{d
                        ? <Pill tone={!r || r.status === 'approved' ? 'green' : r.status === 'rejected' ? 'red' : 'amber'}>{LABEL[d.choice]}{r ? (r.status === 'waiting' ? ' · with GM' : r.status === 'approved' ? ' · approved' : r.status === 'rejected' ? ' · rejected' : ' · correction asked') : ''}</Pill>
                        : why.length > 0 && <Button size="sm" variant="primary" onClick={e => { e.stopPropagation(); setReview(v) }}>Review</Button>}</td>
                    </tr>
                  )
                })}</tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>
      {review && <ReviewModal v={review} why={reviewReasons(review, st)} onClose={() => setReview(null)} onDone={(choice, note) => {
        if (choice === 'keep' || choice === 'overhaul') { reviewStore.set(x => ({ ...x, [review.id]: { choice } })); ctx.toast(choice === 'keep' ? `${review.id} stays in the fleet. It is reviewed again when it passes a limit next year.` : `${review.id} gets an overhaul. Open a job card to plan it.`) }
        else {
          const value = estimate(review).sale
          const r = raise({ ...asker(ctx.role), type: choice === 'sell' ? 'Sell a machine' : 'Replace a machine', title: `${LABEL[choice]} ${review.id} ${review.name}`, branch: review.branch, approver: 'gm', amount: value, amountLabel: `${omr(value)} expected sale`, route: 'Selling or replacing a machine is decided by the GM.', reason: note, evidence: `Vehicle 360 · ${reviewReasons(review, st).join(', ') || 'no limit passed'}`, to: 'V01', focus: review.id, link: `sell:${review.id}:${choice}`, approved: `Approved. ${review.id} is marked for sale and can’t be rented.${choice === 'replace' ? ' Purchase asks for quotes for a new one.' : ''}`, rejected: `Rejected. ${review.id} stays in the fleet.` })
          reviewStore.set(x => ({ ...x, [review.id]: { choice, req: r.id } }))
          ctx.toast(`${r.id} sent to ${APPROVER_NAME[r.approver]}. ${review.id} stays in use until it is decided.`, 'info')
        }
        setReview(null)
      }} />}
    </Shell>
  )
}

const estimate = (v: Vehicle) => {
  const age = 2027 - v.year
  const sale = Math.round(v.value * Math.max(0.15, 1 - age * 0.1) / 100) * 100
  const upkeep = Math.round((v.cost / Math.max(1, age)) * (1 + v.repairsYear / 20) / 100) * 100
  const income = Math.round((v.rev / Math.max(1, age)) / 100) * 100
  return { sale, upkeep, income, overhaul: Math.round(v.value * 0.12 / 100) * 100 }
}

function ReviewModal({ v, why, onClose, onDone }: { v: Vehicle; why: string[]; onClose: () => void; onDone: (c: Choice, note: string) => void }) {
  const [pick, setPick] = useState<Choice>('keep')
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const e = estimate(v)
  const next: Record<Choice, [string, number][]> = {
    keep: [['Income next year', e.income], ['Upkeep next year', -e.upkeep]],
    overhaul: [['Overhaul cost', -e.overhaul], ['Income next year', Math.round(e.income * 1.2)], ['Upkeep next year', -Math.round(e.upkeep * 0.6)]],
    sell: [['Sale price', e.sale]],
    replace: [['Sale price', e.sale], ['New machine', -v.value]],
  }
  const rows = next[pick]
  return (
    <Modal open onClose={onClose} title={`Replace or keep ${v.id}?`} sub={`${v.name} · model year ${v.year} · ${v.meter.toLocaleString('en-US')} ${v.unit}`} width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon={<Scale className="h-4 w-4" />} onClick={() => { setTried(true); if (note.trim()) onDone(pick, note.trim()) }}>{pick === 'sell' || pick === 'replace' ? 'Send to GM' : 'Save decision'}</Button></>}>
      <div className="space-y-4">
        {why.length > 0 && <p className="flex gap-2 rounded-[12px] bg-alert-tint px-4 py-3 text-[13px] text-[#B91C1C]"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{why.join(' · ')}</p>}
        <Segmented value={pick} onChange={setPick} options={(Object.keys(LABEL) as Choice[]).map(k => ({ value: k, label: LABEL[k] }))} />
        <div className="rounded-[12px] bg-page p-4 text-[14px]">
          {rows.map(r => <p key={r[0]} className="flex justify-between py-1"><span className="text-muted">{r[0]}</span><span className="tabular">{omr(r[1], { sign: true })}</span></p>)}
          <p className="mt-1 flex justify-between border-t border-line pt-2 font-semibold"><span>{pick === 'sell' || pick === 'replace' ? 'Cash effect' : 'Expected result next year'}</span><span className="tabular">{omr(rows.reduce((a, r) => a + r[1], 0), { sign: true })}</span></p>
        </div>
        <p className="text-[12px] text-muted">Estimated from this machine’s yearly average and a 10% value drop per year. Management decides.</p>
        <Field label="Reason" required error={tried && !note.trim() ? 'Say why; it stays in the machine’s history.' : undefined}><textarea value={note} onChange={x => setNote(x.target.value)} className={`${inputCls} h-20 py-2`} /></Field>
      </div>
    </Modal>
  )
}

export const args = { state: 'ready', filter: 'all' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] }, filter: { control: 'select', options: ['all', 'flagged', 'ok'] } }
