import React, { useMemo, useState } from 'react'
import { Search, TriangleAlert, Download, Plus } from 'lucide-react'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Status, Bar, Thumb, StateGate, Segmented, inputCls } from '../../../shared/affa/ui'
import { THead, FilterNote } from '../../../shared/affa/lists'
import { useScopeRel } from '../../../shared/affa/scopeData'
import { useView, ViewToggle, RecordCards } from '../../../shared/affa/view'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { downloadCsv } from '../../../shared/affa/actions'
import { useVehicles, vehicleStore, upsert, VehicleFormModal } from '../../../shared/affa/registry'
import { logAudit } from '../../../shared/affa/auditLog'

type Props = Partial<typeof args>

export default function G03Fleet(props: Props) {
  const { state, status: statusArg } = { ...args, ...props }
  const ctx = useAffa()
  const initial = parseFocus(ctx.focus)
  const [status, setStatus] = useState<string>(initial.status ?? statusArg)
  const [branch, setBranch] = useState<string | null>(initial.branch ?? null)
  const [type, setType] = useState<string>(initial.type ?? 'all')
  const [q, setQ] = useState('')
  const [view, setView] = useView('fleet')

  const { inBranch, label: scopeText } = useScopeRel()
  const units = useVehicles().filter(u => inBranch(u.branch))
  const [adding, setAdding] = useState(false)
  const mayAdd = ['gm', 'rm', 'wm', 'admin', 'fm'].includes(ctx.role ?? 'gm')
  const rows = useMemo(() => units.filter(u =>
    (status === 'all' || u.status === status || (status === 'hiredin' && u.own === 'Hired-in')) &&
    (type === 'all' || u.cls === type) &&
    (!branch || u.branch === branch) &&
    (!q || (u.id + u.name + u.where).toLowerCase().includes(q.toLowerCase()))
  ), [units, status, type, branch, q])

  // Vehicle types present in scope, each counted within the chosen status.
  const inStatus = units.filter(u => status === 'all' || u.status === status || (status === 'hiredin' && u.own === 'Hired-in'))
  const types = Array.from(new Set(units.map(u => u.cls))).sort()
  const open = (id: string) => ctx.navigate('V01', { focus: id })
  const n = (v: string) => units.filter(u => v === 'all' || u.status === v || (v === 'hiredin' && u.own === 'Hired-in')).length

  return (
    <Shell role="gm" active="fleet" context="All companies (consolidated)">
      <PageHeader
        title="Fleet"
        sub={`${n('all')} units across ${new Set(units.map(u => u.branch)).size} branch${new Set(units.map(u => u.branch)).size === 1 ? '' : 'es'} · ${n('all') - n('hiredin')} owned, ${n('hiredin')} hired-in. Open a unit for its Vehicle 360.`}
        actions={<><Button icon={<Download className="h-4 w-4" />} disabled={!rows.length} onClick={() => { downloadCsv('fleet 20 Jan 2027', [['Unit', 'Name', 'Class', 'Owned or hired-in', 'Branch', 'Status', 'Where', 'Utilization %', 'Lifetime profit OMR'], ...rows.map(u => [u.id, u.name, u.cls, u.own, u.branch, u.status, u.where, u.util, u.profit === null ? '' : u.profit.toFixed(3)])]); ctx.toast(`${rows.length} units downloaded.`) }}>Export</Button>{mayAdd && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>Register vehicle</Button>}</>}
      />
      <ContextBar items={[{ label: 'Scope', value: 'All companies (consolidated)' }, { label: 'Status', value: 'Live' }, { label: 'Utilization', value: 'Jan 2027 MTD · billable ÷ available' },]} />

      <StateGate state={state} emptyTitle="No units in your scope" emptyText="No equipment is registered to the companies you can see.">

        <Card pad={false}>
          <div className="space-y-3 p-4 pb-3 sm:p-6 sm:pb-3">
            <Segmented size="sm" value={status} onChange={setStatus} options={COUNTS.map(c => ({ value: c.value, label: `${c.label} ${n(c.value)}` }))} />
            <div role="group" aria-label="Vehicle type" className="flex flex-wrap items-center gap-1.5">
              <span className="me-1 text-[12px] font-medium text-muted">Type</span>
              {['all', ...types].map(t => {
                const count = t === 'all' ? inStatus.length : inStatus.filter(u => u.cls === t).length
                const on = type === t
                return (
                  <button key={t} onClick={() => setType(t)} aria-pressed={on} className={`rounded-full border px-3 py-1 text-[12px] font-medium ${on ? 'border-primary bg-primary-tint text-primary' : 'border-line text-muted hover:bg-page'} ${count === 0 && !on ? 'opacity-50' : ''}`}>
                    {t === 'all' ? 'All types' : t} <span className="tabular opacity-70">{count}</span>
                  </button>
                )
              })}
            </div>
            <div className="flex items-center gap-3">
              <div className="relative min-w-0 flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="Unit, model or site" className={`${inputCls} ps-9`} />
              </div>
              <span className="ms-auto"><ViewToggle value={view} onChange={setView} /></span>
            </div>
  {branch && <FilterNote label={`${branch} branch`} count={rows.length} onClear={() => setBranch(null)} />}
          </div>
          {view === 'cards' ? (
            <RecordCards empty={<p className="px-5 py-12 text-center text-[14px] text-muted">No units match these filters. Clear the search or pick another status or type.</p>} items={rows.map(u => ({
              key: u.id, title: u.id, sub: `${u.name} · ${u.own}`, lead: <Thumb src={u.img} size={44} />, badge: <Status s={u.status} />, onClick: () => open(u.id), tone: u.service.overdue ? 'alert' as const : undefined,
              fields: [['Branch', u.branch], ['Where / customer', u.where], ['Utilization', <span className="flex items-center gap-2"><Bar value={u.util} color={u.util < 60 ? '#D97706' : '#2563EB'} /><span className="tabular text-[12px]">{u.util}%</span></span>],
                ['Lifetime profit', u.profit === null ? <span className="font-normal text-muted">Hired-in · n/a</span> : <span className={u.profit < 0 ? 'text-alert' : ''}>{omr(u.profit)}</span>], ['Next service', u.service.overdue ? <span className="text-alert">{u.service.label}</span> : u.service.label]],
            }))} />
          ) : (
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
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-[14px] text-muted">No units match these filters. Clear the search or pick another status or type.</td></tr>
                )}
              </tbody>
            </table>
          </div>)}
          <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Showing {rows.length} sample units of {n(status)}. Hired-in units carry no lifetime profit — their cost is the hire-in charge.</p>
        </Card>
      </StateGate>
      {adding && <VehicleFormModal onClose={() => setAdding(false)} onSaved={(v, m) => { upsert(vehicleStore, v); logAudit({ who: 'huda', name: 'Fleet register', kind: 'change', action: 'Registered vehicle', rec: v.id, diff: `${v.name} · ${v.branch} · ${v.own}` }); setAdding(false); setStatus('all'); setQ(v.id); ctx.toast(m) }} />}
    </Shell>
  )
}

function parseFocus(f?: string): { status?: string; branch?: string; type?: string } {
  if (!f) return {}
  if (f.startsWith('branch:')) return { branch: f.slice(7) }
  if (f.startsWith('status:')) return { status: f.slice(7) }
  if (f.startsWith('type:')) return { type: f.slice(5) }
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
