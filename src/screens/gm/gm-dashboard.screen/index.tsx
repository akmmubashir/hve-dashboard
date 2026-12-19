import React, { useState } from 'react'
import {
  TrendingUp, Wallet, PiggyBank, Landmark, AlarmClock, TriangleAlert, Clock3, Recycle, Wrench, FileWarning,
  Check, X, MessageSquareWarning, UserRoundCog, ShieldCheck, ArrowUpRight, ArrowDownRight, ChevronRight, Plus } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, ActionRow, StateGate, Button, Status, Pill, Thumb, Bar, Avatar, Modal, inputCls } from '../../../shared/affa/ui'
import { AreaChart, Donut, MiniCalendar } from '../../../shared/affa/charts'
import { useAffa } from '../../../shared/affa/context'
import { HeroCard, FigureCard } from '../../../shared/affa/hero'
import { omr, omrK, IMG } from '../../../shared/affa/data'
import { settingsStore } from '../../../shared/affa/settings'
import { createStore, useStore } from '../../../shared/affa/store'
import { staticEvents, calMine, useCalMine } from '../../../shared/affa/calendarData'
import type { ScreenKey } from '../../../shared/affa/context'

type Item = { time: string; label: string; tone: 'rental' | 'alert' | 'finance' | 'fleet'; to?: ScreenKey; opts?: Record<string, unknown>; mine?: boolean }
/** The GM's diary now lives in the Calendar module; this page shows January's items by day. */
const DIARY: Record<number, Item[]> = {}
for (const x of staticEvents('gm')) if (x.date.startsWith('2027-01')) (DIARY[Number(x.date.slice(8))] ??= []).push({ time: x.time, label: x.label, tone: x.tone === 'workshop' ? 'rental' : x.tone, to: x.to, opts: x.opts })
const calNotes = {
  set: (f: (x: Record<number, { time: string; label: string; id?: string }[]>) => Record<number, { time: string; label: string; id?: string }[]>) => { const cur: Record<number, { time: string; label: string }[]> = {}; for (const m of calMine.get().gm ?? []) if (m.date.startsWith('2027-01')) (cur[Number(m.date.slice(8))] ??= []).push(m); const next = f(cur); const rest = (calMine.get().gm ?? []).filter(m => !m.date.startsWith('2027-01')); calMine.set(all => ({ ...all, gm: [...rest, ...Object.entries(next).flatMap(([d, l]) => l.map(n => ({ id: (n as { id?: string }).id ?? `m${d}${n.time}${n.label}`, date: `2027-01-${d.padStart(2, '0')}`, time: n.time, label: n.label, tone: 'rental' as const, mine: true })))] })) },
}

type Props = Partial<typeof args>

