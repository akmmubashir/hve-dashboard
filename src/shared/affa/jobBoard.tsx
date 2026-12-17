import React from 'react'
import { Ban, MapPin, Warehouse, UserRoundCog } from 'lucide-react'
import { Pill, Avatar } from './ui'

/** Workshop job board — the same jobs and stages W01's board shows, shared so the standalone Job Board (W03) never drifts. */
export type Job = { id: string; asset: string; name: string; who?: string; ext?: string; age: number; prio: 'P1' | 'P2' | 'P3'; site: boolean; blocker?: string; isNew?: boolean }
export type Column = { key: string; title: string; jobs: Job[] }

export function jobColumns({ qcPassed, inspected }: { qcPassed: boolean; inspected: boolean }): Column[] {
  const job93: Job = inspected
    ? { id: 'JOB-0093', asset: 'JCB-031', name: 'Hydraulic hose — inspected, P1', who: 'faisal', age: 0, prio: 'P1', site: true, isNew: true }
    : { id: 'JOB-0093', asset: 'JCB-031', name: 'Hydraulic hose — reported from mobile', age: 0, prio: 'P1', site: true, isNew: true, blocker: 'Unsafe — not inspected' }
  return [
    { key: 'insp', title: 'Inspection', jobs: [...(inspected ? [] : [job93]), { id: 'JOB-0090', asset: 'FL-008', name: 'Brake check (service due)', age: 1, prio: 'P3', site: false }] },
    { key: 'asg', title: 'Assigned', jobs: [...(inspected ? [job93] : []), { id: 'JOB-0089', asset: 'TM-003', name: 'Burner ignition fault', who: 'joseph', age: 2, prio: 'P2', site: false }] },
    { key: 'rep', title: 'In repair', jobs: [
      { id: 'JOB-0086', asset: 'CR-012', name: 'Boom slew bearing (repeat)', who: 'faisal', age: 9, prio: 'P1', site: false, blocker: 'Repeat fault ×3' },
      { id: 'JOB-0091', asset: 'RR-007', name: 'Small oil leak at site', ext: 'Al Duqm Mech. Services', age: 1, prio: 'P3', site: true },
    ] },
    { key: 'parts', title: 'Waiting parts', jobs: [
      ...(qcPassed ? [] : [{ id: 'JOB-0092', asset: 'EX-024', name: 'Hydraulic pump & seals', who: 'anil', age: 8, prio: 'P1' as const, site: true, blocker: 'PO-0217 ETA 2 days' }]),
      { id: 'JOB-0087', asset: 'EX-031', name: 'Track tensioner', who: 'joseph', age: 5, prio: 'P2', site: false, blocker: 'Supplier confirm' },
    ] },
    { key: 'qc', title: 'Quality check (operator)', jobs: [{ id: 'JOB-0084', asset: 'JCB-027', name: 'Gearbox service', who: 'faisal', age: 3, prio: 'P2', site: false, blocker: 'Waiting operator test' }] },
    { key: 'ready', title: 'Ready to release', jobs: qcPassed ? [{ id: 'JOB-0092', asset: 'EX-024', name: 'QC passed · Mohammed Al Rashdi', who: 'anil', age: 8, prio: 'P1', site: true }] : [] },
  ]
}

/** Blocked first, then priority, then oldest. */
export function sortBlockedFirst(jobs: Job[]): Job[] {
  return [...jobs].sort((a, b) => Number(!!b.blocker) - Number(!!a.blocker) || a.prio.localeCompare(b.prio) || b.age - a.age)
}

export function JobCard({ j, onOpen }: { j: Job; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className={`w-full rounded-[12px] border bg-white p-3 text-start shadow-sm transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-md ${j.blocker ? 'border-[#FECACA]' : j.isNew ? 'border-[#FED7AA] ring-2 ring-workshop/15' : 'border-line'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0"><p className="text-[14px] font-semibold">{j.asset}</p><p className="text-[11px] text-muted">{j.id}</p></div>
        <Pill tone={j.prio === 'P1' ? 'red' : j.prio === 'P2' ? 'amber' : 'grey'}>{j.prio}</Pill>
      </div>
      <p className="mt-1.5 text-[13px] leading-5">{j.name}</p>
      {j.blocker && <p className="mt-2"><Pill tone="red" icon={<Ban className="h-3 w-3" />}>{j.blocker}</Pill></p>}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {j.site ? <Pill tone="blue" icon={<MapPin className="h-3 w-3" />}>On-site</Pill> : <Pill tone="slate" icon={<Warehouse className="h-3 w-3" />}>Workshop</Pill>}
        {j.ext && <Pill tone="violet" icon={<UserRoundCog className="h-3 w-3" />}>External</Pill>}
        {j.isNew && <Pill tone="amber">New · mobile</Pill>}
      </div>
      <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5 text-[12px] text-muted">
        {j.who ? <span className="flex items-center gap-1.5"><Avatar who={j.who} size={22} />{j.who[0].toUpperCase() + j.who.slice(1)}</span> : j.ext ? <span className="truncate">{j.ext}</span> : <span>Unassigned</span>}
        <span className="tabular">{j.age === 0 ? 'Today' : `${j.age} d`}</span>
      </div>
    </button>
  )
}
