import React, { useState } from 'react'
import { Sparkles, FilePlus2, Hourglass } from 'lucide-react'
import { Card, Pill, Button, Avatar } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { useSaved } from '../../../shared/affa/store'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F02Billing(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const approved = ctx.flags.timesheetApproved
  const [f, setF] = useFilter(filter, ['all', 'ready', 'flagged', 'awaiting', 'schedule'])
  const [open, setOpen] = useState<Sheet | null>(null)
  const [built, setBuilt] = useSaved<string[]>('billed', [])

  const rows = SHEETS.map(s => s.id === 'TS-0084' && approved ? { ...s, group: 'ready' as const, flag: 'New · approved and locked by Salim Al Harthy', isNew: true } : s).filter(s => !built.includes(s.id))
  const by = (g: string) => rows.filter(r => r.group === g)
  const ready = by('ready')
  const shown = f === 'all' ? rows : by(f)
  const sum = (l: Sheet[]) => l.reduce((a, r) => a + r.h * r.rate, 0)
  const LABEL: Record<string, string> = { ready: 'Ready to bill', flagged: 'Needs fixing', awaiting: 'Awaiting approval', schedule: 'Monthly · on schedule' }

  return (
    <FinFrame active="billing" crumb="Billing queue" state={state}
      title="Billing queue"
      sub="Approved, locked usage not yet on an invoice. Only clean sheets can be built."
      actions={<Button variant="success" icon={<FilePlus2 className="h-4 w-4" />} disabled={!ready.length} onClick={() => { setBuilt(b => [...b, ...ready.map(r => r.id)]); ctx.toast(`${ready.length} draft invoice line${ready.length === 1 ? '' : 's'} created · ${omr(sum(ready))} ex VAT. Find them in Invoices → Draft.`) }}>Build invoices ({ready.length})</Button>}
    >
      <Card className="mb-6">
        <div className="grid gap-6 sm:grid-cols-3">
          <Fig big label="Ready to bill" v={sum(ready)} period={`Jan 2027 · ${ready.reduce((a, r) => a + r.h, 0)} h`} basis="Estimated" tone="finance" onClick={() => setF('ready')} />
          <Fig label="Blocked by a flag" v={sum(by('flagged'))} period={`Jan 2027 · ${by('flagged').length} sheets`} basis="Estimated" tone="alert" onClick={() => setF('flagged')} />
          <Fig label="Awaiting Rental Manager" v={`${by('awaiting').reduce((a, r) => a + r.h, 0)} h`} period="Not priced until approved" basis="Estimated" onClick={() => setF('awaiting')} />
        </div>
      </Card>

      <Card pad={false}>
        <div className="space-y-3 p-6 pb-4">
          <CountTabs value={f} onChange={setF} items={[
            { key: 'all', label: 'All', count: rows.length },
            { key: 'ready', label: 'Ready', count: ready.length, tone: 'finance' },
            { key: 'flagged', label: 'Needs fixing', count: by('flagged').length, tone: 'alert' },
            { key: 'awaiting', label: 'Awaiting approval', count: by('awaiting').length, tone: 'workshop' },
            { key: 'schedule', label: 'On schedule', count: by('schedule').length },
          ]} />
          {f !== 'all' && <FilterNote label={LABEL[f]} onClear={() => setF('all')} />}
        </div>
        <DataTable<Sheet> rows={shown} rowKey={r => r.id} onRow={setOpen} selected={open?.id}
          empty={f === 'ready' ? 'Nothing ready. Approved sheets land here as soon as the Rental Manager locks them.' : undefined}
          cols={[
            { h: 'Timesheet', r: r => <span className="flex items-center gap-2 font-semibold">{r.id}{r.isNew && <Pill tone="green" icon={<Sparkles className="h-3 w-3" />}>New</Pill>}</span> },
            { h: 'Customer · asset', r: r => <><p className="font-medium">{r.c}</p><p className="text-[12px] text-muted">{r.a} · {r.date}</p></> },
            { h: 'Status', r: r => <Pill tone={r.group === 'ready' ? 'green' : r.group === 'flagged' ? 'red' : r.group === 'awaiting' ? 'amber' : 'grey'} icon={r.group === 'awaiting' ? <Hourglass className="h-3 w-3" /> : undefined}>{r.flag}</Pill> },
            { h: 'Hours', end: true, r: r => `${r.h.toFixed(1)} h` },
            { h: 'Amount · Estimated', end: true, r: r => r.group === 'ready' || r.group === 'flagged' ? <span className="font-medium">{omr(r.h * r.rate)}</span> : <span className="text-faint">{r.group === 'schedule' ? 'Monthly rate' : '— not yet'}</span> },
          ]} />
        <p className="border-t border-line px-6 py-3 text-[12px] text-muted">Amounts ex VAT at contract hourly rates · Estimated until posted, then Invoiced.</p>
      </Card>

      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.id ?? ''} sub={open && `${open.c} · ${open.a}`} badge={open && <Basis b="Estimated" />}
        footer={open && (open.group === 'ready'
          ? <Button variant="success" onClick={() => { setBuilt(b => [...b, open.id]); setOpen(null); ctx.toast(`${open.id} added to a draft invoice for ${open.c}.`) }}>Build invoice</Button>
          : open.group === 'awaiting' ? <Button onClick={() => ctx.navigate('R01')}>Open in Rental dashboard</Button>
          : open.group === 'flagged' ? <Button onClick={() => ctx.toast(`Returned to ${open.c}'s Rental Executive to fix: ${open.flag}.`, 'info')}>Send back to fix</Button>
          : <Button onClick={() => ctx.navigate('R19')}>Open contract</Button>)}>
        {open && <>
          <KV rows={[['Work date', open.date], ['Hours', `${open.h.toFixed(1)} h`], ['Rate', `${omr(open.rate)} / h`], ['Amount (ex VAT)', open.group === 'awaiting' ? '— priced on approval' : omr(open.h * open.rate)], ['VAT 5%', open.group === 'awaiting' ? '—' : omr(open.h * open.rate * 0.05)], ['Status', open.flag]]} />
          <SectionTitle sub="Who touched this sheet">Trail</SectionTitle>
          <ul className="space-y-3 text-[13px]">
            <li className="flex items-center gap-2.5"><Avatar who="rashdi" size={28} /><span className="flex-1">Submitted from the field app</span><span className="text-muted">{open.date}</span></li>
            <li className="flex items-center gap-2.5"><Avatar who="salim" size={28} /><span className="flex-1">{open.group === 'awaiting' ? 'Waiting for Rental Manager' : 'Approved and locked'}</span><span className="text-muted">{open.group === 'awaiting' ? '—' : '20 Jan'}</span></li>
          </ul>
        </>}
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
  filter: { control: 'select', options: ['all', 'ready', 'flagged', 'awaiting', 'schedule'] },
}

