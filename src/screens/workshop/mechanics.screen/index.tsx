import React, { useState } from 'react'
import { Plus, Users, UserCheck, Gauge, Plane, UserRoundCog } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, KpiCard, Pill, StateGate, Button, Segmented, Avatar, Bar, Breadcrumbs } from '../../../shared/affa/ui'
import { FilterNote, THead } from '../../../shared/affa/lists'
import { usePeople, peopleStore, canManage, UserFormModal } from '../../../shared/affa/people'
import { useSettings } from '../../../shared/affa/settings'
import { useBoard } from '../../../shared/affa/jobBoard'
import { useAffa } from '../../../shared/affa/context'

type Props = Partial<typeof args>
type F = 'all' | 'available' | 'over' | 'leave' | 'external'

export default function W05Mechanics(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<F>((ctx.tab as F) || (filterArg as F))
  const [sel, setSel] = useState('anil')
  const people = usePeople()
  const st = useSettings()
  const [adding, setAdding] = useState(false)
  const mayAdd = canManage(ctx.role, 'mech', st.userCreators)
  // Mechanics added in Users & roles (or here) join the board with no jobs yet.
  const ALL: Mech[] = [...MECHS, ...people.filter(p => p.role === 'mech' && p.status !== 'disabled' && !MECHS.some(m => m.who === p.key && p.key)).filter(p => !['anil', 'faisal', 'joseph'].includes(p.key)).map(p => ({ key: p.id, name: p.name, color: '#B45309', grade: p.title, skills: (p.trades ?? []).join(' · '), h: 0, jobs: [] as [string, string, string][], loc: `${p.branch} workshop`, st: 'on' as const, week: 0, ftf: '—', rep: 0 }))]
  const m = (x: Mech, f: F) => f === 'all' || (f === 'available' && x.st === 'on' && x.h < 8) || (f === 'over' && x.h > 8) || (f === 'leave' && x.st === 'leave') || (f === 'external' && x.ext)
  const shown = ALL.filter(x => m(x, filter))
  const n = (f: F) => ALL.filter(x => m(x, f)).length
  const d = ALL.find(x => x.key === sel) ?? MECHS[0]
  const { all: board } = useBoard()
  const jobsOf = (x: Mech) => board.filter(j => (!!x.who && j.who === x.who) || j.who === x.name || j.ext === x.name)

  return (
    <Shell role="wm" active="mechanics" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader crumbs={<Breadcrumbs items={[{ label: 'Workshop', onClick: () => ctx.navigate('W01') }, { label: 'Mechanics' }]} />} title="Mechanics" sub="Who is free, who is overloaded, and what each person is working on — today, 20 Jan 2027" actions={st.ownWorkshop && <Button variant="primary" icon={<Plus className="h-4 w-4" />} disabled={!mayAdd} onClick={() => setAdding(true)}>{mayAdd ? 'Add mechanic' : 'Add mechanic (Admin only)'}</Button>} />
      {!st.ownWorkshop && <p className="mb-6 rounded-[14px] bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink">Policy settings → Workshop is <b>Outside repair only</b>: this company has no mechanics. Outside workshops are recorded on each job card.</p>}
      <StateGate state={st.ownWorkshop ? state : 'empty'} emptyTitle="No mechanics in this branch" emptyText="Add mechanics in Users & roles to assign job cards.">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard tint="finance" icon={<UserCheck className="h-5 w-5" />} label="Available" value={`${n('available')} / ${ALL.length}`} basis="Capacity left today" onClick={() => setFilter('available')} />
          <KpiCard tint="alert" icon={<Gauge className="h-5 w-5" />} label="Over 8 h planned" value={n('over')} basis="Of 9 h shift" onClick={() => setFilter('over')} />
          <KpiCard tint="neutral" icon={<Plane className="h-5 w-5" />} label="On leave" value={n('leave')} basis="Back by 27 Jan" onClick={() => setFilter('leave')} />
          <KpiCard tint="fleet" icon={<UserRoundCog className="h-5 w-5" />} label="External today" value={n('external')} basis="Billed per hour" onClick={() => setFilter('external')} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card pad={false} className="min-w-0">
            <div className="p-5"><Segmented size="sm" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'available', label: 'Available' }, { value: 'over', label: 'Overloaded' }, { value: 'leave', label: 'On leave' }, { value: 'external', label: 'External' }]} /></div>
            {filter !== 'all' && <div className="px-5"><FilterNote label={{ available: 'Available', over: 'Over 8 h planned', leave: 'On leave', external: 'External' }[filter]} count={shown.length} onClear={() => setFilter('all')} /></div>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-[14px]">
                <THead cols={['Mechanic', 'Skills', 'Planned today', 'Jobs', 'Location', 'Status']} />
                <tbody>
                  {shown.map(x => (
                    <tr key={x.key} onClick={() => setSel(x.key)} className={`h-14 cursor-pointer border-b border-line last:border-b-0 ${sel === x.key ? 'bg-workshop-tint/60' : 'hover:bg-page'}`}>
                      <td className="px-5"><span className="flex items-center gap-2.5"><Avatar who={x.who} name={x.name} color={x.color} size={30} /><span>{x.name}<span className="block text-[12px] text-muted">{x.ext ? 'External contractor' : x.grade}</span></span></span></td>
                      <td className="px-5 text-[13px] text-muted">{x.skills}</td>
                      <td className="px-5"><span className="flex items-center gap-2"><span className="w-20"><Bar value={x.h} max={9} color={x.h > 8 ? '#DC2626' : '#D97706'} /></span><span className="tabular text-[12px]">{x.h} h</span></span></td>
                      <td className="tabular px-5">{jobsOf(x).length}</td>
                      <td className="px-5 text-[13px] text-muted">{x.loc}</td>
                      <td className="px-5">{x.st === 'leave' ? <Pill tone="grey">On leave</Pill> : x.h > 8 ? <Pill tone="red">Overloaded</Pill> : x.h >= 7 ? <Pill tone="amber">Busy</Pill> : <Pill tone="green">Available</Pill>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="h-fit">
            <div className="flex items-center gap-3"><Avatar who={d.who} name={d.name} color={d.color} size={44} /><div><h3 className="text-[16px] font-semibold">{d.name}</h3><p className="text-[12px] text-muted">{d.ext ? 'External contractor' : d.grade} · {d.loc}</p></div></div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[['This week', `${d.week} h`], ['First-time fix', d.ftf], ['Repeat faults', d.rep]].map(([k, v]) => <div key={k} className="rounded-[12px] bg-page p-2.5"><p className="text-[11px] text-muted">{k}</p><p className="tabular text-[16px] font-semibold">{v}</p></div>)}
            </div>
            <p className="mt-4 text-[12px] font-medium text-muted">Job cards</p>
            {jobsOf(d).length === 0 && <p className="mt-1 text-[13px] text-muted">No jobs assigned.</p>}
            {jobsOf(d).map(j => (
              <button key={j.id} onClick={() => ctx.navigate('W14', { focus: j.id })} className="mt-2 flex w-full items-center justify-between gap-2 rounded-[12px] border border-line px-3 py-2 text-start hover:bg-page">
                <span className="text-[13px]"><b>{j.id}</b> · {j.asset} {j.name}</span><Pill tone={j.prio === 'P1' ? 'red' : j.prio === 'P2' ? 'amber' : 'grey'}>{j.prio}</Pill>
              </button>
            ))}
            {d.cert && <p className="mt-4 rounded-[10px] bg-workshop-tint px-3 py-2 text-[12px] text-workshop-ink">{d.cert}</p>}
            <Button variant="primary" className="mt-4 w-full" disabled={d.st === 'leave' || d.h > 8} onClick={() => ctx.navigate('W01', { tab: 'blocked' })}>Assign from job board</Button>
          </Card>
        </div>
      </StateGate>
      {adding && <UserFormModal fixedRole="mech" onClose={() => setAdding(false)} onSaved={(p, m) => { peopleStore.set(ps => [p, ...ps]); setAdding(false); setSel(p.id); ctx.toast(m) }} />}
    </Shell>
  )
}

export const args = {
  state: 'ready',
  filter: 'all',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'available', 'over', 'leave', 'external'] },
}

