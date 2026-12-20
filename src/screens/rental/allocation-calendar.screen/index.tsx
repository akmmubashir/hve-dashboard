import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, TriangleAlert, Plus } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Thumb, Segmented, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { CountChips, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { ASSETS, omr } from '../../../shared/affa/data'
import { useStore } from '../../../shared/affa/store'
import { reassignStore } from '../../../shared/affa/rentalStores'
import { useVehicles, type Vehicle } from '../../../shared/affa/registry'
import { logAudit } from '../../../shared/affa/auditLog'
import { HireInModal } from '../../../shared/affa/thirdPartyHire'
import { useSettings, nonWorking } from '../../../shared/affa/settings'
import { raise, APPROVER_NAME } from '../../../shared/affa/approvals'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>
type F = 'all' | 'conflict' | 'idle' | 'workshop'

export default function R10AllocationCalendar(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [hireIn, setHireIn] = useState(false)
  const st = useSettings()
  const [filter, setFilter] = useState<F>(ctx.focus === 'conflict' ? 'conflict' : (filterArg as F))
  // The window is any run of days: start is a day number (0 = Sun 17 Jan 2027), span how many days are shown.
  const [start, setStart] = useState(0)
  const [span, setSpan] = useState(7)
  const [sel, setSel] = useState<Booking | null>(null)
  const dh = ctx.flags.directHireConfirmed

  const moved = useStore(reassignStore), units = useVehicles()
  const [move, setMove] = useState<Booking | null>(null)
  const all: Row[] = ROWS.map(r => (r.asset === 'EX-024' && dh ? { ...r, bookings: [...r.bookings, { id: 'DH-0391', who: 'Al Batinah Contracting LLC', from: 4, to: 6, kind: 'direct' as const }] } : r))
  // A booking moved to another machine shows on that machine's row.
  const at = (r: Row, b: Booking) => moved[b.id] ?? r.asset
  const extra = [...new Set(Object.values(moved))].filter(id => !all.some(r => r.asset === id))
  const rows: Row[] = [...all, ...extra.map(id => ({ asset: id, bookings: [] }) as Row)].map(r => ({ asset: r.asset, bookings: all.flatMap(x => x.bookings.filter(b => at(x, b) === r.asset)) }))
  const unit = (id: string) => { const a = ASSETS[id as keyof typeof ASSETS], v = units.find(u => u.id === id); return { name: a?.name ?? v?.name ?? id, img: a?.img ?? v?.img ?? '' } }
  const end = start + span - 1
  const vis = (r: Row) => r.bookings.filter(b => b.to >= start && b.from <= end)
  const hasConflict = (r: Row) => vis(r).some((a, i, l) => l.some((b, j) => i < j && a.from <= b.to && b.from <= a.to))
  const isIdle = (r: Row) => vis(r).length === 0
  const isShop = (r: Row) => vis(r).some(b => b.kind === 'workshop')
  const shown = rows.filter(r => filter === 'all' || (filter === 'conflict' ? hasConflict(r) : filter === 'idle' ? isIdle(r) : isShop(r)))
  const days = Array.from({ length: span }, (_, i) => start + i)
  const offOf = (n: number) => nonWorking(st, isoOf(n))
  const cols = `220px repeat(${span}, minmax(0, 1fr))`
  const goTo = (v: string) => { if (!v) return; const [y, m, d] = v.split('-').map(Number); setStart(Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2027, 0, 17)) / 864e5)) }

  return (
    <Shell role="rm" active="calendar" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title="Allocation calendar"
        sub="Which machine is where, day by day. Pick 1, 2, 4 or 8 weeks, step through time or jump to any date. Days off and holidays come from Policy settings."
        actions={<>{st.hireIn && <Button onClick={() => setHireIn(true)}>Hire in from supplier</Button>}<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => ctx.navigate('R16', { focus: 'chooser' })}>Book a machine</Button></>}
      />
      <StateGate state={state} emptyTitle="No machines in this branch" emptyText="Add fleet to Sohar in Master data to plan allocations.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:p-6 sm:pb-4 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex max-w-full items-center gap-1">
                <Button size="sm" variant="ghost" aria-label="Previous period" onClick={() => setStart(x => x - span)}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></Button>
                <span className="tabular min-w-0 text-center text-[14px] font-semibold sm:whitespace-nowrap sm:text-[15px]">{dayLabel(start, true)} – {dayLabel(end, true)}</span>
                <Button size="sm" variant="ghost" aria-label="Next period" onClick={() => setStart(x => x + span)}><ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
              </div>
              <Segmented size="sm" value={String(span)} onChange={v => setSpan(Number(v))} options={[{ value: '7', label: '1 week' }, { value: '14', label: '2 weeks' }, { value: '28', label: '4 weeks' }, { value: '56', label: '8 weeks' }]} />
              <Button size="sm" onClick={() => setStart(0)}>This week</Button>
              <input type="date" aria-label="Go to date" value={isoOf(start)} onChange={e => goTo(e.target.value)} className={`${inputCls} !h-9 !w-[150px]`} />
            </div>
            <div className="lg:ms-auto">
              <CountChips<F> value={filter} onChange={setFilter} items={[
                { value: 'all', label: 'All machines', count: rows.length },
                { value: 'conflict', label: 'Double-booked', count: rows.filter(hasConflict).length, tone: 'alert' },
                { value: 'idle', label: 'Idle in this period', count: rows.filter(isIdle).length },
                { value: 'workshop', label: 'Workshop blocks', count: rows.filter(isShop).length, tone: 'warn' },
              ]} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <div style={{ minWidth: 220 + span * (span <= 7 ? 110 : span <= 14 ? 80 : span <= 28 ? 48 : 30) }}>
              <div className="grid border-y border-line bg-page/60 text-[12px] text-muted" style={{ gridTemplateColumns: cols }}>
                <div className="px-6 py-3 font-medium">Machine</div>
                {days.map((n, i) => { const d = addDays(n), off = offOf(n), wide = span > 14; return <div key={n} title={off ?? undefined} className={`border-s border-line ${wide ? 'px-0.5 py-2 text-center' : 'px-3 py-3'} font-medium ${off ? 'bg-line' : ''} ${n === TODAY_N ? 'text-rental' : ''}`}>{wide ? <><span className="block text-[10px] font-normal text-faint">{i === 0 || d.getDate() === 1 ? MON[d.getMonth()] : DOW[d.getDay()][0]}</span><span className="block">{d.getDate()}</span></> : <>{DOW[d.getDay()]} {d.getDate()}{span <= 7 && off && <span className="ms-1 text-faint">· {off === 'Weekly day off' ? 'day off' : off}</span>}</>}</div> })}
              </div>
              {shown.map(r => {
                const conflict = hasConflict(r)
                return (
                  <div key={r.asset} className="grid border-b border-line last:border-b-0" style={{ gridTemplateColumns: cols }}>
                    <button onClick={() => ctx.navigate('V01', { focus: r.asset })} className="flex items-center gap-3 px-6 py-3 text-start hover:bg-page/60">
                      <Thumb src={unit(r.asset).img} size={30} />
                      <span className="min-w-0"><span className="block text-[14px] font-semibold">{r.asset}</span><span className="block truncate text-[12px] text-muted">{unit(r.asset).name}</span></span>
                    </button>
                    <div className="relative grid" style={{ gridColumn: `span ${span}`, gridTemplateColumns: `repeat(${span}, minmax(0, 1fr))`, minHeight: conflict ? 92 : 60 }}>
                      {days.map(n => <div key={n} className={`border-s border-line ${offOf(n) ? 'bg-line' : ''}`} />)}
                      {vis(r).map((b, idx, list) => {
                        const overlaps = list.slice(0, idx).some(a => a.from <= b.to && b.from <= a.to)
                        const s0 = Math.max(b.from, start), e0 = Math.min(b.to, end)
                        const tone = b.kind === 'workshop' ? 'bg-workshop-tint text-workshop-ink ring-workshop-line' : b.kind === 'direct' ? 'bg-rental text-white ring-rental' : 'bg-rental-tint text-rental-ink ring-rental-line'
                        return (
                          <button
                            key={b.id}
                            onClick={() => setSel(b)}
                            className={`absolute h-8 truncate rounded-[8px] px-2 text-start text-[12px] font-medium ring-1 ring-inset ${tone} ${overlaps ? 'outline-2 outline-alert' : ''}`}
                            style={{ insetInlineStart: `calc(${((s0 - start) / span) * 100}% + 2px)`, width: `calc(${((e0 - s0 + 1) / span) * 100}% - 4px)`, top: overlaps ? 50 : 14 }}
                          >
                            {overlaps && <TriangleAlert className="me-1 inline h-3 w-3 text-alert" />}{b.id} · {b.who}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 border-t border-line px-6 py-3 text-[12px] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-rental-tint ring-1 ring-rental-line" />Formal contract</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-rental" />Direct hire</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-workshop-tint ring-1 ring-workshop-line" />Workshop / PM</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-line" />Day off or holiday</span>
            <span className="flex items-center gap-1.5 text-alert"><TriangleAlert className="h-3.5 w-3.5" />Overlap — must be resolved before dispatch</span>
          </div>
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.id ?? ''} sub={sel?.who}
        footer={sel && sel.kind !== 'workshop' ? <><Button onClick={() => { if (sel.id === 'CT-2027-0142') ctx.navigate('R19'); else { setMove(sel); setSel(null) } }}>{sel.id === 'CT-2027-0142' ? 'Replace on the contract' : 'Reassign machine'}</Button><Button variant="primary" onClick={() => ctx.navigate('R19', sel.id === 'DH-0391' ? { focus: 'DH-0391' } : undefined)}>Open order</Button></> : sel ? <Button variant="primary" onClick={() => ctx.navigate('W14')}>Open job card</Button> : undefined}>
        {sel && <div className="space-y-4">
          {sel.conflictNote && rows.some(r => r.bookings.includes(sel) && hasConflict(r)) && <div className="flex gap-2 rounded-[12px] bg-alert-tint px-4 py-3 text-[13px] text-alert-ink"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{sel.conflictNote}</div>}
          <Facts rows={[['Type', <Pill key="k" tone={sel.kind === 'workshop' ? 'amber' : 'blue'}>{sel.kind === 'workshop' ? 'Workshop block' : sel.kind === 'direct' ? 'Direct hire' : 'Formal contract'}</Pill>], ['Days', `${dayLabel(sel.from, true)} → ${dayLabel(sel.to, true)}`], ['Operator', sel.op ?? 'Equipment only']]} />
        </div>}
      </Drawer>
      {move && <ReassignModal b={move} rows={rows} units={units} name={id => unit(id).name} canHire={st.hireIn} onHire={() => { setMove(null); setHireIn(true) }} onClose={() => setMove(null)} onSave={(to, why) => {
        const from = rows.find(r => r.bookings.some(b => b.id === move.id))!.asset
        reassignStore.set(x => ({ ...x, [move.id]: to }))
        const me = asker(ctx.role)
        logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Moved booking', rec: move.id, diff: `${from} → ${to} · ${why}` })
        setMove(null); ctx.toast(`${move.id} moved from ${from} to ${to}.`)
      }} />}
      {hireIn && <HireInModal onClose={() => setHireIn(false)} onDone={(m, low) => {
        setHireIn(false)
        if (!low) { ctx.toast(m); return }
        const r = raise({ ...asker(ctx.role), type: 'Hire-in agreement', title: `Hire in an 80T crane from ${low.supplier}, ${omr(low.cost)} a month`, approver: low.low ? 'rm' : 'gm', next: low.low && low.over ? 'gm' : undefined, amount: low.cost, amountLabel: `${omr(low.cost)} · ${low.margin.toFixed(1)}% margin`, route: [low.low ? `Hire-ins below ${st.marginFloor}% margin need the Rental Manager (Policy settings).` : '', low.over ? `Hire-ins above ${omr(st.hireInLimit)} need the GM (Approval rules).` : ''].filter(Boolean).join(' '), reason: 'No crane above 50T in the fleet for Sohar Port Extension, 25 Jan – 24 Feb.', evidence: 'Allocation calendar', to: 'R10', approved: `Approved. PO-0231 goes to ${low.supplier}; CR-H080 joins the fleet as hired-in.`, rejected: 'Rejected. The crane is not hired in; look for another supplier or rate.' })
        ctx.toast(`${low.over ? `${omr(low.cost)} is above the hire-in limit` : `Margin ${low.margin.toFixed(1)}% is below ${st.marginFloor}%`}. ${r.id} is with ${APPROVER_NAME[r.approver]}; no purchase order goes out until it is approved.`, 'info')
      }} />}
    </Shell>
  )
}

function ReassignModal({ b, rows, units, name, canHire, onHire, onClose, onSave }: { b: Booking; rows: Row[]; units: Vehicle[]; name: (id: string) => string; canHire: boolean; onHire: () => void; onClose: () => void; onSave: (to: string, why: string) => void }) {
  const from = rows.find(r => r.bookings.some(x => x.id === b.id))!
  const kind = from.asset.split('-')[0] + '-'
  const clear = (r: Row) => from.bookings.filter(x => x.id === b.id).every(x => r.bookings.every(y => x.to < y.from || y.to < x.from))
  const free = [
    ...rows.filter(r => r.asset !== from.asset && r.asset.startsWith(kind) && clear(r)).map(r => r.asset),
    ...units.filter(u => u.id.startsWith(kind) && u.status === 'available' && !rows.some(r => r.asset === u.id)).map(u => u.id),
  ]
  const [to, setTo] = useState(free[0] ?? ''), [why, setWhy] = useState(''), [tried, setTried] = useState(false)
  return (
    <Modal open onClose={onClose} title={`Reassign ${b.id}`} sub={`${b.who} · on ${from.asset} now`} footer={<><Button onClick={onClose}>Cancel</Button>{free.length ? <Button variant="primary" onClick={() => { setTried(true); if (why.trim()) onSave(to, why.trim()) }}>Move booking</Button> : canHire && <Button variant="primary" onClick={onHire}>Hire in from supplier</Button>}</>}>
      {free.length ? <div className="space-y-4">
        <Field label="Move to" required hint="Same type and free for the whole booking. Check that the size fits."><Select value={to} onChange={e => setTo(e.target.value)} className={inputCls}>{free.map(id => <option key={id} value={id}>{id} · {name(id)}{units.find(u => u.id === id) ? ` · ${units.find(u => u.id === id)!.branch}` : ''}</option>)}</Select></Field>
        <Field label="Reason" required error={tried && !why.trim() ? 'Say why the machine changes.' : undefined}><input value={why} onChange={e => setWhy(e.target.value)} className={inputCls} /></Field>
      </div> : <p className="text-[14px]">No other machine of this type is free on these days.{canHire ? ' You can hire one in from a supplier.' : ' Move the dates or wait for a return.'}</p>}
    </Modal>
  )
}

export const args = { state: 'ready', filter: 'all' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'conflict', 'idle', 'workshop'] },
}

type Booking = { id: string; who: string; from: number; to: number; kind: 'formal' | 'direct' | 'workshop'; op?: string; conflictNote?: string }
type Row = { asset: string; bookings: Booking[]; next?: Booking[] }

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** Day 0 is Sun 17 Jan 2027; today (Wed 20 Jan) is day 3. */
const addDays = (n: number) => new Date(2027, 0, 17 + n)
const isoOf = (n: number) => { const d = addDays(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const dayLabel = (n: number, year = false) => { const d = addDays(n); return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}${year ? ' ' + d.getFullYear() : ''}` }
const TODAY_N = 3

const RAW: Row[] = [
  { asset: 'EX-024', bookings: [{ id: 'CT-2027-0142', who: 'Duqm Marine Works', from: 0, to: 6, kind: 'formal', op: 'Mohammed Al Rashdi' }], next: [{ id: 'CT-2027-0142', who: 'Duqm Marine Works', from: 0, to: 6, kind: 'formal' }] },
  { asset: 'EX-031', bookings: [{ id: 'DH-0390', who: 'Sohar Industrial Builders', from: 3, to: 6, kind: 'direct', op: 'Khalid Al Hinai' }, { id: 'Q-0177', who: 'Sohar Industrial Builders (quote)', from: 4, to: 6, kind: 'formal', conflictNote: 'Q-0177 asks for EX-031 on 21–23 Jan, already booked by DH-0390. Choose an alternative or move dates before approval.' }], next: [{ id: 'CT-2027-0136', who: 'Oman Gas Pipelines LLC', from: 0, to: 6, kind: 'formal' }] },
  { asset: 'JCB-031', bookings: [{ id: 'DH-0381', who: 'Al Batinah Contracting LLC', from: 1, to: 3, kind: 'direct', op: 'Sunil Thomas' }], next: [{ id: 'DH-0389', who: 'Al Batinah Contracting LLC', from: 0, to: 2, kind: 'direct' }] },
  { asset: 'CR-012', bookings: [{ id: 'JOB-0088', who: 'Replacement review · workshop', from: 0, to: 6, kind: 'workshop' }], next: [{ id: 'JOB-0088', who: 'Workshop', from: 0, to: 3, kind: 'workshop' }] },
  { asset: 'RR-007', bookings: [{ id: 'CT-2027-0128', who: 'Batinah Coastal Road JV', from: 0, to: 6, kind: 'formal' }], next: [{ id: 'CT-2027-0128', who: 'Batinah Coastal Road JV', from: 0, to: 0, kind: 'formal' }] },
  { asset: 'FL-008', bookings: [{ id: 'CT-2027-0131', who: 'Sohar Industrial Builders', from: 0, to: 3, kind: 'formal' }, { id: 'DH-0388', who: 'Nizwa Builders Est.', from: 2, to: 4, kind: 'direct', conflictNote: 'CT-2027-0131 return is due Wed 20; DH-0388 started Tue 19. Confirm the return or swap to another forklift.' }] },
  { asset: 'TM-003', bookings: [] },
]

/** Later bookings, as day numbers from Sun 17 Jan. */
const EXTRA: Record<string, Booking[]> = {
  'EX-024': [{ id: 'CT-2027-0142', who: 'Duqm Marine Works', from: 14, to: 14, kind: 'formal', op: 'Mohammed Al Rashdi' }, { id: 'CT-2027-0151', who: 'Oman Gas Pipelines LLC', from: 19, to: 40, kind: 'formal' }],
  'EX-031': [{ id: 'DH-0395', who: 'Muscat Roads & Bridges', from: 22, to: 28, kind: 'direct' }],
  'JCB-031': [{ id: 'DH-0392', who: 'Nizwa Builders Est.', from: 21, to: 24, kind: 'direct' }],
  'RR-007': [{ id: 'Q-0175', who: 'Muscat Roads & Bridges', from: 15, to: 103, kind: 'formal' }],
  'FL-008': [{ id: 'CT-2027-0145', who: 'Nizwa Builders Est.', from: 8, to: 14, kind: 'formal' }, { id: 'JOB-0101', who: 'Preventive service · workshop', from: 30, to: 31, kind: 'workshop' }],
  'CR-012': [{ id: 'JOB-0088', who: 'Workshop', from: 11, to: 12, kind: 'workshop' }],
  'TM-003': [{ id: 'ENQ-0409', who: 'Duqm Marine Works (tar machine)', from: 16, to: 18, kind: 'direct' }],
}
const ROWS: Row[] = RAW.map(r => {
  const all = [...r.bookings, ...(r.next ?? []).map(b => ({ ...b, from: b.from + 7, to: b.to + 7 })), ...(EXTRA[r.asset] ?? [])].sort((a, b) => a.from - b.from)
  const out: Booking[] = []
  for (const b of all) { const p = out.find(x => x.id === b.id && b.from <= x.to + 1 && b.from >= x.from); if (p) p.to = Math.max(p.to, b.to); else out.push({ ...b }) }
  return { asset: r.asset, bookings: out }
})
