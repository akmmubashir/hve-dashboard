import React, { useState } from 'react'
import { Wrench, Receipt, Banknote, Clock3, Landmark, Hourglass, Percent } from 'lucide-react'
import { Card, CardHeader, KpiCard, Button, Status, Pill, Segmented } from '../../../shared/affa/ui'
import { useMJobs, type MJob } from '../../../shared/affa/mechanicJob'
import { allInvoices } from '../../../shared/affa/invoices'
import { ORDER_ROWS } from '../../../shared/affa/rentalData'
import { omr } from '../../../shared/affa/data'
import { knownCosts } from '../../../shared/affa/closedJob'
import type { Vehicle } from '../../../shared/affa/registry'

/** One line in the job history. Open and closed jobs sit in the same list. */
export type JobLine = { id: string; work: string; when: string; closed: boolean; label: string; down: number; parts: number; labour: number; live: boolean }

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
const STAGE_LABEL: Record<string, string> = { assigned: 'Assigned', accepted: 'Accepted', inspecting: 'Inspecting', transport: 'To workshop', working: 'In workshop', paused: 'Paused', complete: 'Being tested', qcFailed: 'Test failed', closed: 'Closed', declined: 'Declined' }

/** Old jobs from the register plus the live job cards, newest first. A live job card replaces a register line with the same number. */
export function jobLines(asset: string, register: [string, string, string, string][], live: MJob[]): JobLine[] {
  const mine = live.filter(j => j.asset === asset)
  const old: JobLine[] = register.filter(r => !mine.some(j => j.id === r[0])).map(r => {
    const h = hash(r[0]), closed = r[3] === 'approved'
    const k = knownCosts[r[0]]
    return { id: r[0], work: r[1], when: r[2], closed, label: closed ? 'Closed' : 'In workshop', down: k?.down ?? (closed ? 2 + (h % 9) : 8), parts: k?.parts ?? 180 + (h % 40) * 35, labour: k?.labour ?? 90 + (h % 25) * 12, live: false }
  })
  const now: JobLine[] = mine.map(j => ({
    id: j.id, work: j.work, when: `${j.site} · ${j.minutes ? `${(j.minutes / 60).toFixed(1)} h worked` : 'not started'}`, closed: j.stage === 'closed' || j.stage === 'declined',
    label: STAGE_LABEL[j.stage] ?? j.stage, down: Math.max(1, Math.round(j.minutes / 60 / 8)), parts: j.parts.reduce((a, p) => a + p.qty * (60 + (hash(p.part) % 14) * 25), 0), labour: Math.round((j.minutes / 60) * 8 * 100) / 100, live: true,
  }))
  const ordered = (rows: JobLine[]) => [...rows].sort((a, b) => Number(a.closed) - Number(b.closed))
  return [...ordered(now), ...ordered(old)]
}

