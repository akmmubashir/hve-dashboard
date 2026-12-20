import React, { useState } from 'react'
import { Recycle, SearchCheck, Tag, HandCoins, Wrench, Scale, Weight, Check, Truck, ChevronRight, ExternalLink } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Pill, StateGate, Button, Breadcrumbs, Thumb } from '../../../shared/affa/ui'
import { SearchBox, Drawer } from '../../../shared/affa/rentalKit'
import { FilterNote } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { useStore } from '../../../shared/affa/store'
import { scrapDecidedStore, scrapSoldStore, scrapMetaStore } from '../../../shared/affa/scrapFlow'
import { omr, IMG } from '../../../shared/affa/data'
import { useMJobs, updateJob } from '../../../shared/affa/mechanicJob'
import { useRepairs } from '../../../shared/affa/outsideRepair'
import { partsStore } from '../../../shared/affa/parts'
import { raise, useApprovals, linked } from '../../../shared/affa/approvals'
import { asker } from '../../../shared/affa/context'
import { Modal, Field, inputCls } from '../../../shared/affa/ui'
import { logAct } from '../../../shared/affa/activity'

const RATE = 0.9 // OMR per kg of scrap metal, the yard's working estimate

type Props = Partial<typeof args>
type F = 'all' | 'inspect' | 'sale' | 'sold' | 'reuse'
type Cls = 'Scrap' | 'Reusable' | 'Repairable'

const kgOf = (q: string) => Number(q.match(/([\d.]+) kg/)?.[1] ?? 0)
const STAGES: { k: Exclude<F, 'all'>; label: string; hint: string; Icon: React.ComponentType<{ className?: string }>; tone: string }[] = [
  { k: 'inspect', label: 'To inspect', hint: 'Decide within 5 days', Icon: SearchCheck, tone: 'bg-workshop-tint text-workshop-ink' },
  { k: 'reuse', label: 'Reuse / repair', hint: 'Back to stock or outside repair', Icon: Wrench, tone: 'bg-primary-tint text-primary' },
  { k: 'sale', label: 'For sale', hint: 'Scrap waiting for the GM', Icon: Tag, tone: 'bg-alert-tint text-alert-ink' },
  { k: 'sold', label: 'Sold', hint: 'Collected · journal posted', Icon: HandCoins, tone: 'bg-finance-tint text-finance-ink' },
]
const STATE_PILL: Record<Exclude<F, 'all'>, { tone: 'amber' | 'blue' | 'red' | 'green'; label: string }> = {
  inspect: { tone: 'amber', label: 'To inspect' }, reuse: { tone: 'blue', label: 'Reuse / repair' }, sale: { tone: 'red', label: 'For sale' }, sold: { tone: 'green', label: 'Sold' },
}

