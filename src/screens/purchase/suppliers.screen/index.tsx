import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate } from '../../../shared/affa/ui'
import { CountChips, SearchBox, THead, NoMatch } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useSuppliers, supplierStore, upsert, SupplierFormModal, type Supplier } from '../../../shared/affa/registry'
import { logAudit } from '../../../shared/affa/auditLog'
import { SUP } from '../../shared/profile-360.screen'

type Props = Partial<typeof args>
const KINDS = ['Parts', 'Equipment hire', 'Outside repair', 'Manpower', 'Services'] as const
type F = 'all' | Supplier['kind']

export default function P09Suppliers(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const list = useSuppliers()
  const [filter, setFilter] = useState<F>(filterArg as F)
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const shown = list.filter(s => (filter === 'all' || s.kind === filter) && (!q || (s.name + s.id + s.cr + s.city).toLowerCase().includes(q.toLowerCase())))

  return (
    <Shell role="ps" active="suppliers">
      <PageHeader title="Suppliers" sub="Parts, hired-in machines, outside repair and manpower. Ratings come from real deliveries."
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>New supplier</Button>} />
      <StateGate state={state} emptyTitle="No suppliers yet" emptyText="Add the first supplier to ask for quotes.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-6 sm:pb-4">
            <CountChips<F> value={filter} onChange={setFilter} items={[{ value: 'all', label: 'All', count: list.length }, ...KINDS.filter(k => list.some(s => s.kind === k)).map(k => ({ value: k as F, label: k, count: list.filter(s => s.kind === k).length }))]} />
            <SearchBox value={q} onChange={setQ} placeholder="Name, CR, city" className="w-full sm:ms-auto sm:w-56" />
          </div>
          {shown.length === 0 ? <NoMatch text="No suppliers match." onClear={() => { setFilter('all'); setQ('') }} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-[14px]">
                <THead cols={['Supplier', 'Supplies', 'On time', 'Quality', 'Bought in 12 months', 'Status']} end={['On time', 'Quality', 'Bought in 12 months']} />
                <tbody>{shown.map(s => (
                  <tr key={s.id} onClick={() => ctx.navigate('CU01', { focus: `supplier:${s.id}` })} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                    <td className="px-4 ps-6"><span className="flex items-center gap-3"><Avatar name={s.name} color="#D97706" size={30} /><span><span className="block font-medium">{s.name}</span><span className="block text-[12px] text-muted">{s.id} · {s.city}</span></span></span></td>
                    <td className="px-4 text-muted">{s.kind}</td>
                    <td className={`tabular px-4 text-end ${s.orders && s.onTime < 80 ? 'font-medium text-alert' : ''}`}>{s.orders ? `${s.onTime}%` : '—'}</td>
                    <td className="tabular px-4 text-end">{s.quality ? s.quality.toFixed(1) : '—'}</td>
                    <td className="tabular px-4 text-end">{s.spend ? omr(s.spend) : '—'}</td>
                    <td className="px-4 pe-6"><Pill tone={SUP[s.status][1]}>{SUP[s.status][0]}</Pill></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>
      {adding && <SupplierFormModal onClose={() => setAdding(false)} onSaved={(s, m) => { const me = asker(ctx.role); upsert(supplierStore, s); logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Added supplier', rec: s.id, diff: `${s.name} · ${s.kind}` }); setAdding(false); setFilter('all'); setQ(''); ctx.toast(m) }} />}
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'all' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] }, filter: { control: 'select', options: ['all', ...KINDS] } }
