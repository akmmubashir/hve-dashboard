import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, TriangleAlert, Plus } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Thumb, Segmented } from '../../../shared/affa/ui'
import { CountChips, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { ASSETS, type AssetId } from '../../../shared/affa/data'
import { HireInModal } from '../../../shared/affa/thirdPartyHire'
import { useSettings } from '../../../shared/affa/settings'
import { raise, APPROVER_NAME } from '../../../shared/affa/approvals'

type Props = Partial<typeof args>
type F = 'all' | 'conflict' | 'idle' | 'workshop'

export default function R10AllocationCalendar(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [hireIn, setHireIn] = useState(false)
  const st = useSettings()
  const [filter, setFilter] = useState<F>(filterArg as F)
  const [week, setWeek] = useState<'this' | 'next'>('this')
  const [sel, setSel] = useState<Booking | null>(null)
  const dh = ctx.flags.directHireConfirmed

  const rows = ROWS.map(r => (r.asset === 'EX-024' && dh ? { ...r, bookings: [...r.bookings, { id: 'DH-0391', who: 'Al Batinah Contracting LLC', from: 4, to: 6, kind: 'direct' as const }] } : r))
  const hasConflict = (r: Row) => r.bookings.some((a, i) => r.bookings.some((b, j) => i < j && a.from <= b.to && b.from <= a.to))
  const isIdle = (r: Row) => r.bookings.length === 0
  const isShop = (r: Row) => r.bookings.some(b => b.kind === 'workshop')
  const shown = rows.filter(r => filter === 'all' || (filter === 'conflict' ? hasConflict(r) : filter === 'idle' ? isIdle(r) : isShop(r)))
  const days = week === 'this' ? DAYS : NEXT

  return (
    <Shell role="rm" active="calendar" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title="Allocation calendar"
        sub="Which machine is where, day by day. Week starts Sunday; Friday and Saturday are the weekend."
        actions={<>{st.hireIn && <Button onClick={() => setHireIn(true)}>Hire in from supplier</Button>}<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => ctx.navigate('R16', { focus: 'chooser' })}>Book a machine</Button></>}
      />
      <StateGate state={state} emptyTitle="No machines in this branch" emptyText="Add fleet to Sohar in Master data to plan allocations.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:p-6 sm:pb-4 lg:flex-row lg:items-center">
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" aria-label="Previous week" disabled={week === 'this'} onClick={() => setWeek('this')}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></Button>
              <span className="tabular whitespace-nowrap text-[15px] font-semibold">{week === 'this' ? 'Sun 17 – Sat 23 Jan 2027' : 'Sun 24 – Sat 30 Jan 2027'}</span>
              <Button size="sm" variant="ghost" aria-label="Next week" disabled={week === 'next'} onClick={() => setWeek('next')}><ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
              <Segmented size="sm" value={week} onChange={setWeek} options={[{ value: 'this', label: 'This week' }, { value: 'next', label: 'Next week' }]} />
            </div>
            <div className="lg:ms-auto">
              <CountChips<F> value={filter} onChange={setFilter} items={[
                { value: 'all', label: 'All machines', count: rows.length },
                { value: 'conflict', label: 'Double-booked', count: rows.filter(hasConflict).length, tone: 'alert' },
                { value: 'idle', label: 'Idle all week', count: rows.filter(isIdle).length },
                { value: 'workshop', label: 'Workshop blocks', count: rows.filter(isShop).length, tone: 'warn' },
              ]} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[960px]">
              <div className="grid grid-cols-[220px_repeat(7,minmax(0,1fr))] border-y border-line bg-page/60 text-[12px] text-muted">
                <div className="px-6 py-3 font-medium">Machine</div>
                {days.map((d, i) => <div key={d} className={`border-s border-line px-3 py-3 font-medium ${i >= 5 ? 'bg-[#EEF0F4]' : ''} ${week === 'this' && i === 3 ? 'text-rental' : ''}`}>{d}{i >= 5 && <span className="ms-1 text-faint">· weekend</span>}</div>)}
              </div>
              {shown.map(r => {
                const conflict = hasConflict(r)
                return (
                  <div key={r.asset} className="grid grid-cols-[220px_repeat(7,minmax(0,1fr))] border-b border-line last:border-b-0">
                    <button onClick={() => ctx.navigate('V01')} className="flex items-center gap-3 px-6 py-3 text-start hover:bg-page/60">
                      <Thumb src={ASSETS[r.asset].img} size={30} />
                      <span className="min-w-0"><span className="block text-[14px] font-semibold">{r.asset}</span><span className="block truncate text-[12px] text-muted">{ASSETS[r.asset].name}</span></span>
                    </button>
                    <div className="relative col-span-7 grid grid-cols-7" style={{ minHeight: conflict ? 92 : 60 }}>
                      {days.map((d, i) => <div key={d} className={`border-s border-line ${i >= 5 ? 'bg-[#F3F4F7]' : ''}`} />)}
                      {(week === 'this' ? r.bookings : r.next ?? []).map((b, idx) => {
                        const overlaps = conflict && idx > 0
                        const tone = b.kind === 'workshop' ? 'bg-workshop-tint text-workshop-ink ring-[#FED7AA]' : b.kind === 'direct' ? 'bg-rental text-white ring-rental' : 'bg-rental-tint text-[#1D4ED8] ring-[#BFDBFE]'
                        return (
                          <button
                            key={b.id}
                            onClick={() => setSel(b)}
                            className={`absolute h-8 truncate rounded-[8px] px-2 text-start text-[12px] font-medium ring-1 ring-inset ${tone} ${overlaps ? 'outline-2 outline-alert' : ''}`}
                            style={{ insetInlineStart: `calc(${(b.from / 7) * 100}% + 4px)`, width: `calc(${((b.to - b.from + 1) / 7) * 100}% - 8px)`, top: overlaps ? 50 : 14 }}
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
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-rental-tint ring-1 ring-[#BFDBFE]" />Formal contract</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-rental" />Direct hire</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-workshop-tint ring-1 ring-[#FED7AA]" />Workshop / PM</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-[#F3F4F7]" />Fri–Sat weekend</span>
            <span className="flex items-center gap-1.5 text-alert"><TriangleAlert className="h-3.5 w-3.5" />Overlap — must be resolved before dispatch</span>
          </div>
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.id ?? ''} sub={sel?.who}
        footer={sel && sel.kind !== 'workshop' ? <><Button onClick={() => { setSel(null); ctx.toast(`Reassign ${sel.id}: EX-031 (hired-in) is free on those days.`, 'info') }}>Reassign machine</Button><Button variant="primary" onClick={() => ctx.navigate('R19', sel.id === 'DH-0391' ? { focus: 'DH-0391' } : undefined)}>Open order</Button></> : sel ? <Button variant="primary" onClick={() => ctx.navigate('W14')}>Open job card</Button> : undefined}>
        {sel && <div className="space-y-4">
          {sel.conflictNote && <div className="flex gap-2 rounded-[12px] bg-alert-tint px-4 py-3 text-[13px] text-[#B91C1C]"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{sel.conflictNote}</div>}
          <Facts rows={[['Type', <Pill key="k" tone={sel.kind === 'workshop' ? 'amber' : 'blue'}>{sel.kind === 'workshop' ? 'Workshop block' : sel.kind === 'direct' ? 'Direct hire' : 'Formal contract'}</Pill>], ['Days', `${DAYS[sel.from]} → ${DAYS[sel.to]}`], ['Operator', sel.op ?? 'Equipment only']]} />
        </div>}
      </Drawer>
      {hireIn && <HireInModal onClose={() => setHireIn(false)} onDone={(m, low) => {
        setHireIn(false)
        if (!low) { ctx.toast(m); return }
        const r = raise({ ...asker(ctx.role), type: 'Hire-in below margin', title: `Hire in an 80T crane from ${low.supplier} at ${low.margin.toFixed(1)}% margin`, approver: 'rm', amount: low.cost, amountLabel: `${low.margin.toFixed(1)}% margin`, route: `Hire-ins below ${st.marginFloor}% margin need approval (Policy settings).`, reason: 'No crane above 50T in the fleet for Sohar Port Extension, 25 Jan – 24 Feb.', evidence: 'Allocation calendar', to: 'R10', approved: `Approved. PO-0231 goes to ${low.supplier}; CR-H080 joins the fleet as hired-in.`, rejected: 'Rejected. The crane is not hired in; look for another supplier or rate.' })
        ctx.toast(`Margin ${low.margin.toFixed(1)}% is below ${st.marginFloor}%. ${r.id} is with ${APPROVER_NAME[r.approver]}; no purchase order goes out until it is approved.`, 'info')
      }} />}
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'all' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'conflict', 'idle', 'workshop'] },
}

type Booking = { id: string; who: string; from: number; to: number; kind: 'formal' | 'direct' | 'workshop'; op?: string; conflictNote?: string }
type Row = { asset: AssetId; bookings: Booking[]; next?: Booking[] }

const DAYS = ['Sun 17', 'Mon 18', 'Tue 19', 'Wed 20', 'Thu 21', 'Fri 22', 'Sat 23']
const NEXT = ['Sun 24', 'Mon 25', 'Tue 26', 'Wed 27', 'Thu 28', 'Fri 29', 'Sat 30']

const ROWS: Row[] = [
  { asset: 'EX-024', bookings: [{ id: 'CT-2027-0142', who: 'Duqm Marine Works', from: 0, to: 6, kind: 'formal', op: 'Mohammed Al Rashdi' }], next: [{ id: 'CT-2027-0142', who: 'Duqm Marine Works', from: 0, to: 6, kind: 'formal' }] },
  { asset: 'EX-031', bookings: [{ id: 'DH-0390', who: 'Sohar Industrial Builders', from: 3, to: 6, kind: 'direct', op: 'Khalid Al Hinai' }, { id: 'Q-0177', who: 'Sohar Industrial Builders (quote)', from: 4, to: 6, kind: 'formal', conflictNote: 'Q-0177 asks for EX-031 on 21–23 Jan, already booked by DH-0390. Choose an alternative or move dates before approval.' }], next: [{ id: 'CT-2027-0136', who: 'Oman Gas Pipelines LLC', from: 0, to: 6, kind: 'formal' }] },
  { asset: 'JCB-031', bookings: [{ id: 'DH-0381', who: 'Al Batinah Contracting LLC', from: 1, to: 3, kind: 'direct', op: 'Sunil Thomas' }], next: [{ id: 'DH-0389', who: 'Al Batinah Contracting LLC', from: 0, to: 2, kind: 'direct' }] },
  { asset: 'CR-012', bookings: [{ id: 'JOB-0088', who: 'Replacement review · workshop', from: 0, to: 6, kind: 'workshop' }], next: [{ id: 'JOB-0088', who: 'Workshop', from: 0, to: 3, kind: 'workshop' }] },
  { asset: 'RR-007', bookings: [{ id: 'CT-2027-0128', who: 'Batinah Coastal Road JV', from: 0, to: 6, kind: 'formal' }], next: [{ id: 'CT-2027-0128', who: 'Batinah Coastal Road JV', from: 0, to: 0, kind: 'formal' }] },
  { asset: 'FL-008', bookings: [{ id: 'CT-2027-0131', who: 'Sohar Industrial Builders', from: 0, to: 3, kind: 'formal' }, { id: 'DH-0388', who: 'Nizwa Builders Est.', from: 2, to: 4, kind: 'direct', conflictNote: 'CT-2027-0131 return is due Wed 20; DH-0388 started Tue 19. Confirm the return or swap to another forklift.' }] },
  { asset: 'TM-003', bookings: [] },
]
