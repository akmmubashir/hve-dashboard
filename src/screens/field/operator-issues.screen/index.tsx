import React from 'react'
import { TriangleAlert, Wrench, CircleCheck, Smartphone, Siren } from 'lucide-react'
import { Shell } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Button, StateGate } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { readFieldEvents } from '../../../shared/affa/fieldBridge'
import { DayBanner, StatTile, FlowSteps } from '../../../shared/affa/fieldKit'
import { useMJobs, jobSteps, STAGE_LABEL, STAGE_TONE } from '../../../shared/affa/mechanicJob'
import { useBoard } from '../../../shared/affa/jobBoard'

type Props = Partial<typeof args>

/** OP03 · Issues the operator reported: faults raised from the field and what the Workshop did about them. */
export default function OperatorIssues(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const issueSent = ctx.flags.issueReported || readFieldEvents().some(e => e.kind === 'issue')
  const phone = () => window.open('field/', '_blank')
  const mj = useMJobs().find(x => x.id === 'JOB-0093')
  const onBoard = useBoard().all.find(x => x.id === 'JOB-0093')
  const fixed = mj?.stage === 'closed'
  const open = issueSent && !fixed ? 1 : 0
  const closed = 1 + (issueSent && fixed ? 1 : 0)

  return (
    <Shell role="op" active="issues" context="AFFA Heavy Equipment · Sohar">
      <DayBanner
        eyebrow="Operator · Sohar"
        title="Issues I reported"
        sub="Machine faults you raised from the field, and what the Workshop did"
        chips={[{ icon: <TriangleAlert className="h-3.5 w-3.5" />, label: open ? `${open} open` : 'Nothing open' }]}
        actions={<Button variant="danger" icon={<Smartphone className="h-4 w-4" />} onClick={phone}>Report issue on phone</Button>}
      />

      <StateGate state={state} emptyTitle="No issues reported" emptyText="Faults you report from the field app appear here.">
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile tone={open ? 'red' : 'primary'} icon={<Siren className="h-5 w-5" />} label="Open" value={open} sub={open ? `JOB-0093 · ${mj ? STAGE_LABEL[mj.stage] : 'with the Workshop Manager'}` : 'Nothing waiting'} />
          <StatTile tone="green" icon={<CircleCheck className="h-5 w-5" />} label="Closed" value={closed} sub="Fixed by the Workshop" />
          <StatTile tone="blue" icon={<Wrench className="h-5 w-5" />} label="All time" value={open + closed} sub="reported by you" />
        </div>

        <Card className="max-w-3xl">
          <CardHeader title="All issues" sub="Newest first" action={<Button size="sm" onClick={phone}>Report new</Button>} />
          <ul className="divide-y divide-line">
            {issueSent && (
              <li className="flex flex-wrap items-center gap-3 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-alert-tint text-alert"><TriangleAlert className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">JOB-0093 · JCB-031 hydraulic hose leak</p><p className="text-[12px] text-muted">Today · machine stopped as unsafe</p></div>
                {mj ? <Pill tone={STAGE_TONE[mj.stage]}>{STAGE_LABEL[mj.stage]}</Pill> : <Pill tone="amber">{onBoard ? 'With the Workshop Manager' : 'In inspection'}</Pill>}
                {mj && <div className="w-full ps-12"><FlowSteps steps={jobSteps(mj)} /></div>}
              </li>
            )}
            <li className="flex flex-wrap items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-page text-muted"><Wrench className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">JOB-0078 · JCB-031 seat belt latch</p><p className="text-[12px] text-muted">12 Jan · fixed on site by Joseph</p></div>
              <Pill tone="green">Closed</Pill>
            </li>
          </ul>
          {!issueSent && <p className="mt-3 border-t border-line pt-3 text-[13px] text-muted">Nothing reported today. If a machine leaks, makes a noise or feels unsafe, report it from the field app so the Workshop can send a mechanic.</p>}
        </Card>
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
