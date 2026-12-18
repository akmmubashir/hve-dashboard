import React, { useState } from 'react'
import { ScrollText, Hourglass, Scale, Award, Star, Send } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Pill, StateGate, Button, Segmented, Breadcrumbs, Field, inputCls } from '../../../shared/affa/ui'
import { FilterNote } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { useStore } from '../../../shared/affa/store'
import { awardStore, awardQuote } from '../../../shared/affa/purchase'
import { useSettings } from '../../../shared/affa/settings'
import { useSuppliers } from '../../../shared/affa/registry'
import { askContact } from '../../../shared/affa/actions'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>
type F = 'all' | 'awaiting' | 'compare' | 'awarded'

export default function P04Quotations(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [sel, setSel] = useState('RFQ-0061')
  const [pick, setPick] = useState<Record<string, string>>({})
  const [why, setWhy] = useState('')
  const awards = useStore(awardStore), suppliers = useSuppliers()
  const { poLimit } = useSettings()
  const rows = RFQS.map(r => (awards[r.id] ? { ...r, s: 'awarded' as const, po: awards[r.id].po, winner: awards[r.id].sup } : r))
  const shown = rows.filter(r => filter === 'all' || r.s === filter)
  const n = (s: F) => rows.filter(r => r.s === s).length
  const d = rows.find(r => r.id === sel) ?? rows[0]
  const chosen = pick[d.id]

  return (
    <Shell role="ps" active="quotations" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Purchase & store', onClick: () => ctx.navigate('P01') }, { label: 'Quotations' }]} />} title="Quotations" sub="Compare quality, origin, lead time and supplier history — not price alone" />
      <StateGate state={state} emptyTitle="No requests for quotation" emptyText="Approved requisitions appear here once quotes are requested.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="workshop" icon={<ScrollText className="h-5 w-5" />} label="Open RFQs" value={n('awaiting') + n('compare')} basis="Linked to requisitions" onClick={() => setFilter('all')} />
          <KpiCard tint="primary" icon={<Hourglass className="h-5 w-5" />} label="Awaiting quotes" value={n('awaiting')} basis="Suppliers have 48 h" onClick={() => setFilter('awaiting')} />
          <KpiCard tint="alert" icon={<Scale className="h-5 w-5" />} label="Ready to compare" value={n('compare')} basis="All quotes in" onClick={() => setFilter('compare')} />
          <KpiCard tint="finance" icon={<Award className="h-5 w-5" />} label="Awarded" value={n('awarded')} basis="Converted to PO" onClick={() => setFilter('awarded')} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
          <Card pad={false} className="h-fit">
            <div className="p-4"><Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'awaiting', label: 'Awaiting' }, { value: 'compare', label: 'Compare' }, { value: 'awarded', label: 'Awarded' }]} /></div>
            {filter !== 'all' && <div className="px-4"><FilterNote label={{ awaiting: 'Awaiting quotes', compare: 'Ready to compare', awarded: 'Awarded' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
            {shown.length === 0 && <p className="px-4 pb-6 text-[13px] text-muted">No RFQs in this state.</p>}
            {shown.map(r => (
              <button key={r.id} onClick={() => setSel(r.id)} className={`block w-full border-t border-line px-4 py-3 text-start ${sel === r.id ? 'bg-workshop-tint/60' : 'hover:bg-page'}`}>
                <div className="flex items-center justify-between gap-2"><p className="text-[14px] font-semibold">{r.id}</p><Pill tone={r.s === 'compare' ? 'red' : r.s === 'awarded' ? 'green' : 'amber'}>{r.s === 'compare' ? 'Compare' : r.s === 'awarded' ? r.po : `${r.quotes.length}/${r.invited} in`}</Pill></div>
                <p className="text-[13px]">{r.part}</p>
                <p className="text-[12px] text-muted">{r.req} · {r.job}</p>
              </button>
            ))}
          </Card>

          <Card className="min-w-0">
            <CardHeader title={`${d.id} · ${d.part}`} sub={`${d.req} · ${d.job} · qty ${d.qty} · ${d.quotes.length} of ${d.invited} suppliers quoted`} action={d.job.startsWith('JOB') ? <Button size="sm" onClick={() => ctx.navigate('W14', { focus: d.job.slice(0, 8) })}>Open {d.job.slice(0, 8)}</Button> : undefined} />
            <div className="grid gap-3 md:grid-cols-3">
              {d.quotes.map(q => (
                <button key={q.s} disabled={d.s === 'awarded'} onClick={() => setPick(p => ({ ...p, [d.id]: q.s }))} className={`flex flex-col rounded-[14px] border p-4 text-start transition-colors ${(chosen ?? (d.s === 'awarded' ? d.winner : '')) === q.s ? 'border-workshop bg-workshop-tint ring-2 ring-workshop/20' : 'border-line hover:bg-page'}`}>
                  <div className="flex items-start justify-between gap-2"><p className="text-[14px] font-semibold">{q.s}</p>{q.best && <Pill tone="amber" icon={<Award className="h-3 w-3" />}>Best fit</Pill>}</div>
                  <p className="tabular mt-2 text-[20px] font-semibold">{omr(q.price * d.qty)}</p>
                  <p className="tabular text-[12px] text-muted">{omr(q.price)} per unit · excl. 5% VAT</p>
                  <dl className="mt-3 space-y-1 text-[12px]">
                    {[['Brand', q.brand], ['Origin', q.origin], ['Lead time', q.lead], ['Warranty', q.war], ['On-time history', q.ot]].map(([k, v]) => <div key={k} className="flex justify-between gap-2"><dt className="text-muted">{k}</dt><dd className="font-medium">{v}</dd></div>)}
                  </dl>
                  <div className="mt-auto flex gap-0.5 pt-3">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3.5 w-3.5 ${i < q.stars ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-border'}`} />)}</div>
                </button>
              ))}
              {Array.from({ length: d.invited - d.quotes.length }).map((_, i) => (
                <div key={i} className="grid min-h-[200px] place-items-center rounded-[14px] border border-dashed border-border p-4 text-center text-[12px] text-muted">Waiting for {d.pendingFrom[i]}<br />due {d.due}</div>
              ))}
            </div>
            {d.s === 'awarded' ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-finance-tint px-4 py-3 text-[13px] text-finance-ink"><span>Awarded to <b>{d.winner ?? chosen}</b> — {d.po}.</span><Button size="sm" onClick={() => ctx.navigate('P06', { focus: d.po })}>Open {d.po}</Button></div>
            ) : d.s === 'awaiting' ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-[12px] text-muted">Compare once all suppliers quote, or the deadline passes.</p><Button icon={<Send className="h-4 w-4" />} onClick={() => askContact({ id: d.id, name: d.pendingFrom[0], phone: suppliers.find(s => s.name === d.pendingFrom[0])?.phone, about: `${d.part} · quote due ${d.due}` })}>Chase {d.pendingFrom[0]}</Button></div>
            ) : (
              <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                <Field label="Why this supplier" required hint={chosen && !d.quotes.find(q => q.s === chosen)?.best ? 'Not the best-fit quote — the rationale is kept on the PO.' : `Orders above ${omr(poLimit)} go to the GM first.`}>
                  <input value={why} onChange={e => setWhy(e.target.value)} placeholder="e.g. genuine part, same-day delivery, blocks CT-2027-0142" className={inputCls} />
                </Field>
                <Button variant="primary" disabled={!chosen || !why.trim()} onClick={() => { const q = d.quotes.find(x => x.s === chosen)!; ctx.toast(awardQuote({ rfq: d.id, req: d.req, part: d.part, qty: d.qty, unit: q.price, sup: q.s, lead: q.lead, job: d.job, why: why.trim() }, ctx.role)); setWhy('') }}>Award & create PO</Button>
              </div>
            )}
          </Card>
        </div>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'awaiting', 'compare', 'awarded'] },
}

