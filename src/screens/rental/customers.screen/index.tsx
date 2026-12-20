import React, { useState } from 'react'
import { Phone, Plus } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Bar, type Tone } from '../../../shared/affa/ui'
import { CountChips, SearchBox, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { askContact } from '../../../shared/affa/actions'
import { ORDER_ROWS, type Customer } from '../../../shared/affa/rentalData'
import { TradeHireModal } from '../../../shared/affa/thirdPartyHire'
import { useCustomers, customerStore, upsert, CustomerFormModal, type CustomerRec } from '../../../shared/affa/registry'
import { useScopeRel, branchOf } from '../../../shared/affa/scopeData'
import { useSettings } from '../../../shared/affa/settings'
import { raise } from '../../../shared/affa/approvals'

type Props = Partial<typeof args>
type F = 'mine' | 'all' | 'watch' | 'hold' | 'overdue'

export default function R03Customers(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [q, setQ] = useState('')
  const st = useSettings()
  const { inBranch, scope: sc } = useScopeRel()
  const CUSTOMERS = useCustomers().filter(c => inBranch(branchOf(c.city)))
  const where = sc.company === null ? 'companies' : sc.branch ?? 'branches'
  const [form, setForm] = useState<{ c?: CustomerRec } | null>(null)
  const [sel, setSel] = useState<CustomerRec | null>(null)
  const [trade, setTrade] = useState<string | null>(null)
  const test: Record<F, (c: Customer) => boolean> = { all: () => true, mine: c => c.exec === 'Ahmed Al Balushi', watch: c => c.credit === 'watch', hold: c => c.credit === 'hold', overdue: c => c.overdue > 0 }
  const shown = CUSTOMERS.filter(test[filter]).filter(c => !q || (c.name + c.cr + c.city).toLowerCase().includes(q.toLowerCase()))

  return (
    <Shell role="re" active="customers" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Customers" sub="Credit position before you quote: limit, used and overdue come from Finance, live" actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setForm({})}>New customer</Button>} />
      <StateGate state={state} emptyTitle="No customers yet" emptyText="Customers you create or are assigned appear here.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-6 sm:pb-4">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'mine', label: 'My customers', count: CUSTOMERS.filter(test.mine).length },
              { value: 'all', label: `All ${where}`, count: CUSTOMERS.length },
              { value: 'watch', label: 'Credit watch', count: CUSTOMERS.filter(test.watch).length, tone: 'warn' },
              { value: 'hold', label: 'On hold', count: CUSTOMERS.filter(test.hold).length, tone: 'alert' },
              { value: 'overdue', label: 'Has overdue', count: CUSTOMERS.filter(test.overdue).length, tone: 'alert' },
            ]} />
            <SearchBox value={q} onChange={setQ} placeholder="Name, CR, city" className="w-full sm:ms-auto sm:w-56" />
          </div>
          {shown.length === 0 ? <NoMatch text="No customers match." onClear={() => { setFilter('all'); setQ('') }} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-[14px]">
                <THead cols={['Customer', 'City', 'Active orders', 'Credit', 'Limit used', 'Overdue']} end={['Overdue']} />
                <tbody>
                  {shown.map(c => (
                    <tr key={c.id} onClick={() => setSel(c)} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6"><p className="flex items-center gap-2 font-medium">{c.name}{c.trade && <Pill tone="violet">Trade</Pill>}</p><p className="text-[12px] text-muted">{c.id} · {c.cr}</p></td>
                      <td className="px-4 text-muted">{c.city}</td>
                      <td className="tabular px-4">{c.active}</td>
                      <td className="px-4"><Pill tone={CR[c.credit].tone}>{CR[c.credit].label}</Pill></td>
                      <td className="w-56 px-4"><div className="flex items-center gap-2"><Bar value={c.used} max={c.limit} color={c.used > c.limit ? '#DC2626' : c.used / c.limit > 0.8 ? '#D97706' : '#2563EB'} /><span className="tabular whitespace-nowrap text-[12px] text-muted">{(c.limit ? Math.round((c.used / c.limit) * 100) : 0)}%</span></div></td>
                      <td className="tabular px-4 pe-6 text-end">{c.overdue ? <span className="font-medium text-alert">{omr(c.overdue)}</span> : <span className="text-faint">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ''} sub={sel ? `${sel.cr} · customer since ${sel.since}` : ''}
        footer={sel && <>
          <Button icon={<Phone className="h-4 w-4" />} onClick={() => askContact({ id: sel.id, name: sel.contact, phone: sel.phone, about: sel.name })}>Call</Button>
          <Button onClick={() => { setForm({ c: sel }); setSel(null) }}>Edit</Button>
          <Button onClick={() => ctx.navigate('CU01', { focus: `customer:${sel.id}` })}>Customer 360</Button>
          {sel.trade && st.trade
            ? <Button variant="primary" onClick={() => { setTrade(sel.name); setSel(null) }}>New trade hire</Button>
            : <Button variant="primary" disabled={sel.credit === 'hold' && st.creditBreach === 'block'} onClick={() => ctx.navigate('R16', { focus: `customer:${sel.id}` })}>New rental</Button>}
        </>}>
        {sel && <div className="space-y-4">
          {sel.trade && <p className="rounded-[12px] bg-primary-tint px-4 py-3 text-[13px]">Trade customer — another rental firm that re-hires AAFA machines to its own end users. Trade rate card applies; the end user and site must be declared on every hire.</p>}
          {sel.credit === 'hold' && <p className="rounded-[12px] bg-alert-tint px-4 py-3 text-[13px] text-alert-ink">On credit hold — used {omr(sel.used)} of {omr(sel.limit)} with {omr(sel.overdue)} overdue. New rentals need a deposit or Finance release.</p>}
          <Facts rows={[['Contact', `${sel.contact} · ${sel.phone}`], ['Credit limit', omr(sel.limit)], ['Used', omr(sel.used)], ['Overdue', sel.overdue ? omr(sel.overdue) : 'None'], ['Owner', sel.exec]]} />
          <div>
            <p className="mb-2 text-[13px] font-semibold">Orders</p>
            <div className="divide-y divide-line rounded-[12px] border border-line">
              {ORDER_ROWS.filter(o => o.customer === sel.name).map(o => (
                <button key={o.id} onClick={() => ctx.navigate('R19')} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-[13px] hover:bg-page">
                  <span><b>{o.id}</b> <span className="text-muted">· {o.assets.join(', ')}</span></span><span className="tabular text-muted">{o.start} – {o.end}</span>
                </button>
              ))}
            </div>
          </div>
        </div>}
      </Drawer>
      {form && <CustomerFormModal initial={form.c} onClose={() => setForm(null)} onSaved={(c, m, asked) => {
        upsert(customerStore, c); setForm(null); setFilter('all'); setQ(c.name)
        if (asked) raise({ ...asker(ctx.role), type: 'Credit limit', title: `Credit limit for ${c.name}`, approver: 'fm', amount: asked, amountLabel: omr(asked), route: 'Credit limits are set by the Finance Manager.', reason: form.c ? `Now ${omr(c.limit)}.` : 'New customer.', evidence: 'Customer 360', to: 'CU01', focus: `customer:${c.id}`, link: `limit:${c.id}:${asked}`, approved: `Approved. ${c.name} can use ${omr(asked)} credit.`, rejected: form.c ? `Rejected. The limit stays ${omr(c.limit)}.` : `Rejected. ${c.name} pays in advance.` })
        ctx.toast(m)
      }} />}
      {trade && <TradeHireModal customer={trade} onClose={() => setTrade(null)} onDone={m => { setTrade(null); ctx.toast(m) }} />}
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'mine' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['mine', 'all', 'watch', 'hold', 'overdue'] },
}

const CR: Record<Customer['credit'], { label: string; tone: Tone }> = { ok: { label: 'Credit OK', tone: 'green' }, watch: { label: 'Watch', tone: 'amber' }, hold: { label: 'On hold', tone: 'red' } }
