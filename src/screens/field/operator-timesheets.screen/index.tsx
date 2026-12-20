import React from 'react'
import { Clock3, FileClock, CircleCheck, Hourglass, Undo2, Smartphone } from 'lucide-react'
import { Shell } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Status, Button, Masked, StateGate } from '../../../shared/affa/ui'
import { THead } from '../../../shared/affa/lists'
import { readFieldEvents } from '../../../shared/affa/fieldBridge'
import { useStore } from '../../../shared/affa/store'
import { tsStore } from '../../../shared/affa/rentalStores'
import { DayBanner, StatTile, WeekChart, OP_WEEK } from '../../../shared/affa/fieldKit'

type Props = Partial<typeof args>

/** OP02 · Operator's own timesheets: every shift sent for approval, and what Rental decided. */
export default function OperatorTimesheets(props: Props) {
  const { state, weekHours } = { ...args, ...props }
  const sent = readFieldEvents().some(e => e.kind === 'timesheet')
  const decided = useStore(tsStore)['TS-0084']
  const phone = () => window.open('field/', '_blank')

  const rows = SHEETS.map(s => {
    const st = s.id === 'TS-0084' ? (decided === 'approved' ? 'approved' : decided === 'rejected' || decided === 'correction' ? 'sentback' : sent ? 'pending' : 'unsynced') : s.st
    return { ...s, st }
  })
  const count = (f: (st: string) => boolean) => rows.filter(r => f(r.st)).length
  const approved = count(st => st === 'approved' || st === 'locked')
  const waiting = count(st => st === 'pending')
  const back = count(st => st === 'sentback' || st === 'disputed')

  return (
    <Shell role="op" active="timesheets" context="AAFA Heavy Equipment · Sohar">
      <DayBanner
        eyebrow="Operator · Sohar"
        title="My timesheets"
        sub="Hours you sent for approval · billing values are hidden for your role"
        chips={[{ icon: <Clock3 className="h-3.5 w-3.5" />, label: `${weekHours} h this week` }]}
        actions={<Button icon={<Smartphone className="h-4 w-4" />} onClick={phone}>Submit hours on phone</Button>}
      />

      <StateGate state={state} emptyTitle="No timesheets yet" emptyText="Hours you send from the field app appear here.">
        <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatTile tone="blue" icon={<Clock3 className="h-5 w-5" />} label="Hours this week" value={`${weekHours} h`} sub="of 50 planned" />
          <StatTile tone="green" icon={<CircleCheck className="h-5 w-5" />} label="Approved" value={approved} sub="locked by Rental" />
          <StatTile tone={waiting ? 'amber' : 'primary'} icon={<Hourglass className="h-5 w-5" />} label="Waiting" value={waiting} sub="for Rental to approve" />
          <StatTile tone={back ? 'red' : 'primary'} icon={<Undo2 className="h-5 w-5" />} label="Needs a look" value={back} sub={back ? 'Disputed or sent back' : 'Nothing to fix'} />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card pad={false} className="min-w-0">
            <div className="p-5 pb-3 sm:p-6 sm:pb-3"><CardHeader title="Last 5 shifts" sub="Newest first" /></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-[14px]">
                <THead cols={['Sheet', 'Date', 'Machine', 'Hours', 'Status', 'Billed value']} />
                <tbody>
                  {rows.map(s => (
                    <tr key={s.id} className="h-12 border-b border-line last:border-b-0">
                      <td className="whitespace-nowrap px-5 font-medium">{s.id}</td>
                      <td className="px-5 text-muted">{s.date}</td>
                      <td className="px-5">{s.machine}</td>
                      <td className="tabular px-5">{s.h} h</td>
                      <td className="px-5">{s.st === 'unsynced' ? <Status s="unsynced" label="Not sent yet" /> : s.st === 'sentback' ? <Pill tone="red">Sent back · correct and resend</Pill> : s.st === 'disputed' ? <Pill tone="red">Disputed · customer 8 h</Pill> : <Status s={s.st} />}</td>
                      <td className="px-5"><Masked label="Billed value" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <aside className="space-y-6">
            <Card>
              <CardHeader title="Hours this week" sub="Sun 17 – Thu 21 Jan" />
              <p className="tabular text-[32px] font-semibold leading-9">{weekHours} h <span className="text-[14px] font-normal text-muted">of 50 planned</span></p>
              <div className="mt-5"><WeekChart days={OP_WEEK} max={12} limit={10} color="#2563EB" /></div>
              <p className="mt-3 text-[12px] text-muted">Red column: more than 10 h in a day needs your manager’s OK.</p>
            </Card>
            <Card>
              <div className="flex items-start gap-3 text-[13px]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-page text-rental"><FileClock className="h-5 w-5" /></span>
                <p className="text-muted">Send each day’s hours from the field app at the end of the shift. The Rental team approves and locks the sheet; you see the result here and in Sent on your phone.</p>
              </div>
            </Card>
          </aside>
        </div>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  weekHours: 38.5,
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error'] },
  weekHours: { control: 'number' },
}

const SHEETS = [
  { id: 'TS-0084', date: 'Wed 20 Jan', machine: 'JCB-031', h: 10, st: 'pending' },
  { id: 'TS-0080', date: 'Tue 19 Jan', machine: 'JCB-031', h: 10, st: 'disputed' },
  { id: 'TS-0076', date: 'Mon 18 Jan', machine: 'JCB-031', h: 9.5, st: 'approved' },
  { id: 'TS-0071', date: 'Sun 17 Jan', machine: 'JCB-031', h: 9, st: 'approved' },
  { id: 'TS-0066', date: 'Thu 14 Jan', machine: 'JCB-027', h: 8, st: 'locked' },
]
