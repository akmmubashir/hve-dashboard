import React, { useState } from 'react'
import { Phone, TriangleAlert, Check } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, type Tone } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { OPERATORS, OP_COLOR, type Operator } from '../../../shared/affa/rentalData'

type Props = Partial<typeof args>
type F = 'all' | 'onsite' | 'available' | 'missing' | 'licence'

export default function R11Operators(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [sel, setSel] = useState<Operator | null>(null)
  const test: Record<F, (o: Operator) => boolean> = { all: () => true, onsite: o => o.status === 'onsite', available: o => o.status === 'available', missing: o => o.missing > 0, licence: o => !!o.expiring }
  const shown = OPERATORS.filter(test[filter])

  return (
    <Shell role="rm" active="operators" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Operators" sub="Who is on which machine today, who is free, and whose paperwork needs attention" />
      <StateGate state={state} emptyTitle="No operators in Sohar" emptyText="Operators are added in Users & roles by an administrator.">
        <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'all', label: 'All', count: OPERATORS.length },
              { value: 'onsite', label: 'On site', count: OPERATORS.filter(test.onsite).length },
              { value: 'available', label: 'Free to assign', count: OPERATORS.filter(test.available).length },
              { value: 'missing', label: 'Missing timesheets', count: OPERATORS.filter(test.missing).length, tone: 'alert' },
              { value: 'licence', label: 'Licence expiring < 60 days', count: OPERATORS.filter(test.licence).length, tone: 'warn' },
            ]} />
          </div>
          {shown.length === 0 ? <NoMatch text="No operators in this view." onClear={() => setFilter('all')} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-[14px]">
                <THead cols={['Operator', 'Status', 'Site · machine', 'Skills', 'Hours this month', 'Timesheets', 'Licence']} end={['Hours this month']} />
                <tbody>
                  {shown.map(o => (
                    <tr key={o.who} onClick={() => setSel(o)} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6"><span className="flex items-center gap-3"><Avatar name={o.name} color={OP_COLOR[o.who]} size={32} /><span className="font-medium">{o.name}</span></span></td>
                      <td className="px-4"><Pill tone={ST[o.status].tone}>{ST[o.status].label}</Pill></td>
                      <td className="px-4"><p className="text-[13px]">{o.site}</p><p className="text-[12px] font-medium text-muted">{o.machine}</p></td>
                      <td className="px-4 text-[13px] text-muted">{o.skills.join(', ')}</td>
                      <td className="tabular px-4 text-end">{o.hoursMonth} h</td>
                      <td className="px-4">{o.missing ? <Pill tone="red">{o.missing} missing</Pill> : <Pill tone="green" icon={<Check className="h-3 w-3" />}>Up to date</Pill>}</td>
                      <td className={`tabular px-4 pe-6 text-[13px] ${o.expiring ? 'font-medium text-workshop-ink' : 'text-muted'}`}>{o.expiring && <TriangleAlert className="me-1 inline h-3.5 w-3.5" />}{o.licenceExpiry}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ''} sub={sel ? `${ST[sel.status].label} · ${sel.site}` : ''}
        footer={sel && <>
          <Button icon={<Phone className="h-4 w-4" />} onClick={() => ctx.toast(`Calling ${sel.name} on ${sel.phone}…`, 'info')}>Call</Button>
          {sel.missing > 0 && <Button onClick={() => ctx.navigate('R12', { focus: 'missing' })}>See missing timesheets</Button>}
          {sel.status === 'available' && <Button variant="primary" onClick={() => ctx.navigate('R10')}>Assign on calendar</Button>}
        </>}>
        {sel && <Facts rows={[['Licence', `${sel.licence} · expires ${sel.licenceExpiry}`], ['Machine', sel.machine], ['Skills', sel.skills.join(', ')], ['Hours this month', `${sel.hoursMonth} h`], ['Phone', sel.phone]]} />}
      </Drawer>
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'all' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'onsite', 'available', 'missing', 'licence'] },
}

const ST: Record<Operator['status'], { label: string; tone: Tone }> = {
  onsite: { label: 'On site', tone: 'blue' }, available: { label: 'Available', tone: 'green' }, leave: { label: 'On leave', tone: 'grey' }, standby: { label: 'Standby', tone: 'amber' },
}
