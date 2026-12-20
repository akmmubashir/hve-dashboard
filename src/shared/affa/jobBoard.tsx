import React from 'react'
import { Ban, MapPin, Warehouse, UserRoundCog } from 'lucide-react'
import { Pill, Avatar } from './ui'
import { PEOPLE } from './data'
import { createStore, useStore, nextNo } from './store'
import { useMJobs, mjobStore, signWaiting, type MJob } from './mechanicJob'
import { vehicleStore } from './registry'
import { peopleStore } from './people'
import { settingsStore } from './settings'
import { logAct } from './activity'

/** Every open job card, in one saved list. The dashboard (W01), the job board (W03), the mechanic's screens and the field app all read it. */
export type Job = { id: string; asset: string; name: string; who?: string; ext?: string; age: number; prio: 'P1' | 'P2' | 'P3'; site: boolean; blocker?: string; isNew?: boolean; auto?: boolean }
export type ColKey = 'insp' | 'asg' | 'chk' | 'move' | 'rep' | 'parts' | 'qc' | 'ready'
export type BoardJob = Job & { col: ColKey; note?: string; from?: string; /** Given to a mechanic by the system; the Workshop Manager has not confirmed yet. */ auto?: boolean }
export type Column = { key: ColKey; title: string; jobs: BoardJob[] }
export const COLS: [ColKey, string][] = [['insp', 'Reported · to assign'], ['asg', 'Assigned'], ['chk', 'Inspection'], ['move', 'Transport to workshop'], ['rep', 'In repair'], ['parts', 'Waiting parts'], ['qc', 'Testing · operator + WM'], ['ready', 'Approved · release']]

const SEED: BoardJob[] = [
  { id: 'JOB-0093', asset: 'JCB-031', name: 'Hydraulic hose, reported from mobile', age: 0, prio: 'P1', site: true, isNew: true, blocker: 'Unsafe — not inspected', col: 'insp', from: 'Sunil Thomas', note: 'Hose burst near the boom. Marked unsafe, 2 photos.' },
  { id: 'JOB-0090', asset: 'FL-008', name: 'Brake check (service due)', age: 1, prio: 'P3', site: false, col: 'insp', from: 'Service plan' },
  { id: 'JOB-0089', asset: 'TM-003', name: 'Burner ignition fault', who: 'joseph', age: 2, prio: 'P2', site: false, col: 'asg', from: 'Call from site' },
  { id: 'JOB-0086', asset: 'CR-012', name: 'Boom slew bearing (repeat)', who: 'faisal', age: 9, prio: 'P1', site: false, blocker: 'Repeat fault ×3', col: 'rep', from: 'Workshop check' },
  { id: 'JOB-0091', asset: 'RR-007', name: 'Small oil leak at site', ext: 'Al Duqm Mech. Services', age: 1, prio: 'P3', site: true, col: 'rep', from: 'Call from site' },
  { id: 'JOB-0087', asset: 'EX-031', name: 'Track tensioner', who: 'joseph', age: 5, prio: 'P2', site: false, blocker: 'Supplier confirm', col: 'parts', from: 'Return inspection' },
  { id: 'JOB-0084', asset: 'JCB-027', name: 'Gearbox service', who: 'faisal', age: 3, prio: 'P2', site: false, blocker: 'Waiting operator test', col: 'qc', from: 'Service plan' },
]
export const boardStore = createStore<BoardJob[]>(SEED, 'board')
/** Jobs the system gave to a mechanic, waiting for the Workshop Manager to confirm. */
export const autoStore = createStore<string[]>([], 'autoAssigned')
/** Job cards that finished and left the board. */
export const releasedStore = createStore<string[]>([], 'released')

