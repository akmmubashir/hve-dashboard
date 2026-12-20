// Opens any job card from the boards: the full job card for JOB-0092, the status dialog for outside repairs, and this sheet for the rest.
import React, { useEffect, useState } from 'react'
import { Button, Field, inputCls, Modal, Pill } from './ui'
import { Facts } from './rentalKit'
import { useAffa, asker } from './context'
import { useSettings } from './settings'
import { usePeople } from './people'
import { patchJob, assignJob, releaseJob, nameOf, confirmAuto, COLS, type BoardJob } from './jobBoard'
import { updateJob, failTest, useMJobs, jobSteps } from './mechanicJob'
import { TestingPanel, TransportPanel } from './jobFlow'
import { FlowSteps } from './fieldKit'
import { ExternalRepairModal } from './workshopFlows'
import { logAudit } from './auditLog'
import { Select } from '../../components/ui/select'

export function JobOpener({ job: j, onClose }: { job: BoardJob; onClose: () => void }) {
  const ctx = useAffa()
  const { ownWorkshop, opQc } = useSettings()
  const full = j.id === 'JOB-0092' && ownWorkshop
  useEffect(() => { if (full) ctx.navigate('W14', { focus: j.id }) }, [])
  if (full) return null
  const mech = j.who === 'anil'
  if ((j.ext || !ownWorkshop) && !['qc', 'ready'].includes(j.col)) {
    return <ExternalRepairModal job={j.id} asset={j.asset} vendor={j.ext ?? 'Outside workshop'} onClose={onClose} onDone={(m, finished) => {
      if (finished && mech) updateJob(j.id, x => ({ ...x, stage: opQc ? 'complete' : 'closed' }))
      else if (finished) patchJob(j.id, { ext: j.ext, col: opQc ? 'qc' : 'ready', blocker: opQc ? 'Waiting operator test' : undefined })
      onClose(); ctx.toast(m)
    }} />
  }
  return <JobSheet j={j} onClose={onClose} />
}

