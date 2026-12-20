import { useHires } from '../../../shared/affa/hires'
import { formalArchive } from '../../../shared/affa/formalKit'
import React, { useState } from 'react'
import { Plus, Download, Sparkles, CalendarClock, ChevronRight } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Status, Pill, Avatar, StateGate, Segmented } from '../../../shared/affa/ui'
import { CountChips, SearchBox, THead, NoMatch } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { downloadCsv } from '../../../shared/affa/actions'
import { useScopeRel, branchOf } from '../../../shared/affa/scopeData'
import { ORDER_ROWS, NEW_DH_ROW, EXEC_COLOR, type OrderRow } from '../../../shared/affa/rentalData'
import { useStore } from '../../../shared/affa/store'
import { FORMAL, LINES, DEFAULT_ALLOC, formalAllocStore, quoteTotals } from '../../../shared/affa/formalKit'
import { formalAtLeast } from '../../../shared/affa/context'

type Props = Partial<typeof args>
type Filter = 'all' | 'active' | 'expiring' | 'approval' | 'unbilled' | 'draft' | 'confirmed' | 'return'

export default function R08OrdersContracts(props: Props) {
  const { state, kind: kindArg, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const re = ctx.role === 're'
  const focus = ctx.focus
  const [kind, setKind] = useState<'all' | 'Formal' | 'Direct'>(focus === 'direct' ? 'Direct' : focus === 'formal' ? 'Formal' : (kindArg as 'all'))
  // Opened from "Formal contracts" or "Direct hiring": that module shows only its own kind.
  const [locked] = useState(focus === 'direct' || focus === 'formal')
  const [filter, setFilter] = useState<Filter>((['expiring', 'approval', 'unbilled', 'active', 'draft'].includes(focus ?? '') ? focus : filterArg) as Filter)
  const [q, setQ] = useState('')

  const { inBranch } = useScopeRel()
  const fs = ctx.flags.formalStage
  const alloc = useStore(formalAllocStore)
  const newCt: OrderRow = { id: FORMAL.contract, kind: 'Formal', customer: FORMAL.customer, site: FORMAL.site, assets: fs === 'allocated' ? LINES.map(l => alloc.unit[l.id] ?? DEFAULT_ALLOC[l.id]?.unit ?? 'Assigned') : ['Not assigned'], start: FORMAL.from.slice(0, 6), end: FORMAL.to, basis: 'Monthly', status: fs === 'allocated' ? 'reserved' : 'draft', statusLabel: fs === 'allocated' ? 'Allocated' : 'Awaiting allocation', exec: FORMAL.exec, unbilled: null, value: quoteTotals(ctx.flags.formalDiscount).sub }
  // Hires and finished formal contracts come from what was saved, not from the sample rows.
  const hires = useHires(), archive = useStore(formalArchive)
  const hireRows: OrderRow[] = hires.length ? [...hires].reverse().map(h => ({ ...NEW_DH_ROW, id: h.ref, customer: h.customer, site: h.site, assets: [h.asset], basis: h.basis === 'hourly' ? 'Hourly' : 'Daily', value: h.estimate })) : ctx.flags.directHireConfirmed ? [NEW_DH_ROW] : []
  const doneRows: OrderRow[] = [...archive].reverse().filter(a => a.stage !== 'lost').map(a => ({ ...newCt, id: a.contract, customer: a.customer, site: a.site, start: a.from.slice(0, 6), end: a.to, value: a.value, assets: ['Assigned'], status: 'reserved' as const, statusLabel: a.stage === 'allocated' ? 'Allocated' : 'Awaiting allocation' }))
  const hireIds = hires.map(h => h.ref).concat(hires.length ? [] : ['DH-0391'])
  const rows = [...(formalAtLeast(fs, 'contract') ? [newCt] : []), ...hireRows, ...doneRows, ...ORDER_ROWS].filter((r, i, all) => all.findIndex(x => x.id === r.id) === i).filter(r => !re || r.exec === 'Ahmed Al Balushi').filter(r => inBranch(branchOf(r.site)))
  const byKind = rows.filter(r => kind === 'all' || r.kind === kind)
  const test: Record<Filter, (r: OrderRow) => boolean> = {
    all: () => true,
    active: r => r.status === 'onrent' || r.status === 'overdue',
    expiring: r => !!r.expiring,
    approval: r => r.status === 'pending',
    unbilled: r => (r.unbilled ?? 0) > 0,
    draft: r => r.status === 'draft',
    confirmed: r => r.status === 'reserved' || r.status === 'approved',
    return: r => r.status === 'overdue',
  }
  const shown = byKind.filter(test[filter]).filter(r => !q || (r.id + r.customer + r.site + r.assets.join(' ')).toLowerCase().includes(q.toLowerCase()))
  const unbilledTotal = shown.reduce((s, r) => s + (r.unbilled ?? 0), 0)
  const active = kind === 'Direct' ? 'direct' : 'contracts'
  const title = kind === 'Direct' ? 'Direct hiring' : kind === 'Formal' ? 'Formal contracts' : 'Contracts & direct hires'

  return (
    <Shell role={re ? 're' : 'rm'} active={active} context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title={title}
        sub={kind === 'Direct' ? (re ? 'Ahmed Al Balushi · your direct hires: hourly or daily, up to 30 days' : 'Hourly or daily hires confirmed on the spot, up to 30 days') : kind === 'Formal' ? (re ? 'Ahmed Al Balushi · your formal contracts: quote, approvals, contract' : 'Contracts from an approved quote, with allocation and billing') : 'Formal contracts and direct hires share one order record and one billing flow'}
        actions={<>
          <Button icon={<Download className="h-4 w-4" />} disabled={!shown.length} onClick={() => { downloadCsv('orders 20 Jan 2027', [['Order', 'Kind', 'Customer', 'Site', 'Machines', 'Start', 'End', 'Basis', 'Status', 'Owner', 'Unbilled OMR', 'Value OMR'], ...shown.map(r => [r.id, r.kind, r.customer, r.site, r.assets.join(' '), r.start, r.end, r.basis, r.statusLabel ?? r.status, r.exec, (r.unbilled ?? 0).toFixed(3), r.value.toFixed(3)])]); ctx.toast(`${shown.length} orders downloaded.`) }}>Export</Button>
          <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => (kind === 'Formal' ? ctx.navigate('R13') : kind === 'Direct' ? ctx.navigate('R16') : ctx.navigate('R16', { focus: 'chooser' }))}>{kind === 'Formal' ? 'New formal contract' : kind === 'Direct' ? 'New direct hire' : 'New rental'}</Button>
        </>}
      />

      <StateGate state={state} emptyTitle={kind === 'Direct' ? 'No direct hires yet' : kind === 'Formal' ? 'No formal contracts yet' : 'No orders yet'} emptyText="Create one and it appears here once saved as draft.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:p-6 sm:pb-4">
            <div className="flex flex-wrap items-center gap-3">
              {!locked && <Segmented size="sm" value={kind} onChange={setKind} options={[{ value: 'all', label: `All ${rows.length}` }, { value: 'Formal', label: `Formal ${rows.filter(r => r.kind === 'Formal').length}` }, { value: 'Direct', label: `Direct ${rows.filter(r => r.kind === 'Direct').length}` }]} />}
              <SearchBox value={q} onChange={setQ} placeholder="Order, customer, site, asset" className="w-full sm:ms-auto sm:w-64" />
            </div>
            <CountChips<Filter>
              value={filter}
              onChange={setFilter}
              items={[
                { value: 'all', label: 'All', count: byKind.length },
                { value: 'active', label: 'On rent', count: byKind.filter(test.active).length },
                { value: 'expiring', label: 'Ending in 7 days', count: byKind.filter(test.expiring).length, tone: 'warn' },
                ...(kind === 'Direct' ? [] : [{ value: 'approval' as Filter, label: 'Awaiting approval', count: byKind.filter(test.approval).length, tone: 'warn' as const }]),
                { value: 'draft', label: kind === 'Formal' ? 'Awaiting allocation' : 'Draft', count: byKind.filter(test.draft).length },
                { value: 'confirmed', label: kind === 'Formal' ? 'Allocated' : 'Confirmed', count: byKind.filter(test.confirmed).length },
                { value: 'return', label: 'Return due', count: byKind.filter(test.return).length, tone: 'warn' },
                { value: 'unbilled', label: 'Has unbilled hours', count: byKind.filter(test.unbilled).length },
              ]}
            />
          </div>

          {shown.length === 0 ? <NoMatch text="No orders match these filters." onClear={() => { setFilter('all'); setKind('all'); setQ('') }} /> : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1040px] text-[14px]">
                  <THead cols={['Order', 'Customer & site', 'Assets', 'Period', 'Basis', 'Status', 'Owner', 'Unbilled', '']} end={['Unbilled']} />
                  <tbody>
                    {shown.map(r => (
                      <tr key={r.id} onClick={() => (r.id === FORMAL.contract ? ctx.navigate('R18') : ctx.navigate('R19', r.id.startsWith('DH-039') && hireIds.includes(r.id) ? { focus: r.id } : undefined))} className={`h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60 ${hireIds.includes(r.id) || r.id === FORMAL.contract ? 'bg-rental-tint/60' : ''}`}>
                        <td className="px-4 ps-6">
                          <p className="font-semibold">{r.id}{(hireIds.includes(r.id) || r.id === FORMAL.contract) && <Pill tone="blue" icon={<Sparkles className="h-3 w-3" />} className="ms-2">New</Pill>}</p>
                          <p className="text-[12px]"><span className={r.kind === 'Formal' ? 'text-fleet' : 'text-rental'}>{r.kind}</span></p>
                        </td>
                        <td className="max-w-[260px] px-4"><p className="truncate font-medium">{r.customer}</p><p className="truncate text-[12px] text-muted">{r.site}</p></td>
                        <td className="px-4"><div className="flex flex-wrap gap-1">{r.assets.map(a => <span key={a} className="rounded-md bg-page px-1.5 py-0.5 text-[12px] font-medium">{a}</span>)}</div></td>
                        <td className="tabular px-4 text-[13px] text-muted">
                          {r.start} – {r.end}
                          {r.expiring && <span className="mt-0.5 flex items-center gap-1 text-[12px] font-medium text-workshop-ink"><CalendarClock className="h-3 w-3" />Ends soon</span>}
                        </td>
                        <td className="px-4 text-[13px]">{r.basis}</td>
                        <td className="px-4"><Status s={r.status} label={r.statusLabel} /></td>
                        <td className="px-4"><Avatar name={r.exec} color={EXEC_COLOR[r.exec]} size={28} /></td>
                        <td className="tabular px-4 text-end">{r.unbilled === null ? <span className="text-faint">—</span> : omr(r.unbilled)}</td>
                        <td className="px-4 pe-6 text-end"><ChevronRight className="inline h-4 w-4 text-faint rtl:rotate-180" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Phone list */}
              <ul className="divide-y divide-line border-t border-line md:hidden">
                {shown.map(r => (
                  <li key={r.id}>
                    <button onClick={() => (r.id === FORMAL.contract ? ctx.navigate('R18') : ctx.navigate('R19', r.id.startsWith('DH-039') && hireIds.includes(r.id) ? { focus: r.id } : undefined))} className="flex w-full items-start gap-3 px-4 py-3 text-start">
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-semibold">{r.id} <span className={`text-[12px] font-medium ${r.kind === 'Formal' ? 'text-fleet' : 'text-rental'}`}>· {r.kind}</span></p>
                        <p className="truncate text-[13px]">{r.customer}</p>
                        <p className="tabular text-[12px] text-muted">{r.assets.join(', ')} · {r.start} – {r.end}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1"><Status s={r.status} label={r.statusLabel} /><span className="tabular text-[12px] text-muted">{r.unbilled ? omr(r.unbilled) : '—'}</span></div>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[12px] text-muted sm:px-6">
                <span>Showing {shown.length} of {re ? 14 : 60} orders · Unbilled in view <b className="tabular text-ink">{omr(unbilledTotal)}</b> (approved hours, not yet invoiced)</span>
                <div className="flex gap-1"><Button size="sm" disabled>Previous</Button><Button size="sm" disabled title="Sample data has one page">Next</Button></div>
              </div>
            </>
          )}
        </Card>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  kind: 'all',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  kind: { control: 'radio', options: ['all', 'Formal', 'Direct'] },
  filter: { control: 'select', options: ['all', 'active', 'expiring', 'approval', 'unbilled', 'draft'] },
}
