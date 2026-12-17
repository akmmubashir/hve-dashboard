import React, { useMemo, useState } from 'react'
import { Search, TriangleAlert, Download } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Status, Bar, Thumb, StateGate, Segmented, inputCls } from '../../../shared/affa/ui'
import { THead, FilterNote } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function G03Fleet(props: Props) {
  const { state, status: statusArg } = { ...args, ...props }
  const ctx = useAffa()
  const initial = parseFocus(ctx.focus)
  const [status, setStatus] = useState<string>(initial.status ?? statusArg)
  const [branch, setBranch] = useState<string | null>(initial.branch ?? null)
  const [q, setQ] = useState('')

  const rows = useMemo(() => UNITS.filter(u =>
    (status === 'all' || u.status === status || (status === 'hiredin' && u.own === 'Hired-in')) &&
    (!branch || u.branch === branch) &&
    (!q || (u.id + u.name + u.where).toLowerCase().includes(q.toLowerCase()))
  ), [status, branch, q])

  const open = (id: string) => (id === 'EX-024' || id === 'CR-012')
    ? ctx.navigate('V01', { focus: id })
    : ctx.toast(`${id} Vehicle 360 is not in this prototype — EX-024 and CR-012 are.`, 'info')

  return (
    <Shell role="gm" active="fleet" context="All companies (consolidated)">
      <PageHeader
        title="Fleet"
        sub="162 units across 4 branches · 153 owned, 9 hired-in. Open a unit for its Vehicle 360."
        actions={<Button icon={<Download className="h-4 w-4" />} onClick={() => ctx.toast('Export queued — 162 units, current filters, OMR to 3 decimals.', 'info')}>Export</Button>}
      />
      <ContextBar items={[{ label: 'Scope', value: 'All companies (consolidated)' }, { label: 'Status', value: 'Live' }, { label: 'Utilization', value: 'Jan 2027 MTD · billable ÷ available' }, { label: 'Profit', value: 'Lifetime · Recognized' }]} />

      <StateGate state={state} emptyTitle="No units in your scope" emptyText="No equipment is registered to the companies you can see.">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented size="sm" value={status} onChange={setStatus} options={COUNTS.map(c => ({ value: c.value, label: `${c.label} ${c.n}` }))} />
          <div className="relative ms-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Unit, model or site" className={`${inputCls} ps-9`} />
          </div>
        </div>

        {branch && <FilterNote label={`${branch} branch`} count={rows.length} onClear={() => setBranch(null)} />}

        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-[14px]">
              <THead cols={['Unit', 'Branch', 'Status', 'Where / customer', 'Utilization', 'Lifetime profit', 'Next service']} end={[5]} />
              <tbody>
                {rows.map(u => (
                  <tr key={u.id} onClick={() => open(u.id)} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                    <td className="px-5"><div className="flex items-center gap-3"><Thumb src={u.img} size={34} /><div><p className="font-semibold">{u.id}</p><p className="text-[12px] text-muted">{u.name} · {u.own}</p></div></div></td>
                    <td className="px-5 text-muted">{u.branch}</td>
                    <td className="px-5"><Status s={u.status} /></td>
                    <td className="px-5"><p className="max-w-[220px] truncate">{u.where}</p></td>
                    <td className="px-5"><div className="flex w-32 items-center gap-2"><Bar value={u.util} color={u.util < 60 ? '#D97706' : '#2563EB'} /><span className="tabular w-9 text-end text-[13px]">{u.util}%</span></div></td>
                    <td className={`tabular px-5 text-end font-semibold ${u.profit < 0 ? 'text-alert' : ''}`}>{u.profit === null ? <span className="text-[12px] font-normal text-muted">Hired-in · n/a</span> : omr(u.profit)}</td>
                    <td className="px-5">{u.service.overdue ? <Pill tone="red" icon={<TriangleAlert className="h-3.5 w-3.5" />}>{u.service.label}</Pill> : <span className="text-[13px] text-muted">{u.service.label}</span>}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-[14px] text-muted">No units match these filters. Clear the search or pick another status.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Showing {rows.length} sample units of {COUNTS.find(c => c.value === status)?.n ?? 162}. Hired-in units carry no lifetime profit — their cost is the hire-in charge.</p>
        </Card>
      </StateGate>
    </Shell>
  )
}

function parseFocus(f?: string): { status?: string; branch?: string } {
  if (!f) return {}
  if (f.startsWith('branch:')) return { branch: f.slice(7) }
  if (f.startsWith('status:')) return { status: f.slice(7) }
  return {}
}

export const args = {
  state: 'ready',
  status: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  status: { control: 'select', options: ['all', 'onrent', 'available', 'workshop', 'breakdown', 'hiredin'] },
}

const COUNTS = [
  { value: 'all', label: 'All', n: 162 },
  { value: 'onrent', label: 'On rent', n: 112 },
  { value: 'available', label: 'Available', n: 20 },
  { value: 'workshop', label: 'In workshop', n: 18 },
  { value: 'breakdown', label: 'Breakdown', n: 3 },
  { value: 'hiredin', label: 'Hired-in', n: 9 },
]

type Unit = { id: string; name: string; img: string; own: 'Owned' | 'Hired-in'; branch: string; status: string; where: string; util: number; profit: number | null; service: { label: string; overdue?: boolean } }

const UNITS: Unit[] = [
  { id: 'EX-024', name: 'Excavator CAT 320', img: IMG.excavator, own: 'Owned', branch: 'Sohar', status: 'onrent', where: 'Duqm Marine Works · Duqm SEZ Phase 3', util: 88, profit: 15000, service: { label: '250 h service in 40 h' } },
  { id: 'CR-012', name: 'Mobile Crane 50T', img: IMG.crane, own: 'Owned', branch: 'Sohar', status: 'workshop', where: 'Workshop Sohar · replacement review', util: 31, profit: -9000, service: { label: 'In workshop' } },
  { id: 'FL-008', name: 'Forklift 5T', img: IMG.forklift, own: 'Owned', branch: 'Muscat', status: 'onrent', where: 'Al Batinah Contracting LLC · Rusayl', util: 92, profit: 12000, service: { label: '03 Feb 2027' } },
  { id: 'JCB-031', name: 'Backhoe JCB 3CX', img: IMG.backhoe, own: 'Owned', branch: 'Muscat', status: 'onrent', where: 'Sohar Industrial Builders · Liwa', util: 85, profit: 9400, service: { label: '28 Jan 2027' } },
  { id: 'RR-007', name: 'Road Roller', img: IMG.roller, own: 'Owned', branch: 'Duqm', status: 'available', where: 'Yard Duqm', util: 54, profit: 4100, service: { label: 'Overdue 3 days', overdue: true } },
  { id: 'TM-003', name: 'Tar machine', img: IMG.tar, own: 'Owned', branch: 'Duqm', status: 'onrent', where: 'Oman Roads Co. · Duqm–Haima road', util: 71, profit: -1300, service: { label: '12 Feb 2027' } },
  { id: 'EX-031', name: 'Excavator CAT 320', img: IMG.excavator, own: 'Hired-in', branch: 'Sohar', status: 'onrent', where: 'Sohar Port Authority · Berth 4', util: 96, profit: null, service: { label: 'Owner maintains' } },
  { id: 'EX-019', name: 'Excavator Komatsu PC200', img: IMG.excavator, own: 'Owned', branch: 'Muscat', status: 'breakdown', where: 'Al Amerat quarry · on-site job JOB-0101', util: 62, profit: 6800, service: { label: 'Breakdown since 18 Jan', overdue: true } },
  { id: 'CR-020', name: 'Mobile Crane 25T', img: IMG.crane, own: 'Owned', branch: 'Salalah', status: 'onrent', where: 'Salalah Port Services · Raysut', util: 79, profit: 21300, service: { label: '06 Feb 2027' } },
  { id: 'FL-014', name: 'Forklift 3T', img: IMG.forklift, own: 'Owned', branch: 'Salalah', status: 'available', where: 'Yard Salalah', util: 38, profit: 2900, service: { label: '20 Feb 2027' } },
  { id: 'JCB-044', name: 'Backhoe JCB 3CX', img: IMG.backhoe, own: 'Owned', branch: 'Sohar', status: 'reserved', where: 'Reserved · Majan Steel from 23 Jan', util: 66, profit: 5200, service: { label: '30 Jan 2027' } },
  { id: 'RR-011', name: 'Road Roller', img: IMG.roller, own: 'Owned', branch: 'Muscat', status: 'workshop', where: 'Workshop Muscat · drum bearing', util: 47, profit: 3600, service: { label: 'In workshop' } },
]
