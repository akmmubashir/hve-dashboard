import React, { useState } from 'react'
import { Search, ClipboardCheck, Warehouse, Truck, Play, Pause, CircleCheck, Circle, PackagePlus, Recycle, Camera, ShieldAlert, MapPin, Plus, Check, X, Info, Phone, Lock, TriangleAlert, Timer } from 'lucide-react'
import { Shell } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, Modal, Field, inputCls, Segmented, StateGate, Breadcrumbs, Bar } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { IMG } from '../../../shared/affa/data'
import { askContact } from '../../../shared/affa/actions'
import { peopleStore } from '../../../shared/affa/people'
import { useSettings } from '../../../shared/affa/settings'
import { arrivedAtWorkshop } from '../../../shared/affa/moveFlow'
import { useMJobs, updateJob, startInspection, setTransport, jobSteps, signWaiting, STAGE_LABEL, STAGE_TONE, fmtH, type MJob, type PartReq, type Removed } from '../../../shared/affa/mechanicJob'
import { InspectionModal } from '../../../shared/affa/jobFlow'
import { Select } from '../../../components/ui/select'
import { vehicleStore } from '../../../shared/affa/registry'
import { FlowSteps } from '../../../shared/affa/fieldKit'

type Props = Partial<typeof args>
const PAUSE = ['Waiting for parts', 'Waiting for approval', 'Need another mechanic', 'Moved to an urgent job', 'End of shift', 'Unsafe to continue']