function JobSheet({ j, onClose }: { j: BoardJob; onClose: () => void }) {
  const ctx = useAffa()
  const { opQc } = useSettings()
  const people = usePeople().filter(p => p.role === 'mech' && p.status === 'active')
  const [who, setWho] = useState(j.who ?? '')
  const [note, setNote] = useState(j.col === 'insp' ? j.note ?? '' : '')
  const [err, setErr] = useState('')
  const me = asker(ctx.role)
  const mech = j.who === 'anil' // moves by the mechanic's own screens
  const mj = useMJobs().find(x => x.id === j.id)
  const may = ctx.role === 'wm' || ctx.role === 'gm'
  const done = (msg: string, what: string) => { logAudit({ who: me.byKey, name: me.by, kind: 'change', action: what, rec: j.id, diff: note || j.asset }); onClose(); ctx.toast(msg) }
  const assign = () => {
    if (!who) return setErr('Choose a mechanic.')
    assignJob({ ...j, note: note.trim() || j.note || j.name, isNew: false }, who)
    done(`${j.id} assigned to ${nameOf(who)}, who inspects it next. ${j.asset} stays blocked until ${opQc ? 'the operator and you both sign the test' : 'the repair is done'}.`, 'Assigned job')
  }
  const finish = () => { patchJob(j.id, { col: opQc ? 'qc' : 'ready', blocker: opQc ? 'Waiting operator test' : undefined }); done(opQc ? `${j.id} repaired. The operator tests ${j.asset} next.` : `${j.id} repaired and ready to release.`, 'Finished repair') }
  const test = (pass: boolean) => {
    if (!pass && !note.trim()) return setErr('Write what failed, so the mechanic knows what to fix.')
    if (mech && !pass) failTest(j.id, `Operator test: ${note.trim()}`)
    else if (mech) updateJob(j.id, x => ({ ...x, stage: 'closed', qcNote: undefined }))
    else patchJob(j.id, pass ? { col: 'ready', blocker: undefined } : { col: 'rep', blocker: 'Failed operator test', note: note.trim() })
    done(pass ? `${j.asset} passed the operator test. Release it when the costs are checked.` : `${j.id} went back to ${nameOf(j.who) ?? j.ext} for rework.`, pass ? 'Recorded passed test' : 'Recorded failed test')
  }
  const reassign = () => {
    if (!who) return setErr('Choose a mechanic.')
    if (who === j.who) return setErr('Choose a different mechanic.')
    assignJob(j, who); confirmAuto(j.id)
    done(`${j.id} given to ${nameOf(who)}.`, 'Reassigned job')
  }
  const canChange = may && (j.col === 'asg' || !!j.auto)
  const needsNote = may && (j.col === 'insp' || (j.col === 'qc' && !mj))

  return (
    <Modal open onClose={onClose} title={`${j.id} · ${j.asset}`} sub={j.name} width={560} footer={<>
      <Button onClick={onClose}>Close</Button>
      {may && j.col === 'insp' && <Button variant="primary" onClick={assign}>Assign mechanic</Button>}
      {canChange && j.auto && <Button variant="success" onClick={() => { confirmAuto(j.id); done(`${j.id} confirmed with ${nameOf(j.who)}.`, 'Confirmed auto-assignment') }}>Confirm {nameOf(j.who)}</Button>}
      {canChange && <Button onClick={reassign}>Give to someone else</Button>}
      {may && !mech && j.col === 'asg' && <Button variant="primary" onClick={() => { patchJob(j.id, { col: 'rep' }); done(`${j.id} started by ${nameOf(j.who)}.`, 'Started repair') }}>Start repair</Button>}
      {may && !mech && j.col === 'rep' && <><Button onClick={() => { patchJob(j.id, { col: 'parts', blocker: 'Waiting for parts' }); done(`${j.id} waits for parts.`, 'Paused job') }}>Waiting for parts</Button><Button variant="primary" onClick={finish}>Repair done</Button></>}
      {may && !mech && j.col === 'parts' && <Button variant="primary" onClick={() => { patchJob(j.id, { col: 'rep', blocker: undefined }); done(`Parts are in. ${j.id} is back in repair.`, 'Resumed job') }}>Parts arrived</Button>}
      {may && j.col === 'qc' && !mj && <><Button variant="danger" onClick={() => test(false)}>Test failed</Button><Button variant="success" onClick={() => test(true)}>Test passed</Button></>}
      {may && j.col === 'ready' && <Button variant="success" onClick={() => { releaseJob(j); done(`${j.id} closed. ${j.asset} is released and its costs are posted.`, 'Released machine') }}>Release {j.asset}</Button>}
    </>}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2"><Pill tone="indigo">{COLS.find(c => c[0] === j.col)![1]}</Pill><Pill tone={j.prio === 'P1' ? 'red' : j.prio === 'P2' ? 'amber' : 'grey'}>{j.prio}</Pill>{j.blocker && <Pill tone="red">{j.blocker}</Pill>}</div>
        <Facts rows={[['Reported by', j.from ?? '—'], [j.from === 'Service plan' ? 'Why' : 'Reported', j.note || 'Not inspected yet'], ['Where', j.site ? 'On-site' : 'Workshop'], ['With', nameOf(j.who) ?? j.ext ?? 'Nobody yet'], ['Open for', j.age === 0 ? 'Since today' : `${j.age} days`]]} />
        {may && j.col === 'insp' && <Field label="Assign to" required error={err.startsWith('Choose') ? err : undefined}><Select value={who} onChange={e => { setWho(e.target.value); setErr('') }} className={inputCls}><option value="">Choose a mechanic</option>{people.map(p => <option key={p.id} value={p.key || p.name}>{p.name}{p.trades?.length ? ` · ${p.trades.join(', ')}` : ''}</option>)}</Select></Field>}
        {canChange && <Field label="Give to someone else" hint={j.auto ? 'The system chose the mechanic with the least open work. Confirm it, or pick another.' : undefined} error={err.startsWith('Choose a') || err.startsWith('Choose a different') ? err : undefined}><Select value={who} onChange={e => { setWho(e.target.value); setErr('') }} searchable className={inputCls}><option value="">Choose a mechanic</option>{people.map(p => <option key={p.id} value={p.key || p.name}>{p.name}{p.trades?.length ? ` · ${p.trades.join(', ')}` : ''}</option>)}</Select></Field>}
        {needsNote && !(mj && j.col === 'qc') && <Field label={j.col === 'insp' ? 'Note for the mechanic' : 'Test result'} hint={j.col === 'qc' ? 'Required when the test fails.' : 'The mechanic inspects the machine and records the result.'} error={err.startsWith('Write') ? err : undefined}><textarea value={note} onChange={e => { setNote(e.target.value); setErr('') }} className={`${inputCls} h-20 py-2`} /></Field>}
        {mj && <div className="rounded-[12px] border border-line p-3"><FlowSteps steps={jobSteps(mj)} /></div>}
        {mj?.result && <Facts rows={[['Inspection', mj.result.findings], ['Repair', mj.result.where === 'workshop' ? 'In the workshop' : 'On site'], ['Estimate', `${mj.result.estH} h`]]} />}
        {mj && mj.stage === 'transport' && <TransportPanel j={mj} />}
        {mj && (mj.stage === 'complete' || mj.stage === 'closed') && <TestingPanel j={mj} />}
        {mj?.qcNote && mj.stage === 'inspecting' && <p className="rounded-[12px] bg-alert-tint px-4 py-3 text-[13px] text-alert-ink">Test rejected: {mj.qcNote}</p>}
        {mech && !['insp', 'qc', 'ready'].includes(j.col) && <p className="rounded-[12px] bg-page px-4 py-3 text-[13px] text-muted">{nameOf(j.who)} moves this job forward from the mechanic screen or the phone. You see each step here.</p>}
      </div>
    </Modal>
  )
}