type Mech = { key: string; who?: string; name: string; color?: string; grade: string; skills: string; h: number; jobs: [string, string, string][]; loc: string; st: 'on' | 'leave'; ext?: boolean; week: number; ftf: string; rep: number; cert?: string }

const MECHS: Mech[] = [
  { key: 'anil', who: 'anil', name: 'Anil', grade: 'Senior mechanic', skills: 'Hydraulics · CAT', h: 8.5, jobs: [['JOB-0092', 'EX-024 pump & seals', 'P1'], ['JOB-0088', 'FL-008 mast chain', 'P3']], loc: 'Duqm on-site', st: 'on', week: 41, ftf: '91%', rep: 0 },
  { key: 'faisal', who: 'faisal', name: 'Faisal', grade: 'Senior mechanic', skills: 'Cranes · Electrical', h: 7, jobs: [['JOB-0086', 'CR-012 slew bearing', 'P1'], ['JOB-0093', 'JCB-031 hose', 'P1']], loc: 'Sohar workshop', st: 'on', week: 38, ftf: '84%', rep: 1, cert: 'Crane inspection licence expires 14 Feb 2027' },
  { key: 'joseph', who: 'joseph', name: 'Joseph', grade: 'Mechanic', skills: 'Undercarriage · Engines', h: 9.5, jobs: [['JOB-0087', 'EX-031 track tensioner', 'P2'], ['JOB-0089', 'TM-003 burner', 'P2']], loc: 'Sohar workshop', st: 'on', week: 46, ftf: '88%', rep: 0 },
  { key: 'ramesh', name: 'Ramesh Pillai', color: '#C2410C', grade: 'Mechanic', skills: 'Engines · PM', h: 5, jobs: [['JOB-0090', 'FL-008 brake check', 'P3']], loc: 'Sohar workshop', st: 'on', week: 30, ftf: '90%', rep: 0 },
  { key: 'imran', name: 'Imran Khan', color: '#A16207', grade: 'Mechanic', skills: 'Hydraulics', h: 4, jobs: [], loc: 'Sohar workshop', st: 'on', week: 26, ftf: '86%', rep: 0 },
  { key: 'saif', name: 'Saif Al Maawali', color: '#9A3412', grade: 'Auto electrician', skills: 'Electrical · Diagnostics', h: 6, jobs: [['JOB-0085', 'RR-007 alternator', 'P3']], loc: 'Sohar workshop', st: 'on', week: 33, ftf: '93%', rep: 0 },
  { key: 'hamood', name: 'Hamood Al Rawahi', color: '#B45309', grade: 'Mechanic', skills: 'Tyres · Welding', h: 3, jobs: [], loc: 'Yard B', st: 'on', week: 22, ftf: '89%', rep: 0 },
  { key: 'deepak', name: 'Deepak Nair', color: '#92400E', grade: 'Apprentice', skills: 'PM · Lubrication', h: 6.5, jobs: [['JOB-0084', 'JCB-027 gearbox (assist)', 'P2']], loc: 'Sohar workshop', st: 'on', week: 35, ftf: '—', rep: 0 },
  { key: 'tariq', name: 'Tariq Al Busaidi', color: '#78350F', grade: 'Mechanic', skills: 'Cranes', h: 0, jobs: [], loc: '—', st: 'leave', week: 0, ftf: '87%', rep: 0 },
  { key: 'vinod', name: 'Vinod Menon', color: '#854D0E', grade: 'Mechanic', skills: 'Engines', h: 0, jobs: [], loc: '—', st: 'leave', week: 0, ftf: '85%', rep: 0 },
  { key: 'duqm', name: 'Al Duqm Mech. Services', color: '#7C3AED', grade: 'External', skills: 'On-site repairs', h: 3, jobs: [['JOB-0091', 'RR-007 oil leak', 'P3']], loc: 'Duqm on-site', st: 'on', ext: true, week: 12, ftf: '80%', rep: 1 },
  { key: 'gulfhyd', name: 'Gulf Hydraulics field team', color: '#6D28D9', grade: 'External', skills: 'Pump overhaul', h: 2, jobs: [], loc: 'Sohar workshop', st: 'on', ext: true, week: 4, ftf: '—', rep: 0 },
]
