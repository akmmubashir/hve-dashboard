import React, { useState } from 'react'
import { Lock, Forward, MessageSquareWarning, Camera, PenLine, Download } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Status, Pill, Avatar, StateGate } from '../../../shared/affa/ui'
import { CountChips, SearchBox, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { IMG } from '../../../shared/affa/data'
import { downloadCsv } from '../../../shared/affa/actions'
import { useSettings } from '../../../shared/affa/settings'
import { createStore, useStore } from '../../../shared/affa/store'

type Props = Partial<typeof args>
type Done = 'approved' | 'rejected' | 'correction' | 'checked'
const tsStore = createStore<Record<string, Done>>({}, 'timesheets')
type F = 'pending' | 'disputed' | 'missing' | 'approved' | 'all'

export default function R12Timesheets(props: Props) {
  const { state, filter: filterArg, openTs } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  // The Rental Executive only checks and forwards, unless Policy settings lets them approve.
  const re = ctx.role === 're' && st.timesheetApprover !== 're'
  const done = useStore(tsStore)
  const mark = (id: string, d: Done) => tsStore.set(x => ({ ...x, [id]: d }))
  const approved84 = ctx.flags.timesheetApproved
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(openTs ? 'TS-0084' : null)

  const rows: Ts[] = TS.map(t => {
    const d = t.id === 'TS-0084' && approved84 ? 'approved' : done[t.id]
    return d === 'approved' ? { ...t, status: 'approved' as const } : d === 'rejected' || d === 'correction' ? { ...t, status: 'rejected' as Ts['status'], label: d === 'correction' ? 'Correction asked' : 'Rejected' } : d === 'checked' ? { ...t, label: 'Checked · with approver' } : t
  })
  const test: Record<F, (t: Ts) => boolean> = { all: () => true, pending: t => t.status === 'pending', disputed: t => t.status === 'conflict', missing: t => t.status === 'overdue', approved: t => t.status === 'approved' }
  const shown = rows.filter(test[filter]).filter(t => !q || (t.id + t.op + t.asset + t.customer).toLowerCase().includes(q.toLowerCase()))
  const cur = rows.find(t => t.id === open)

  return (
    <Shell role={re ? 're' : 'rm'} active="timesheets" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title="Timesheets"
        sub={re ? 'Check operator sheets against meter photos, then forward to the Rental Manager' : 'Approving locks a sheet and sends its billable hours to the Finance billing queue'}
        actions={<Button icon={<Download className="h-4 w-4" />} disabled={!shown.length} onClick={() => { downloadCsv('timesheets 20 Jan 2027', [['Sheet', 'Operator', 'Machine', 'Customer', 'Order', 'Date', 'Hours', 'Meter', 'Evidence', 'Status'], ...shown.map(t => [t.id, t.op, t.asset, t.customer, t.order, t.date, t.hours, t.meter, t.evidence, t.label ?? t.status])]); ctx.toast(`${shown.length} timesheets downloaded.`) }}>Export</Button>}
      />
      <StateGate state={state} emptyTitle="No timesheets this week" emptyText="Operator submissions from the field app land here as soon as they sync.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-6 sm:pb-4">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'pending', label: 'Awaiting approval', count: rows.filter(test.pending).length + 25, tone: 'warn' },
              { value: 'disputed', label: 'Disputed', count: rows.filter(test.disputed).length, tone: 'alert' },
              { value: 'missing', label: 'Missing', count: rows.filter(test.missing).length, tone: 'alert' },
              { value: 'approved', label: 'Approved this week', count: rows.filter(test.approved).length + 41 },
              { value: 'all', label: 'All', count: rows.length + 66 },
            ]} />
            <SearchBox value={q} onChange={setQ} placeholder="TS no., operator, asset" className="w-full sm:ms-auto sm:w-56" />
          </div>
          {shown.length === 0 ? <NoMatch text="No timesheets in this view." onClear={() => setFilter('all')} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-[14px]">
                <THead cols={['Sheet', 'Operator', 'Asset · customer', 'Date', 'Hours', 'Meter', 'Evidence', 'Status']} end={['Hours']} />
                <tbody>
                  {shown.map(t => (
                    <tr key={t.id} onClick={() => setOpen(t.id)} className="h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6 font-semibold">{t.id}</td>
                      <td className="px-4"><span className="flex items-center gap-2"><Avatar who={t.who} size={26} />{t.op}</span></td>
                      <td className="px-4"><p className="font-medium">{t.asset}</p><p className="text-[12px] text-muted">{t.customer}</p></td>
                      <td className="tabular px-4 text-muted">{t.date}</td>
                      <td className="tabular px-4 text-end font-semibold">{t.hours === null ? '—' : `${t.hours.toFixed(1)} h`}</td>
                      <td className="tabular px-4 text-[13px] text-muted">{t.meter}</td>
                      <td className="px-4 text-[12px] text-muted">{t.evidence}</td>
                      <td className="px-4 pe-6"><Status s={t.status} label={t.label && t.status !== 'approved' ? t.label : undefined} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>

      <Drawer
        open={!!cur}
        onClose={() => setOpen(null)}
        title={cur ? `${cur.id} · ${cur.asset}` : ''}
        sub={cur ? `${cur.op} · ${cur.customer} · ${cur.date}` : ''}
        footer={cur && cur.status === 'pending' ? (re ? (
          <Button variant="primary" icon={<Forward className="h-4 w-4" />} onClick={() => { mark(cur.id, 'checked'); setOpen(null); ctx.toast(`${cur.id} checked and forwarded to Salim Al Harthy.`) }}>Mark checked · forward</Button>
        ) : (
          <>
            <Button icon={<MessageSquareWarning className="h-4 w-4" />} onClick={() => { mark(cur.id, 'correction'); setOpen(null); ctx.toast(`Correction requested — ${cur.op} sees it in Pending submissions.`, 'info') }}>Request correction</Button>
            <Button variant="danger" onClick={() => { mark(cur.id, 'rejected'); setOpen(null); ctx.toast(`${cur.id} returned to ${cur.op} with your reason.`, 'warn') }}>Reject</Button>
            <Button variant="primary" icon={<Lock className="h-4 w-4" />} onClick={() => { if (cur.id === 'TS-0084') ctx.setFlag('timesheetApproved', true); mark(cur.id, 'approved'); setOpen(null); ctx.toast(`${cur.id} approved and locked. ${cur.hours} h sent to the Finance billing queue.`) }}>Approve · lock & send {cur.hours} h</Button>
          </>
        )) : cur?.status === 'conflict' ? <Button variant="primary" onClick={() => ctx.navigate('R01')}>Resolve on dashboard</Button> : undefined}
      >
        {cur && (
          <div className="space-y-4">
            {cur.hours !== null && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[['Normal', Math.min(8, cur.hours)], ['Overtime', Math.max(0, cur.hours - 8)], ['Standby', 0], ['Breakdown', 0]].map(([l, v]) => (
                  <div key={l as string} className="rounded-[12px] bg-page p-3"><p className="text-[12px] text-muted">{l}</p><p className="tabular text-[18px] font-semibold">{(v as number).toFixed(1)} h</p></div>
                ))}
              </div>
            )}
            <Facts rows={[['Meter start → end', cur.meter], ['Billable to customer', cur.hours === null ? 'No sheet received' : `${cur.hours.toFixed(1)} h · min 8 h ${cur.hours >= 8 ? 'met' : 'not met — 8 h billed'}`], ['Contract', cur.order], ['Status', <Status key="s" s={cur.status} label={cur.label && cur.status !== 'approved' ? cur.label : undefined} />]]} />
            {cur.hours !== null && <img src={IMG.meter} alt="Meter photo" className="aspect-video w-full rounded-[12px] object-cover" />}
            <div className="flex flex-wrap gap-2 text-[12px]">
              <Pill tone="green" icon={<PenLine className="h-3 w-3" />}>Customer signed</Pill>
              <Pill tone="blue" icon={<Camera className="h-3 w-3" />}>{cur.evidence}</Pill>
            </div>
            {cur.status === 'pending' && !re && (
              <p className="rounded-[12px] bg-rental-tint px-4 py-3 text-[13px] font-medium text-rental-ink">Approving locks {cur.id} and sends {cur.hours} h to billing. Later changes create a new version and a financial adjustment — the approved original stays in history.</p>
            )}
            {cur.status === 'approved' && <p className="rounded-[12px] bg-finance-tint px-4 py-3 text-[13px] font-medium text-finance-ink">Locked. Hours are in the Finance billing queue.</p>}
          </div>
        )}
      </Drawer>
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'pending', openTs: false }

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['pending', 'disputed', 'missing', 'approved', 'all'] },
  openTs: { control: 'boolean' },
}

