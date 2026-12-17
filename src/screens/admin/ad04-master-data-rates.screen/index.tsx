import React, { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Tabs, Imported } from '../../../shared/affa/ui'
import { THead, CountLink } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function AD04MasterData(props: Props) {
  const { state, tab: tabArg } = { ...args, ...props }
  const ctx = useAffa()
  const [tab, setTab] = useState(tabArg)
  const edit = (what: string) => ctx.toast(`Changing ${what} creates a new rate version from an effective date. Open contracts keep their agreed rate.`, 'info')

  return (
    <Shell role="admin" active="master" context="AFFA Heavy Equipment LLC">
      <PageHeader title="Master data & rates" sub="Rate card v4 · effective 01 Jan 2027 · OMR excluding VAT" />
      <StateGate state={state} emptyTitle="No master data" emptyText="Import from Focus or add records to start.">
        <div className="mb-4"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
        <Card pad={false}>
          {tab === 'Rate card' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-[14px]">
                <THead cols={['Equipment class', 'Units', 'Daily', 'Weekly', 'Monthly', 'Minimum daily', 'Operator / hr', '']} end={[1, 2, 3, 4, 5, 6]} />
                <tbody>
                  {RATES.map(r => (
                    <tr key={r.cls} className="h-14 border-b border-line last:border-b-0">
                      <td className="px-5 font-medium">{r.cls}</td>
                      <td className="px-5 text-end"><CountLink n={r.units} onClick={() => ctx.navigate('G03')} /></td>
                      <td className="tabular px-5 text-end">{omr(r.d, { bare: true })}</td>
                      <td className="tabular px-5 text-end">{omr(r.d * 6, { bare: true })}</td>
                      <td className="tabular px-5 text-end">{omr(r.m, { bare: true })}</td>
                      <td className="tabular px-5 text-end text-muted">{omr(r.min, { bare: true })}</td>
                      <td className="tabular px-5 text-end text-muted">{omr(r.op, { bare: true })}</td>
                      <td className="px-5 text-end"><Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => edit(`${r.cls} rates`)}>Edit</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tab !== 'Rate card' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-[14px]">
                <THead cols={['List', 'Records', 'Last changed', 'Source']} end={[1]} />
                <tbody>
                  {LISTS[tab].map(l => (
                    <tr key={l.name} className="h-14 border-b border-line last:border-b-0">
                      <td className="px-5 font-medium">{l.name}</td>
                      <td className="px-5 text-end"><CountLink n={l.n} onClick={() => ctx.navigate(l.to)} /></td>
                      <td className="tabular px-5 text-[13px] text-muted">{l.changed}</td>
                      <td className="px-5">{l.focus ? <Imported /> : <Pill tone="grey">Created in AFFA ERP</Pill>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>
    </Shell>
  )
}

export const args = { state: 'ready', tab: 'Rate card' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  tab: { control: 'select', options: ['Rate card', 'Customers & suppliers', 'Equipment & parts'] },
}

const TABS = ['Rate card', 'Customers & suppliers', 'Equipment & parts']

const RATES = [
  { cls: 'Excavator 20T', units: 24, d: 48, m: 1150, min: 45, op: 3.5 },
  { cls: 'Mobile crane 50T', units: 6, d: 165, m: 3900, min: 150, op: 5 },
  { cls: 'Mobile crane 25T', units: 9, d: 110, m: 2600, min: 100, op: 4.5 },
  { cls: 'Backhoe loader', units: 31, d: 45, m: 1050, min: 41.5, op: 3 },
  { cls: 'Road roller', units: 14, d: 38, m: 880, min: 35, op: 3 },
  { cls: 'Forklift 3–5T', units: 22, d: 28, m: 640, min: 25, op: 2.75 },
  { cls: 'Tar machine', units: 5, d: 72, m: 1700, min: 66, op: 3.5 },
]

const LISTS: Record<string, { name: string; n: number; changed: string; focus: boolean; to: 'R01' | 'P01' | 'G03' | 'F01' }[]> = {
  'Customers & suppliers': [
    { name: 'Customers', n: 318, changed: '19 Jan 2027', focus: true, to: 'R01' },
    { name: 'Suppliers', n: 142, changed: '15 Jan 2027', focus: true, to: 'P01' },
    { name: 'Payment terms', n: 6, changed: '01 Jan 2027', focus: false, to: 'F01' },
  ],
  'Equipment & parts': [
    { name: 'Equipment units', n: 162, changed: '20 Jan 2027', focus: true, to: 'G03' },
    { name: 'Spare parts', n: 2410, changed: '18 Jan 2027', focus: true, to: 'P01' },
    { name: 'Service intervals', n: 38, changed: '01 Jan 2027', focus: false, to: 'G03' },
  ],
}