const AGE: Record<string, number> = { 'JOB-0092': 8, 'JOB-0088': 1 }
/** A job in the mechanic's hands shows where the mechanic's own screens say it is. */
function fromMechanic(j: MJob): BoardJob {
  const waitingPart = j.parts.some(p => p.status !== 'issued')
  const col: ColKey = j.stage === 'declined' ? 'insp' : j.stage === 'assigned' || j.stage === 'accepted' ? 'asg' : j.stage === 'inspecting' || j.stage === 'qcFailed' ? 'chk' : j.stage === 'transport' ? 'move'
    : j.stage === 'complete' ? 'qc' : j.stage === 'closed' ? 'ready' : waitingPart ? 'parts' : 'rep'
  const waiting = signWaiting(j)
  const blocker = j.stage === 'declined' ? 'Returned by mechanic'
    : j.stage === 'inspecting' && j.qcNote ? 'Test rejected · inspect again'
    : j.stage === 'transport' ? (j.transport === 'requested' ? 'Needs transport' : 'On the truck')
    : col === 'parts' ? (j.id === 'JOB-0092' ? 'PO-0217 ETA 2 days' : 'Waiting for parts')
    : col === 'qc' ? `Waiting for ${waiting.join(' and ')}`
    : j.stage === 'paused' ? j.pauseReason : undefined
  return { id: j.id, asset: j.asset, name: j.stage === 'closed' ? `Approved · ${j.operator} and Workshop Manager signed` : j.work, who: j.stage === 'declined' ? undefined : 'anil', age: AGE[j.id] ?? 0, prio: j.p, site: j.result ? j.result.where === 'onsite' : j.site.startsWith('On-site'), blocker, col, note: j.inspection, from: j.reportedBy.split(' · ')[0] }
}
export function useBoard(): { cols: Column[]; all: BoardJob[]; blocked: number } {
  const board = useStore(boardStore), mj = useMJobs(), released = useStore(releasedStore), auto = useStore(autoStore)
  const all = [...board, ...mj.map(fromMechanic)].filter(j => !released.includes(j.id)).map(j => (auto.includes(j.id) ? { ...j, auto: true } : j))
  return { all, blocked: all.filter(j => j.blocker).length, cols: COLS.map(([key, title]) => ({ key, title, jobs: all.filter(j => j.col === key) })) }
}

export const nameOf = (who?: string) => (who ? PEOPLE[who]?.name ?? who : undefined)
export const patchJob = (id: string, p: Partial<BoardJob>) => boardStore.set(x => x.map(j => (j.id === id ? { ...j, ...p } : j)))

/** Hand a job to a mechanic. Anil works from the mechanic screens, so his jobs move there. */
export function assignJob(j: BoardJob, who: string) {
  if (who !== 'anil') {
    mjobStore.set(x => x.filter(m => m.id !== j.id))
    const rec: BoardJob = { ...j, who, ext: undefined, col: 'asg', blocker: undefined }
    boardStore.set(x => (x.some(y => y.id === j.id) ? x.map(y => (y.id === j.id ? rec : y)) : [rec, ...x]))
    return
  }
  const v = vehicleStore.get().find(x => x.id === j.asset)
  boardStore.set(x => x.filter(y => y.id !== j.id))
  const old = mjobStore.get().find(m => m.id === j.id)
  const rec: MJob = old ? { ...old, stage: 'assigned' } : {
    operator: j.from && ['Sunil Thomas', 'Mohammed Al Rashdi'].includes(j.from) ? j.from : 'Mohammed Al Rashdi', id: j.id, asset: j.asset, model: v ? `${v.name} · SN ${v.serial}` : j.asset, work: j.name, site: j.site ? 'On-site' : 'Sohar workshop', p: j.prio,
    source: j.from === 'Service plan' ? 'preventive' : 'breakdown', reportedBy: `${j.from ?? 'Rajesh Kumar'} · “${j.note || j.name}”`, inspection: `Reported: ${(j.note || j.name).replace(/\.$/, '')}. Not inspected yet.`, stage: 'assigned', minutes: 0, tasks: [{ name: 'Find the cause', done: false }, { name: j.name, done: false }, { name: 'Test before handover', done: false }], parts: [], removed: [], afterPhotos: false, note: '',
  }
  mjobStore.set(x => [...x.filter(m => m.id !== j.id), rec])
}
/** The active mechanic with the least open work. Ties go to the one who has been waiting longest for a job. */
export function pickMechanic(skip?: string): string | undefined {
  const mechs = peopleStore.get().filter(p => p.role === 'mech' && p.status === 'active' && (p.key || p.name) !== skip)
  const open = (k: string) => boardStore.get().filter(b => b.who === k && b.col !== 'ready').length + (k === 'anil' ? mjobStore.get().filter(m => m.stage !== 'closed').length : 0)
  return mechs.map(p => p.key || p.name).sort((a, b) => open(a) - open(b))[0]
}
export const confirmAuto = (id: string) => autoStore.set(x => x.filter(y => y !== id))

