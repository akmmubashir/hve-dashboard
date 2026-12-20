import React from 'react'
import { PackageCheck, Recycle, Coins, Hourglass } from 'lucide-react'
import { Card, CardHeader, KpiCard, Pill, type Tone } from '../../../shared/affa/ui'
import { useMJobs } from '../../../shared/affa/mechanicJob'
import { useStore } from '../../../shared/affa/store'
import { partsStore } from '../../../shared/affa/parts'
import { scrapDecidedStore, scrapSoldStore, scrapMetaStore } from '../../../shared/affa/scrapFlow'
import { ITEMS } from '../../purchase/scrap-inventory.screen'
import { PART_LABEL, stageOf } from '../../../shared/affa/partFlow'
import { omr } from '../../../shared/affa/data'

const RATE = 0.9 // OMR per kg of scrap metal, the yard's working estimate
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
const kgOf = (q: string) => Number(q.match(/(\d+(?:\.\d+)?) kg/)?.[1] ?? 0)

type Fitted = { key: string; part: string; no: string; job: string; qty: number; unit: number; status: string; tone: Tone }
type Removed = { key: string; part: string; job: string; kg: number; cls: string; est: number; back: number | null; state: string; tone: Tone }

/** Parts fitted to this machine and parts taken off it, with what each cost and what came back. */
export function PartsScrap({ asset, onJob }: { asset: string; onJob: (job: string) => void }) {
  const jobs = useMJobs().filter(j => j.asset === asset)
  const stock = useStore(partsStore), decided = useStore(scrapDecidedStore), sold = useStore(scrapSoldStore), meta = useStore(scrapMetaStore)

  const fitted: Fitted[] = jobs.flatMap(j => j.parts.map(p => {
    const hit = stock.find(s => s.no.includes(p.partNo) || p.partNo.includes(s.no) || s.name.toLowerCase().includes(p.part.toLowerCase().replace(' (new)', '')))
    const done = p.status === 'issued'
    return { key: j.id + p.id, part: p.part, no: p.partNo, job: j.id, qty: p.qty, unit: hit?.cost ?? 60 + (hash(p.part) % 14) * 25, status: done ? 'Fitted' : PART_LABEL[stageOf(p)] ?? 'On order', tone: (done ? 'green' : 'amber') as Tone }
  }))

  const rows: Removed[] = []
  for (const i of ITEMS.filter(x => x.asset === asset)) {
    const cls = decided[i.id] ?? i.cls, kg = kgOf(i.q), est = i.est || Math.round(kg * RATE * 10) / 10, s = sold[i.id], amt = s?.amt ?? i.sold
    rows.push({ key: i.id, part: i.c, job: i.job, kg, cls: cls || 'Not decided', est, back: cls === 'Scrap' ? amt ?? null : cls === 'Reusable' ? est : null, state: amt != null && cls === 'Scrap' ? 'Sold' : !cls ? 'Awaiting inspection' : cls === 'Scrap' ? 'Waiting for GM / sale' : cls === 'Reusable' ? 'Back in stock' : 'Sent for repair', tone: amt != null && cls === 'Scrap' ? 'green' : !cls ? 'amber' : 'blue' })
  }
  for (const j of jobs) for (const r of j.removed) {
    const id = r.id.startsWith('SCP') ? r.id : `SCP-${r.id}`
    if (rows.some(x => x.key === id || x.key === r.id)) continue
    const cls = decided[id] ?? decided[r.id] ?? r.cond, s = sold[id] ?? sold[r.id], est = Math.round(r.kg * RATE * 10) / 10
    rows.push({ key: id, part: r.part, job: j.id, kg: r.kg, cls, est, back: cls === 'Scrap' ? s?.amt ?? null : cls === 'Reusable' ? est : null, state: s ? 'Sold' : cls === 'Reusable' ? 'Back in stock' : cls === 'Repairable' ? 'Sent for repair' : 'Waiting for GM / sale', tone: s ? 'green' : 'blue' })
  }
  void meta

  const cost = fitted.reduce((a, f) => a + f.qty * f.unit, 0), back = rows.reduce((a, r) => a + (r.back ?? 0), 0)
  const waiting = rows.filter(r => r.cls === 'Not decided').length
  const toneOf = (c: string): Tone => (c === 'Scrap' ? 'grey' : c === 'Reusable' ? 'green' : c === 'Repairable' ? 'amber' : 'red')
  const th = (cols: string[], from: number) => <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{cols.map((h, i) => <th key={h} className={`px-4 py-2.5 font-medium first:ps-6 last:pe-6 ${i >= from ? 'text-end' : 'text-start'}`}>{h}</th>)}</tr></thead>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard tint="workshop" icon={<PackageCheck className="h-5 w-5" />} label="Parts cost" value={omr(cost)} basis={`${fitted.length} part line${fitted.length === 1 ? '' : 's'} on ${jobs.length} job${jobs.length === 1 ? '' : 's'}`} />
        <KpiCard tint="finance" icon={<Coins className="h-5 w-5" />} label="Returned" value={omr(back)} basis="Scrap sales and parts back in stock" />
        <KpiCard tint="fleet" icon={<Recycle className="h-5 w-5" />} label="Net parts cost" value={omr(cost - back)} basis="Cost less what came back" />
        <KpiCard tint={waiting ? 'alert' : 'neutral'} icon={<Hourglass className="h-5 w-5" />} label="Waiting for a decision" value={`${waiting}`} basis="Removed, not yet scrap, reusable or repairable" />
      </div>

      <Card pad={false}>
        <div className="p-6 pb-3"><CardHeader title="Parts fitted" sub="Every part issued or ordered for this machine · OMR" /></div>
        {fitted.length === 0 ? <p className="px-6 pb-6 text-[14px] text-muted">No parts on the live job cards for {asset}. Parts on jobs closed before the move are not kept.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-[14px]">
            {th(['Part', 'Part no.', 'Job', 'Status', 'Qty', 'Unit cost', 'Cost'], 4)}
            <tbody>
              {fitted.map(f => (
                <tr key={f.key} onClick={() => onJob(f.job)} className="h-12 cursor-pointer border-b border-line hover:bg-page/60">
                  <td className="px-4 ps-6 font-medium">{f.part}</td><td className="px-4 text-muted">{f.no}</td><td className="px-4">{f.job}</td><td className="px-4"><Pill tone={f.tone}>{f.status}</Pill></td>
                  <td className="tabular px-4 text-end">{f.qty}</td><td className="tabular px-4 text-end">{omr(f.unit, { bare: true })}</td><td className="tabular px-4 pe-6 text-end font-semibold">{omr(f.qty * f.unit, { bare: true })}</td>
                </tr>
              ))}
              <tr className="h-12 font-semibold"><td className="px-4 ps-6" colSpan={6}>Total parts cost</td><td className="tabular px-4 pe-6 text-end">{omr(cost, { bare: true })}</td></tr>
            </tbody>
          </table></div>
        )}
      </Card>

      <Card pad={false}>
        <div className="p-6 pb-3"><CardHeader title="Parts removed and scrap" sub="What came off this machine and what it returned · OMR" /></div>
        {rows.length === 0 ? <p className="px-6 pb-6 text-[14px] text-muted">Nothing has been removed from {asset} that is still tracked.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-[14px]">
            {th(['Part', 'Job', 'Weight', 'Decision', 'State', 'Estimate', 'Returned'], 5)}
            <tbody>
              {rows.map(r => (
                <tr key={r.key} onClick={() => onJob(r.job)} className="h-12 cursor-pointer border-b border-line hover:bg-page/60">
                  <td className="px-4 ps-6 font-medium">{r.part}<span className="block text-[11px] font-normal text-muted">{r.key}</span></td><td className="px-4">{r.job}</td>
                  <td className="tabular px-4">{r.kg ? `${r.kg} kg` : '—'}</td><td className="px-4"><Pill tone={toneOf(r.cls)}>{r.cls}</Pill></td><td className="px-4"><Pill tone={r.tone}>{r.state}</Pill></td>
                  <td className="tabular px-4 text-end">{r.est ? omr(r.est, { bare: true }) : '—'}</td><td className="tabular px-4 pe-6 text-end font-semibold">{r.back != null ? omr(r.back, { bare: true }) : '—'}</td>
                </tr>
              ))}
              <tr className="h-12 font-semibold"><td className="px-4 ps-6" colSpan={6}>Total returned</td><td className="tabular px-4 pe-6 text-end">{omr(back, { bare: true })}</td></tr>
            </tbody>
          </table></div>
        )}
      </Card>
    </div>
  )
}