type Ts = { id: string; who: string; op: string; asset: string; customer: string; order: string; date: string; hours: number | null; meter: string; evidence: string; status: 'pending' | 'conflict' | 'overdue' | 'approved'; label?: string }

const TS: Ts[] = [
  { id: 'TS-0084', who: 'sunil', op: 'Sunil Thomas', asset: 'JCB-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0381', date: '19 Jan 2027', hours: 9.5, meter: '2,318.0 → 2,327.5', evidence: '2 meter photos', status: 'pending', label: 'Awaiting you' },
  { id: 'TS-0091', who: 'khalid', op: 'Khalid Al Hinai', asset: 'EX-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0390', date: '18 Jan 2027', hours: 10, meter: '4,212.0 → 4,220.5', evidence: 'Meter shows 8.5 h', status: 'conflict', label: 'Operator 10 h · customer 8 h' },
  { id: 'TS-0087', who: 'rashdi', op: 'Mohammed Al Rashdi', asset: 'EX-024', customer: 'Duqm Marine Works', order: 'CT-2027-0142', date: '19 Jan 2027', hours: 8, meter: '6,104.0 → 6,112.0', evidence: '2 meter photos', status: 'pending', label: 'Awaiting you' },
  { id: 'TS-0089', who: 'jmathew', op: 'Joseph Mathew', asset: 'FL-008', customer: 'Muscat Roads & Bridges', order: 'CT-2027-0139', date: '19 Jan 2027', hours: 7, meter: '1,880.0 → 1,887.0', evidence: '1 meter photo', status: 'pending', label: 'Awaiting you' },
  { id: '—', who: 'rashdi', op: 'Mohammed Al Rashdi', asset: 'EX-024', customer: 'Duqm Marine Works', order: 'CT-2027-0142', date: '20 Jan 2027', hours: null, meter: '—', evidence: 'Not submitted', status: 'overdue', label: 'Missing' },
  { id: '— ', who: 'khalid', op: 'Khalid Al Hinai', asset: 'EX-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0390', date: '19–20 Jan 2027', hours: null, meter: '—', evidence: 'Not submitted', status: 'overdue', label: '2 missing' },
  { id: 'TS-0080', who: 'sunil', op: 'Sunil Thomas', asset: 'JCB-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0381', date: '18 Jan 2027', hours: 8, meter: '2,310.0 → 2,318.0', evidence: '2 meter photos', status: 'approved' },
]
