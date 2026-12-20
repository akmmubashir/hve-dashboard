import React from 'react'
import { Clock3, Timer, Smartphone, Hourglass, CalendarCheck, ListChecks } from 'lucide-react'
import { Shell } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Button, StateGate } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { useMJobs, STAGE_LABEL, STAGE_TONE, fmtH } from '../../../shared/affa/mechanicJob'
import { useSettings } from '../../../shared/affa/settings'
import { DayBanner, StatTile, WeekChart, MECH_WEEK } from '../../../shared/affa/fieldKit'

type Props = Partial<typeof args>

/** MC04 · Mechanic's hours: labour is timed on the job card, so this page only shows what the timers logged. */
export default function MechanicHours(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const { ownWorkshop } = useSettings()
  const jobs = useMJobs().filter(j => j.stage !== 'declined')
  const phone = () => window.open('field/', '_blank')

  return (
    <Shell role="mech" active="hours" context="AAFA Heavy Equipment · Sohar">
      <DayBanner
        eyebrow="Senior mechanic · Sohar"
        title="My hours"
        sub="Labour logged from your job timers · Wed 20 Jan 2027"
        chips={[{ icon: <Clock3 className="h-3.5 w-3.5" />, label: '41 h this week' }]}
        actions={<Button icon={<Smartphone className="h-4 w-4" />} onClick={phone}>Open on phone</Button>}
      />
      {!ownWorkshop && <p className="mb-6 rounded-[14px] bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink">Mechanic jobs are off — Policy settings → Workshop is set to <b>Outside repair only</b>.</p>}

      <StateGate state={ownWorkshop ? state : 'empty'} emptyTitle="No hours logged" emptyText="Hours appear when you run a job timer.">
        <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatTile tone="blue" icon={<Hourglass className="h-5 w-5" />} label="This week" value="41 h" sub="from job timers" />
          <StatTile tone="green" icon={<Clock3 className="h-5 w-5" />} label="Today" value="8.5 h" sub="planned of a 9 h shift" />
          <StatTile tone="amber" icon={<Timer className="h-5 w-5" />} label="Jobs timed" value={jobs.length} sub="on your job cards" />
          <StatTile tone="primary" icon={<CalendarCheck className="h-5 w-5" />} label="Hours sign-off" value="Tue 26 Jan" sub="in your Calendar" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="min-w-0">
            <CardHeader title="Time on jobs" sub="Open a job to see its timer and tasks" />
            {jobs.length === 0 ? <p className="text-[13px] text-muted">No jobs yet.</p> : (
              <ul className="divide-y divide-line">
                {jobs.map(j => (
                  <li key={j.id}>
                    <button onClick={() => ctx.navigate('MC02', { focus: j.id })} className="flex w-full flex-wrap items-center gap-3 py-3 text-start hover:bg-page">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-workshop-tint text-workshop"><Timer className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{j.id} · {j.asset}</span><span className="block truncate text-[12px] text-muted">{j.work}</span></span>
                      <Pill tone={STAGE_TONE[j.stage]}>{STAGE_LABEL[j.stage]}</Pill>
                      <span className="tabular w-24 shrink-0 whitespace-nowrap text-end text-[15px] font-semibold">{fmtH(j.minutes)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <aside className="space-y-6">
            <Card>
              <CardHeader title="Hours this week" sub="Sun 17 – Thu 21 Jan" />
              <p className="tabular text-[32px] font-semibold leading-9">41 h <span className="text-[14px] font-normal text-muted">this week</span></p>
              <p className="mt-1 text-[13px] text-muted">Today 8.5 h planned of a 9 h shift</p>
              <div className="mt-5"><WeekChart days={MECH_WEEK} max={10} limit={9} color="#D97706" /></div>
              <p className="mt-3 text-[12px] text-muted">Thursday is planned, not logged yet.</p>
            </Card>
            <Card>
              <div className="flex items-start gap-3 text-[13px]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-page text-workshop"><ListChecks className="h-5 w-5" /></span>
                <p className="text-muted">Start the timer when you start a job and pause it for breaks or waiting on parts. Hours add up here automatically; there is no separate timesheet.</p>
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
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error'] },
}
