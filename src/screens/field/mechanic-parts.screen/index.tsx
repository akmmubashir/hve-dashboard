import React from 'react'
import { PART_LABEL, PART_TONE, stageOf } from '../../../shared/affa/partFlow'
import { Wrench, Smartphone, PackagePlus, Recycle, Package, Hourglass, CircleCheck, Truck } from 'lucide-react'
import { Shell } from '../../../shared/affa/Shell'
import { Card, CardHeader, Pill, Button, Masked, StateGate } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { IMG } from '../../../shared/affa/data'
import { useMJobs } from '../../../shared/affa/mechanicJob'
import { useSettings } from '../../../shared/affa/settings'
import { DayBanner, StatTile } from '../../../shared/affa/fieldKit'

type Props = Partial<typeof args>

/** MC03 · Mechanic's parts: what was asked of the store, and the old parts handed to the yard. */
export default function MechanicParts(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const { ownWorkshop } = useSettings()
  const mjobs = useMJobs()
  const live = mjobs.filter(j => !['declined', 'closed'].includes(j.stage))
  const cur = live.find(j => j.stage === 'working') ?? live[0]
  const openJob = (id = cur?.id ?? 'JOB-0092') => ctx.navigate('MC02', { focus: id })
  const phone = () => window.open('field/', '_blank')

  const allParts = mjobs.flatMap(j => j.parts.map(p => ({ ...p, job: j.id })))
  const gone = mjobs.flatMap(j => j.removed.map(r => ({ ...r, job: j.id, asset: j.asset })))
  const toRegister = live.some(j => j.id === 'JOB-0092') && !gone.some(r => r.job === 'JOB-0092')
  const n = (s: string) => allParts.filter(p => stageOf(p) === s).length

  return (
    <Shell role="mech" active="parts" context="AFFA Heavy Equipment · Sohar">
      <DayBanner
        eyebrow="Senior mechanic · Sohar"
        title="Parts requests"
        sub="What you asked the store for, and the old parts you handed in"
        chips={[{ icon: <Package className="h-3.5 w-3.5" />, label: `${allParts.length} request${allParts.length === 1 ? '' : 's'}` }]}
        actions={<><Button variant="primary" icon={<PackagePlus className="h-4 w-4" />} onClick={() => openJob()}>Request part</Button><Button icon={<Smartphone className="h-4 w-4" />} onClick={phone}>Open on phone</Button></>}
      />
      {!ownWorkshop && <p className="mb-6 rounded-[14px] bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink">Mechanic jobs are off — Policy settings → Workshop is set to <b>Outside repair only</b>.</p>}

      <StateGate state={ownWorkshop ? state : 'empty'} emptyTitle="No parts requested" emptyText="Parts you request from a job card appear here.">
        <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatTile tone="blue" icon={<Package className="h-5 w-5" />} label="With the store" value={n('toStore') + n('dispatched') + n('collected')} sub="being sent to you" />
          <StatTile tone={n('po') + n('purReq') + n('purApproved') ? 'amber' : 'primary'} icon={<Truck className="h-5 w-5" />} label="Purchase" value={n('po') + n('purReq') + n('purApproved')} sub={n('po') + n('purReq') + n('purApproved') ? 'not in stock, being bought' : 'nothing being bought'} />
          <StatTile tone="green" icon={<CircleCheck className="h-5 w-5" />} label="Received" value={n('issued')} sub="with you" />
          <StatTile tone="primary" icon={<Recycle className="h-5 w-5" />} label="Removed parts" value={gone.length + (toRegister ? 1 : 0) + 1} sub={toRegister ? '1 still to register' : 'all handed to the yard'} />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Requests" sub="All your job cards · unit cost hidden for your role" action={<Button size="sm" icon={<PackagePlus className="h-3.5 w-3.5" />} onClick={() => openJob()}>Request part</Button>} />
            {allParts.length === 0 ? <p className="text-[13px] text-muted">No parts requested.</p> : (
              <ul className="divide-y divide-line">
                {allParts.map(p => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{p.partNo} {p.part.toLowerCase()} × {p.qty}</p><p className="text-[12px] text-muted">{p.job} · {p.id} · {p.need === 'today' ? 'needed today' : 'needed in 2 days'}</p></div>
                    <span className="flex items-center gap-1.5 text-[12px] text-muted">Unit cost <Masked label="Unit cost" /></span>
                    <Pill tone={PART_TONE[stageOf(p)]}>{PART_LABEL[stageOf(p)]}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Removed parts" sub="Custody handed to the yard — scrap value hidden for your role" action={<Button size="sm" icon={<Recycle className="h-3.5 w-3.5" />} onClick={() => openJob()}>Register part</Button>} />
            <ul className="divide-y divide-line">
              {gone.map(r => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="grid h-10 w-12 place-items-center rounded-[8px] bg-page text-muted"><Recycle className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{r.part} · {r.kg} kg</p><p className="text-[12px] text-muted">{r.asset} · {r.id} · handed to Yard B Sohar</p></div>
                  <Pill tone="grey">{r.cond}</Pill>
                </li>
              ))}
              {toRegister && <li className="flex flex-wrap items-center gap-3 py-3"><img src={IMG.pump} alt="" className="h-10 w-12 rounded-[8px] object-cover" /><div className="min-w-0 flex-1"><p className="text-[14px] font-medium">Hydraulic pump (old)</p><p className="text-[12px] text-muted">EX-024 · register it before the job can close</p></div><Pill tone="amber">To register</Pill></li>}
              <li className="flex flex-wrap items-center gap-3 py-3">
                <span className="grid h-10 w-12 place-items-center rounded-[8px] bg-page text-muted"><Wrench className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">Mast chain (worn) · FL-008</p><p className="text-[12px] text-muted">JOB-0081 · SCP-00079 · 14 Jan</p></div>
                <Pill tone="grey">Scrap</Pill>
              </li>
            </ul>
          </Card>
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
