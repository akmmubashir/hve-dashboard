import React, { useState } from 'react'
import { useConfirm } from '../../../shared/affa/confirm'
import { ShieldAlert, Play, Pause, Square, CircleCheck, Circle, PackageSearch, Camera, UserRoundCog, Phone, PenLine, Check, X, RotateCcw, ShieldCheck, Link2, BadgeCheck, Lock } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, Status, Avatar, Modal, StateGate, Breadcrumbs, Bar } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr, IMG } from '../../../shared/affa/data'
import { askContact } from '../../../shared/affa/actions'
import { peopleStore } from '../../../shared/affa/people'
import { WarrantyClaimModal, ExternalRepairModal } from '../../../shared/affa/workshopFlows'
import { releasedStore } from '../../../shared/affa/jobBoard'
import { useSettings } from '../../../shared/affa/settings'
import { useMJobs, updateJob, failTest, STAGE_LABEL, STAGE_TONE, fmtH } from '../../../shared/affa/mechanicJob'

type Props = Partial<typeof args>
type TaskState = 'todo' | 'running' | 'paused' | 'done'

export default function W14JobCard(props: Props) {
  const { state, stage } = { ...args, ...props }
  const ctx = useAffa()
  const { ask, node: confirmNode } = useConfirm()
  const [pauseFor, setPauseFor] = useState<number | null>(null)
  const [returned, setReturned] = useState(false)
  const { ownWorkshop, opQc } = useSettings()
  const mj = useMJobs().find(x => x.id === 'JOB-0092')!
  // One record: what the mechanic, the operator and this screen do all change the same job.
  const repairDone = mj.stage === 'complete' || mj.stage === 'closed'
  const qc: 'waiting' | 'passed' | 'failed' = mj.stage === 'closed' ? 'passed' : mj.stage === 'qcFailed' ? 'failed' : 'waiting'
  const [local, setLocal] = useState<TaskState[]>(['todo', 'todo', 'paused', 'todo'])
  const tasks: TaskState[] = TASKS.map((_, i) => (repairDone || mj.tasks[i]?.done ? 'done' : local[i] === 'done' ? 'todo' : local[i]))
  const [outOpen, setOutOpen] = useState(false)
  const [outStatus, setOutStatus] = useState('Repairing · Gulf Hydraulics overhauling the pump')
  const [claim, setClaim] = useState<'none' | 'open' | 'sent'>('none')
  const [req, setReq] = useState(ctx.flags.partRequested)
  const [checks, setChecks] = useState<(boolean | null)[]>(stage === 'passed' ? [true, true, true, true, true] : stage === 'failed' ? [true, true, false, true, true] : [null, null, null, null, null])
  const [signed, setSigned] = useState(stage === 'passed')

  const allChecked = checks.every(c => c !== null)
  const anyFail = checks.some(c => c === false)

  const setTask = (i: number, s: TaskState, why?: string) => {
    setLocal(t => t.map((x, j) => (j === i ? s : x)))
    updateJob('JOB-0092', j => {
      const list = j.tasks.map((t, k) => (k === i ? { ...t, done: s === 'done' } : t))
      const all = list.every(t => t.done)
      return { ...j, tasks: list, stage: all ? (opQc ? 'complete' : 'closed') : s === 'paused' ? 'paused' : 'working', pauseReason: s === 'paused' ? why : undefined }
    })
  }

  return (
    <Shell role="wm" active="board" context="AFFA Heavy Equipment LLC · Duqm (on-site)">
      <PageHeader
        crumbs={<Breadcrumbs items={[{ label: 'Job board', onClick: () => ctx.navigate('W01') }, { label: 'JOB-0092' }]} />}
        title={<span className="flex flex-wrap items-center gap-3">JOB-0092 · EX-024 hydraulic pump & seals
          {qc === 'passed' ? <Status s="approved" label="Ready for rental" /> : repairDone ? <Status s="pending" label="Quality check" /> : <Status s="workshop" label="In repair" />}
          <Pill tone="red">P1</Pill></span>}
        sub={<span className="flex flex-wrap items-center gap-x-3 gap-y-1">On-site · Duqm SEZ Phase 3 <button onClick={() => ctx.navigate('R19')} className="inline-flex items-center gap-1 text-primary hover:underline"><Link2 className="h-3.5 w-3.5" />CT-2027-0142</button> <button onClick={() => ctx.navigate('V01')} className="text-primary hover:underline">EX-024 Vehicle 360</button></span>}
        actions={<Button variant="primary" disabled={qc !== 'passed'} icon={<Lock className="h-4 w-4" />} onClick={() => { releasedStore.set(x => [...x, 'JOB-0092']); ctx.toast('JOB-0092 closed. Costs posted to EX-024 and CT-2027-0142.'); ctx.navigate('W03') }}>Close job card</Button>}
      />

      {qc !== 'passed' && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-alert-line bg-alert-tint px-4 py-3 text-[14px] text-alert-ink">
          <ShieldAlert className="h-5 w-5" /><b>Unsafe — do not operate.</b><span>EX-024 cannot be assigned or released until the operator quality check passes.</span>
        </div>
      )}

      <StateGate state={state}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[ownWorkshop ? ['Mechanics', <span key="m" className="flex -space-x-2"><Avatar who="anil" size={26} /><Avatar who="faisal" size={26} /></span>] : ['Outside workshop', <span key="m" className="text-[14px]">Gulf Hydraulics</span>], ['Planned vs actual', <span key="h" className="tabular">14 h / <b className={'text-workshop'}>17.5 h</b></span>], ['Opened', '12 Jan 2027 · 09:40'], ['Downtime so far', '8 days · 26 h billed off']].map(([k, v]) => (
            <Card key={k as string} className="!p-4"><p className="text-[12px] font-medium text-muted">{k}</p><div className="mt-1 text-[15px] font-semibold">{v}</div></Card>
          ))}
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <Card>
              <CardHeader title="Reported issue & inspection" sub="Mohammed Al Rashdi · 12 Jan 08:55 · 3 photos · marked Unsafe" />
              <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
                <div className="grid grid-cols-3 gap-2">
                  {[IMG.leak, IMG.leak, IMG.excavator].map((s, i) => <img key={i} src={s} alt={`Operator photo ${i + 1}`} className="aspect-square w-full rounded-[10px] object-cover" style={i === 1 ? { objectPosition: 'right' } : undefined} />)}
                </div>
                <div className="text-[13px]">
                  <p>“Oil spraying from boom hose, pressure drops when lifting.”</p>
                  <div className="mt-3 rounded-[12px] bg-page p-3">
                    <p className="font-medium">Inspection — Rajesh Kumar, 12 Jan 14:10</p>
                    <p className="mt-1 text-muted">Main pump internal leakage; boom hose cracked. Replace pump + seal kit. Estimate: 14 h labour, OMR 520.000 parts.</p>
                  </div>
                </div>
              </div>
            </Card>

            {ownWorkshop && (mj.tasks.some(t => t.extra?.status === 'waiting') || mj.parts.some(p => p.status === 'withWm')) && (
              <Card className="border-workshop-line">
                <CardHeader title="Waiting for you" sub="Requests from Anil on this job" />
                <div className="divide-y divide-line">
                  {mj.tasks.map((t, i) => t.extra?.status === 'waiting' && (
                    <div key={`${i}-${t.name}`} className="flex flex-wrap items-center gap-3 py-3 text-[14px]">
                      <span className="flex-1"><b>Extra work:</b> {t.name} · est. {omr(t.extra.est)}</span>
                      <Button size="sm" onClick={() => ask({ title: 'Reject this extra work?', text: 'It is removed from the job card and the mechanic is told it was rejected.', confirmLabel: 'Reject', tone: 'danger', onConfirm: () => { updateJob('JOB-0092', j => ({ ...j, tasks: j.tasks.filter((_, k) => k !== i) })); ctx.toast('Extra work rejected — Anil is told why.', 'info') } })}>Reject</Button>
                      <Button size="sm" variant="primary" onClick={() => ask({ title: 'Approve this extra work?', text: 'It is added to the job card and the estimate is added to the job cost.', confirmLabel: 'Approve', onConfirm: () => { updateJob('JOB-0092', j => ({ ...j, tasks: j.tasks.map((y, k) => (k === i ? { ...y, extra: { ...y.extra!, status: 'approved' } } : y)) })); ctx.toast(`Extra work approved — added to JOB-0092 (${omr(t.extra!.est)}).`) } })}>Approve</Button>
                    </div>
                  ))}
                  {mj.parts.filter(p => p.status === 'withWm').map(p => (
                    <div key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-[14px]">
                      <span className="flex-1"><b>Part:</b> {p.part} × {p.qty} · {p.partNo}</span>
                      <Button size="sm" variant="primary" onClick={() => ask({ title: `Approve ${p.part}?`, text: 'The request goes to the store to issue the part.', confirmLabel: 'Approve', onConfirm: () => { updateJob('JOB-0092', j => ({ ...j, parts: j.parts.map(y => (y.id === p.id ? { ...y, status: 'toStore' } : y)) })); ctx.toast(`${p.id} approved — sent to the store.`) } })}>Approve → store</Button>
                    </div>
                  ))}
                </div>
              </Card>
            )}
            {!ownWorkshop ? (
              <Card>
                <CardHeader title="Outside repair" sub="Policy settings: outside repair only — you record status, the workshop does the work" action={<Button size="sm" variant="primary" onClick={() => setOutOpen(true)}>Update status</Button>} />
                <p className="text-[14px]"><b>Now:</b> {outStatus}</p>
                <ol className="mt-3 space-y-1.5 border-s-2 border-workshop/30 ps-4 text-[13px] text-muted">
                  <li>13 Jan · Sent to Gulf Hydraulics, Sohar — Rajesh Kumar</li>
                  <li>14 Jan · Diagnosis: pump internal wear, seals — Rajesh Kumar</li>
                  <li>15 Jan · Quote OMR 1,180.000 → approved by Branch GM — Rajesh Kumar</li>
                </ol>
              </Card>
            ) : (
            <Card>
              <CardHeader title="Tasks" sub={<span>Pausing needs a structured reason · <b>Anil:</b> <Pill tone={STAGE_TONE[mj.stage]}>{STAGE_LABEL[mj.stage]}{mj.pauseReason && mj.stage === 'paused' ? ` · ${mj.pauseReason}` : ''}</Pill> {fmtH(mj.minutes)} logged</span>} />
              <div className="divide-y divide-line">
                {TASKS.map((name, i) => mj.tasks[i]?.name ?? name).map((t, i) => (
                  <div key={t} className="flex flex-wrap items-center gap-3 py-3">
                    {tasks[i] === 'done' ? <CircleCheck className="h-5 w-5 text-finance" /> : <Circle className={`h-5 w-5 ${tasks[i] === 'running' ? 'text-primary' : 'text-faint'}`} />}
                    <div className="min-w-0 flex-1"><p className={`text-[14px] ${tasks[i] === 'done' ? 'text-muted line-through' : 'font-medium'}`}>{t}</p>
                      {tasks[i] === 'paused' && <p className="text-[12px] text-workshop">Paused — Waiting for parts (seal kit) · Anil</p>}
                      {tasks[i] === 'running' && <p className="text-[12px] text-primary">Running since 10:12 · auto-timed</p>}
                    </div>
                    <div className="flex gap-1.5">
                      {tasks[i] === 'todo' && <Button size="sm" icon={<Play className="h-3.5 w-3.5" />} onClick={() => setTask(i, 'running')}>Start</Button>}
                      {tasks[i] === 'paused' && <Button size="sm" icon={<Play className="h-3.5 w-3.5" />} onClick={() => setTask(i, 'running')}>Resume</Button>}
                      {tasks[i] === 'running' && <>
                        <Button size="sm" icon={<Pause className="h-3.5 w-3.5" />} onClick={() => setPauseFor(i)}>Pause</Button>
                        <Button size="sm" variant="primary" icon={<Square className="h-3.5 w-3.5" />} onClick={() => { setTask(i, 'done'); if (tasks.filter(x => x !== 'done').length === 1) ctx.toast('Repair complete. Vehicle NOT released — waiting for operator quality check.', 'info') }}>Finish</Button>
                      </>}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            )}

            <Card pad={false}>
              <div className="p-6 pb-3"><CardHeader title="Parts" sub="Stock checked before any purchase" /></div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{['Part no.', 'Description', 'Brand / serial', 'Qty', 'Stock', ''].map(h => <th key={h} className="px-4 py-2.5 text-start font-medium first:ps-6">{h}</th>)}</tr></thead>
                  <tbody>
                    <PartRow no="A10VO-45" d="Hydraulic main pump" b="Rexroth · SN R9021877" q="1" stock={<><Pill tone="amber">Partial · PO-0217</Pill><Pill tone="green" className="ms-1" icon={<BadgeCheck className="h-3 w-3" />}>12-mo warranty</Pill></>} />
                    <PartRow no="HSK-320-B" d="Pump seal kit" b="CAT genuine · —" q="2" stock={req ? <Pill tone="indigo">Requisition RQ-0142 · Today</Pill> : <Pill tone="red">Out of stock</Pill>}
                      action={!req ? <Button size="sm" variant="primary" icon={<PackageSearch className="h-3.5 w-3.5" />} onClick={() => { setReq(true); ctx.setFlag('partRequested', true); ctx.toast('RQ-0142 raised — urgency Today, flagged “Blocks active contract”. Sent to Purchase.') }}>Raise requisition</Button> : <Button size="sm" onClick={() => ctx.navigate('P01')}>Open in Purchase</Button>} />
                    <PartRow no="HOSE-1/2-R2" d="Boom hose assembly" b="Parker · —" q="1" stock={<Pill tone="green">Available · issued</Pill>} />
                    <PartRow no="CLMP-32" d="Hose clamps 32 mm" b="Norma · —" q={returned ? '4 used' : '6 issued · 4 used'} stock={returned ? <Pill tone="green">2 back in bin A-07</Pill> : <Pill tone="amber">2 unused</Pill>}
                      action={!returned ? <Button size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => { setReturned(true); ctx.toast('2 hose clamps returned to Sohar stock, bin A-07. JOB-0092 cost reduced by OMR 1.600.') }}>Return 2 to stock</Button> : undefined} />
                    <PartRow no="FLT-HYD-10" d="Hydraulic return filter" b="Donaldson · —" q="1" stock={<Pill tone="slate">Reserved elsewhere · JOB-0087</Pill>} />
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Removed parts register" sub="Nothing removed disappears" />
                <div className="flex gap-3">
                  <img src={IMG.pump} alt="Removed hydraulic pump" className="h-20 w-20 shrink-0 rounded-[10px] object-cover" />
                  <div className="min-w-0 text-[13px]">
                    <p className="font-semibold">Hydraulic pump (old) · SCP-00084</p>
                    <p className="text-muted">Condition: internal wear · 38 kg</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5"><Pill tone="red">Scrap</Pill><Pill tone="slate">Custody: Yard B Sohar</Pill></div>
                  </div>
                </div>
                {mj.removed.map(r => <p key={r.id} className="mt-3 flex items-center justify-between gap-3 text-[13px]"><span>{r.part} · {r.kg} kg · {r.id}</span><Pill tone="grey">{r.cond}</Pill></p>)}
                <div className="mt-3 flex items-center gap-3 rounded-[12px] border border-dashed border-border p-3 text-[13px] text-muted"><Camera className="h-4 w-4" />Old boom hose — Repairable? photo pending (Anil)</div>
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[12px] border border-line p-3 text-[13px]">
                  <BadgeCheck className="h-4 w-4 text-finance" />
                  <span className="min-w-0 flex-1"><b>Battery 12V 180Ah</b> failed during this job · bought 14 Sep 2026 · in warranty to 14 Sep 2027</span>
                  {claim === 'sent' ? <Pill tone="amber">WC-0019 · with supplier</Pill> : <Button size="sm" onClick={() => setClaim('open')}>Claim warranty</Button>}
                </div>
              </Card>
              <Card>
                <CardHeader title="Cost summary" sub="OMR · Recognized on close" />
                {[['Labour (17.5 h)', 245], ['Parts', 482.4], ['External service (hose crimping)', 15], ['Travel to site (Sohar → Duqm)', 0]].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between border-b border-line py-2 text-[13px]"><span className="text-muted">{k}</span><span className="tabular">{k === 'Travel to site (Sohar → Duqm)' ? <span className="text-faint">Not yet entered</span> : omr(v as number)}</span></div>
                ))}
                <div className="flex justify-between pt-3 text-[15px] font-semibold"><span>Total so far</span><span className="tabular">{omr(742.4)}</span></div>
                <div className="mt-3"><Bar value={742.4} max={850} color="#D97706" /><p className="mt-1 text-[11px] text-muted">87% of estimate OMR 850.000</p></div>
              </Card>
            </div>

            <Card>
              <CardHeader title="Activity log" sub="Who entered each item" />
              <ul className="space-y-2.5 text-[13px]">
                {[['20 Jan 10:31', 'Anil', 'Paused “Replace pump” — Waiting for parts'], ['19 Jan 16:05', 'Maryam Al Zadjali', 'PO-0217 partial receipt: pump 1/1, seal kit 0/2'], ['14 Jan 15:20', 'Rajesh Kumar (for Al Duqm Mech. Services)', 'Logged external hose crimping OMR 15.000'], ['12 Jan 14:10', 'Rajesh Kumar', 'Inspection, priority P1, assigned Anil + Faisal']].map(r => (
                  <li key={r[0]} className="flex flex-wrap gap-x-3"><span className="tabular w-24 text-muted">{r[0]}</span><span className="font-medium">{r[1]}</span><span className="text-muted">{r[2]}</span></li>
                ))}
              </ul>
            </Card>
          </div>

          {/* W17 Quality check */}
          <aside className="xl:sticky xl:top-0 xl:self-start">
            <Card className={qc === 'passed' ? 'border-finance-line' : ''}>
              <CardHeader title="Quality check · W17" sub="Job card cannot close without operator approval" />
              <div className="flex items-center gap-3 rounded-[12px] bg-page p-3">
                <Avatar who="rashdi" size={36} />
                <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold">Mohammed Al Rashdi</p><p className="text-[12px] text-muted">Operator · EX-024 · tests on site</p></div>
                <Button size="sm" icon={<Phone className="h-3.5 w-3.5" />} onClick={() => askContact({ id: 'JOB-0092', name: 'Mohammed Al Rashdi', phone: peopleStore.get().find(p => p.key === 'mohammed')?.phone, about: 'JOB-0092 · EX-024 · quality check' })}>Call</Button>
              </div>
              {!repairDone && qc === 'waiting' && <p className="mt-3 rounded-[10px] bg-workshop-tint px-3 py-2 text-[12px] text-workshop-ink">Finish all tasks first. Completion does not release the vehicle.</p>}
              <div className="mt-4 space-y-2">
                {QC.map((q, i) => (
                  <div key={q} className="flex items-center gap-2 text-[13px]">
                    <span className="min-w-0 flex-1">{q}</span>
                    <button disabled={!repairDone || qc === 'passed'} onClick={() => setChecks(c => c.map((x, j) => (j === i ? true : x)))} className={`inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-[12px] font-medium ${checks[i] === true ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border'} disabled:opacity-50`}><Check className="h-3.5 w-3.5" />Pass</button>
                    <button disabled={!repairDone || qc === 'passed'} onClick={() => setChecks(c => c.map((x, j) => (j === i ? false : x)))} className={`inline-flex h-8 items-center gap-1 rounded-[8px] border px-2 text-[12px] font-medium ${checks[i] === false ? 'border-alert bg-alert-tint text-alert' : 'border-border'} disabled:opacity-50`}><X className="h-3.5 w-3.5" />Fail</button>
                  </div>
                ))}
              </div>
              <button disabled={!repairDone || qc === 'passed'} onClick={() => setSigned(true)} className={`mt-4 grid h-20 w-full place-items-center rounded-[12px] border-2 border-dashed text-[13px] ${signed ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted'} disabled:opacity-60`}>
                {signed ? <span className="font-[cursive] text-[22px]">M. Al Rashdi</span> : <span className="flex items-center gap-2"><PenLine className="h-4 w-4" />Operator signature</span>}
              </button>
              {qc === 'passed' ? (
                <div className="mt-4 rounded-[12px] bg-finance-tint p-3 text-[13px] text-finance-ink"><p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4" />Passed · Ready for rental</p><p className="mt-1">Salim Al Harthy notified. EX-024 shows Available in Rental.</p>
                  <Button size="sm" className="mt-2" onClick={() => { ctx.setRole('rm'); ctx.navigate('R01') }}>See in Rental dashboard</Button></div>
              ) : qc === 'failed' ? (
                <div className="mt-4 rounded-[12px] bg-alert-tint p-3 text-[13px] text-alert-ink"><p className="flex items-center gap-2 font-semibold"><RotateCcw className="h-4 w-4" />Failed — job reopened</p><p className="mt-1">{mj.qcNote ?? 'Sent back to Anil as rework'}. EX-024 stays Unsafe.</p>
                  <p className="mt-1">The test opens again when the rework is finished.</p></div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button variant="danger" disabled={!allChecked || !anyFail} onClick={() => { failTest('JOB-0092', `Mohammed Al Rashdi: ${QC.filter((_, i) => checks[i] === false).join(', ').toLowerCase()} failed`); setChecks([null, null, null, null, null]); setSigned(false); ctx.toast('QC failed. JOB-0092 reopened for rework.', 'warn') }}>Fail · reopen</Button>
                  <Button variant="success" disabled={!allChecked || anyFail || !signed} onClick={() => { updateJob('JOB-0092', j => ({ ...j, stage: 'closed', qcNote: undefined })); ctx.toast('QC passed. EX-024 Ready for rental — Rental Manager notified.') }}>Pass · release</Button>
                </div>
              )}
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted"><UserRoundCog className="h-3.5 w-3.5" />Operator can also approve from the field app.</p>
            </Card>
          </aside>
        </div>
      </StateGate>

      <Modal open={pauseFor !== null} onClose={() => setPauseFor(null)} title="Why are you pausing?" sub="Pick one — this drives the job board blocker">
        <div className="grid gap-2 sm:grid-cols-2">
          {['Waiting for parts', 'Inspection', 'External repair', 'Other (approved)'].map(r => (
            <button key={r} onClick={() => { if (pauseFor !== null) setTask(pauseFor, 'paused', r); setPauseFor(null); ctx.toast(`Paused — ${r}. Timer stopped.`, 'info') }} className="h-14 rounded-[12px] border border-border px-4 text-start text-[14px] font-medium hover:bg-page">{r}</button>
          ))}
        </div>
      </Modal>
      {claim === 'open' && <WarrantyClaimModal onClose={() => setClaim('none')} onDone={m => { setClaim('sent'); ctx.toast(m) }} />}
      {outOpen && <ExternalRepairModal job="JOB-0092" asset="EX-024" vendor="Gulf Hydraulics" onClose={() => setOutOpen(false)} onDone={m => { setOutOpen(false); setOutStatus('Updated just now — see activity log'); ctx.toast(m) }} />}
    {confirmNode}
    </Shell>
  )
}

function PartRow({ no, d, b, q, stock, action }: { no: string; d: string; b: string; q: string; stock: React.ReactNode; action?: React.ReactNode }) {
  return (
    <tr className="h-14 border-b border-line last:border-b-0">
      <td className="px-4 ps-6 font-mono text-[12px]">{no}</td><td className="px-4 font-medium">{d}</td><td className="px-4 text-muted">{b}</td><td className="tabular px-4">{q}</td><td className="px-4">{stock}</td><td className="px-4 pe-6 text-end">{action}</td>
    </tr>
  )
}

export const args = {
  state: 'ready',
  stage: 'repair',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'nodata', 'error', 'denied'] },
  stage: { control: 'radio', options: ['repair', 'qc', 'passed', 'failed'] },
}

const TASKS = ['Isolate hydraulics & drain', 'Replace boom hose', 'Replace main pump', 'Bleed system & pressure test']
const QC = ['Boom lift under full load', 'No leaks after 30 min', 'Swing & travel functions', 'Pressure within 330–350 bar', 'Safety guards refitted']
