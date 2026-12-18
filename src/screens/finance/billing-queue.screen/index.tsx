import React, { useState } from 'react'
import { Sparkles, FilePlus2, Hourglass } from 'lucide-react'
import { Card, Pill, Button, Avatar } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { useSheets, buildInvoices, sheetFixStore, type Sheet } from '../../../shared/affa/billing'
import { vatOf } from '../../../shared/affa/invoices'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, CountTabs, DataTable, Drawer, KV, FilterNote, SectionTitle, Basis, useFilter, STATE_OPTIONS } from '../../../shared/affa/finance'

type Props = Partial<typeof args>

export default function F02Billing(props: Props) {
  const { state, filter } = { ...args, ...props }
  const ctx = useAffa()
  const [f, setF] = useFilter(filter, ['all', 'ready', 'flagged', 'awaiting', 'schedule'])
  const [open, setOpen] = useState<Sheet | null>(null)
  const build = (l: Sheet[]) => { const ids = buildInvoices(l); setOpen(null); ctx.toast(`${l.length} draft invoice line${l.length === 1 ? '' : 's'} on ${ids.join(', ')} · ${omr(sum(l))} ex VAT. Post them from Invoices → Draft.`) }

  const rows = useSheets(ctx.flags)
  const by = (g: string) => rows.filter(r => r.group === g)
  const ready = by('ready')
  const shown = f === 'all' ? rows : by(f)
  const sum = (l: Sheet[]) => l.reduce((a, r) => a + r.h * r.rate, 0)
  const LABEL: Record<string, string> = { ready: 'Ready to bill', flagged: 'Needs fixing', awaiting: 'Awaiting approval', schedule: 'Monthly · on schedule' }

  return (
    <FinFrame active="billing" crumb="Billing queue" state={state}
      title="Billing queue"
      sub="Approved, locked usage not yet on an invoice. Only clean sheets can be built."
      actions={<Button variant="success" icon={<FilePlus2 className="h-4 w-4" />} disabled={!ready.length} onClick={() => build(ready)}>Build invoices ({ready.length})</Button>}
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
          ? <Button variant="success" onClick={() => build([open])}>Build invoice</Button>
          : open.group === 'awaiting' ? <Button onClick={() => ctx.navigate('R01')}>Open in Rental dashboard</Button>
          : open.group === 'flagged' ? (open.sent ? <Button onClick={() => setOpen(null)}>Close</Button> : <Button onClick={() => { sheetFixStore.set(x => ({ ...x, [open.id]: { s: 'asked', note: open.flag } })); setOpen(null); ctx.toast(`${open.id} is now in Rental’s billing exceptions. It comes back here as ready once they fix it.`, 'info') }}>Send back to fix</Button>)
          : <Button onClick={() => ctx.navigate('R19')}>Open contract</Button>)}>
        {open && <>
          <KV rows={[['Work date', open.date], ['Hours', `${open.h.toFixed(1)} h`], ['Rate', `${omr(open.rate)} / h`], ['Amount (ex VAT)', open.group === 'awaiting' ? '— priced on approval' : omr(open.h * open.rate)], ['VAT', open.group === 'awaiting' ? '—' : omr(vatOf(open.h * open.rate))], ['Status', open.flag]]} />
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
