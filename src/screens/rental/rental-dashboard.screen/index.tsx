import React, { useState } from 'react'
import { tsStore } from '../../../shared/affa/rentalStores'
import {
  Truck, CircleCheck, FileText, Zap, Clock3, Receipt, Plus, Scale, CalendarClock, Undo2, TriangleAlert,
  Check, MessageSquareWarning, Forward, Lock, Camera, PenLine, Filter, ArrowUpDown, Search, Sparkles, Phone,
} from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { HeroCard, FigureCard } from '../../../shared/affa/hero'
import { Card, CardHeader, KpiCard, ActionRow, StateGate, Button, Status, Pill, Avatar, Modal, Bar, Kebab, Segmented, inputCls } from '../../../shared/affa/ui'
import { AreaChart } from '../../../shared/affa/charts'
import { canOpen, useAffa } from '../../../shared/affa/context'
import { askContact } from '../../../shared/affa/actions'
import { peopleStore } from '../../../shared/affa/people'
import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function R01RentalDashboard(props: Props) {
  const { state, timesheetPanel } = { ...args, ...props }
  const ctx = useAffa()
  const f = ctx.flags
  const [ts, setTs] = useState<null | 'TS-0084' | 'TS-0091'>(timesheetPanel ? 'TS-0084' : null)
  const [view, setView] = useState<'all' | 'formal' | 'direct'>('all')

  const orders = [...(f.directHireConfirmed ? [NEW_DH] : []), ...ORDERS].filter(o => view === 'all' || o.kind.toLowerCase() === view)

  return (
    <Shell role="rm" active="dashboard" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title="Rental dashboard"
        sub="Salim Al Harthy · what needs you today, then how the fleet and team are doing"
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => ctx.navigate('R16', { focus: 'chooser' })}>New rental</Button>}
      />
      <ContextBar items={[{ label: 'Company', value: 'AAFA Heavy Equipment LLC' }, { label: 'Branch', value: 'Sohar' }, { label: 'Period', value: 'Today · 20 Jan 2027' }, { label: 'Compare', value: 'Last Wednesday' }]} />

      <StateGate state={state}>
        {f.qcPassed && (
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-finance-line bg-finance-tint px-4 py-3 text-[14px]">
            <CircleCheck className="h-5 w-5 text-finance" />
            <span><b>EX-024 is Available again.</b> Operator QC passed by Mohammed Al Rashdi · JOB-0092 closed by Rajesh Kumar.</span>
            <Button size="sm" className="ms-auto" onClick={() => ctx.navigate('V01')}>Open EX-024</Button>
          </div>
        )}

        <div className="mb-6 grid gap-4 md:grid-cols-2">
          <HeroCard title="Machines on rent" sub="Last 8 weeks · tap a week" value="112" note="Owned 103 · Hired-in 9" labels={['W48', 'W49', 'W50', 'W51', 'W52', 'W1', 'W2', 'W3']} data={[98, 101, 99, 104, 106, 108, 109, 112]} onOpen={() => ctx.navigate('V01')} />
          <FigureCard title="Waiting for you" value={f.timesheetApproved ? '27' : '28'} note="Timesheets to approve, oldest 4 days" action="Review timesheets" onAction={() => ctx.navigate('R12')} tone="workshop" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
          <KpiCard tint="rental" icon={<Truck className="h-5 w-5" />} label="On rent" value="112" basis="Owned 103 · Hired-in 9" delta={2.7} deltaSuffix="vs last wk" onClick={() => ctx.navigate('V01')} />
          <KpiCard tint="finance" icon={<CircleCheck className="h-5 w-5" />} label="Available" value={f.qcPassed ? '21' : '20'} basis={f.qcPassed ? 'Incl. EX-024 released 15:40' : 'Cleared for dispatch'} delta={-4.8} deltaGood="down" deltaSuffix="vs last wk" onClick={() => ctx.navigate('V01')} />
          <KpiCard tint="rental" icon={<FileText className="h-5 w-5" />} label="Active contracts" value={f.directHireConfirmed ? '43' : '42'} basis="Formal 24 · Direct 18" onClick={() => setView('formal')} foot={<span className="text-[12px] text-muted">3 expire this week</span>} />
          <KpiCard tint="primary" icon={<Zap className="h-5 w-5" />} label="Direct hires today" value={f.directHireConfirmed ? '19' : '18'} basis="Hourly 11 · Daily 7" onClick={() => setView('direct')} delta={12.5} deltaSuffix="vs last Wed" />
          <KpiCard tint="workshop" icon={<Clock3 className="h-5 w-5" />} label="Pending timesheets" value={f.timesheetApproved ? '27' : '28'} basis="Oldest 4 days · 1 disputed" onClick={() => setTs('TS-0084')} foot={<span className="text-[12px] text-muted">Awaiting your approval</span>} />
          <KpiCard tint="alert" icon={<Receipt className="h-5 w-5" />} label="Approved, unbilled" value={f.timesheetApproved ? '133.5 h' : '124 h'} basis="Est. OMR 4,960.000 · Estimated" onClick={() => canOpen(ctx.role, 'F01') ? ctx.navigate('F01', { focus: 'billing' }) : ctx.navigate('R22')} foot={<span className="text-[12px] text-muted">With Finance</span>} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title="Action centre" sub="Sorted by impact on billing and availability" action={<Pill tone="amber">5 items</Pill>} />
            {!f.timesheetApproved && (
              <ActionRow icon={<Clock3 className="h-4 w-4" />} tone="amber" title="TS-0084 · JCB-031 · Sunil Thomas · 9.5 h on 19 Jan" reason="Customer signed · meter photo attached" owner="You" age="Submitted 21 h ago" action="Review" onAction={() => setTs('TS-0084')} />
            )}
            <ActionRow icon={<Scale className="h-4 w-4" />} tone="red" title="Timesheet dispute — operator 10 h vs customer 8 h (TS-0091)" reason="EX-031 · Al Batinah Contracting LLC · check meter photo" owner="You" age="2 days" action="Check meter" onAction={() => setTs('TS-0091')} />
            <ActionRow icon={<TriangleAlert className="h-4 w-4" />} tone="red" title="Only matching excavator for Q-0177 was just booked by DH-0390 — choose an alternative" reason="Quotation awaiting approval · Sohar Industrial Builders" owner="Ahmed Al Balushi" age="35 min" action="See alternatives" onAction={() => ctx.navigate('R10', { focus: 'conflict' })} />
            <ActionRow icon={<CalendarClock className="h-4 w-4" />} tone="blue" title="3 contracts expire this week — CT-2027-0142 ends 31 Jan" reason="Extend, renew or plan return" owner="Ahmed Al Balushi" age="Due Thu" action="Open contract" onAction={() => ctx.navigate('R19')} />
            <ActionRow icon={<Undo2 className="h-4 w-4" />} tone="blue" title="2 returns due today — DH-0381 TM-003, CT-2027-0131 FL-008" reason="Inspection slot 15:00" owner="Ahmed Al Balushi" age="Today" action="Returns" onAction={() => ctx.navigate('R24')} />
          </Card>

          <Card>
            <CardHeader title="Enquiry pipeline" sub="Jan 2027 · count of enquiries by stage" onViewAll={() => ctx.navigate('R05')} />
            <div className="space-y-3">
              {PIPE.map((p, i) => (
                <button key={p.stage} onClick={() => ctx.navigate('R05', { focus: p.stage })} className="block w-full text-start">
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <span className="font-medium">{p.stage}</span>
                    <span className="tabular font-semibold">{p.count}{i > 0 && <span className="ms-2 text-[12px] font-normal text-muted">{p.conv}</span>}</span>
                  </div>
                  <div className="h-8 overflow-hidden rounded-[8px] bg-page">
                    <div className="h-full rounded-[8px]" style={{ width: `${(p.count / 14) * 100}%`, background: p.color }} />
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-[12px] bg-rental-tint px-4 py-3 text-[13px]">
              <span className="text-muted">Enquiry → won conversion</span>
              <span className="tabular text-[16px] font-semibold text-rental">42.9%</span>
            </div>
            <p className="mt-2 text-[12px] text-muted">Contract value is pipeline, not earned revenue.</p>
          </Card>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader title="Utilization — owned vs hired-in" sub="Last 8 weeks · billable ÷ available hours" action={<div className="flex items-center gap-3 text-[12px] text-muted"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rental" />Owned</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-fleet" />Hired-in</span></div>} />
            <AreaChart labels={['W48', 'W49', 'W50', 'W51', 'W52', 'W1', 'W2', 'W3']} series={[{ name: 'Owned', color: '#2563EB', data: [74, 76, 78, 75, 70, 79, 82, 81] }, { name: 'Hired-in', color: '#7C3AED', data: [88, 90, 86, 91, 84, 92, 93, 95] }]} format={v => `${v.toFixed(0)}%`} height={220} defaultIndex={7} />
          </Card>
          <Card>
            <CardHeader title="Rental executives" sub="This month · follow-ups overdue in red" />
            <div className="space-y-3">
              {EXECS.map(e => (
                <div key={e.name} className="flex items-center gap-3 rounded-[12px] border border-line p-3">
                  <Avatar name={e.name} color={e.color} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium">{e.name}</p>
                    <p className="text-[12px] text-muted">{e.enq} enquiries · {e.won} won</p>
                  </div>
                  <div className="text-end">
                    <p className={`tabular text-[14px] font-semibold ${e.overdue ? 'text-alert' : 'text-finance'}`}>{e.overdue}</p>
                    <p className="text-[11px] text-muted">overdue</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card pad={false} className="mt-6">
          <div className="p-6 pb-3"><CardHeader title="Operators on site" sub="Today · shift and missing timesheets" /></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-[14px]">
              <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{['Operator', 'Site', 'Machine', 'Shift', 'Missing timesheets', ''].map(h => <th key={h} className="px-6 py-3 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {OPS.map(o => (
                  <tr key={o.who} className="h-14 border-b border-line last:border-b-0">
                    <td className="px-6"><div className="flex items-center gap-3"><Avatar who={o.who} size={32} /><span className="font-medium">{o.name}</span></div></td>
                    <td className="px-6 text-muted">{o.site}</td>
                    <td className="px-6 font-medium">{o.machine}</td>
                    <td className="tabular px-6 text-muted">{o.shift}</td>
                    <td className="px-6">{o.missing ? <Pill tone="red">{o.missing} missing</Pill> : <Pill tone="green" icon={<Check className="h-3 w-3" />}>Up to date</Pill>}</td>
                    <td className="px-6 text-end"><Button size="sm" variant="ghost" icon={<Phone className="h-3.5 w-3.5" />} onClick={() => askContact({ id: o.machine, name: o.name, phone: peopleStore.get().find(p => p.name === o.name)?.phone, about: `${o.machine} · ${o.site}${o.missing ? ` · ${o.missing} missing timesheets` : ''}` })}>Call</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card pad={false} className="mt-6">
          <div className="flex flex-wrap items-center gap-3 p-6 pb-4">
            <div className="me-auto">
              <h3 className="text-[16px] font-semibold">Orders</h3>
              <p className="text-[12px] text-muted">Formal contracts and direct hires share one order record</p>
            </div>
            <Segmented size="sm" value={view} onChange={setView} options={[{ value: 'all', label: 'All' }, { value: 'formal', label: 'Formal' }, { value: 'direct', label: 'Direct' }]} />
            <div className="relative"><Search className="absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" /><input placeholder="Filter orders" className={`${inputCls} h-8 w-44 ps-8 text-[13px]`} /></div>
            <Button size="sm" icon={<Filter className="h-3.5 w-3.5" />} onClick={() => ctx.navigate('R08')}>Filters</Button>
            <Button size="sm" variant="ghost" onClick={() => ctx.navigate('R08', { focus: 'active' })}>Saved view: Sohar active</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-[14px]">
              <thead>
                <tr className="border-y border-line bg-page/60 text-[12px] text-muted">
                  {['Order', 'Type', 'Customer', 'Site', 'Lines', 'Dates', 'Status', 'Unbilled', ''].map(h => <th key={h} className={`px-4 py-3 font-medium first:ps-6 ${h === 'Unbilled' ? 'text-end' : 'text-start'}`}><span className="inline-flex items-center gap-1">{h}{h === 'Dates' && <ArrowUpDown className="h-3 w-3" />}</span></th>)}
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} onClick={() => ctx.navigate('R19', o.isNew ? { focus: o.id } : undefined)} className={`h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60 ${o.isNew ? 'bg-primary-tint/50' : ''}`}>
                    <td className="px-4 ps-6"><span className="font-semibold">{o.id}</span>{o.isNew && <Pill tone="indigo" icon={<Sparkles className="h-3 w-3" />} className="ms-2">New</Pill>}</td>
                    <td className="px-4"><Pill tone={o.kind === 'Formal' ? 'violet' : 'blue'}>{o.kind}</Pill></td>
                    <td className="px-4 font-medium">{o.customer}</td>
                    <td className="px-4 text-muted">{o.site}</td>
                    <td className="tabular px-4">{o.lines}</td>
                    <td className="tabular px-4 text-muted">{o.dates}</td>
                    <td className="px-4"><Status s={o.status} label={o.statusLabel} /></td>
                    <td className="tabular px-4 text-end">{o.unbilled === null ? <span className="text-faint">—</span> : omr(o.unbilled)}</td>
                    <td className="px-4 pe-6"><Kebab /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between px-6 py-3 text-[12px] text-muted">
            <span>Showing {orders.length} of 60 orders</span>
            <div className="flex gap-1"><Button size="sm" disabled>Previous</Button><Button size="sm" disabled title="Sample data has one page">Next</Button></div>
          </div>
        </Card>
      </StateGate>

      <TimesheetPanel which={ts} onClose={() => setTs(null)} />
    </Shell>
  )
}

function TimesheetPanel({ which, onClose }: { which: null | 'TS-0084' | 'TS-0091'; onClose: () => void }) {
  const ctx = useAffa()
  const dispute = which === 'TS-0091'
  return (
    <Modal
      open={!!which}
      onClose={onClose}
      width={720}
      title={dispute ? 'TS-0091 · Disputed hours' : 'TS-0084 · Approve timesheet'}
      sub={dispute ? 'EX-031 (hired-in) · Al Batinah Contracting LLC · Sohar Port Expansion · 18 Jan 2027' : 'JCB-031 · Sunil Thomas · Al Batinah Contracting LLC · Sohar Port Expansion · 19 Jan 2027'}
      footer={dispute ? (
        <>
          <Button onClick={() => { onClose(); ctx.toast('Correction requested from Khalid Al Hinai with meter evidence.', 'info') }} icon={<MessageSquareWarning className="h-4 w-4" />}>Request correction</Button>
          <Button variant="primary" onClick={() => { onClose(); ctx.toast('Decision recorded: 8.5 h per meter (4,212.0 → 4,220.5). Reason saved to TS-0091.') }} icon={<Check className="h-4 w-4" />}>Approve 8.5 h (meter)</Button>
        </>
      ) : (
        <>
          <Button onClick={() => { onClose(); ctx.toast('TS-0084 delegated to Ahmed Al Balushi.', 'info') }} icon={<Forward className="h-4 w-4" />}>Delegate</Button>
          <Button variant="danger" onClick={() => { onClose(); ctx.toast('TS-0084 returned to Sunil Thomas with your reason.', 'warn') }}>Reject</Button>
          <Button onClick={() => { onClose(); ctx.toast('Correction requested — Sunil sees it in Pending submissions.', 'info') }}>Request correction</Button>
          <Button variant="primary" icon={<Lock className="h-4 w-4" />} onClick={() => { ctx.setFlag('timesheetApproved', true); tsStore.set(x => ({ ...x, 'TS-0084': 'approved' })); onClose(); ctx.toast('TS-0084 approved and locked. 9.5 h sent to the Finance billing queue.') }}>Approve · lock & send 9.5 h to billing</Button>
        </>
      )}
    >
      {dispute ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {[['Operator says', '10.0 h', 'Khalid Al Hinai · mobile'], ['Customer says', '8.0 h', 'Signed sheet · site engineer'], ['Meter shows', '8.5 h', '4,212.0 → 4,220.5']].map(([l, v, s], i) => (
            <div key={l} className={`rounded-[14px] border p-4 ${i === 2 ? 'border-primary-line bg-primary-tint/50' : 'border-line'}`}>
              <p className="text-[12px] font-medium text-muted">{l}</p>
              <p className="tabular mt-1 text-[24px] font-semibold">{v}</p>
              <p className="text-[12px] text-muted">{s}</p>
            </div>
          ))}
          <div className="sm:col-span-3 grid grid-cols-2 gap-3">
            <img src={IMG.meter} alt="Start meter photo" className="aspect-video w-full rounded-[12px] object-cover" />
            <img src={IMG.meter} alt="End meter photo" className="aspect-video w-full rounded-[12px] object-cover" style={{ filter: 'hue-rotate(10deg) brightness(0.95)' }} />
          </div>
          <p className="sm:col-span-3 text-[13px] text-muted">Meter photos at 07:02 and 16:41 were taken by the operator. Your decision and reason are stored on TS-0091; the original values stay in history.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-[1fr_220px]">
          <div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[['Normal', '8.0 h'], ['Overtime', '1.5 h'], ['Standby', '0.0 h'], ['Breakdown', '0.0 h']].map(([l, v]) => (
                <div key={l} className="rounded-[12px] bg-page p-3"><p className="text-[12px] text-muted">{l}</p><p className="tabular text-[18px] font-semibold">{v}</p></div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-[12px] border border-line p-3"><p className="text-muted">Meter start → end</p><p className="tabular font-semibold">2,318.0 → 2,327.5</p></div>
              <div className="rounded-[12px] border border-line p-3"><p className="text-muted">Billable to customer</p><p className="tabular font-semibold">9.5 h · min 8 h met</p></div>
            </div>
            <ol className="mt-4 space-y-2 text-[13px]">
              {[['19 Jan 17:12', 'Saved offline by Sunil Thomas (local ID M-7731)'], ['19 Jan 18:40', 'Synced · customer signature attached'], ['20 Jan 08:05', 'Checked by Ahmed Al Balushi — no changes']].map(([t, e]) => (
                <li key={t} className="flex gap-3"><span className="tabular w-24 shrink-0 text-muted">{t}</span><span>{e}</span></li>
              ))}
            </ol>
          </div>
          <div className="space-y-3">
            <img src={IMG.meter} alt="Meter reading photo" className="aspect-square w-full rounded-[12px] object-cover" />
            <div className="flex items-center gap-2 rounded-[12px] border border-line p-3 text-[12px]"><PenLine className="h-4 w-4 text-finance" />Signed by site engineer, Al Batinah Contracting LLC</div>
            <div className="flex items-center gap-2 rounded-[12px] border border-line p-3 text-[12px]"><Camera className="h-4 w-4 text-primary" />2 meter photos</div>
          </div>
          <p className="sm:col-span-2 rounded-[12px] bg-primary-tint px-4 py-3 text-[13px] font-medium text-primary-strong">Approving locks TS-0084 and sends 9.5 h to billing. Later changes create a new version and a financial adjustment.</p>
        </div>
      )}
    </Modal>
  )
}

export const args = {
  state: 'ready',
  timesheetPanel: false,
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  timesheetPanel: { control: 'boolean' },
}

const PIPE = [
  { stage: 'Enquiry', count: 14, conv: '', color: '#BFDBFE' },
  { stage: 'Quoted', count: 9, conv: '64%', color: '#93C5FD' },
  { stage: 'Awaiting approval', count: 4, conv: '44%', color: '#60A5FA' },
  { stage: 'Won', count: 6, conv: '67% of quoted', color: '#2563EB' },
]

const EXECS = [
  { name: 'Ahmed Al Balushi', color: '#0891B2', enq: 6, won: 3, overdue: 2 },
  { name: 'Aisha Al Farsi', color: '#9333EA', enq: 5, won: 2, overdue: 0 },
  { name: 'Yousuf Al Mahrouqi', color: '#059669', enq: 3, won: 1, overdue: 1 },
]

const OPS = [
  { who: 'sunil', name: 'Sunil Thomas', site: 'Sohar Port Expansion', machine: 'JCB-031', shift: '07:00–17:00', missing: 0 },
  { who: 'rashdi', name: 'Mohammed Al Rashdi', site: 'Duqm SEZ Phase 3', machine: 'EX-024', shift: '06:00–16:00', missing: 1 },
  { who: 'khalid', name: 'Khalid Al Hinai', site: 'Sohar Port Expansion', machine: 'EX-031', shift: '07:00–17:00', missing: 2 },
]

type Order = { id: string; kind: 'Formal' | 'Direct'; customer: string; site: string; lines: number; dates: string; status: string; statusLabel?: string; unbilled: number | null; isNew?: boolean }

const NEW_DH: Order = { id: 'DH-0391', kind: 'Direct', customer: 'Al Batinah Contracting LLC', site: 'Sohar Port Expansion', lines: 1, dates: '21 Jan 07:00 – 23 Jan 17:00', status: 'reserved', statusLabel: 'Confirmed', unbilled: null, isNew: true }

const ORDERS: Order[] = [
  { id: 'CT-2027-0142', kind: 'Formal', customer: 'Duqm Marine Works', site: 'Duqm SEZ Phase 3', lines: 2, dates: '01 Jan – 31 Jan 2027', status: 'onrent', unbilled: 1200 },
  { id: 'DH-0381', kind: 'Direct', customer: 'Al Batinah Contracting LLC', site: 'Sohar Port Expansion', lines: 1, dates: '18 Jan – 20 Jan 2027', status: 'onrent', unbilled: 384 },
  { id: 'DH-0390', kind: 'Direct', customer: 'Sohar Industrial Builders', site: 'Sohar Port Expansion', lines: 1, dates: '20 Jan – 23 Jan 2027', status: 'onrent', unbilled: 150 },
  { id: 'CT-2027-0139', kind: 'Formal', customer: 'Muscat Roads & Bridges', site: 'Muscat Expressway Interchange 7', lines: 3, dates: '05 Jan – 05 Apr 2027', status: 'onrent', unbilled: 2140 },
  { id: 'CT-2027-0144', kind: 'Formal', customer: 'Al Wusta Infra Co', site: 'Salalah Airport Apron', lines: 2, dates: '01 Feb – 30 Apr 2027', status: 'pending', statusLabel: 'Awaiting approval', unbilled: null },
  { id: 'DH-0386', kind: 'Direct', customer: 'Muscat Roads & Bridges', site: 'Muscat Expressway Interchange 7', lines: 1, dates: '22 Jan 2027', status: 'draft', unbilled: null },
]
