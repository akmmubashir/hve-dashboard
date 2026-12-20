import React from 'react'
import { Modal, Button, Pill, Status } from '../../../shared/affa/ui'
import { useMJobs, STAGE_LABEL, type MJob } from '../../../shared/affa/mechanicJob'
import { PART_LABEL, stageOf } from '../../../shared/affa/partFlow'
import { jobLines } from './AssetFinance'
import { registerJobs, type RegisterJob } from '../../../shared/affa/closedJob'
import { omr } from '../../../shared/affa/data'

/** A read-only job card for a job that is no longer on the board. Opens by job number from anywhere. */
export function ClosedJobCard({ id, asset, onClose, onVehicle }: { id: string; asset?: string; onClose: () => void; onVehicle?: (asset: string) => void }) {
  const live = useMJobs().find(j => j.id === id)
  const reg: RegisterJob | undefined = registerJobs.find(r => r.id === id)
  const a = live?.asset ?? asset ?? reg?.asset ?? ''
  const line = jobLines(a, reg ? [[reg.id, reg.work, reg.when, reg.closed ? 'approved' : 'workshop']] : [], live ? [live] : []).find(l => l.id === id)
  const j: MJob | undefined = live
  return (
    <Modal open onClose={onClose} title={`${id} · ${j?.work ?? reg?.work ?? 'Job card'}`} sub={`${a}${j ? ` · ${j.model.split(' · ')[0]}` : ''} · read only`} width={640}
      footer={<>{a && onVehicle && <Button onClick={() => onVehicle(a)}>Open {a}</Button>}<Button variant="primary" onClick={onClose}>Close</Button></>}>
      {!j && !reg ? <p className="text-[14px] text-muted">{id} is not on the board and has no saved record.</p> : (
        <div className="space-y-4 text-[14px]">
          <div className="flex flex-wrap items-center gap-2"><Status s={line?.closed === false ? 'workshop' : 'approved'} label={j ? STAGE_LABEL[j.stage] : line?.label ?? 'Closed'} />{j?.source && <Pill tone="grey">{j.source === 'breakdown' ? 'Breakdown' : 'Preventive service'}</Pill>}{j?.p && <Pill tone="amber">{j.p}</Pill>}</div>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 [&_dt]:text-[12px] [&_dt]:text-muted">
            <div><dt>Where · when</dt><dd>{j?.site ?? reg?.when}</dd></div>
            {j && <div><dt>Mechanic / operator</dt><dd>{j.operator}</dd></div>}
            {j && <div><dt>Time worked</dt><dd>{(j.minutes / 60).toFixed(1)} h</dd></div>}
            {line && <div><dt>Days down</dt><dd>{line.down} d</dd></div>}
          </dl>
          {j && <><div><p className="text-[12px] text-muted">Reported</p><p>{j.reportedBy}</p></div><div><p className="text-[12px] text-muted">Inspection</p><p>{j.inspection}</p></div></>}
          {j && j.tasks.length > 0 && <div><p className="mb-1 text-[12px] text-muted">Tasks</p><ul className="space-y-1">{j.tasks.map(t => <li key={t.name} className="flex items-center gap-2"><span className={t.done ? 'text-finance' : 'text-faint'}>{t.done ? '✓' : '○'}</span>{t.name}</li>)}</ul></div>}
          {j && j.parts.length > 0 && <div><p className="mb-1 text-[12px] text-muted">Parts used</p><ul className="space-y-1">{j.parts.map(p => <li key={p.id} className="flex flex-wrap items-center gap-2">{p.qty} × {p.part} <span className="text-[12px] text-muted">{p.partNo}</span><Pill tone="grey">{PART_LABEL[stageOf(p)] ?? p.status}</Pill></li>)}</ul></div>}
          {j && j.removed.length > 0 && <div><p className="mb-1 text-[12px] text-muted">Parts removed</p><ul className="space-y-1">{j.removed.map(r => <li key={r.id}>{r.part} · {r.kg} kg · <b>{r.cond}</b></li>)}</ul></div>}
          {j?.qcNote && <div><p className="text-[12px] text-muted">Test note</p><p>{j.qcNote}</p></div>}
          {line && <div className="rounded-[12px] border border-line p-3"><p className="text-[12px] text-muted">Cost{line.closed ? '' : ' (estimate)'}</p><p className="tabular mt-1">Parts {omr(line.parts)} · Labour {omr(line.labour)} · <b>Total {omr(line.parts + line.labour)}</b></p></div>}
          {!j && <p className="rounded-[12px] bg-page px-3 py-2 text-[13px] text-muted">This job was closed before the job cards were moved into the system, so its task list and parts were not kept. The summary above is what the vehicle register holds.</p>}
        </div>
      )}
    </Modal>
  )
}