type Sheet = { id: string; c: string; a: string; date: string; h: number; rate: number; group: 'ready' | 'flagged' | 'awaiting' | 'schedule'; flag: string; isNew?: boolean }

const SHEETS: Sheet[] = [
  { id: 'TS-0084', c: 'Al Batinah Contracting LLC', a: 'JCB-031', date: '19 Jan', h: 9.5, rate: 16, group: 'awaiting', flag: 'Awaiting Rental Manager approval' },
  { id: 'TS-0077', c: 'Al Wusta Infra Co', a: 'FL-008', date: '15 Jan', h: 24, rate: 16, group: 'ready', flag: 'Approved 15 Jan · ready' },
  { id: 'TS-0086', c: 'Al Batinah Contracting LLC', a: 'EX-031', date: '18 Jan', h: 10, rate: 16, group: 'ready', flag: 'Approved 19 Jan · ready' },
  { id: 'TS-0088', c: 'Muscat Roads & Bridges', a: 'TM-003', date: '18 Jan', h: 12, rate: 18, group: 'ready', flag: 'Approved 19 Jan · ready' },
  { id: 'TS-0081', c: 'Muscat Roads & Bridges', a: 'RR-007', date: '14 Jan', h: 16, rate: 16, group: 'flagged', flag: 'Missing customer signature' },
  { id: 'TS-0083', c: 'Sohar Industrial Builders', a: 'EX-031', date: '16 Jan', h: 8, rate: 16, group: 'flagged', flag: 'Possible duplicate of TS-0082' },
  { id: 'TS-0091', c: 'Al Wusta Infra Co', a: 'RR-007', date: '19 Jan', h: 10, rate: 16, group: 'flagged', flag: 'Disputed: operator 10 h vs customer 8 h' },
  { id: 'TS-0085', c: 'Al Batinah Contracting LLC', a: 'JCB-031', date: '20 Jan', h: 8, rate: 16, group: 'awaiting', flag: 'Awaiting Rental Manager approval' },
  { id: 'TS-0079', c: 'Duqm Marine Works', a: 'EX-024', date: '17 Jan', h: 9, rate: 0, group: 'schedule', flag: 'Monthly contract · billed 31 Jan' },
]