export default function G06GMDashboard(props: Props) {
  const { state, approvalsPending } = { ...args, ...props }
  const ctx = useAffa()
  const [confirm, setConfirm] = useState(false)
  const approved = ctx.flags.amendmentApproved
  const [day, setDay] = useState(20)
  const [remTime, setRemTime] = useState('09:00')
  const [remLabel, setRemLabel] = useState('')
  const mineAll = useCalMine()
  const notes: Record<number, { time: string; label: string }[]> = {}
  for (const m of mineAll.gm ?? []) if (m.date.startsWith('2027-01')) (notes[Number(m.date.slice(8))] ??= []).push(m)
  const items: Item[] = [...(DIARY[day] ?? []), ...(notes[day] ?? []).map(n => ({ ...n, tone: 'rental' as const, mine: true }))].sort((a, b) => a.time.localeCompare(b.time))
  const tones: Record<number, string[]> = {}
  for (const [k, v] of Object.entries(DIARY)) tones[Number(k)] = [...new Set(v.map(i => i.tone))]
  const marks = [...new Set([...Object.keys(DIARY).map(Number), ...Object.keys(notes).filter(k => notes[Number(k)]?.length).map(Number)])]

  return (
    <Shell role="gm" active="overview" context="All companies (consolidated)">
      <PageHeader
        title={ctx.lang === 'ar' ? 'صباح الخير يا ناصر — هذا أداء المجموعة هذا الشهر' : 'Good morning, Nasser — here’s how the group is doing this month.'}
        sub="Wednesday, 20 Jan 2027 · Consolidated across AFFA Heavy Equipment LLC and AFFA Logistics & Cranes LLC"
      />
      <ContextBar items={[{ label: 'Scope', value: 'All companies (consolidated)' }, { label: 'Period', value: 'Jan 2027 (MTD)' }, { label: 'Compare', value: 'Dec 2026' }, { label: 'Basis', value: 'Recognized' }]} />

      <StateGate state={state}>
        <div className="grid gap-6 min-[1360px]:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <HeroCard title="Group revenue" sub="Last 12 months · OMR thousands · tap a month" value={omr(85400)} note="This month so far · 6.1% above last month" labels={["Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan"]} data={[68, 71, 70, 74, 76, 73, 78, 80, 79, 82, 80.5, 85.4]} format={v => v.toFixed(1) + 'K'} onOpen={() => ctx.navigate('F01', { focus: 'revenue' })} />
              <FigureCard title="Profit this month" value={omr(23250)} note="After all costs, 27.2% of revenue" action="See the details" onAction={() => ctx.navigate('F01', { focus: 'profit' })} />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-3">
              <KpiCard tint="workshop" icon={<Wallet className="h-5 w-5" />} label="Costs" value={omr(62150)} basis="Jan 2027 · Recognized" delta={3.2} deltaGood="down" spark={[55, 56, 57, 58, 59, 58, 60, 61, 60, 61, 60.2, 62.15]} onClick={() => ctx.navigate('F01', { focus: 'costs' })} />
              <KpiCard tint="fleet" icon={<Landmark className="h-5 w-5" />} label="Cash & bank" value={omr(41900)} basis="Balance at 20 Jan 2027 · 4 accounts" delta={-2.4} spark={[44, 43, 45, 46, 44, 43, 42.9, 42.5, 43.1, 42.8, 42.9, 41.9]} onClick={() => ctx.navigate('F01', { focus: 'cash' })} />
              <KpiCard tint="alert" icon={<AlarmClock className="h-5 w-5" />} label="Receivables overdue" value={omr(18300)} basis="Invoiced, past due · 11 customers" delta={9.8} deltaGood="down" spark={[12, 13, 13.5, 14, 15, 15.2, 16, 15.8, 16.4, 17, 16.7, 18.3]} onClick={() => ctx.navigate('F01', { focus: 'overdue' })} />
            </div>

            <Card>
              <CardHeader title="Attention centre" sub="Exceptions that need a decision — owner, age and next action" action={<Pill tone="red" icon={<TriangleAlert className="h-3.5 w-3.5" />}>5 open</Pill>} />
              <ActionRow icon={<TriangleAlert className="h-4 w-4" />} tone="red" title="CR-012 Mobile Crane 50T is loss-making — 10 yrs, 42 repairs, lifetime −OMR 9,000.000" reason="Recognized, lifetime" owner="Rajesh Kumar" age="Flagged 12 days ago" action="Replacement review" onAction={() => ctx.navigate('V01', { focus: 'CR-012' })} />
              <ActionRow icon={<Clock3 className="h-4 w-4" />} tone="amber" title={ctx.flags.timesheetApproved ? '133.5 approved hours not yet invoiced (incl. TS-0084)' : '124 approved hours not yet invoiced'} reason="Est. OMR 4,960.000 · Estimated" owner="Fatma Al Lawati" age="Oldest 9 days" action="Billing queue" onAction={() => ctx.navigate('F01', { focus: 'billing' })} />
              <ActionRow icon={<Recycle className="h-4 w-4" />} tone="amber" title="8 scrap disposals pending approval" reason="Est. recovery OMR 612.000 · Estimated" owner="Maryam Al Zadjali" age="Oldest 6 days" action="Review scrap" onAction={() => ctx.navigate('P01', { focus: 'scrap' })} />
              <ActionRow icon={<Wrench className="h-4 w-4" />} tone="amber" title="Sohar maintenance 18% over budget (OMR 7,080.000 vs 6,000.000)" reason="Jan 2027 · Recognized" owner="Rajesh Kumar" age="Since 14 Jan" action="Workshop costs" onAction={() => ctx.navigate('W01')} />
              <ActionRow icon={<FileWarning className="h-4 w-4" />} tone={approved ? 'green' : 'violet'} title={approved ? 'INV-2027-0298 amendment approved — revised to OMR 2,200.000' : 'INV-2027-0298 amended −OMR 300.000 (breakdown compensation)'} reason="Draft invoice · Duqm Marine Works" owner="Fatma Al Lawati" age="Raised today 09:14" action="Evidence" onAction={() => ctx.navigate('F10')} />
            </Card>


            <Card pad={false}>
              <div className="p-6 pb-2"><CardHeader title="Branch comparison" sub="Jan 2027 MTD · Recognized revenue and cost · Utilization = billable ÷ available hours" /></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-[14px]">
                  <thead>
                    <tr className="border-y border-line bg-page/60 text-start text-[12px] font-medium text-muted">
                      {['Branch', 'Revenue', 'Cost', 'Profit', 'Utilization', 'Overdue AR'].map((h, i) => <th key={h} className={`px-6 py-3 font-medium ${i ? 'text-end' : 'text-start'}`}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {BRANCHES.map(b => (
                      <tr key={b.name} onClick={() => ctx.navigate('F01')} className="h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                        <td className="px-6"><p className="font-medium">{b.name}</p><p className="text-[12px] text-muted">{b.co}</p></td>
                        <td className="tabular px-6 text-end">{omr(b.rev)}</td>
                        <td className="tabular px-6 text-end">{omr(b.cost)}{b.over && <Pill tone="red" className="ms-2">+18% maint.</Pill>}</td>
                        <td className="tabular px-6 text-end font-semibold">{omr(b.rev - b.cost)}</td>
                        <td className="px-6"><div className="ms-auto flex w-36 items-center gap-2"><Bar value={b.util} color={b.util < 70 ? '#D97706' : '#2563EB'} /><span className="tabular w-9 text-end text-[13px]">{b.util}%</span></div></td>
                        <td className="tabular px-6 text-end text-alert">{omr(b.ar)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card pad={false}>
              <div className="p-6 pb-2"><CardHeader title="Top and bottom assets" sub="Lifetime operating profit · Recognized · Accounting ROI = profit ÷ original investment, not annualized" onViewAll={() => ctx.navigate('V01')} /></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-[14px]">
                  <thead>
                    <tr className="border-y border-line bg-page/60 text-[12px] text-muted">
                      {['Asset', 'Age', 'Repairs', 'Lifetime profit', 'ROI', 'Indicator'].map((h, i) => <th key={h} className={`px-6 py-3 font-medium ${i > 0 && i < 5 ? 'text-end' : 'text-start'}`}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {ASSET_ROWS.map(a => (
                      <tr key={a.id} onClick={() => ctx.navigate('V01', { focus: a.id })} className="h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                        <td className="px-6"><div className="flex items-center gap-3"><Thumb src={a.img} size={36} /><div><p className="font-semibold">{a.id}</p><p className="text-[12px] text-muted">{a.name}</p></div></div></td>
                        <td className="tabular px-6 text-end">{a.age}</td>
                        <td className="tabular px-6 text-end">{a.repairs}</td>
                        <td className={`tabular px-6 text-end font-semibold ${a.profit < 0 ? 'text-alert' : ''}`}>
                          <span className="inline-flex items-center gap-1">{a.profit < 0 ? <ArrowDownRight className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4 text-finance" />}{omr(a.profit)}</span>
                        </td>
                        <td className="tabular px-6 text-end" title={`${a.profit.toLocaleString()} ÷ ${a.inv.toLocaleString()} original investment, not annualized`}>{a.roi}</td>
                        <td className="px-6">{a.profit < 0 ? <Pill tone="red" icon={<TriangleAlert className="h-3.5 w-3.5" />}>Replacement review</Pill> : <Pill tone="green" icon={<Check className="h-3.5 w-3.5" />}>Monitor</Pill>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="grid gap-6 xl:grid-cols-3">
              <Card className="xl:col-span-2">
                <CardHeader
                  title="Revenue vs cost"
                  sub="Feb 2026 – Jan 2027 · OMR thousands · Recognized · Before Jul 2026 imported from Focus"
                  action={<div className="flex items-center gap-3 text-[12px] text-muted"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rental" />Revenue</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-workshop" />Cost</span></div>}
                />
                <AreaChart
                  labels={['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan']}
                  series={[
                    { name: 'Revenue', color: '#2563EB', data: [68, 71, 70, 74, 76, 73, 78, 80, 79, 82, 80.5, 85.4] },
                    { name: 'Cost', color: '#D97706', data: [55, 56, 57, 58, 59, 58, 60, 61, 60, 61, 60.2, 62.15] },
                  ]}
                  format={v => `${v.toFixed(0)}K`}
                  defaultIndex={11}
                />
              </Card>
              <Card>
                <CardHeader title="Fleet status" sub="162 units · live" onViewAll={() => ctx.navigate('V01')} />
                <div className="flex flex-col items-center gap-5">
                  <Donut
                    segments={FLEET.map(f => ({ label: f.label, value: f.value, color: f.color }))}
                    center={<div><p className="tabular text-[24px] font-semibold">69%</p><p className="text-[11px] text-muted">On rent</p></div>}
                  />
                  <ul className="w-full space-y-2">
                    {FLEET.map(f => (
                      <li key={f.label}>
                        <button onClick={() => ctx.navigate('V01')} className="flex w-full items-center gap-2 rounded-lg px-1 py-0.5 text-[13px] hover:bg-page">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: f.color }} />
                          <span className="text-muted">{f.label}</span>
                          <span className="tabular ms-auto font-semibold">{f.value}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>
            </div>
          </div>

          {/* Right rail */}
          <aside className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6 md:max-[1359px]:grid-cols-2 [&>*]:min-w-0">
            <Card><MiniCalendar marks={marks} tones={tones} selected={day} onSelect={setDay} />
              <div className="mt-4 border-t border-line pt-3">
                <div className="mb-2 flex items-center justify-between"><p className="text-[13px] font-semibold">{day === 20 ? 'Today' : `${day} Jan`} · {items.length ? `${items.length} item${items.length > 1 ? 's' : ''}` : 'free'}</p>{day !== 20 && <button onClick={() => setDay(20)} className="text-[12px] font-medium text-primary hover:underline">Back to today</button>}</div>
                {items.length ? <ul className="space-y-1.5">{items.slice(0, 3).map((it, i) => <li key={i} className="flex items-center gap-2 text-[12px]"><span className={`h-2 w-2 shrink-0 rounded-full ${it.tone === 'alert' ? 'bg-alert' : it.tone === 'finance' ? 'bg-finance' : it.tone === 'fleet' ? 'bg-fleet' : 'bg-rental'}`} /><span className="tabular w-10 shrink-0 text-muted">{it.time}</span>{it.to ? <button onClick={() => ctx.navigate(it.to!, it.opts)} className="min-w-0 truncate text-start font-medium hover:text-primary hover:underline">{it.label}</button> : <span className="min-w-0 truncate font-medium">{it.label}</span>}</li>)}{items.length > 3 && <li className="text-[12px] text-muted">+{items.length - 3} more in the schedule below</li>}</ul> : <p className="text-[12px] text-muted">Nothing scheduled. Add a reminder in the schedule below.</p>}
              </div>
            </Card>
            <Card>
              <CardHeader title="Pending approvals" sub="Limits apply per company" action={<span className="grid h-7 min-w-7 place-items-center rounded-full bg-alert-tint px-2 text-[13px] font-bold text-alert-ink">{approved ? approvalsPending - 1 : approvalsPending}</span>} />
              <div className="space-y-2.5">
                {!approved && (
                  <div className="relative overflow-hidden rounded-[18px] border border-fleet-line bg-fleet-tint/50 p-3 ps-5">
                    {/* <span className="absolute inset-y-0 start-0 w-1.5 bg-fleet" /> */}
                    <div className="flex flex-col items-start gap-2">
                      <Avatar who="fatma" size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold leading-5">Discount on INV-2027-0298</p>
                        <p className="mt-0.5 text-[12px] text-muted">Fatma Al Lawati · Duqm Marine Works · Breakdown compensation</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="tabular rounded-full bg-card px-2.5 py-1 font-semibold text-alert-ink ring-1 ring-line">−OMR 300.000</span>
                      <span className="rounded-full bg-card px-2.5 py-1 text-muted ring-1 ring-line">FM limit <b className="tabular text-ink">{omr(settingsStore.get().discountLimit)}</b></span>
                    </div>
                    <p className="mt-2 text-[12px] leading-5 text-muted">Above the FM limit, so you decide. Fatma can’t approve her own request.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" variant="primary" onClick={() => setConfirm(true)} icon={<Check className="h-3.5 w-3.5" />}>Approve</Button>
                      <Button size="sm" onClick={() => ctx.navigate('F10')}>Evidence</Button>
                      <Button size="sm" variant="ghost" onClick={() => ctx.navigate('G04', { focus: 'INV-2027-0298' })} icon={<MessageSquareWarning className="h-3.5 w-3.5" />}>Correct</Button>
                    </div>
                  </div>
                )}
                {APPROVALS.map(a => (
                  <button key={a.id} onClick={() => ctx.navigate(a.to)} className="group flex w-full items-center gap-3 rounded-[16px] bg-page/70 p-3 text-start transition-colors hover:bg-primary-tint">
                    <Avatar who={a.who} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{a.title}</p>
                      <p className="truncate text-[12px] text-muted">{a.sub}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-primary rtl:rotate-180" />
                  </button>
                ))}
                <Button variant="secondary" size="md" className="w-full justify-center" onClick={() => ctx.navigate('G04')}>View All Approvals</Button>
              </div>
            </Card>
            <Card>
              <CardHeader title={day === 20 ? 'Today’s schedule' : 'Schedule'} sub={`${String(day).padStart(2, '0')} Jan 2027 · GST`} action={day !== 20 ? <button onClick={() => setDay(20)} className="text-[12px] font-medium text-primary hover:underline">Back to today</button> : undefined} />
              {items.length ? (
                <ol className="relative space-y-3 border-s-2 border-line ps-4">
                  {items.map((it, i) => (
                    <li key={it.time + it.label + i} className="relative">
                      <span className={`absolute -start-[23px] top-1.5 h-3 w-3 rounded-full ring-4 ring-card ${it.tone === 'alert' ? 'bg-alert' : it.tone === 'finance' ? 'bg-finance' : it.tone === 'fleet' ? 'bg-fleet' : 'bg-rental'}`} />
                      <p className="tabular text-[12px] text-muted">{it.time}{it.mine && ' · your reminder'}</p>
                      <div className="flex items-start gap-2">
                        {it.to ? <button onClick={() => ctx.navigate(it.to!, it.opts)} className="min-w-0 flex-1 text-start text-[13px] font-medium hover:text-primary hover:underline">{it.label}</button> : <p className="min-w-0 flex-1 text-[13px] font-medium">{it.label}</p>}
                        {it.mine && <button aria-label="Remove reminder" onClick={() => calNotes.set(x => ({ ...x, [day]: (x[day] ?? []).filter(n => !(n.time === it.time && n.label === it.label)) }))} className="rounded p-1 text-faint hover:bg-page hover:text-alert"><X className="h-3.5 w-3.5" /></button>}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : <p className="text-[13px] text-muted">Nothing scheduled on this day.</p>}
              <form className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3" onSubmit={e => { e.preventDefault(); if (!remLabel.trim()) return; calNotes.set(x => ({ ...x, [day]: [...(x[day] ?? []), { time: remTime, label: remLabel.trim() }] })); setRemLabel(''); ctx.toast(`Reminder added for ${day} Jan.`) }}>
                <input type="time" value={remTime} onChange={e => setRemTime(e.target.value)} aria-label="Reminder time" className={`${inputCls} !h-9 w-[110px]`} />
                <input value={remLabel} onChange={e => setRemLabel(e.target.value)} placeholder="Add a reminder" aria-label="Reminder" className={`${inputCls} !h-9 min-w-0 flex-1`} />
                <Button size="sm" variant="primary" type="submit" icon={<Plus className="h-3.5 w-3.5" />}>Add</Button>
              </form>
            </Card>
          </aside>
        </div>
      </StateGate>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Approve INV-2027-0298 amendment?"
        sub="Scope: 1 draft invoice · AFFA Heavy Equipment LLC"
        footer={<>
          <Button onClick={() => setConfirm(false)} icon={<X className="h-4 w-4" />}>Cancel</Button>
          <Button variant="primary" icon={<ShieldCheck className="h-4 w-4" />} onClick={() => { ctx.setFlag('amendmentApproved', true); setConfirm(false); ctx.toast('Approved. INV-2027-0298 revised to OMR 2,200.000 and released to Fatma for posting.') }}>Approve amendment</Button>
        </>}
      >
        <div className="space-y-3 text-[14px]">
          <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-page p-3 text-center">
            <div><p className="text-[12px] text-muted">Original</p><p className="tabular font-semibold">OMR 2,500.000</p></div>
            <div><p className="text-[12px] text-muted">Discount</p><p className="tabular font-semibold text-alert">−OMR 300.000</p></div>
            <div><p className="text-[12px] text-muted">Revised (ex VAT)</p><p className="tabular font-semibold">OMR 2,200.000</p></div>
          </div>
          <p className="flex gap-2 text-muted"><UserRoundCog className="mt-0.5 h-4 w-4 shrink-0" />Approving moves the draft to <b className="text-ink">Approved — ready to post</b>. Revenue and VAT (5%) reduce by OMR 300.000 and OMR 15.000. The original version is kept in history; nothing is overwritten.</p>
        </div>
      </Modal>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  approvalsPending: 7,
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  approvalsPending: { control: 'number' },
}

const FLEET = [
  { label: 'On rent', value: 112, color: '#2563EB' },
  { label: 'Available', value: 20, color: '#16A34A' },
  { label: 'In workshop', value: 18, color: '#D97706' },
  { label: 'Breakdown', value: 3, color: '#DC2626' },
  { label: 'Hired-in', value: 9, color: '#7C3AED' },
]

const BRANCHES = [
  { name: 'Muscat', co: 'AFFA Heavy Equipment LLC', rev: 31200, cost: 22400, util: 84, ar: 5100 },
  { name: 'Sohar', co: 'AFFA Heavy Equipment LLC', rev: 27900, cost: 20950, util: 81, ar: 7400, over: true },
  { name: 'Duqm', co: 'AFFA Heavy Equipment LLC', rev: 17600, cost: 12300, util: 76, ar: 3900 },
  { name: 'Salalah', co: 'AFFA Logistics & Cranes LLC', rev: 8700, cost: 6500, util: 68, ar: 1900 },
]

const ASSET_ROWS = [
  { id: 'EX-024', name: 'Excavator CAT 320 · Owned', img: IMG.excavator, age: '4 yrs', repairs: 12, profit: 15000, inv: 30000, roi: '50.0%' },
  { id: 'FL-008', name: 'Forklift 5T · Owned', img: IMG.forklift, age: '2 yrs', repairs: 3, profit: 12000, inv: 18000, roi: '66.7%' },
  { id: 'JCB-031', name: 'Backhoe JCB 3CX · Owned', img: IMG.backhoe, age: '3 yrs', repairs: 5, profit: 9400, inv: 26000, roi: '36.2%' },
  { id: 'TM-003', name: 'Tar machine · Owned', img: IMG.tar, age: '7 yrs', repairs: 19, profit: -1300, inv: 30000, roi: '−4.3%' },
  { id: 'CR-012', name: 'Mobile Crane 50T · Owned', img: IMG.crane, age: '10 yrs', repairs: 42, profit: -9000, inv: 85000, roi: '−10.6%' },
]

const APPROVALS = [
  { id: 'a1', who: 'salim', title: 'Q-0177 rate below minimum (−8%)', sub: 'Salim Al Harthy · Sohar Industrial Builders', to: 'R01' as const },
  { id: 'a2', who: 'maryam', title: 'PO-0219 emergency purchase OMR 1,840.000', sub: 'Maryam Al Zadjali · Duqm branch', to: 'P01' as const },
  { id: 'a3', who: 'rajesh', title: '8 scrap disposals (scope: 412 kg, 8 items)', sub: 'Rajesh Kumar · Yard B Sohar', to: 'P01' as const },
]