/** MC02 · Mechanic job: everything a mechanic does on one job card. Works on a phone, tablet or desktop. */
export default function MC02MechanicWork(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  const jobs = useMJobs()
  const j = jobs.find(x => x.id === ctx.focus) ?? jobs[0]
  const [modal, setModal] = useState<null | 'decline' | 'pause' | 'part' | 'removed' | 'extra' | 'complete' | 'inspect'>(null)
  const up = (f: (j: MJob) => MJob) => updateJob(j.id, f)
  const open = j.tasks.filter(t => !t.done).length
  const waitingExtra = j.tasks.some(t => t.extra?.status === 'waiting')
  const blockers = [
    open > 0 && `${open} task(s) not done`,
    j.removed.length === 0 && j.id === 'JOB-0092' && 'Old pump not registered as a removed part',
    !j.afterPhotos && 'No “after” photos',
    j.parts.some(p => p.status !== 'issued') && 'A requested part hasn’t been fitted',
  ].filter(Boolean) as string[]
  const working = j.stage === 'working'
  const canWork = ['working', 'paused', 'accepted'].includes(j.stage)

  if (!st.ownWorkshop) {
    return (
      <Shell role="mech" active="home" context="AFFA Heavy Equipment · Sohar">
        <h1 className="mb-1 text-[24px] font-semibold tracking-tight">Mechanic jobs are off</h1>
        <p className="mb-6 text-[14px] text-muted">Policy settings → Workshop is set to Outside repair only</p>
        <Card><p className="flex gap-2 text-[14px]"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted" />This company sends repairs to outside workshops, so there are no mechanic job cards. The Workshop Manager records the outside workshop’s progress on each job card.</p></Card>
      </Shell>
    )
  }

  return (
    <Shell role="mech" active="home" context="AFFA Heavy Equipment · Sohar">
      <Breadcrumbs items={[{ label: 'My jobs', onClick: () => ctx.navigate('MC01') }, { label: j.id }]} />
      <section className="relative mb-6 mt-3 overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#064E3B,#047857_65%,#059669)] text-white shadow-[0_18px_40px_-24px_rgba(4,120,87,.9)]">
        <div className="grid sm:grid-cols-[200px_minmax(0,1fr)]">
          <img src={vehicleStore.get().find(v => v.id === j.asset)?.img ?? (j.asset === 'EX-024' ? IMG.excavator : IMG.forklift)} alt={j.asset} className="h-40 w-full object-cover sm:h-full" />
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold">{j.id}</span>
              <Pill tone={STAGE_TONE[j.stage]}>{STAGE_LABEL[j.stage]}</Pill>
              <Pill tone={j.p === 'P1' ? 'red' : j.p === 'P2' ? 'amber' : 'grey'}>{j.p}</Pill>
            </div>
            <h1 className="mt-2 text-[26px] font-semibold leading-8 tracking-tight">{j.asset} · {j.work}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[13px] text-white/80"><span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{j.site}</span><span>{j.model}</span></p>
            <div className="mt-4 flex flex-wrap items-center gap-2 [&_button]:border-white/25 [&_button]:bg-white/15 [&_button]:text-white [&_button:hover]:bg-white/25 [&_button[data-variant=primary]]:border-transparent [&_button[data-variant=primary]]:bg-white [&_button[data-variant=primary]]:text-[#065F46] [&_button[data-variant=primary]:hover]:bg-white/90">
              {j.stage === 'assigned' && <><Button variant="primary" icon={<Check className="h-4 w-4" />} onClick={() => { up(x => ({ ...x, stage: 'accepted' })); ctx.toast(`${j.id} accepted — Rajesh sees it in Assigned.`) }}>Accept job</Button><Button icon={<X className="h-4 w-4" />} onClick={() => setModal('decline')}>Can’t take it</Button></>}
              {j.stage === 'accepted' && !j.result && <Button variant="primary" icon={<Search className="h-4 w-4" />} onClick={() => { startInspection(j.id); ctx.toast(`Inspection started on ${j.asset}.`, 'info') }}>Start inspection</Button>}
              {j.stage === 'inspecting' && <Button variant="primary" icon={<ClipboardCheck className="h-4 w-4" />} onClick={() => setModal('inspect')}>Record inspection result</Button>}
              {j.stage === 'transport' && j.transport === 'transit' && <Button variant="primary" icon={<Warehouse className="h-4 w-4" />} onClick={() => { arrivedAtWorkshop(j.id, 'Anil'); ctx.toast(`${j.asset} is at the workshop. Start the repair when ready.`) }}>Machine arrived</Button>}
              {j.stage === 'accepted' && !!j.result && <Button variant="primary" icon={<Play className="h-4 w-4" />} onClick={() => up(x => ({ ...x, stage: 'working' }))}>Start work</Button>}
              {j.stage === 'paused' && <Button variant="primary" icon={<Play className="h-4 w-4" />} onClick={() => up(x => ({ ...x, stage: 'working', pauseReason: undefined }))}>Resume</Button>}
              {working && <Button icon={<Pause className="h-4 w-4" />} onClick={() => setModal('pause')}>Pause</Button>}
              <Button icon={<Phone className="h-4 w-4" />} onClick={() => askContact({ id: j.id, name: 'Rajesh Kumar', phone: peopleStore.get().find(p => p.key === 'rajesh')?.phone, about: `${j.id} · Workshop Manager` })}>Call manager</Button>
            </div>
          </div>
        </div>
        <div className="border-t border-white/15 bg-black/10 px-4 py-4 sm:px-6 [&_li>span:last-child]:text-white/80 [&_li_.font-semibold]:text-white">
          <FlowSteps steps={jobSteps(j)} />
        </div>
      </section>

      <StateGate state={state}>
        {j.stage === 'inspecting' && j.qcNote && (
          <p className="mb-6 flex gap-2 rounded-[14px] border border-alert-line bg-alert-tint px-4 py-3 text-[14px] text-alert-ink"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" /><span><b>Test rejected:</b> {j.qcNote}. Inspect the machine again, record the result, then repair and complete.</span></p>
        )}
        {j.stage === 'accepted' && !j.result && <p className="mb-6 flex gap-2 rounded-[14px] border border-primary-line bg-primary-tint px-4 py-3 text-[14px]"><Search className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span><b>Next: inspect {j.asset}.</b> Record what you find and whether to repair on site or move it to the workshop.</span></p>}
        {j.stage === 'transport' && <p className="mb-6 flex gap-2 rounded-[14px] border border-workshop-line bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink"><Truck className="mt-0.5 h-5 w-5 shrink-0" /><span><b>{j.transport === 'requested' ? 'Waiting for an operator.' : `${j.mover ?? 'An operator'} is taking it to the workshop.`}</b> {j.transport === 'requested' ? 'Rajesh Kumar gives the move to an operator.' : 'Tap Machine arrived when it is there.'} You start the repair after that.</span></p>}
        {j.stage === 'complete' && (
          <p className="mb-6 flex gap-2 rounded-[14px] border border-finance-line bg-finance-tint px-4 py-3 text-[14px] text-finance-ink"><CircleCheck className="mt-0.5 h-5 w-5 shrink-0" /><span>Fixed and being tested. Still waiting for {signWaiting(j).join(' and ')}. {j.asset} stays blocked until both sign. You can start your next job.</span></p>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <Card>
              <CardHeader title="What’s wrong" sub="Report and inspection" />
              <div className="flex gap-3">
                <img src={j.asset === 'EX-024' ? IMG.leak : (vehicleStore.get().find(v => v.id === j.asset)?.img ?? IMG.forklift)} alt="" className="h-20 w-24 shrink-0 rounded-[10px] object-cover" />
                <div className="space-y-1.5 text-[14px]"><p>{j.reportedBy}</p><p className="text-muted">{j.inspection}</p></div>
              </div>
            </Card>

            <Card>
              <CardHeader title="Tasks" sub={`${j.tasks.length - open} of ${j.tasks.length} done`} action={canWork && <Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setModal('extra')}>Found something else</Button>} />
              <div className="divide-y divide-line">
                {j.tasks.map((t, i) => {
                  const locked = t.extra?.status === 'waiting'
                  return (
                    <button key={`${i}-${t.name}`} disabled={!working || locked} onClick={() => up(x => ({ ...x, minutes: x.minutes + (t.done ? 0 : 45), tasks: x.tasks.map((y, k) => (k === i ? { ...y, done: !y.done } : y)) }))} className="flex w-full items-center gap-3 py-3 text-start disabled:cursor-default">
                      {t.done ? <CircleCheck className="h-5 w-5 shrink-0 text-finance" /> : <Circle className="h-5 w-5 shrink-0 text-faint" />}
                      <span className={`min-w-0 flex-1 text-[14px] ${t.done ? 'text-muted line-through' : 'font-medium'}`}>{t.name}</span>
                      {t.extra && <Pill tone={locked ? 'amber' : 'green'}>{locked ? 'Extra · waiting for Rajesh' : 'Extra · approved'}</Pill>}
                    </button>
                  )
                })}
              </div>
              {!working && canWork && <p className="mt-2 text-[12px] text-muted">Start the timer to tick tasks off.</p>}
            </Card>

            <Card>
              <CardHeader title="Parts" sub={st.partsApproval === 'wm' ? 'Requests go to Rajesh first, then the store' : 'Requests go straight to the store'} action={canWork && <Button size="sm" icon={<PackagePlus className="h-3.5 w-3.5" />} onClick={() => setModal('part')}>Request part</Button>} />
              {j.parts.length === 0 ? <p className="text-[13px] text-muted">No parts requested.</p> : (
                <ul className="divide-y divide-line">
                  {j.parts.map(p => (
                    <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                      <div className="min-w-0 flex-1"><p className="text-[14px] font-medium">{p.part} × {p.qty}</p><p className="text-[12px] text-muted">{p.id} · {p.partNo} · {p.model}{p.serial !== '—' ? ` · SN ${p.serial}` : ''} · {p.need === 'today' ? 'needed today' : 'needed in 2 days'}</p></div>
                      <Pill tone={p.status === 'issued' ? 'green' : p.status === 'ordered' ? 'amber' : 'blue'}>{{ issued: 'Issued to you', toStore: 'With store', withWm: 'Waiting for Rajesh', ordered: 'Out of stock · on order' }[p.status]}</Pill>
                      {(p.status === 'ordered' || p.status === 'toStore') && <Button size="sm" onClick={() => { up(x => ({ ...x, parts: x.parts.map(y => (y.id === p.id ? { ...y, status: 'issued' } : y)) })); ctx.toast(`${p.part} received from the store.`) }}>Mark received</Button>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader title="Removed parts" sub="Everything you take off is registered — it goes to the yard, not the bin" action={canWork && <Button size="sm" icon={<Recycle className="h-3.5 w-3.5" />} onClick={() => setModal('removed')}>Register part</Button>} />
              {j.removed.length === 0 ? <p className="text-[13px] text-muted">{j.id === 'JOB-0092' ? 'Old hydraulic pump not registered yet — needed before you complete.' : 'Nothing removed yet.'}</p> : (
                <ul className="divide-y divide-line">
                  {j.removed.map(r => <li key={r.id} className="flex items-center gap-3 py-3 text-[14px]"><Recycle className="h-4 w-4 text-muted" /><span className="flex-1"><b>{r.part}</b> · {r.kg} kg · {r.id}</span><Pill tone={r.cond === 'Scrap' ? 'red' : r.cond === 'Repairable' ? 'amber' : 'green'}>{r.cond} (proposed)</Pill></li>)}
                </ul>
              )}
            </Card>
          </div>

          <aside className="space-y-6">
            <Card>
              <CardHeader title="Time on job" sub="Labour is timed, not typed" />
              <p className="tabular text-[30px] font-semibold leading-9">{fmtH(j.minutes)}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted"><Timer className="h-3.5 w-3.5" />{working ? 'Running since 10:12' : j.stage === 'paused' ? `Paused · ${j.pauseReason}` : 'Not running'}</p>
              {working && <div className="mt-4"><Button className="w-full" icon={<Plus className="h-4 w-4" />} onClick={() => { up(x => ({ ...x, minutes: x.minutes + 60 })); ctx.toast('+1 h logged (prototype fast-forward).', 'info') }}>Fast-forward 1 h</Button></div>}
            </Card>

            <Card>
              <CardHeader title="Photos & notes" />
              <button disabled={!canWork} onClick={() => { up(x => ({ ...x, afterPhotos: true })); ctx.toast('4 “after” photos added.') }} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${j.afterPhotos ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{j.afterPhotos ? <><CircleCheck className="h-4 w-4" />4 after photos</> : <><Camera className="h-4 w-4" />Add “after” photos</>}</button>
              <textarea value={j.note} onChange={e => up(x => ({ ...x, note: e.target.value }))} rows={3} placeholder="Note for the manager and operator (what you did, what to watch)" className={`${inputCls} mt-3 h-auto py-2`} />
            </Card>

            <Card>
              <CardHeader title="Complete job" sub={st.opQc ? 'Then the operator and the Workshop Manager test it' : 'Operator test is off in Policy settings'} />
              {blockers.length > 0 && canWork ? (
                <ul className="mb-3 space-y-1.5 text-[13px]">{blockers.map(b => <li key={b} className="flex gap-2 text-workshop-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />{b}</li>)}</ul>
              ) : canWork && <p className="mb-3 flex gap-2 text-[13px] text-finance-ink"><CircleCheck className="mt-0.5 h-4 w-4" />Ready to hand over</p>}
              <Button variant="primary" className="w-full" disabled={!canWork || blockers.length > 0 || waitingExtra} onClick={() => setModal('complete')}>{st.opQc ? 'Complete and send for test' : 'Complete job'}</Button>
            </Card>
            <p className="rounded-[14px] bg-page px-4 py-3 text-[12px] text-muted"><Info className="me-1 inline h-3.5 w-3.5" />You see only your own jobs. Costs, supplier prices and other mechanics’ records are hidden for your role.</p>
          </aside>
        </div>
      </StateGate>

      {modal === 'inspect' && <InspectionModal j={j} onClose={() => setModal(null)} onDone={(stage, r) => { setModal(null); ctx.toast(stage === 'transport' ? `Result sent. ${j.asset} moves to the workshop. Rajesh Kumar assigns an operator to take it in.` : `Result sent. Repair ${j.asset} on site.`); if (r.replacement) ctx.toast('Rental is asked for a replacement machine.', 'info') }} />}
      {modal === 'decline' && <DeclineModal onClose={() => setModal(null)} onDone={r => { up(x => ({ ...x, stage: 'declined' })); setModal(null); ctx.toast(`${j.id} returned to Rajesh: ${r}. He’ll reassign it.`, 'info'); ctx.navigate('MC01') }} />}
      {modal === 'pause' && <PauseModal onClose={() => setModal(null)} onDone={r => { up(x => ({ ...x, stage: 'paused', pauseReason: r })); setModal(null); ctx.toast(`Paused: ${r}. Timer stopped; Rajesh can see why.`, 'info') }} />}
      {modal === 'part' && <PartModal job={j} wmApproves={st.partsApproval === 'wm'} onClose={() => setModal(null)} onDone={(p, msg) => { up(x => ({ ...x, parts: [...x.parts, p], ...(p.status === 'ordered' && p.need === 'today' ? { stage: 'paused', pauseReason: 'Waiting for parts' } : {}) })); setModal(null); ctx.toast(msg) }} />}
      {modal === 'removed' && <RemovedModal job={j} onClose={() => setModal(null)} onDone={r => { up(x => ({ ...x, removed: [...x.removed, r] })); setModal(null); ctx.toast(`${r.part} registered as ${r.id} — custody: Yard B Sohar. Store classifies it.`) }} />}
      {modal === 'extra' && <ExtraModal limit={st.extraWorkLimit} onClose={() => setModal(null)} onDone={(name, est) => { const wait = est > st.extraWorkLimit; up(x => ({ ...x, tasks: [...x.tasks, { name, done: false, extra: { est, status: wait ? 'waiting' : 'approved' } }] })); setModal(null); ctx.toast(wait ? `Extra work (est. OMR ${est.toFixed(3)}) sent to Rajesh — above the OMR ${st.extraWorkLimit.toFixed(3)} limit in settings.` : 'Extra task added — within your limit, go ahead.') }} />}
      {modal === 'complete' && (
        <Modal open onClose={() => setModal(null)} title={`Complete ${j.id}`} sub="Hand over for the test: the operator and the Workshop Manager both sign" width={520}
          footer={<><Button onClick={() => setModal(null)}>Cancel</Button><Button variant="primary" onClick={() => { up(x => ({ ...x, stage: st.opQc ? 'complete' : 'closed' })); setModal(null); ctx.toast(st.opQc ? `${j.id} done in ${fmtH(j.minutes)}. Test requested: ${j.operator} and Rajesh Kumar both sign off ${j.asset}.` : `${j.id} done in ${fmtH(j.minutes)} and closed. ${j.asset} is ready for rental.`) }}>{st.opQc ? 'Send for QC' : 'Close job'}</Button></>}>
          <div className="space-y-2 text-[14px]">
            <p className="flex justify-between"><span className="text-muted">Labour</span><b className="tabular">{fmtH(j.minutes)}</b></p>
            <p className="flex justify-between"><span className="text-muted">Tasks</span><b>{j.tasks.length} done</b></p>
            <p className="flex justify-between"><span className="text-muted">Parts fitted</span><b>{j.parts.length}</b></p>
            <p className="flex justify-between"><span className="text-muted">Removed parts</span><b>{j.removed.length}</b></p>
            <p className="pt-2 text-[12px] text-muted">{st.opQc ? 'The job card closes only after the operator passes the test. If it fails, it comes back to you.' : 'The operator test is off in Policy settings, so the job closes now.'}</p>
          </div>
        </Modal>
      )}
    </Shell>
  )
}

function DeclineModal({ onClose, onDone }: { onClose: () => void; onDone: (r: string) => void }) {
  const [r, setR] = useState('Not my skill area')
  return (
    <Modal open onClose={onClose} title="Return this job" sub="Rajesh gets it back with your reason" width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onDone(r)}>Return job</Button></>}>
      <Field label="Reason" required><Select value={r} onChange={e => setR(e.target.value)} className={inputCls}>{['Not my skill area', 'Already on an urgent job', 'On leave / off shift', 'Need a special tool'].map(x => <option key={x}>{x}</option>)}</Select></Field>
    </Modal>
  )
}

function PauseModal({ onClose, onDone }: { onClose: () => void; onDone: (r: string) => void }) {
  const [r, setR] = useState(PAUSE[0])
  return (
    <Modal open onClose={onClose} title="Pause work" sub="A reason is required — it shows on the manager’s board" width={460}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onDone(r)}>Pause</Button></>}>
      <div className="grid gap-2">{PAUSE.map(p => <label key={p} className={`flex cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2.5 text-[14px] ${r === p ? 'border-primary bg-primary-tint' : 'border-line'}`}><input type="radio" checked={r === p} onChange={() => setR(p)} />{p}</label>)}</div>
    </Modal>
  )
}

const CATALOGUE: Record<string, { name: string; stock: number; bin: string }> = {
  'HOSE-1/2-R2': { name: 'Boom hose assembly', stock: 3, bin: 'Sohar A-12' },
  'FLT-HYD-10': { name: 'Hydraulic return filter', stock: 0, bin: '—' },
  'CHN-8FD50': { name: 'Mast chain (pair)', stock: 1, bin: 'Sohar C-04' },
}

function PartModal({ job, wmApproves, onClose, onDone }: { job: MJob; wmApproves: boolean; onClose: () => void; onDone: (p: PartReq, msg: string) => void }) {
  const [no, setNo] = useState(job.asset === 'FL-008' ? 'CHN-8FD50' : 'FLT-HYD-10')
  const [serial, setSerial] = useState('')
  const [qty, setQty] = useState(1)
  const [need, setNeed] = useState<'today' | 'later'>('today')
  const [photo, setPhoto] = useState(false)
  const c = CATALOGUE[no]
  const id = `RQ-01${43 + job.parts.length}`
  const status: PartReq['status'] = wmApproves ? 'withWm' : c && c.stock >= qty ? 'toStore' : 'ordered'
  const submit = () => onDone(
    { id, part: c?.name ?? no, partNo: no, model: job.model.split(' · ')[0], serial: serial.trim() || '—', qty, need, status },
    wmApproves ? `${id} sent to Rajesh for approval, then the store.` : c && c.stock >= qty ? `${id} sent to the store — ${c.name} is in stock at ${c.bin}.` : `${id}: ${c?.name ?? no} is out of stock — Purchase sees it flagged “${need === 'today' ? 'Blocks a job today' : 'Needed in 2 days'}”.${need === 'today' ? ' Job paused: waiting for parts.' : ''}`,
  )
  return (
    <Modal open onClose={onClose} title="Request a part" sub={`${job.id} · ${job.asset} · ${job.model}`} width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Send request</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
          <Field label="Part number" required><Select value={no} onChange={e => setNo(e.target.value)} className={inputCls}>{Object.entries(CATALOGUE).map(([k, v]) => <option key={k} value={k}>{k} · {v.name}</option>)}</Select></Field>
          <Field label="Qty"><input type="number" min={1} value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value) || 1))} className={inputCls} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Machine model"><input value={job.model.split(' · ')[0]} readOnly className={`${inputCls} bg-page`} /></Field>
          <Field label="Serial no. on old part" hint="Helps the store match the right one"><input value={serial} onChange={e => setSerial(e.target.value)} className={inputCls} placeholder="if readable" /></Field>
        </div>
        <div><p className="mb-1.5 text-[12px] font-medium text-muted">Needed</p><Segmented size="sm" value={need} onChange={setNeed} options={[{ value: 'today', label: 'Today — job stops without it' }, { value: 'later', label: 'In 2 days' }]} /></div>
        <button onClick={() => setPhoto(true)} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${photo ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{photo ? <><CircleCheck className="h-4 w-4" />Photo of old part added</> : <><Camera className="h-4 w-4" />Photo of old part (optional)</>}</button>
        <p className={`rounded-[12px] px-3 py-2.5 text-[13px] ${c && c.stock >= qty ? 'bg-finance-tint text-finance-ink' : 'bg-workshop-tint text-workshop-ink'}`}>Stock check: {c && c.stock >= qty ? `${c.stock} in stock · ${c.bin}` : 'Out of stock at Sohar — goes to Purchase'}{wmApproves ? ' · Rajesh approves first (Policy settings)' : ''}</p>
      </div>
    </Modal>
  )
}

function RemovedModal({ job, onClose, onDone }: { job: MJob; onClose: () => void; onDone: (r: Removed) => void }) {
  const [part, setPart] = useState(job.asset === 'EX-024' ? 'Hydraulic pump (old)' : 'Mast chains (worn)')
  const [kg, setKg] = useState(job.asset === 'EX-024' ? 38 : 12)
  const [cond, setCond] = useState<Removed['cond']>('Scrap')
  const [photo, setPhoto] = useState(false)
  const [tried, setTried] = useState(false)
  return (
    <Modal open onClose={onClose} title="Register removed part" sub="Photo and weight are required — the store classifies it in the yard" width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { setTried(true); if (photo) onDone({ part, kg, cond, id: `SCP-00${90 + job.removed.length}` }) }}>Register</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
          <Field label="Part"><input value={part} onChange={e => setPart(e.target.value)} className={inputCls} /></Field>
          <Field label="Weight (kg)"><input type="number" value={kg} onChange={e => setKg(Number(e.target.value) || 0)} className={inputCls} /></Field>
        </div>
        <div><p className="mb-1.5 text-[12px] font-medium text-muted">Your view of its condition</p><Segmented size="sm" value={cond} onChange={setCond} options={['Scrap', 'Reusable', 'Repairable'].map(v => ({ value: v as Removed['cond'], label: v }))} /></div>
        <Field label="Photo" required error={tried && !photo ? 'Take a photo before handing it to the yard.' : undefined}>
          <button onClick={() => setPhoto(true)} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${photo ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{photo ? <><CircleCheck className="h-4 w-4" />Photo added</> : <><Camera className="h-4 w-4" />Take photo</>}</button>
        </Field>
      </div>
    </Modal>
  )
}

function ExtraModal({ limit, onClose, onDone }: { limit: number; onClose: () => void; onDone: (name: string, est: number) => void }) {
  const [name, setName] = useState('Replace cracked return-line clamp')
  const [est, setEst] = useState(18)
  return (
    <Modal open onClose={onClose} title="Found something else" sub={`Above OMR ${limit.toFixed(3)} (Policy settings) Rajesh approves before you start it`} width={500}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!name.trim()} onClick={() => onDone(name.trim(), est)}>{est > limit ? 'Send to Rajesh' : 'Add task'}</Button></>}>
      <div className="space-y-4">
        <Field label="What needs doing" required><input value={name} onChange={e => setName(e.target.value)} className={inputCls} /></Field>
        <Field label="Estimated parts + labour (OMR)"><input type="number" value={est} onChange={e => setEst(Number(e.target.value) || 0)} className={inputCls} /></Field>
        <Bar value={Math.min(est, limit)} max={limit} color={est > limit ? '#D97706' : '#16A34A'} />
      </div>
    </Modal>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'error'] } }
