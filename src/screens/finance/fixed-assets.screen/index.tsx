import React, { useState } from 'react'
import { ExternalLink, CircleCheck } from 'lucide-react'
import { Card, Button, Pill, Thumb, Bar } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr, ASSETS, type AssetId } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F08Assets(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['all', 'active', 'nearly', 'disposal', 'offbook'])
  const [open, setOpen] = useState<Fa | null>(null)
  const by = (g: string) => FA.filter(a => a.g === g)
  const shown = f === 'all' ? FA : by(f)
  const nbv = (a: Fa) => a.cost - a.acc
  const onBook = FA.filter(a => a.g !== 'offbook')

  return (
    <FinFrame active="assets" crumb="Fixed assets" state={state} title="Fixed assets" sub="Owned equipment at cost, straight-line depreciation. Hired-in units are tracked but never capitalised.">
      <Card className="mb-6">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Fig big label="Net book value" v={onBook.reduce((a, x) => a + nbv(x), 0)} period="At 31 Jan 2027" basis="Book" />
          <Fig label="Cost" v={onBook.reduce((a, x) => a + x.cost, 0)} period={`${onBook.length} owned assets shown`} basis="Book" />
          <Fig label="Depreciation this month" v={onBook.reduce((a, x) => a + x.dep, 0)} period="Jan 2027 · posted JV-2027-0598" basis="Recognized" extra={<CircleCheck className="h-3.5 w-3.5 text-finance" />} />
          <Fig label="Disposal pending" v={by('disposal').reduce((a, x) => a + nbv(x), 0)} period={`${by('disposal').length} asset · NBV`} basis="Book" tone="workshop" onClick={() => setF('disposal')} />
        </div>
      </Card>

      <Card pad={false}>
        <div className="space-y-3 p-6 pb-4">
          <CountTabs value={f} onChange={setF} items={[
            { key: 'all', label: 'All', count: FA.length },
            { key: 'active', label: 'Depreciating', count: by('active').length, tone: 'finance' },
            { key: 'nearly', label: 'Under 10% NBV', count: by('nearly').length, tone: 'workshop' },
            { key: 'disposal', label: 'Disposal pending', count: by('disposal').length, tone: 'alert' },
            { key: 'offbook', label: 'Hired-in · off book', count: by('offbook').length },
          ]} />
          {f !== 'all' && <FilterNote label={f} onClear={() => setF('all')} />}
        </div>
        <DataTable<Fa> viewKey="fixed-assets" rows={shown} rowKey={r => r.id} onRow={setOpen} selected={open?.id} cols={[
          { h: 'Asset', r: r => <span className="flex items-center gap-3"><Thumb src={ASSETS[r.id].img} size={32} /><span><b className="block">{r.id}</b><span className="text-[12px] text-muted">{ASSETS[r.id].name} · {ASSETS[r.id].year}</span></span></span> },
          { h: 'Cost', end: true, r: r => r.g === 'offbook' ? <span className="text-faint">—</span> : omr(r.cost, { bare: true }) },
          { h: 'Accumulated', end: true, r: r => r.g === 'offbook' ? '' : omr(r.acc, { bare: true }) },
          { h: 'NBV', end: true, r: r => r.g === 'offbook' ? '' : <b>{omr(nbv(r), { bare: true })}</b> },
          { h: 'Life used', w: '140px', r: r => r.g === 'offbook' ? <Pill tone="grey">Hired-in</Pill> : <span className="flex items-center gap-2"><Bar value={r.acc} max={r.cost} color={r.g === 'active' ? '#16A34A' : '#D97706'} /><span className="tabular text-[12px] text-muted">{Math.round((r.acc / r.cost) * 100)}%</span></span> },
          { h: 'Status', r: r => <Pill tone={r.g === 'active' ? 'green' : r.g === 'nearly' ? 'amber' : r.g === 'disposal' ? 'red' : 'grey'}>{r.note}</Pill> },
        ]} />
      </Card>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.id ?? ''} sub={open && ASSETS[open.id].name} badge={open && <Basis b="Book" />}
        footer={open && <>
          <Button icon={<ExternalLink className="h-4 w-4" />} onClick={() => ctx.navigate('V01')}>Open Vehicle 360</Button>
          {open.g === 'disposal' && <Button variant="success" onClick={() => ctx.navigate('S02')}>Open scrap record</Button>}
        </>}>
        {open && (open.g === 'offbook'
          ? <p className="text-[13px] text-muted">Hired-in from Sohar Cranes Hire under PO-0205. Its cost lands in Payables as monthly hire, not on the asset register.</p>
          : <>
            <KV rows={[['Acquired', open.acq], ['Method', 'Straight line · nil residual'], ['Useful life', `${open.life} years`], ['Monthly charge', omr(open.dep)], ['Cost', omr(open.cost)], ['Accumulated', omr(open.acc)], ['Net book value', <b key="n">{omr(nbv(open))}</b>]]} />
            <SectionTitle sub="Recognized · posted by the monthly run">Last 3 runs</SectionTitle>
            <KV rows={[['Jan 2027 · JV-2027-0598', omr(open.dep)], ['Dec 2026 · JV-2026-2210', omr(open.dep)], ['Nov 2026 · JV-2026-2034', omr(open.dep)]]} />
          </>)}
      </Drawer>
    </FinFrame>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: STATE_OPTIONS },
  filter: { control: 'select', options: ['all', 'active', 'nearly', 'disposal', 'offbook'] },
}

type Fa = { id: AssetId; cost: number; acc: number; dep: number; life: number; acq: string; g: 'active' | 'nearly' | 'disposal' | 'offbook'; note: string }

const FA: Fa[] = [
  { id: 'EX-024', cost: 62400, acc: 22880, dep: 1040, life: 5, acq: 'Mar 2022', g: 'active', note: 'On rent' },
  { id: 'JCB-031', cost: 38500, acc: 7700, dep: 641.667, life: 5, acq: 'Feb 2023', g: 'active', note: 'On rent' },
  { id: 'FL-008', cost: 21600, acc: 2160, dep: 360, life: 5, acq: 'Oct 2024', g: 'active', note: 'Available' },
  { id: 'RR-007', cost: 29800, acc: 23840, dep: 496.667, life: 5, acq: 'Jan 2020', g: 'active', note: 'On rent' },
  { id: 'CR-012', cost: 148000, acc: 138133.333, dep: 1233.333, life: 10, acq: 'Mar 2016', g: 'nearly', note: 'Replacement review' },
  { id: 'TM-003', cost: 17200, acc: 15766.667, dep: 0, life: 6, acq: 'Feb 2019', g: 'disposal', note: 'To scrap · S02' },
  { id: 'EX-031', cost: 0, acc: 0, dep: 0, life: 0, acq: '—', g: 'offbook', note: 'Hired-in' },
]