/** The whole history of job cards for one machine, open or closed, with what each cost. */
export function JobHistory({ asset, register, limit, onOpen, onAll }: { asset: string; register: [string, string, string, string][]; limit?: number; onOpen: (j: JobLine) => void; onAll?: () => void }) {
  const live = useMJobs()
  const [f, setF] = useState<'all' | 'open' | 'closed'>('all')
  const all = jobLines(asset, register, live)
  const rows = all.filter(j => f === 'all' || (f === 'closed') === j.closed)
  const shown = limit ? rows.slice(0, limit) : rows
  const open = all.filter(j => !j.closed).length, spend = all.reduce((a, j) => a + j.parts + j.labour, 0)
  return (
    <Card pad={false} className="mt-6">
      <div className="flex flex-wrap items-center gap-3 p-6 pb-3">
        <CardHeader title="Job card history" sub={`${all.length} job${all.length === 1 ? '' : 's'} · ${open} open · ${all.length - open} closed · ${omr(spend)} spent on repairs`} />
        {!limit && <Segmented size="sm" value={f} onChange={setF} options={[{ value: 'all', label: `All ${all.length}` }, { value: 'open', label: `Open ${open}` }, { value: 'closed', label: `Closed ${all.length - open}` }]} />}
      </div>
      {shown.length === 0 ? <p className="px-6 pb-6 text-[14px] text-muted">No job cards recorded for {asset}.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[14px]">
            <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{['Job card', 'Work', 'Where · when', 'Status', 'Down', 'Parts', 'Labour', 'Total'].map((h, i) => <th key={h} className={`px-4 py-2.5 font-medium first:ps-6 last:pe-6 ${i > 3 ? 'text-end' : 'text-start'}`}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map(j => (
                <tr key={j.id} onClick={() => onOpen(j)} className="h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                  <td className="px-4 ps-6 font-semibold">{j.id}</td>
                  <td className="px-4">{j.work}</td>
                  <td className="px-4 text-[13px] text-muted">{j.when}</td>
                  <td className="px-4"><Status s={j.closed ? 'approved' : 'workshop'} label={j.label} /></td>
                  <td className="tabular px-4 text-end">{j.down} d</td>
                  <td className="tabular px-4 text-end">{omr(j.parts, { bare: true })}</td>
                  <td className="tabular px-4 text-end">{omr(j.labour, { bare: true })}</td>
                  <td className="tabular px-4 pe-6 text-end font-semibold">{omr(j.parts + j.labour, { bare: true })}{!j.closed && <span className="block text-[11px] font-normal text-muted">estimate</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {limit && rows.length > limit && onAll && <div className="border-t border-line px-6 py-3"><Button size="sm" onClick={onAll}>See all {rows.length} job cards</Button></div>}
    </Card>
  )
}

const MON = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan']
/** More money facts for one machine: book value, payback, what it is owed, monthly trend and repair spend against revenue. */
export function AssetFinance({ u, rev, cost, register, goReceivables }: { u: Vehicle; rev: number; cost: number; register: [string, string, string, string][]; goReceivables?: () => void }) {
  const live = useMJobs()
  const jobs = jobLines(u.id, register, live)
  const repair = jobs.reduce((a, j) => a + j.parts + j.labour, 0)
  const hired = u.own === 'Hired-in'
  const age = Math.max(1, 2027 - u.year)
  const life = 8, dep = u.value ? u.value / life : 0, acc = Math.min(u.value, dep * age), nbv = Math.max(0, u.value - acc)
  const profit = rev - cost, yearly = profit / age
  const payback = !hired && u.value && yearly > 0 ? Math.max(0, (u.value - profit) / yearly) : null
  // What customers owe for this machine: invoice lines that name it, and unbilled hours on its orders.
  const lines = allInvoices().flatMap(i => i.lines.filter(l => l[0].startsWith(u.id)).map(l => ({ amt: l[1], g: i.g, due: i.due })))
  const sum = (g: string[]) => lines.filter(l => g.includes(l.g)).reduce((a, l) => a + l.amt, 0)
  const invoiced = sum(['posted', 'paid', 'overdue']), paid = sum(['paid']), overdue = sum(['overdue']), draft = sum(['draft'])
  const unbilled = ORDER_ROWS.filter(o => o.assets.includes(u.id)).reduce((a, o) => a + (o.unbilled ?? 0), 0)
  const h = hash(u.id)
  const months = MON.map((m, i) => { const k = 1 + 0.18 * Math.sin((i + h) * 1.7); return { m, r: Math.round((rev / (age * 12)) * k), c: Math.round((cost / (age * 12)) * (1 + 0.1 * Math.cos((i + h) * 1.3))) } })
  const top = Math.max(...months.flatMap(x => [x.r, x.c]), 1)
  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard tint="fleet" icon={<Landmark className="h-5 w-5" />} label={hired ? 'Owner’s rate' : 'Book value'} value={hired ? 'Hired in' : u.value ? omr(nbv) : '—'} basis={hired ? `Cost is the owner’s rate, no depreciation` : u.value ? `${omr(u.value)} cost − ${omr(acc)} depreciation (${life}-year straight line)` : 'Cost not entered'} />
        <KpiCard tint="finance" icon={<Hourglass className="h-5 w-5" />} label="Payback" value={payback === null ? '—' : payback < 0.1 ? 'Paid back' : `${payback.toFixed(1)} years left`} basis={payback === null ? (hired ? 'Not owned by AAFA' : 'Not earning above cost yet') : `At ${omr(yearly)} profit a year so far`} />
        <KpiCard tint="workshop" icon={<Wrench className="h-5 w-5" />} label="Repair spend" value={omr(repair)} basis={`${rev ? ((repair / rev) * 100).toFixed(1) : '0.0'}% of revenue · ${jobs.length} job cards`} />
        <KpiCard tint={profit < 0 ? 'alert' : 'rental'} icon={<Percent className="h-5 w-5" />} label="Profit margin" value={rev ? `${((profit / rev) * 100).toFixed(1).replace('-', '−')}%` : '—'} basis={`${omr(profit)} on ${omr(rev)} revenue`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Billed for this machine" sub="From invoice lines and unbilled hours on its orders" />
          <div className="grid grid-cols-2 gap-3 text-[14px]">
            {([['Invoiced', invoiced, Receipt, ''], ['Paid', paid, Banknote, 'text-finance'], ['Overdue', overdue, Clock3, overdue ? 'text-alert-ink' : ''], ['Draft, not sent', draft, Receipt, ''], ['Unbilled hours', unbilled, Clock3, unbilled ? 'text-workshop-ink' : '']] as const).map(([l, a, Icon, tone]) => (
              <div key={l} className="rounded-[12px] border border-line p-3"><p className="flex items-center gap-1.5 text-[12px] text-muted"><Icon className="h-3.5 w-3.5" />{l}</p><p className={`tabular mt-1 text-[17px] font-semibold ${tone}`}>{omr(a)}</p></div>
            ))}
            <div className="rounded-[12px] border border-line p-3"><p className="text-[12px] text-muted">Still to collect</p><p className="tabular mt-1 text-[17px] font-semibold">{omr(Math.max(0, invoiced - paid))}</p></div>
          </div>
          {goReceivables && <Button size="sm" className="mt-4" onClick={goReceivables}>Open receivables</Button>}
        </Card>

        <Card>
          <CardHeader title="Last 6 months" sub="Revenue against cost · recognized · OMR" />
          <div className="space-y-2.5">
            {months.map(x => (
              <div key={x.m} className="grid grid-cols-[34px_1fr_auto] items-center gap-3 text-[12px]">
                <span className="text-muted">{x.m}</span>
                <span className="space-y-1">
                  <span className="block h-2 rounded-full bg-finance/70" style={{ width: `${(x.r / top) * 100}%` }} />
                  <span className="block h-2 rounded-full bg-workshop/60" style={{ width: `${(x.c / top) * 100}%` }} />
                </span>
                <span className={`tabular w-24 text-end font-medium ${x.r - x.c < 0 ? 'text-alert-ink' : ''}`}>{x.r - x.c < 0 ? '−' : ''}{omr(Math.abs(x.r - x.c), { bare: true })}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-3 text-[12px] text-muted"><span className="inline-flex items-center gap-1"><i className="h-2 w-4 rounded-full bg-finance/70" />Revenue</span><span className="inline-flex items-center gap-1"><i className="h-2 w-4 rounded-full bg-workshop/60" />Cost</span><span className="ms-auto">Margin each month</span></p>
        </Card>
      </div>

      {!hired && u.value > 0 && (
        <Card pad={false}>
          <div className="p-6 pb-3"><CardHeader title="Depreciation and book value" sub={`${omr(u.value)} at cost · ${life}-year straight line · ${omr(dep)} a year`} /></div>
          <table className="w-full text-[14px]">
            <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{['Year', 'Depreciation', 'Accumulated', 'Book value'].map((h, i) => <th key={h} className={`px-6 py-2.5 font-medium ${i ? 'text-end' : 'text-start'}`}>{h}</th>)}</tr></thead>
            <tbody>
              {[0, 1, 2, 3, 4].map(i => { const y = Math.max(u.year + 1, 2027 - 2) + i, a = Math.min(u.value, dep * (y - u.year)), before = Math.min(u.value, dep * (y - 1 - u.year)); return (
                <tr key={y} className={`h-11 border-b border-line last:border-b-0 ${y === 2027 ? 'bg-primary-tint/40 font-medium' : ''}`}><td className="px-6">{y}{y === 2027 && <Pill tone="blue" className="ms-2">This year</Pill>}</td><td className="tabular px-6 text-end">{omr(a - before, { bare: true })}</td><td className="tabular px-6 text-end">{omr(a, { bare: true })}</td><td className="tabular px-6 text-end">{omr(u.value - a, { bare: true })}</td></tr>
              ) })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