type Q = { s: string; price: number; brand: string; origin: string; lead: string; war: string; ot: string; stars: number; best?: boolean }
type Rfq = { id: string; part: string; req: string; job: string; qty: number; invited: number; due: string; s: 'awaiting' | 'compare' | 'awarded'; quotes: Q[]; pendingFrom: string[]; winner?: string; po?: string }

const RFQS: Rfq[] = [
  { id: 'RFQ-0061', part: 'Pump seal kit HSK-320-B', req: 'RQ-0142', job: 'JOB-0092 · EX-024', qty: 2, invited: 3, due: '20 Jan', s: 'compare', pendingFrom: [], quotes: [
    { s: 'Gulf Hydraulics LLC', price: 48, brand: 'CAT genuine', origin: 'USA', lead: 'Same day', war: '12 months', ot: '96%', stars: 5, best: true },
    { s: 'Sohar Spare Parts', price: 30.75, brand: 'Aftermarket', origin: 'China', lead: '2 days', war: '3 months', ot: '81%', stars: 3 },
    { s: 'Muscat Machinery Parts', price: 44, brand: 'Parker', origin: 'Germany', lead: '4 days', war: '12 months', ot: '92%', stars: 4 },
  ] },
  { id: 'RFQ-0060', part: 'Slew bearing seal SBS-50T', req: 'RQ-0139', job: 'JOB-0086 · CR-012', qty: 1, invited: 3, due: '21 Jan', s: 'awaiting', pendingFrom: ['Liebherr Middle East'], quotes: [
    { s: 'Muscat Machinery Parts', price: 210, brand: 'Liebherr OEM', origin: 'Germany', lead: '6 days', war: '12 months', ot: '92%', stars: 4, best: true },
    { s: 'Khimji Heavy Parts', price: 168, brand: 'SKF', origin: 'Sweden', lead: '9 days', war: '6 months', ot: '88%', stars: 4 },
  ] },
  { id: 'RFQ-0057', part: 'Engine oil 15W-40 (208 L) ×4', req: 'RQ-0133', job: 'Restock · Sohar', qty: 4, invited: 2, due: '23 Jan', s: 'awaiting', pendingFrom: ['Oman Lubricants', 'Al Maha Petroleum'], quotes: [] },
  { id: 'RFQ-0059', part: 'Track tensioner spring TTS-320', req: 'RQ-0137', job: 'JOB-0087 · EX-031', qty: 1, invited: 2, due: '14 Jan', s: 'awarded', pendingFrom: [], winner: 'Muscat Machinery Parts', po: 'PO-0215', quotes: [
    { s: 'Muscat Machinery Parts', price: 310, brand: 'CAT genuine', origin: 'USA', lead: '4 days', war: '12 months', ot: '92%', stars: 4, best: true },
    { s: 'Sohar Spare Parts', price: 205, brand: 'Aftermarket', origin: 'India', lead: '7 days', war: '3 months', ot: '81%', stars: 3 },
  ] },
]
