import React, { useState } from 'react'
import { Phone } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Avatar, StateGate, Bar, Pill } from '../../../shared/affa/ui'
import { THead, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { askContact } from '../../../shared/affa/actions'

type Props = Partial<typeof args>

export default function R02RentalTeam(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const [sel, setSel] = useState<Member | null>(null)

  return (
    <Shell role="rm" active="team" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Team" sub="Rental executives in Sohar · January 2027 to date. Every number opens the list behind it." />
      <StateGate state={state} emptyTitle="No one on your team yet" emptyText="Ask an administrator to assign rental executives to Sohar.">
        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <THead cols={['Executive', 'Open enquiries', 'Quotes out', 'Won', 'Overdue follow-ups', 'Active orders', 'Booked this month', 'Target']} end={['Booked this month']} />
              <tbody>
                {TEAM.map(m => (
                  <tr key={m.name} className="h-16 border-b border-line last:border-b-0">
                    <td className="px-4 ps-6"><button onClick={() => setSel(m)} className="flex items-center gap-3 text-start hover:underline"><Avatar name={m.name} color={m.color} size={34} /><span><span className="block font-medium">{m.name}</span><span className="block text-[12px] text-muted">{m.area}</span></span></button></td>
                    <Num v={m.enq} onClick={() => ctx.navigate('R05', { focus: 'all' })} />
                    <Num v={m.quoted} onClick={() => ctx.navigate('R05', { focus: 'Quoted' })} />
                    <Num v={m.won} onClick={() => ctx.navigate('R05', { focus: 'Won' })} />
                    <Num v={m.overdue} alert onClick={() => ctx.navigate('R05', { focus: 'overdue' })} />
                    <Num v={m.orders} onClick={() => ctx.navigate('R08')} />
                    <td className="tabular px-4 text-end font-semibold">{omr(m.booked)}</td>
                    <td className="w-44 px-4 pe-6"><div className="flex items-center gap-2"><Bar value={m.booked} max={m.target} color="#2563EB" /><span className="tabular text-[12px] text-muted">{Math.round((m.booked / m.target) * 100)}%</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-6 py-3 text-[12px] text-muted">Booked = contract value signed this month (pipeline converted), not invoiced revenue.</p>
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel?.name ?? ''} sub={sel ? `Rental Executive · ${sel.area}` : ''}
        footer={sel && <><Button icon={<Phone className="h-4 w-4" />} onClick={() => askContact({ id: sel.name, name: sel.name, phone: sel.phone, about: sel.area })}>Call</Button><Button variant="primary" onClick={() => ctx.navigate('R05', { focus: 'overdue' })}>See overdue follow-ups</Button></>}>
        {sel && <div className="space-y-4">
          <Facts rows={[['Phone', sel.phone], ['Customers owned', String(sel.customers)], ['Approval limit', 'Discount up to 5% · above goes to you'], ['Status', <Pill key="p" tone={sel.overdue ? 'amber' : 'green'}>{sel.overdue ? `${sel.overdue} follow-ups overdue` : 'Up to date'}</Pill>]]} />
        </div>}
      </Drawer>
    </Shell>
  )
}

function Num({ v, onClick, alert }: { v: number; onClick: () => void; alert?: boolean }) {
  return <td className="px-4"><button onClick={onClick} className={`tabular rounded-md px-2 py-1 font-semibold hover:bg-rental-tint ${alert && v ? 'text-alert' : 'text-ink'}`}>{v}</button></td>
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] } }

type Member = { name: string; color: string; area: string; enq: number; quoted: number; won: number; overdue: number; orders: number; booked: number; target: number; phone: string; customers: number }

const TEAM: Member[] = [
  { name: 'Ahmed Al Balushi', color: '#0891B2', area: 'Sohar & Duqm', enq: 6, quoted: 3, won: 3, overdue: 2, orders: 14, booked: 8420, target: 12000, phone: '+968 9233 4410', customers: 22 },
  { name: 'Aisha Al Farsi', color: '#9333EA', area: 'Muscat & Interior', enq: 5, quoted: 4, won: 2, overdue: 0, orders: 11, booked: 10350, target: 12000, phone: '+968 9566 1023', customers: 18 },
  { name: 'Yousuf Al Mahrouqi', color: '#059669', area: 'Salalah & Al Wusta', enq: 3, quoted: 2, won: 1, overdue: 1, orders: 7, booked: 23738, target: 15000, phone: '+968 9677 8831', customers: 11 },
]
