import React, { useState } from 'react'
import { Plus, TriangleAlert, X } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Segmented, StateGate } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { jobColumns, sortBlockedFirst, JobCard, type Job } from '../../../shared/affa/jobBoard'
import { NewJobCardModal, ExternalRepairModal, VENDORS } from '../../../shared/affa/workshopFlows'
import { useSettings } from '../../../shared/affa/settings'

type Props = Partial<typeof args>

export default function W03JobBoard(props: Props) {
  const { state, blockedOnly, mechanic: mechArg, priority: prioArg } = { ...args, ...props }
  const ctx = useAffa()
  const [show, setShow] = useState<'all' | 'blocked'>(blockedOnly ? 'blocked' : 'all')
  const [mech, setMech] = useState<string>(mechArg)
  const [prio, setPrio] = useState<string>(prioArg)
  const [where, setWhere] = useState<'any' | 'site' | 'shop'>('any')
  const [inspected, setInspected] = useState(false)
  const [newJob, setNewJob] = useState(false)
  const [extJob, setExtJob] = useState<Job | null>(null)

  const { ownWorkshop } = useSettings()
  // Outside repair only: every job sits with an outside workshop; there are no mechanics to assign.
  const cols = jobColumns({ qcPassed: ctx.flags.qcPassed, inspected }).map(c => ownWorkshop ? c : { ...c, jobs: c.jobs.map((j, i) => ({ ...j, who: undefined, ext: j.ext ?? VENDORS[i % VENDORS.length] })) })
  const match = (j: Job) =>
    (show === 'all' || !!j.blocker) &&
    (mech === 'all' || (mech === 'external' ? !!j.ext : mech === 'unassigned' ? !j.who && !j.ext : j.who === mech)) &&
    (prio === 'all' || j.prio === prio) &&
    (where === 'any' || (where === 'site' ? j.site : !j.site))
  const shown = cols.map(c => ({ ...c, jobs: sortBlockedFirst(c.jobs.filter(match)) }))
  const all = cols.flatMap(c => c.jobs)
  const blocked = all.filter(j => j.blocker).length
  const visible = shown.reduce((n, c) => n + c.jobs.length, 0)
  const filtered = show !== 'all' || mech !== 'all' || prio !== 'all' || where !== 'any'
  const clear = () => { setShow('all'); setMech('all'); setPrio('all'); setWhere('any') }

  const open = (j: Job) =>
    j.ext || !ownWorkshop ? setExtJob(j) : j.id === 'JOB-0093' && !inspected
      ? ctx.toast('JOB-0093 from Sunil Thomas (M04): hose burst, marked Unsafe, 2 photos. Inspect before assigning.', 'warn')
      : ctx.navigate('W14', { focus: j.id })

  return (
    <Shell role="wm" active="board" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title="Job board"
        sub={<span className="inline-flex flex-wrap items-center gap-1.5"><TriangleAlert className="h-4 w-4 text-alert" /><b className="text-ink">{blocked} of {all.length} jobs blocked</b> — blocked cards sit at the top of each stage</span>}
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setNewJob(true)}>New job card</Button>}
      />

      {!ownWorkshop && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[14px] border border-[#DDD6FE] bg-[#F5F3FF] px-4 py-3 text-[13px] text-[#5B21B6]">
          <b>Outside repair only</b><span>— set in Policy settings. Each job sits with an outside workshop; open a card to record its status, quote and invoice.</span>
          <button onClick={() => ctx.navigate('AD05', { tab: 'workshop' })} className="ms-auto font-medium underline">Change in settings</button>
        </div>
      )}
      <StateGate state={state} emptyTitle="No open job cards" emptyText="Every machine is out of the workshop. New breakdowns from the field land in Inspection.">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Segmented size="sm" value={show} onChange={setShow} options={[{ value: 'all', label: 'All jobs' }, { value: 'blocked', label: `Blocked · ${blocked}` }]} />
{ownWorkshop && (
          <select value={mech} onChange={e => setMech(e.target.value)} aria-label="Mechanic" className="h-8 rounded-[10px] border border-border bg-white px-2.5 text-[12px] font-medium outline-none focus:border-workshop">
            <option value="all">All mechanics</option>
            <option value="anil">Anil</option>
            <option value="faisal">Faisal</option>
            <option value="joseph">Joseph</option>
            <option value="external">External</option>
            <option value="unassigned">Unassigned</option>
          </select>
          )}
          <select value={prio} onChange={e => setPrio(e.target.value)} aria-label="Priority" className="h-8 rounded-[10px] border border-border bg-white px-2.5 text-[12px] font-medium outline-none focus:border-workshop">
            <option value="all">Any priority</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
          </select>
          <Segmented size="sm" value={where} onChange={setWhere} options={[{ value: 'any', label: 'Anywhere' }, { value: 'site', label: 'On-site' }, { value: 'shop', label: 'Workshop' }]} />
          {filtered && (
            <button onClick={clear} className="inline-flex h-8 items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-medium text-workshop-ink hover:bg-workshop-tint">
              <X className="h-3.5 w-3.5" />Clear · {visible} shown
            </button>
          )}
        </div>

        <Card pad={false}>
          <div className="no-scrollbar flex gap-4 overflow-x-auto p-4 sm:p-6">
            {shown.map(c => {
              const blockedHere = c.jobs.filter(j => j.blocker).length
              return (
                <div key={c.key} className="flex w-[264px] shrink-0 flex-col rounded-[14px] bg-page p-3">
                  <div className="mb-3 flex items-center gap-2 px-1">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-workshop" />
                    <p className="min-w-0 flex-1 truncate text-[13px] font-semibold">{c.title}</p>
                    {blockedHere > 0 && <span className="text-[11px] font-semibold text-alert">{blockedHere} blocked</span>}
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold">{c.jobs.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {c.jobs.length === 0 && <p className="rounded-[12px] border border-dashed border-border p-4 text-center text-[12px] text-muted">{filtered ? 'No matching jobs' : 'No jobs here'}</p>}
                    {c.jobs.map(j => (
                      <div key={j.id}>
                        <JobCard j={j} onOpen={() => open(j)} />
                        {j.id === 'JOB-0093' && !inspected && (
                          <Button size="sm" className="mt-1.5 w-full border-workshop bg-workshop text-white hover:bg-workshop-ink" onClick={() => { setInspected(true); ctx.toast('JOB-0093 inspected: P1, on-site, assigned Faisal. JCB-031 stays Unsafe until operator QC.') }}>Inspect & assign Faisal</Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      </StateGate>
      {newJob && <NewJobCardModal onClose={() => setNewJob(false)} onDone={m => { setNewJob(false); ctx.toast(m) }} />}
      {extJob && <ExternalRepairModal job={extJob.id} asset={extJob.asset} vendor={extJob.ext!} onClose={() => setExtJob(null)} onDone={m => { setExtJob(null); ctx.toast(m) }} />}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  blockedOnly: false,
  mechanic: 'all',
  priority: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  blockedOnly: { control: 'boolean' },
  mechanic: { control: 'select', options: ['all', 'anil', 'faisal', 'joseph', 'external', 'unassigned'] },
  priority: { control: 'radio', options: ['all', 'P1', 'P2', 'P3'] },
}
