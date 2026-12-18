import { HeroCard, FigureCard } from '../../../shared/affa/hero'
import React, { useState } from 'react'
import { FileSearch, ShoppingCart, PackageOpen, PackageMinus, BadgeCheck, Flame, Star, Recycle, Weight, SearchCheck, Tag, HandCoins, TriangleAlert, Check, Award } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Pill, Status, StateGate, Button, Segmented, Bar, Thumb, Avatar, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { useAffa, asker } from '../../../shared/affa/context'
import { useStore } from '../../../shared/affa/store'
import { usePos, ordered, got, awardStore, awardQuote } from '../../../shared/affa/purchase'
import { useSettings } from '../../../shared/affa/settings'
import { useParts } from '../../../shared/affa/parts'
import { raise, useApprovals, linked, APPROVER_NAME } from '../../../shared/affa/approvals'
import { Attach } from '../../../shared/affa/registry'
import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function P01Purchase(props: Props) {
  const { state, view: viewArg } = { ...args, ...props }
  const ctx = useAffa()
  const [view, setView] = useState<'purchase' | 'scrap'>(ctx.focus === 'scrap' ? 'scrap' : (viewArg as 'purchase' | 'scrap'))
  const [chosen, setChosen] = useState<string | null>(null)
  const req = ctx.flags.partRequested
  const [reqFilter, setReqFilter] = useState<'all' | 'urgent'>('all')
  const award = useStore(awardStore)['RFQ-0061']
  const pos = usePos(), parts = useParts(), reqs = useApprovals()
  const { poLimit } = useSettings()
  const openPos = pos.filter(p => p.s !== 'received' && p.s !== 'cancelled'), partial = pos.filter(p => p.s === 'partial')
  const [missing, setMissing] = useState<string | null>(null)
  const answer = (m: string) => linked(reqs, `missing:${m}`)
  const stillMissing = MISSING.filter(m => answer(m[0])?.status !== 'approved').length
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <Shell role="ps" active="dashboard" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title={view === 'purchase' ? 'Purchase & store' : 'Scrap control'} sub={view === 'purchase' ? 'Parts blocking active contracts are bought first' : 'Every removed component has a traced outcome'} actions={<Segmented value={view} onChange={setView} options={[{ value: 'purchase', label: 'P01 Purchase' }, { value: 'scrap', label: 'S01 Scrap' }]} />} />
      <ContextBar items={[{ label: 'Company', value: 'AFFA Heavy Equipment LLC' }, { label: 'Store', value: 'Sohar main + Yard B' }, { label: 'Period', value: 'Jan 2027' }]} />

      <StateGate state={state}>
        {view === 'purchase' ? (
          <>
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
              <HeroCard title="Spend on purchase orders" sub="Last 8 weeks · OMR thousands · tap a week" value="OMR 9.6K" note="This week so far" labels={['W48', 'W49', 'W50', 'W51', 'W52', 'W1', 'W2', 'W3']} data={[6.2, 7.1, 5.4, 8.8, 7.9, 6.5, 8.1, 9.6]} format={v => v.toFixed(1) + 'K'} onOpen={() => ctx.navigate('P06')} />
              <FigureCard title="Open requisitions" value={req ? '4' : '3'} note={req ? '2 are urgent today' : '1 is urgent today'} action="Open requisitions" onAction={() => ctx.navigate('P02')} tone="workshop" />
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-5">
              <KpiCard tint="workshop" icon={<FileSearch className="h-5 w-5" />} label="Open requisitions" value={req ? '4' : '3'} basis={req ? '2 urgent today' : '1 urgent today'} onClick={() => ctx.navigate('P02', { tab: 'blocking' })} />
              <KpiCard tint="workshop" icon={<ShoppingCart className="h-5 w-5" />} label="Open purchase orders" value={openPos.length} basis={`${omr(openPos.reduce((a, p) => a + p.value, 0))} committed · Estimated`} onClick={() => ctx.navigate('P06', { tab: 'open' })} />
              <KpiCard tint="alert" icon={<PackageOpen className="h-5 w-5" />} label="Partial deliveries" value={partial.length} basis={`${partial.reduce((a, p) => a + ordered(p) - got(p), 0)} items still to come`} onClick={() => ctx.navigate('P08', { tab: 'partial' })} />
              <KpiCard tint="alert" icon={<PackageMinus className="h-5 w-5" />} label="Low stock (≤ 5)" value="8" basis="Threshold 5 per part" onClick={() => ctx.navigate('ST01', { tab: 'low' })} />
              <KpiCard tint="fleet" icon={<BadgeCheck className="h-5 w-5" />} label="Warranty claims" value="2" basis="Awaiting supplier" onClick={() => jump('p01-warranty')} />
            </div>

            <Card pad={false} className="mt-6">
              <div className="flex flex-wrap items-start gap-3 p-6 pb-3"><div className="me-auto"><CardHeader title="Requisitions" sub="Linked to job and vehicle · emergency first, bulk restock separate" /></div><Segmented size="sm" value={reqFilter} onChange={setReqFilter} options={[{ value: 'all', label: 'All' }, { value: 'urgent', label: 'Blocks a contract' }]} /></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-[14px]">
                  <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{['Req.', 'Part', 'Job / vehicle', 'Requested by', 'Qty · stock', 'Urgency', 'Status'].map(h => <th key={h} className="px-4 py-3 text-start font-medium first:ps-6">{h}</th>)}</tr></thead>
                  <tbody>
                    {[...(req ? [{ id: 'RQ-0142', part: 'Pump seal kit HSK-320-B', job: 'JOB-0092 · EX-024', who: 'anil', qty: '2 · 0 on hand', urg: 'Today', block: true, s: 'pending', isNew: true }] : []), ...REQS].filter(r => reqFilter === 'all' || r.block).map(r => (
                      <tr key={r.id} className={`h-14 border-b border-line last:border-b-0 ${r.isNew ? 'bg-primary-tint/50' : ''}`}>
                        <td className="px-4 ps-6 font-semibold">{r.id}</td>
                        <td className="px-4">{r.part}</td>
                        <td className="px-4"><button onClick={() => ctx.navigate('W14', { focus: r.job })} className="text-primary hover:underline">{r.job}</button></td>
                        <td className="px-4"><span className="flex items-center gap-2"><Avatar who={r.who} size={24} />{r.who[0].toUpperCase() + r.who.slice(1)}</span></td>
                        <td className="tabular px-4 text-muted">{r.qty}</td>
                        <td className="px-4"><span className="flex flex-wrap gap-1"><Pill tone={r.urg === 'Today' ? 'red' : r.urg === 'In 2 days' ? 'amber' : 'grey'}>{r.urg}</Pill>{r.block && <Pill tone="red" icon={<Flame className="h-3 w-3" />}>Blocks contract</Pill>}</span></td>
                        <td className="px-4">{r.id === 'RQ-0142' && award ? <Status s="approved" label={award.po} /> : <Status s={r.s} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <Card>
                <CardHeader title="Quote comparison · seal kit HSK-320-B (qty 2)" sub="Compare quality, origin, lead time and history — not price alone" />
                <div className="grid gap-3 md:grid-cols-3">
                  {QUOTES.map(q => (
                    <button key={q.s} onClick={() => setChosen(q.s)} className={`flex flex-col rounded-[14px] border p-4 text-start ${chosen === q.s ? 'border-primary bg-primary-tint/40 ring-2 ring-primary/15' : 'border-line hover:bg-page'}`}>
                      <div className="flex items-start justify-between gap-2"><p className="text-[14px] font-semibold">{q.s}</p>{q.best && <Pill tone="indigo" icon={<Award className="h-3 w-3" />}>Best fit</Pill>}</div>
                      <p className="tabular mt-2 text-[20px] font-semibold">{omr(q.price)}</p>
                      <dl className="mt-2 space-y-1 text-[12px]">
                        {[['Brand', q.brand], ['Origin', q.origin], ['Lead time', q.lead], ['On-time history', q.ot]].map(([k, v]) => <div key={k} className="flex justify-between gap-2"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
                      </dl>
                      <div className="mt-2 flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < q.stars ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-border'}`} />)}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[12px] text-muted">{award ? `${award.po} was made with ${award.sup}.` : `Orders above ${omr(poLimit)} go to the GM first.`}</p>
                  <Button variant="primary" disabled={!chosen && !award} onClick={() => { if (award) { ctx.navigate('P06', { focus: award.po }); return } const q = QUOTES.find(x => x.s === chosen)!; ctx.toast(awardQuote({ rfq: 'RFQ-0061', req: 'RQ-0142', part: 'Pump seal kit HSK-320-B', qty: 2, unit: q.price / 2, sup: q.s, lead: q.lead, job: 'JOB-0092', why: `${q.brand}, ${q.lead.toLowerCase()}, ${q.ot} on time` }, ctx.role)) }}>{award ? `Open ${award.po}` : 'Create PO'}</Button>
                </div>
              </Card>
              <Card>
                <CardHeader title="Purchase orders · deliveries" sub="Ordered vs received" />
                {pos.filter(p => ['PO-0217', 'PO-0215', 'PO-0212', award?.po].includes(p.id)).map(p => (
                  <div key={p.id} className="border-b border-line py-3 last:border-b-0">
                    <div className="flex items-center justify-between gap-2"><p className="text-[14px] font-semibold">{p.id} <span className="font-normal text-muted">· {p.sup}</span></p><Status s={p.s === 'approval' ? 'pending' : p.s === 'sent' ? 'draft' : p.s === 'cancelled' ? 'rejected' : p.s} label={p.s === 'sent' ? 'Sent' : p.s === 'approval' ? 'Awaiting GM' : p.s === 'cancelled' ? 'Cancelled' : undefined} /></div>
                    <p className="text-[12px] text-muted">{p.note}</p>
                    <div className="mt-2 flex items-center gap-2"><Bar value={got(p)} max={ordered(p)} color={got(p) < ordered(p) ? '#D97706' : '#16A34A'} /><span className="tabular w-12 text-end text-[12px]">{got(p)}/{ordered(p)}</span></div>
                  </div>
                ))}
              </Card>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Low stock" sub="Alert at 5 remaining" />
                {LOW.map(l => ({ ...l, q: parts.find(p => p.no === l.no)?.qty ?? l.q })).map(l => (
                  <div key={l.p} className="flex items-center gap-3 border-b border-line py-2.5 text-[13px] last:border-b-0">
                    <span className="min-w-0 flex-1"><span className="font-medium">{l.p}</span><span className="block text-[12px] text-muted">{l.no}</span></span>
                    <span className={`tabular font-semibold ${l.q === 0 ? 'text-alert' : 'text-workshop'}`}>{l.q} left</span>
                    <Button size="sm" variant="ghost" onClick={() => ctx.navigate('P02')}>Bulk order</Button>
                  </div>
                ))}
              </Card>
              <Card id="p01-warranty" className="scroll-mt-4">
                <CardHeader title="Warranty claims" sub="Photo → supplier approval → replacement" />
                {[['Battery 12V 200Ah · FL-008', 'Al Mazroui Batteries', 'Photo sent 15 Jan', 'pending'], ['Tyre 17.5-25 · JCB-031', 'Oman Tyre Co.', 'Approved · replacement due 24 Jan', 'approved']].map(w => (
                  <div key={w[0]} className="flex items-center gap-3 border-b border-line py-3 text-[13px] last:border-b-0">
                    <span className="min-w-0 flex-1"><span className="font-medium">{w[0]}</span><span className="block text-[12px] text-muted">{w[1]} · {w[2]}</span></span>
                    <Status s={w[3]} />
                  </div>
                ))}
              </Card>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
              <KpiCard tint="workshop" icon={<Recycle className="h-5 w-5" />} label="Items in yard" value="148" basis="Counted items · not weight" onClick={() => ctx.navigate('S02')} />
              <KpiCard tint="workshop" icon={<Weight className="h-5 w-5" />} label="Weight in yard" value="2,940 kg" basis="Weighed lots only · 39 lots" onClick={() => ctx.navigate('S02')} />
              <KpiCard tint="primary" icon={<SearchCheck className="h-5 w-5" />} label="Awaiting inspection" value="12" basis="Oldest 4 days" onClick={() => ctx.navigate('S02', { tab: 'inspect' })} />
              <KpiCard tint="fleet" icon={<Tag className="h-5 w-5" />} label="Approved for sale" value="8" basis="Pending GM disposal OK" onClick={() => ctx.navigate('G06')} />
              <KpiCard tint="finance" icon={<HandCoins className="h-5 w-5" />} label="Sold this month" value={omr(412)} basis="21 items · Collected" onClick={() => ctx.navigate('S02', { tab: 'sold' })} />
              <KpiCard tint="alert" icon={<TriangleAlert className="h-5 w-5" />} label="Missing removed parts" value={stillMissing} basis="Exceptions open" onClick={() => jump('p01-missing')} />
            </div>

            <Card id="p01-missing" className="mt-6 scroll-mt-4 border-alert-line">
              <CardHeader title="Missing removed parts" sub="Each needs explanation, evidence and approval" icon={<span className="grid h-9 w-9 place-items-center rounded-full bg-alert-tint text-alert"><TriangleAlert className="h-4 w-4" /></span>} />
              {MISSING.map(m => (
                <div key={m[0]} className="flex flex-wrap items-center gap-3 border-b border-line py-3 text-[13px] last:border-b-0">
                  <span className="min-w-0 flex-1"><span className="font-medium">{m[0]}</span><span className="block text-[12px] text-muted">{m[1]} · open {m[2]}</span></span>
                  {(() => { const r = answer(m[0]); return r?.status === 'approved' ? <Status s="approved" label="Explained" /> : r?.status === 'waiting' ? <Status s="pending" label={`With ${APPROVER_NAME[r.approver]}`} /> : <Button size="sm" onClick={() => setMissing(m[0])}>Record exception</Button> })()}
                </div>
              ))}
            </Card>

            <Card pad={false} className="mt-6">
              <div className="p-6 pb-3"><CardHeader title="Scrap register" sub="Items and weight kept separate · estimated vs actual recovery" /></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-[14px]">
                  <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{['Scrap ID', 'Component', 'Source', 'Qty / weight', 'Class', 'Custody', 'Estimated', 'Sold', 'Status'].map(h => <th key={h} className="px-4 py-3 text-start font-medium first:ps-6">{h}</th>)}</tr></thead>
                  <tbody>
                    {SCRAP.map(s => (
                      <tr key={s.id} className="h-14 border-b border-line last:border-b-0">
                        <td className="px-4 ps-6 font-semibold">{s.id}</td>
                        <td className="px-4"><span className="flex items-center gap-2">{s.img && <Thumb src={s.img} size={30} />}{s.c}</span></td>
                        <td className="px-4"><button onClick={() => ctx.navigate('W14', { focus: s.src })} className="text-primary hover:underline">{s.src}</button></td>
                        <td className="tabular px-4 text-muted">{s.q}</td>
                        <td className="px-4"><Pill tone={s.cls === 'Scrap' ? 'red' : s.cls === 'Repairable' ? 'amber' : 'green'}>{s.cls}</Pill></td>
                        <td className="px-4 text-muted">{s.cust}</td>
                        <td className="tabular px-4">{omr(s.est)}</td>
                        <td className="tabular px-4">{s.sold === null ? <span className="text-faint">—</span> : omr(s.sold)}</td>
                        <td className="px-4"><Status s={s.s} label={s.sl} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </StateGate>
      {missing && <MissingModal part={missing} onClose={() => setMissing(null)} onSend={why => {
        const r = raise({ ...asker(ctx.role), type: 'Missing removed part', title: `${missing} is missing`, approver: 'wm', amount: 0, amountLabel: '1 item', route: 'The Workshop Manager accepts or refuses the explanation for a removed part that never reached the store.', reason: why, evidence: 'Scrap control', to: 'P01', focus: 'scrap', link: `missing:${missing}`, approved: 'Accepted. The exception is closed with the explanation on record.', rejected: 'Not accepted. The part stays on the missing list.' })
        setMissing(null); ctx.toast(`${r.id} sent to ${APPROVER_NAME[r.approver]}. The part stays on the list until it is accepted.`, 'info')
      }} />}
    </Shell>
  )
}

function MissingModal({ part, onClose, onSend }: { part: string; onClose: () => void; onSend: (why: string) => void }) {
  const [why, setWhy] = useState('')
  const [photo, setPhoto] = useState(false)
  const [tried, setTried] = useState(false)
  return (
    <Modal open onClose={onClose} title="Record exception" sub={part} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { setTried(true); if (why.trim() && photo) onSend(why.trim()) }}>Send for approval</Button></>}>
      <div className="space-y-4">
        <Field label="What happened to it" required error={tried && !why.trim() ? 'Explain where the part went.' : undefined}><textarea value={why} onChange={e => setWhy(e.target.value)} className={`${inputCls} h-20 py-2`} /></Field>
        <Field label="Evidence" required error={tried && !photo ? 'Attach a photo or the signed statement.' : undefined}><Attach on={photo} onClick={() => setPhoto(p => !p)} label="Attach photo or statement" done="Evidence attached" /></Field>
      </div>
    </Modal>
  )
}

const MISSING = [['Starter motor · CR-012', 'JOB-0081 · Faisal', '9 days'], ['Bucket tooth ×2 · JCB-031', 'Return inspection DH-0377', '5 days'], ['Alternator · EX-031 (hired-in — owner must confirm)', 'JOB-0087 · Joseph', '2 days']]

export const args = {
  state: 'ready',
  view: 'purchase',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  view: { control: 'radio', options: ['purchase', 'scrap'] },
}

const REQS = [
  { id: 'RQ-0139', part: 'Slew bearing seal', job: 'JOB-0086 · CR-012', who: 'faisal', qty: '1 · 0 on hand', urg: 'In 2 days', block: false, s: 'approved', isNew: false },
  { id: 'RQ-0137', part: 'Track tensioner spring', job: 'JOB-0087 · EX-031', who: 'joseph', qty: '1 · 0 on hand', urg: 'In 2 days', block: true, s: 'approved', isNew: false },
  { id: 'RQ-0133', part: 'Engine oil 15W-40 (208 L)', job: 'Restock · Sohar', who: 'rajesh', qty: '4 · 3 on hand', urg: 'Routine', block: false, s: 'pending', isNew: false },
]

const QUOTES = [
  { s: 'Gulf Hydraulics LLC', price: 96, brand: 'CAT genuine', origin: 'USA', lead: 'Same day', ot: '96%', stars: 5, best: true },
  { s: 'Sohar Spare Parts', price: 61.5, brand: 'Aftermarket', origin: 'China', lead: '2 days', ot: '81%', stars: 3, best: false },
  { s: 'Muscat Machinery Parts', price: 88, brand: 'Parker', origin: 'Germany', lead: '4 days', ot: '92%', stars: 4, best: false },
]

const LOW = [
  { p: 'Hydraulic return filter', no: 'FLT-HYD-10', q: 2 },
  { p: 'Bucket tooth (JCB)', no: 'BT-3CX-STD', q: 4 },
  { p: 'Pump seal kit', no: 'HSK-320-B', q: 0 },
]

const SCRAP = [
  { id: 'SCP-00084', c: 'Hydraulic pump', img: IMG.pump, src: 'EX-024 · JOB-0092', q: '1 item · 38 kg', cls: 'Scrap', cust: 'Yard B · Sohar', est: 35, sold: 30, s: 'approved', sl: 'Sold' },
  { id: 'SCP-00085', c: 'Boom hose', img: '', src: 'EX-024 · JOB-0092', q: '1 item · 4 kg', cls: 'Repairable', cust: 'Workshop bench', est: 0, sold: null, s: 'pending', sl: 'Awaiting inspection' },
  { id: 'SCP-00079', c: 'Slew motor housing', img: '', src: 'CR-012 · JOB-0081', q: '1 item · 61 kg', cls: 'Scrap', cust: 'Yard B · Sohar', est: 48, sold: null, s: 'pending', sl: 'Approved for sale' },
  { id: 'SCP-00072', c: 'Tyres 17.5-25', img: '', src: 'JCB-031 · JOB-0074', q: '2 items', cls: 'Reusable', cust: 'Stores · Sohar', est: 0, sold: null, s: 'received', sl: 'Back in stock' },
]