/** S02 · Scrap inventory: everything taken off a machine. Inspect it, then reuse it, repair it outside, or sell it as scrap. */
export default function S02Scrap(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const wm = ctx.role === 'wm'
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string | null>(null)
  const decided = useStore(scrapDecidedStore)
  const metaAll = useStore(scrapMetaStore)
  const [owner, setOwner] = useState<'none' | 'asked' | 'return' | 'replace'>('none')
  const mjobs = useMJobs()
  const reqs = useApprovals()
  const sold = useStore(scrapSoldStore)
  const [sale, setSale] = useState<Item | null>(null)
  const repairs = useRepairs()

  // What mechanics registered on their jobs joins the yard list. Their condition is a suggestion until the store decides.
  const live: Item[] = mjobs.flatMap(j => j.removed.map(r => ({ id: r.id, c: r.part, img: '', asset: j.asset, job: j.id, q: `1 item · ${r.kg} kg`, cls: '', suggest: r.cond, desc: `${j.work}. ${j.inspection}`, cust: 'Yard B · Sohar', est: 0, sold: null, st: 'inspect' as const, live: true,
    trail: [`Removed by the mechanic on ${j.id}`, `Mechanic suggested ${r.cond}`] })))
  const rows: Item[] = [...live, ...ITEMS].map(i => {
    const c = decided[i.id] ?? (i.st === 'sale' ? 'Scrap' as Cls : undefined)
    const rep = repairs[i.id]
    const extra = [...(c && decided[i.id] ? [`Decided ${c} · ${metaAll[i.id]?.by ?? (ctx.role === 'ps' ? 'Maryam Al Zadjali' : 'Rajesh Kumar')}`] : []), ...(rep ? [`Outside repair ${rep.no} · ${rep.sup} · ${rep.status === 'approval' ? 'waiting for the GM' : rep.status === 'back' ? 'back, repaired' : `back ${rep.due}`}`] : []), ...(i.hired && owner !== 'none' ? [OWNER_STEP[owner]] : [])]
    const base = { ...i, trail: [...i.trail, ...extra] }
    if (i.hired && (owner === 'return' || owner === 'replace')) return { ...base, st: 'reuse' as const, cls: owner === 'return' ? 'Returned to owner' : 'Owner replacing' }
    if (!c) return base
    if (c !== 'Scrap') return { ...base, st: 'reuse' as const, cls: c }
    const ap = linked(reqs, `scrap:${i.id}`), sd = sold[i.id], est = Math.round(kgOf(i.q) * RATE * 1000) / 1000
    if (sd) return { ...base, st: 'sold' as const, cls: c, est, sold: sd.amt, cust: `Buyer · ${sd.buyer}`, trail: [...base.trail, `GM disposal OK · ${ap?.trail.at(-1)?.split(' ')[0] ?? 'GM'}`, `Sold to ${sd.buyer} · ${omr(sd.amt)}`] }
    if (ap?.status === 'rejected') return { ...base, st: 'inspect' as const, cls: '', est, trail: [...base.trail, 'GM did not approve disposal. Decide again.'] }
    if (ap?.status === 'approved') return { ...base, st: 'sale' as const, cls: c, est, ready: true, trail: [...base.trail, 'GM disposal OK. Ready to sell.'] }
    return { ...base, st: 'sale' as const, cls: c, est, trail: [...base.trail, ap ? 'Waiting for GM disposal OK' : 'Not sent to the GM yet'] }
  })
  const shown = rows.filter(i => (filter === 'all' || i.st === filter) && (!q || (i.id + i.c + i.asset + i.job).toLowerCase().includes(q.toLowerCase())))
  const inStage = (f: F) => rows.filter(i => f === 'all' || i.st === f)
  const kg = (f: F) => Math.round(inStage(f).reduce((a, i) => a + kgOf(i.q), 0))
  const d = rows.find(i => i.id === sel)
  const decide = (i: Item, c: Cls) => {
    scrapDecidedStore.set(x => ({ ...x, [i.id]: c }))
    scrapMetaStore.set(x => ({ ...x, [i.id]: { id: i.id, part: i.c, kg: kgOf(i.q), asset: i.asset, job: i.job, by: ctx.role === 'wm' ? 'Rajesh Kumar' : 'Maryam Al Zadjali', desc: i.desc ?? '' } }))
    if (c === 'Reusable') partsStore.set(list => list.some(p => p.no === `USED-${i.id}`) ? list : [...list, { no: `USED-${i.id}`, name: `${i.c} (used)`, bin: 'Used parts', qty: 1, res: 0, cost: 0, mct: 0, dqm: 0, isNew: true }])
    if (i.live) updateJob(i.job, j => ({ ...j, removed: j.removed.map(r => (r.id === i.id ? { ...r, cond: c } : r)) }))
    if (c === 'Scrap' && !linked(reqs, `scrap:${i.id}`)) {
      const est = Math.round(kgOf(i.q) * RATE * 1000) / 1000
      raise({ ...asker(ctx.role), type: 'Scrap disposal', title: `${i.id} · ${i.c} · ${i.q}`, approver: 'gm', amount: est, amountLabel: omr(est), route: 'Every scrap disposal needs the GM.', reason: `${i.c} from ${i.asset} (${i.job}), classified Scrap.`, evidence: i.job, to: 'S02', focus: i.id, link: `scrap:${i.id}`, approved: `${i.id} approved for sale. The store can record the sale.`, rejected: `${i.id} not approved for disposal. It goes back to inspection.` })
    }
    ctx.toast(c === 'Scrap' ? `${i.id} classified Scrap. Sent to the GM for disposal approval.` : c === 'Reusable' ? `${i.id} ${i.c.toLowerCase()} is in stock as a used part (bin: Used parts). A mechanic can request it.` : `${i.id} is Repairable. Send it from Part requests: we have no lathe, so it goes to an outside shop.`)
  }

  return (
    <Shell role={wm ? 'wm' : 'ps'} active="scrap" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Scrap control', onClick: () => ctx.navigate('P01', { focus: 'scrap' }) }, { label: 'Scrap inventory' }]} />} title="Scrap inventory" sub="Everything taken off a machine: inspect it, then reuse it, repair it outside, or sell it as scrap" />
      <StateGate state={state} emptyTitle="Yard is empty" emptyText="Removed components land here when a mechanic registers them on a job.">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STAGES.map((s, idx) => {
            const on = filter === s.k, est = inStage(s.k).reduce((a, i) => a + (s.k === 'sold' ? i.sold ?? 0 : i.est), 0)
            return (
              <button key={s.k} onClick={() => setFilter(on ? 'all' : s.k)} aria-pressed={on} className={`relative rounded-[16px] border bg-card p-4 text-start transition-colors hover:bg-page ${on ? 'border-primary ring-2 ring-primary/30' : 'border-line'}`}>
                <span className="flex items-center gap-2 text-[12px] font-semibold text-muted"><span className={`grid h-7 w-7 place-items-center rounded-full ${s.tone}`}><s.Icon className="h-3.5 w-3.5" /></span>{idx + 1}. {s.label}</span>
                <span className="tabular mt-2 block text-[26px] font-semibold leading-8">{inStage(s.k).length}</span>
                <span className="block text-[12px] text-muted">{kg(s.k)} kg{est ? ` · ${omr(est)}` : ''}</span>
                <span className="mt-0.5 block text-[11px] text-faint">{s.hint}</span>
                {idx < 3 && <ChevronRight className="absolute -end-3 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 rounded-full bg-card text-faint lg:block rtl:rotate-180" />}
              </button>
            )
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <SearchBox value={q} onChange={setQ} placeholder="Search item, machine or job" className="w-full sm:w-72" />
          <p className="flex items-center gap-1.5 text-[12px] text-muted"><Weight className="h-3.5 w-3.5" />{kg('all')} kg in the yard · {rows.length} items · scrap value waiting {omr(inStage('sale').reduce((a, i) => a + i.est, 0))}</p>
        </div>
        {filter !== 'all' && <div className="mt-3"><FilterNote label={STAGES.find(s => s.k === filter)!.label} count={shown.length} onClear={() => setFilter('all')} /></div>}

        {shown.length === 0 ? <Card className="mt-4"><p className="py-8 text-center text-[13px] text-muted">Nothing matches.</p></Card> : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map(i => {
              const sp = STATE_PILL[i.st]
              return (
                <button key={i.id} onClick={() => setSel(i.id)} className="flex min-w-0 items-start gap-3 rounded-[16px] border border-line bg-card p-4 text-start transition-colors hover:bg-page">
                  {i.img ? <Thumb src={i.img} size={48} /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-page text-faint"><Recycle className="h-5 w-5" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2"><span className="min-w-0 break-words text-[14px] font-semibold leading-5">{i.c}</span><Pill tone={sp.tone}>{sp.label}</Pill></span>
                    <span className="mt-0.5 block text-[12px] text-muted">{i.id} · {i.asset} · {i.job}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]">
                      <span className="tabular rounded-full bg-page px-2 py-0.5 text-muted">{i.q}</span>
                      {i.st === 'inspect' && i.suggest && <Pill tone="grey">Mechanic: {i.suggest}</Pill>}
                      {i.cls && <Pill tone={i.cls === 'Scrap' ? 'red' : i.cls === 'Repairable' ? 'amber' : 'green'}>{i.cls}</Pill>}
                      {(i.st === 'sale' || i.st === 'sold') && <span className="tabular font-medium">{omr(i.st === 'sold' ? i.sold ?? 0 : i.est)}</span>}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
        <p className="mt-4 text-[12px] text-muted">Showing {shown.length} of 148 yard items · 2,940 kg in 39 weighed lots</p>
      </StateGate>

      <Drawer open={!!d} onClose={() => setSel(null)} title={d?.c ?? ''} sub={d ? `${d.id} · ${d.asset} · ${d.job}` : ''} width={460}
        footer={d ? <div className="flex flex-wrap gap-2"><Button onClick={() => ctx.navigate('W14', { focus: d.job })}>Job {d.job}</Button><Button variant="ghost" icon={<ExternalLink className="h-4 w-4" />} onClick={() => ctx.navigate('V01', { focus: d.asset })}>{d.asset} Vehicle 360</Button></div> : undefined}>
        {d && (
          <div>
            {d.img && <img src={d.img} alt={d.c} className="mb-4 aspect-[4/3] w-full rounded-[12px] object-cover" />}
            <div className="flex flex-wrap items-center gap-2"><Pill tone={STATE_PILL[d.st].tone}>{STATE_PILL[d.st].label}</Pill>{d.cls && <Pill tone={d.cls === 'Scrap' ? 'red' : d.cls === 'Repairable' ? 'amber' : 'green'}>{d.cls}</Pill>}<span className="tabular text-[13px] text-muted">{d.q}</span></div>
            {d.desc && <div className="mt-4 rounded-[12px] bg-page p-3 text-[13px]"><p className="text-[12px] font-semibold text-muted">Mechanic's description</p><p className="mt-1">{d.desc}</p>{d.suggest && <p className="mt-1 text-muted">Mechanic suggested: {d.suggest}</p>}</div>}
            <ol className="mt-4 space-y-2 border-s-2 border-workshop/30 ps-4 text-[13px]">{d.trail.map(t => <li key={t}>{t}</li>)}</ol>
            <dl className="mt-4 space-y-1.5 text-[13px]">
              {[['Custody', d.cust], ['Estimated recovery', d.est ? omr(d.est) : '—'], ['Actual', d.sold !== null ? omr(d.sold) : '—']].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>

            {d.st === 'inspect' && !d.hired && (
              <div className="mt-5">
                <p className="mb-2 text-[13px] font-semibold">What happens to it?</p>
                <div className="space-y-2">
                  {([['Reusable', 'Back to stock as Used. Another machine can use it.', Check], ['Repairable', 'Outside repair at a lathe or machine shop. We have none of our own.', Truck], ['Scrap', 'Sell by weight. The GM approves the disposal.', Scale]] as const).map(([c, t, I]) => (
                    <button key={c} onClick={() => decide(d, c)} className={`flex w-full items-start gap-3 rounded-[12px] border p-3 text-start hover:bg-page ${d.suggest === c ? 'border-primary bg-primary-tint/40' : 'border-line'}`}>
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-page"><I className="h-3.5 w-3.5" /></span>
                      <span><span className="block text-[14px] font-semibold">{c}{d.suggest === c ? ' · mechanic suggested' : ''}</span><span className="block text-[12px] text-muted">{t}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {d.cls === 'Repairable' && !repairs[d.id] && d.st === 'reuse' && <Button variant="primary" className="mt-4 w-full" icon={<Truck className="h-4 w-4" />} onClick={() => ctx.navigate('P10')}>Send for outside repair (Part requests)</Button>}
            {d.hired && owner === 'none' && <Button variant="primary" className="mt-4 w-full" onClick={() => { setOwner('asked'); ctx.toast('Gulf Plant Rentals asked to confirm EX-031 is beyond repair. Mechanic report and photos sent. AAFA cannot scrap a machine it does not own.', 'info') }}>Ask owner to confirm</Button>}
            {d.hired && owner === 'asked' && <>
              <p className="mt-4 text-[12px] text-muted">Owner’s answer (recorded by Purchase):</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button onClick={() => { setOwner('return'); ctx.toast('EX-031 goes back to Gulf Plant Rentals. Hire stops today; the final supplier bill goes to Payables.') }}>Take it back</Button>
                <Button variant="primary" onClick={() => { setOwner('replace'); ctx.toast('Gulf Plant Rentals sends a replacement CAT 320 on 23 Jan. Same PO, same rate; the contracts using EX-031 get the new unit.') }}>Send replacement</Button>
              </div>
            </>}
            {d.st === 'sale' && !d.ready && !linked(reqs, `scrap:${d.id}`) && <Button variant="primary" className="mt-4 w-full" onClick={() => decide(d, 'Scrap')}>Send to the GM for disposal approval</Button>}
            {d.st === 'sale' && !d.ready && !!linked(reqs, `scrap:${d.id}`) && <p className="mt-4 rounded-[12px] bg-page p-3 text-[13px] text-muted">Waiting for the GM to approve the disposal. It shows in his Focus Point.</p>}
            {d.st === 'sale' && d.ready && <Button variant="primary" className="mt-4 w-full" icon={<HandCoins className="h-4 w-4" />} onClick={() => setSale(d)}>Record the sale</Button>}
          </div>
        )}
      </Drawer>
      {sale && <SaleModal i={sale} onClose={() => setSale(null)} onDone={(buyer, amt) => { scrapSoldStore.set(x => ({ ...x, [sale.id]: { buyer, amt } })); logAct({ kind: 'job', tone: 'green', asset: sale.asset, ref: sale.job, text: `${sale.c} from ${sale.asset} sold as scrap to ${buyer} for ${omr(amt)} (${sale.id}).`, people: ['Rajesh Kumar', 'Maryam Al Zadjali'], actor: 'Maryam Al Zadjali' }); setSale(null); setSel(null); ctx.toast(`${sale.id} sold to ${buyer} for ${omr(amt)}. The recovery is posted to the books.`) }} />}
    </Shell>
  )
}

function SaleModal({ i, onClose, onDone }: { i: Item; onClose: () => void; onDone: (buyer: string, amt: number) => void }) {
  const [buyer, setBuyer] = useState('Sohar Metals')
  const [amt, setAmt] = useState(String(i.est))
  return (
    <Modal open onClose={onClose} title="Record the sale" sub={`${i.id} · ${i.c} · ${i.q}`} width={440}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!buyer.trim() || !(Number(amt) >= 0)} onClick={() => onDone(buyer.trim(), Number(amt))}>Confirm sale</Button></>}>
      <div className="space-y-4">
        <Field label="Buyer" required><input value={buyer} onChange={e => setBuyer(e.target.value)} className={inputCls} /></Field>
        <Field label="Amount received (OMR)" hint={`Estimate was ${omr(i.est)}`}><input type="number" min={0} value={amt} onChange={e => setAmt(e.target.value)} className={inputCls} /></Field>
      </div>
    </Modal>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'inspect', 'sale', 'sold', 'reuse'] },
}

export type Item = { desc?: string; ready?: boolean; live?: boolean; suggest?: string; hired?: boolean; id: string; c: string; img: string; asset: string; job: string; q: string; cls: string; cust: string; est: number; sold: number | null; st: 'inspect' | 'sale' | 'sold' | 'reuse'; trail: string[] }

export const ITEMS: Item[] = [
  { id: 'SCP-00084', c: 'Hydraulic pump', img: IMG.pump, asset: 'EX-024', job: 'JOB-0092', q: '1 item · 38 kg', cls: 'Scrap', cust: 'Buyer · Sohar Metals', est: 35, sold: 30, st: 'sold', trail: ['Removed by Anil · 19 Jan', 'Weighed 38 kg · Yard B', 'Classified Scrap · Rajesh Kumar', 'GM disposal OK · Nasser Al Said', 'Sold OMR 30.000 · receipt RC-0411'] },
  { id: 'SCP-00085', c: 'Boom hose', img: '', asset: 'EX-024', job: 'JOB-0092', q: '1 item · 4 kg', cls: '', cust: 'Workshop bench', est: 0, sold: null, st: 'inspect', trail: ['Removed by Anil · 19 Jan', 'Awaiting inspection · 1 day'] },
  { id: 'SCP-00086', c: 'Hydraulic hose (burst)', img: IMG.leak, asset: 'JCB-031', job: 'JOB-0093', q: '1 item · 3 kg', cls: '', cust: 'Workshop bench', est: 0, sold: null, st: 'inspect', trail: ['Removed by Faisal · today', 'Awaiting inspection'] },
  { id: 'SCP-H031', c: 'EX-031 whole machine — engine seized (hired-in)', img: IMG.excavator, asset: 'EX-031', job: 'JOB-0082', q: '1 machine', cls: '', cust: 'Sohar yard · owner Gulf Plant Rentals', est: 0, sold: null, st: 'inspect', hired: true, trail: ['Breakdown on DH-0390 · 18 Jan', 'Faisal: crankshaft damage, repair > machine value', 'Not ours to scrap — owner must confirm'] },
  { id: 'SCP-00079', c: 'Slew motor housing', img: '', asset: 'CR-012', job: 'JOB-0081', q: '1 item · 61 kg', cls: 'Scrap', cust: 'Yard B · Sohar', est: 48, sold: null, st: 'sale', trail: ['Removed by Faisal · 08 Jan', 'Classified Scrap', 'Awaiting GM disposal OK'] },
  { id: 'SCP-00081', c: 'Bucket teeth ×6', img: IMG.bucket, asset: 'JCB-031', job: 'JOB-0083', q: '6 items · 14 kg', cls: 'Scrap', cust: 'Yard B · Sohar', est: 9.5, sold: null, st: 'sale', trail: ['Removed · 11 Jan', 'Classified Scrap', 'Awaiting GM disposal OK'] },
  { id: 'SCP-00072', c: 'Tyres 17.5-25', img: '', asset: 'JCB-031', job: 'JOB-0074', q: '2 items', cls: 'Reusable', cust: 'Stores · Sohar', est: 0, sold: null, st: 'reuse', trail: ['Removed · 03 Jan', 'Classified Reusable', 'TR-0044 to Sohar main · 15 Jan'] },
  { id: 'SCP-00077', c: 'Starter motor', img: '', asset: 'TM-003', job: 'JOB-0079', q: '1 item · 9 kg', cls: 'Repairable', cust: 'Workshop bench', est: 0, sold: null, st: 'reuse', trail: ['Removed · 06 Jan', 'Classified Repairable · rewind quote OMR 45.000'] },
]

const OWNER_STEP = { none: '', asked: 'Owner asked to confirm · today', return: 'Owner: take back · hire stopped', replace: 'Owner: replacement 23 Jan' }
