import React, { useState } from 'react'
import { Camera, TriangleAlert } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Thumb, Field, inputCls } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useView, ViewBar, ViewToggle, RecordCards } from '../../../shared/affa/view'
import { useAffa } from '../../../shared/affa/context'
import { useSettings, intervalText } from '../../../shared/affa/settings'
import { createStore, useStore } from '../../../shared/affa/store'
import { ASSETS, IMG, type AssetId } from '../../../shared/affa/data'

type Props = Partial<typeof args>
const readingStore = createStore<Record<string, { v: number; photo: boolean }>>({}, 'meters')
const lastOf = (r: { last: string }) => Number(r.last.replace(/,/g, '').match(/[\d.]+/)?.[0] ?? 0)
type F = 'due' | 'overdue' | 'nophoto' | 'recorded'

export default function R15MeterReadings(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [sel, setSel] = useState<Reading | null>(null)
  const [view, setView] = useView('meter-readings')
  const st = useSettings()
  const saved = useStore(readingStore)
  const [val, setVal] = useState('')
  const [photo, setPhoto] = useState(false)
  const [tried, setTried] = useState(false)
  // The company interval applies to every contract that follows the default schedule.
  const rows: Reading[] = READ.map(r => (r.schedule === 'Every 3 days' ? { ...r, schedule: intervalText(st.meterInterval).replace(/^./, c => c.toUpperCase()) } : r)).map(r => (saved[r.id] ? { ...r, group: 'recorded' as const, photo: saved[r.id].photo, last: `${saved[r.id].v.toLocaleString('en-US')} h · 20 Jan`, due: 'Recorded today' } : r))
  const badVal = sel ? (!(Number(val) > 0) ? 'Enter the reading on the meter.' : Number(val) <= lastOf(sel) ? `Must be higher than ${lastOf(sel).toLocaleString('en-US')} h. If the meter was replaced, tell the workshop.` : '') : ''
  const pick = (r: Reading | null) => { setSel(r); setVal(''); setPhoto(false); setTried(false) }
  const saveReading = () => {
    setTried(true)
    if (!sel || badVal || (st.meterPhoto && !photo)) return
    readingStore.set(x => ({ ...x, [sel.id]: { v: Number(val), photo } }))
    ctx.toast(`${sel.asset} reading ${Number(val).toLocaleString('en-US')} h saved. ${(Number(val) - lastOf(sel)).toLocaleString('en-US')} h since the last one go to billing after approval.`)
    pick(null)
  }
  const shown = rows.filter(r => (filter === 'due' ? r.group === 'due' || r.group === 'overdue' : r.group === filter || (filter === 'nophoto' && !r.photo && r.group === 'recorded')))

  return (
    <Shell role="re" active="meter" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Meter readings" sub={`Equipment-only lines bill from meter readings. ${st.meterPhoto ? 'A reading without a photo cannot be billed.' : 'Photos are optional (Policy settings).'}`} />
      <StateGate state={state} emptyTitle="No meter-billed lines" emptyText="Readings are only needed for equipment-only rentals.">
        <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'due', label: 'Due now', count: rows.filter(r => r.group === 'due' || r.group === 'overdue').length },
              { value: 'overdue', label: 'Overdue', count: rows.filter(r => r.group === 'overdue').length, tone: 'alert' },
              { value: 'nophoto', label: 'Missing photo', count: rows.filter(r => !r.photo && r.group === 'recorded').length, tone: 'warn' },
              { value: 'recorded', label: 'Recorded this week', count: rows.filter(r => r.group === 'recorded').length },
            ]} />
          </div>
          <ViewBar value={view} onChange={setView} />
          {shown.length === 0 ? <NoMatch text="No readings in this view." onClear={() => setFilter('due')} /> : view === 'cards' ? (
            <RecordCards items={shown.map(r => ({
              key: r.id, title: r.asset, sub: `${r.order} · ${r.site}`, lead: <Thumb src={ASSETS[r.asset].img} size={40} />, onClick: () => pick(r), tone: r.group === 'overdue' ? 'alert' as const : undefined,
              badge: r.photo ? <Pill tone="green" icon={<Camera className="h-3 w-3" />}>Photo</Pill> : r.group === 'recorded' ? <Pill tone="amber" icon={<TriangleAlert className="h-3 w-3" />}>No photo</Pill> : undefined,
              fields: [['Schedule', r.schedule], ['Last reading', r.last], ['Due', <span className={r.group === 'overdue' ? 'font-semibold text-alert' : ''}>{r.due}</span>]],
            }))} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-[14px]">
                <THead cols={['Machine', 'Order · site', 'Schedule', 'Last reading', 'Due', 'Evidence']} />
                <tbody>
                  {shown.map(r => (
                    <tr key={r.id} onClick={() => pick(r)} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6"><span className="flex items-center gap-3"><Thumb src={ASSETS[r.asset].img} size={30} /><span className="font-semibold">{r.asset}</span></span></td>
                      <td className="px-4"><p className="font-medium">{r.order}</p><p className="text-[12px] text-muted">{r.site}</p></td>
                      <td className="px-4 text-[13px] text-muted">{r.schedule}</td>
                      <td className="tabular px-4">{r.last}</td>
                      <td className={`tabular px-4 ${r.group === 'overdue' ? 'font-medium text-alert' : 'text-muted'}`}>{r.due}</td>
                      <td className="px-4 pe-6">{r.photo ? <Pill tone="green" icon={<Camera className="h-3 w-3" />}>Photo</Pill> : r.group === 'recorded' ? <Pill tone="amber" icon={<TriangleAlert className="h-3 w-3" />}>No photo</Pill> : <span className="text-faint">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => pick(null)} title={sel ? `${sel.asset} · meter reading` : ''} sub={sel ? `${sel.order} · ${sel.site}` : ''}
        footer={sel && sel.group !== 'recorded' ? <Button variant="primary" onClick={saveReading}>Save reading</Button> : sel ? <Button variant="primary" onClick={() => ctx.navigate('R19')}>Open order</Button> : undefined}>
        {sel && <div className="space-y-4">
          <Facts rows={[['Last reading', sel.last], ['Schedule', sel.schedule], ['Due', sel.due]]} />
          {sel.group !== 'recorded' ? <>
            <Field label="Current reading (h)" required hint={`Must be higher than ${sel.last}`} error={tried && badVal ? badVal : undefined}><input value={val} onChange={e => setVal(e.target.value)} className={inputCls} inputMode="decimal" placeholder="e.g. 4,819" /></Field>
            {photo ? <img src={IMG.meter} alt="Meter photo" className="aspect-video w-full rounded-[12px] object-cover" /> : <button onClick={() => setPhoto(true)} className="grid aspect-video w-full place-items-center rounded-[12px] border border-dashed border-border bg-page text-[13px] text-muted"><span className="flex items-center gap-2"><Camera className="h-4 w-4" />Add meter photo {st.meterPhoto ? '(required)' : '(optional)'}</span></button>}
            {tried && st.meterPhoto && !photo && <p className="text-[12px] font-medium text-alert">Add a photo of the meter.</p>}
          </> : <img src={IMG.meter} alt="Meter photo" className="aspect-video w-full rounded-[12px] object-cover" />}
        </div>}
      </Drawer>
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'due' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['due', 'overdue', 'nophoto', 'recorded'] },
}

type Reading = { id: string; asset: AssetId; order: string; site: string; schedule: string; last: string; due: string; photo: boolean; group: 'due' | 'overdue' | 'recorded' }

const READ: Reading[] = [
  { id: 'm1', asset: 'RR-007', order: 'CT-2027-0142', site: 'Duqm SEZ Phase 3', schedule: 'Every 3 days', last: '4,795 h · 18 Jan', due: 'Thu 21 Jan', photo: false, group: 'due' },
  { id: 'm2', asset: 'RR-007', order: 'CT-2027-0128', site: 'Saham Bypass Km 14', schedule: 'Every 3 days', last: '3,212 h · 15 Jan', due: '18 Jan · 2 days late', photo: false, group: 'overdue' },
  { id: 'm3', asset: 'TM-003', order: 'CT-2027-0139', site: 'Muscat Expressway Interchange 7', schedule: 'Weekly', last: '1,402 h · 14 Jan', due: 'Today', photo: false, group: 'due' },
  { id: 'm4', asset: 'FL-008', order: 'DH-0388', site: 'Nizwa Souq Car Park', schedule: 'Start & end', last: '1,887.0 h · 19 Jan', due: 'On return 21 Jan', photo: true, group: 'recorded' },
  { id: 'm5', asset: 'TM-003', order: 'CT-2027-0139', site: 'Muscat Expressway Interchange 7', schedule: 'Weekly', last: '1,372 h · 07 Jan', due: 'Recorded 14 Jan', photo: false, group: 'recorded' },
]