/** Open a job card. A machine standing in the yard moves to the workshop; a rented one stays on its contract. */
export function addJob(j: Omit<BoardJob, 'id' | 'age' | 'col'>, opts: { unsafe?: boolean } = {}): BoardJob {
  const rec: BoardJob = { ...j, id: nextNo('JOB', 102), age: 0, col: j.ext ? 'rep' : 'insp' }
  boardStore.set(x => [rec, ...x])
  vehicleStore.set(x => x.map(v => (v.id === j.asset && (v.status === 'available' || opts.unsafe) ? { ...v, status: opts.unsafe ? 'breakdown' : 'workshop', where: `${v.where.split(' · ')[0]} · ${rec.id}` } : v)))
  const auto = !j.who && !j.ext && settingsStore.get().ownWorkshop && settingsStore.get().jobAssign === 'auto' ? pickMechanic() : undefined
  if (auto) { assignJob(rec, auto); autoStore.set(x => [...x, rec.id]) }
  else if (j.who) assignJob(rec, j.who)
  return rec
}
export function releaseJob(j: BoardJob) {
  releasedStore.set(x => [...x, j.id])
  const m = mjobStore.get().find(x => x.id === j.id)
  const people = [...(m ? [m.operator] : []), 'Salim Al Harthy', 'Ahmed Al Balushi']
  // Closing and releasing each tell the operator, the Rental Manager and the Rental Executive. A job a mechanic finished on the phone already announced its closing.
  if (!(m && m.stage === 'closed')) logAct({ kind: 'job', tone: 'green', text: `Job closed: ${j.id} · ${j.asset} · ${j.name}.`, asset: j.asset, ref: j.id, people, actor: 'Rajesh Kumar' })
  logAct({ kind: 'job', tone: 'green', text: `${j.asset} is released and ready for rental. ${j.id} is closed.`, asset: j.asset, ref: j.id, people, actor: 'Rajesh Kumar' })
  vehicleStore.set(x => x.map(v => (v.id === j.asset && ['workshop', 'breakdown'].includes(v.status) ? { ...v, status: 'available', where: `Yard ${v.branch}` } : v)))
}

/** Blocked first, then priority, then oldest. */
export function sortBlockedFirst<T extends Job>(jobs: T[]): T[] {
  return [...jobs].sort((a, b) => Number(!!b.blocker) - Number(!!a.blocker) || a.prio.localeCompare(b.prio) || b.age - a.age)
}

export function JobCard({ j, onOpen }: { j: Job; onOpen: () => void }) {
  const who = nameOf(j.who)
  return (
    <button onClick={onOpen} className={`w-full rounded-[12px] border bg-card p-3 text-start shadow-sm transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-md ${j.blocker ? 'border-alert-line' : j.isNew ? 'border-workshop-line' : 'border-line'}`}>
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
        {j.auto && <Pill tone="green">Auto-assigned · confirm</Pill>}
      </div>
      <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5 text-[12px] text-muted">
        {who ? <span className="flex items-center gap-1.5"><Avatar who={j.who && PEOPLE[j.who] ? j.who : undefined} name={who} size={22} />{who}</span> : j.ext ? <span className="truncate">{j.ext}</span> : <span>Unassigned</span>}
        <span className="tabular">{j.age === 0 ? 'Today' : `${j.age} d`}</span>
      </div>
    </button>
  )
}
