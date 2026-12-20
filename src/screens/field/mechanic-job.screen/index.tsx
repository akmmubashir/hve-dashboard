import React, { useState } from 'react'
import { requestMessage, PART_LABEL, stageOf, receivePart } from '../../../shared/affa/partFlow'
import { useSearchParams } from 'react-router-dom'
import { Search, ClipboardCheck, Warehouse, Play, Pause, CheckCheck, CircleCheck, Circle, Camera, PackagePlus, Info, Timer, MapPin, ChevronRight, Recycle, TriangleAlert, Check, X } from 'lucide-react'
import { MobileShell, BigButton, MCard, useMobile } from '../../../shared/affa/mobile'
import { arrivedAtWorkshop } from '../../../shared/affa/moveFlow'
import { useMJobs, updateJob, startInspection, setTransport, jobSteps, signWaiting, STAGE_LABEL, fmtH, type MJob } from '../../../shared/affa/mechanicJob'
import { vehicleStore } from '../../../shared/affa/registry'
import { IMG } from '../../../shared/affa/data'
import { sendFieldEvent } from '../../../shared/affa/fieldBridge'
import { useSettings } from '../../../shared/affa/settings'
import { Sheet, PartSheet, RemovedSheet, InspectSheet } from '../../../shared/affa/partSheets'
import { FlowSteps } from '../../../shared/affa/fieldKit'

type Props = Partial<typeof args>
const PAUSE = ['Waiting for parts', 'Waiting for approval', 'Need another mechanic', 'Moved to an urgent job', 'End of shift', 'Unsafe to continue']
const DECLINE = ['Not my skill area', 'Already on an urgent job', 'On leave or off shift', 'Need a special tool']
const imgOf = (asset: string) => vehicleStore.get().find(v => v.id === asset)?.img ?? IMG.excavator

/** M03: the mechanic's jobs on the phone. The same records as the mechanic screens and the job board in the office. */
export default function M03Mechanic(props: Props) {
  const { job: jobArg } = { ...args, ...props }
  const m = useMobile()
  const { ownWorkshop } = useSettings()
  // The open job is part of the address, so the Jobs tab and the browser's back button both return to the list.
  const [sp, setSp] = useSearchParams()
  const id = sp.get('job') ?? jobArg
  const setId = (x: string) => setSp(x ? { job: x } : {})
  // Job records are kept for Anil in this prototype; other mechanics start with an empty list.
  const jobs = useMJobs().filter(j => j.stage !== 'declined' && (!m.me || m.me.key === 'anil'))
  const j = jobs.find(x => x.id === id)
  if (j) return <JobView j={j} onBack={() => setId('')} />
  const ar = m.lang === 'ar'
  const open = jobs.filter(x => x.stage !== 'closed')
  const cur = open.find(x => x.stage === 'working') ?? open[0]
  const rest = open.filter(x => x.id !== cur?.id)
  const closed = jobs.filter(x => x.stage === 'closed')
  const stat = (n: number, label: string, cls: string) => <div className="rounded-[14px] bg-card p-3 text-center ring-1 ring-line"><p className={`tabular text-[24px] font-bold leading-7 ${cls}`}>{n}</p><p className="text-[13px] text-muted">{label}</p></div>
  const card = (x: MJob, big = false) => (
    <button key={x.id} onClick={() => setId(x.id)} className={`block w-full overflow-hidden rounded-[20px] border border-line bg-card text-start shadow-[var(--shadow-soft)] active:scale-[0.99] ${big ? '' : 'flex items-center gap-3 p-3'}`}>
      {big ? <>
        <div className="relative"><img src={imgOf(x.asset)} alt="" className="h-36 w-full object-cover" /><span className={`absolute start-3 top-3 rounded-full px-3 py-1 text-[13px] font-bold text-white ${x.p === 'P1' ? 'bg-[#B91C1C]' : 'bg-black/55'}`}>{x.p === 'P1' ? 'P1 · urgent' : x.p}</span></div>
        <span className="block p-4"><span className="block text-[13px] font-semibold text-workshop-ink">{ar ? 'المهمة الحالية' : 'Current job'} · {x.id}</span><b className="mt-0.5 block text-[20px] leading-6">{x.asset} · {x.work}</b><span className="mt-1 block text-[14px] text-muted">{x.site}</span>
          <span className="mt-3 flex items-center justify-between gap-2"><span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${x.stage === 'working' ? 'bg-primary text-white' : x.qcNote && x.stage === 'inspecting' ? 'bg-alert-tint text-alert-ink' : 'bg-page'}`}>{STAGE_LABEL[x.stage]}</span><span className="tabular text-[14px] font-semibold">{fmtH(x.minutes)} · {x.tasks.filter(t => t.done).length}/{x.tasks.length}</span></span></span>
      </> : <>
        <img src={imgOf(x.asset)} alt="" className="h-16 w-20 shrink-0 rounded-[12px] object-cover" />
        <span className="min-w-0 flex-1"><b className="block text-[17px]">{x.asset} · {x.p}</b><span className="block truncate text-[15px]">{x.work}</span><span className="block text-[14px] text-muted">{STAGE_LABEL[x.stage]}</span></span>
        <ChevronRight className="h-5 w-5 shrink-0 rtl:rotate-180" />
      </>}
    </button>
  )
  return (
    <MobileShell title={ar ? 'أعمالي' : 'My jobs'} sub={`${m.me?.name ?? 'Anil'} · ${ar ? 'ميكانيكي' : 'Mechanic'} · Wed 20 Jan`}>
      {!ownWorkshop || jobs.length === 0 ? <MCard className="py-10 text-center"><p className="text-[18px] font-bold">{ownWorkshop ? 'No jobs for you' : 'Mechanic jobs are off'}</p><p className="mt-1 text-[15px] text-muted">{ownWorkshop ? 'New jobs appear here when Rajesh assigns them.' : 'This company uses outside workshops.'}</p></MCard> : (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            {stat(jobs.filter(x => x.stage === 'assigned').length, ar ? 'جديدة' : 'New', 'text-primary')}
            {stat(jobs.filter(x => ['accepted', 'inspecting', 'transport', 'working', 'paused'].includes(x.stage)).length, ar ? 'قيد العمل' : 'In progress', 'text-rental')}
            {stat(jobs.filter(x => x.stage === 'complete').length, ar ? 'بانتظار الاختبار' : 'To test', 'text-finance')}
          </div>
          {cur && card(cur, true)}
          {rest.length > 0 && <p className="px-1 pt-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{ar ? 'التالي' : 'Up next'}</p>}
          {rest.map(x => card(x))}
          {closed.length > 0 && <p className="px-1 pt-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{ar ? 'أُغلقت اليوم' : 'Closed today'}</p>}
          {closed.map(x => card(x))}
        </div>
      )}
    </MobileShell>
  )
}

function JobView({ j, onBack }: { j: MJob; onBack: () => void }) {
  const m = useMobile()
  const st = useSettings()
  const ar = m.lang === 'ar'
  const [sheet, setSheet] = useState<null | 'pause' | 'part' | 'removed' | 'decline' | 'inspect'>(null)
  const up = (f: (x: MJob) => MJob) => updateJob(j.id, f)
  const tell = (action: 'start' | 'pause' | 'resume' | 'complete' | 'part' | 'removed' | 'inspect' | 'transport', detail?: string) => sendFieldEvent({ kind: 'mechanic', id: j.id, action, detail })
  const working = j.stage === 'working', canWork = ['working', 'paused', 'accepted'].includes(j.stage)
  const blockers = [
    j.tasks.some(t => !t.done) && `${j.tasks.filter(t => !t.done).length} tasks to finish`, j.id === 'JOB-0092' && !j.removed.length && 'Register the old pump', !j.afterPhotos && 'Add photos after the repair', j.parts.some(p => p.status !== 'issued') && 'A requested part is not fitted',
  ].filter(Boolean) as string[]

  return (
    <MobileShell onBack={onBack} title={`${j.id} · ${j.asset}`} sub={`${j.work} · ${j.site}`}
      footer={j.stage === 'assigned' ? <div className="grid grid-cols-2 gap-3"><BigButton tone="white" icon={<X className="h-5 w-5" />} onClick={() => setSheet('decline')}>Can’t take it</BigButton><BigButton icon={<Check className="h-5 w-5" />} onClick={() => { up(x => ({ ...x, stage: 'accepted' })); m.toast('Accepted. Rajesh sees it.') }}>Accept</BigButton></div>
        : j.stage === 'accepted' && !j.result ? <BigButton icon={<Search className="h-6 w-6" />} onClick={() => { startInspection(j.id); tell('inspect', 'started'); m.toast('Inspection started.') }}>{ar ? 'بدء الفحص' : 'Start inspection'}</BigButton>
        : j.stage === 'inspecting' ? <BigButton icon={<ClipboardCheck className="h-6 w-6" />} onClick={() => setSheet('inspect')}>{ar ? 'تسجيل نتيجة الفحص' : 'Record inspection result'}</BigButton>
        : j.stage === 'transport' ? (j.transport === 'transit' ? <BigButton icon={<Warehouse className="h-6 w-6" />} onClick={() => { arrivedAtWorkshop(j.id, 'Anil'); tell('transport', 'arrived'); m.toast('Machine at the workshop. Start work when ready.') }}>{ar ? 'وصلت الآلة للورشة' : `${j.mover ?? 'Operator'} is on the way · confirm it arrived`}</BigButton> : <p className="text-center text-[15px] font-medium text-muted">{j.transport === 'offered' ? `Waiting for ${j.mover} to accept taking it in.` : 'Waiting for the Workshop to ask an operator to take it in.'}</p>)
        : j.stage === 'complete' ? <p className="text-center text-[15px] font-medium text-muted">Fixed. Waiting for {signWaiting(j).join(' and ')} to sign the test. The machine is not released yet.</p>
        : j.stage === 'closed' ? <p className="text-center text-[15px] font-medium text-finance-ink">Approved. {j.asset} is ready for rental.</p>
        : working ? <div className="grid grid-cols-2 gap-3"><BigButton tone="amber" icon={<Pause className="h-6 w-6" />} onClick={() => setSheet('pause')}>{ar ? 'إيقاف مؤقت' : 'Pause'}</BigButton><BigButton tone="success" disabled={blockers.length > 0} icon={<CheckCheck className="h-6 w-6" />} onClick={() => { up(x => ({ ...x, stage: st.opQc ? 'complete' : 'closed' })); tell('complete'); m.toast(st.opQc ? `Done. ${j.operator} tests it next.` : `Done. ${j.asset} is ready.`) }}>{ar ? 'إنهاء' : 'Complete'}</BigButton></div>
        : <BigButton icon={<Play className="h-6 w-6" />} onClick={() => { tell(j.stage === 'paused' ? 'resume' : 'start'); up(x => ({ ...x, stage: 'working', pauseReason: undefined })) }}>{j.stage === 'paused' ? (ar ? 'استئناف' : 'Resume') : (ar ? 'بدء العمل' : 'Start work')}</BigButton>}>
      {j.stage === 'inspecting' && j.qcNote && <p className="mb-3 flex gap-2 rounded-[14px] bg-alert-tint p-3 text-[15px] font-medium text-alert-ink"><TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />Test rejected: {j.qcNote}. Inspect it again.</p>}
      <MCard className="mb-3"><FlowSteps steps={jobSteps(j)} /></MCard>
      <div className={`flex items-center gap-3 rounded-[14px] p-4 ${working ? 'bg-primary text-white' : j.stage === 'paused' ? 'bg-workshop-tint text-workshop-ink' : ['complete', 'closed'].includes(j.stage) ? 'bg-finance-tint text-finance-ink' : 'bg-card'}`}>
        <Timer className="h-7 w-7" /><div className="min-w-0 flex-1"><p className="text-[15px] font-semibold">{j.stage === 'paused' ? `Paused · ${j.pauseReason ?? 'no reason given'}` : STAGE_LABEL[j.stage]}</p><p className="tabular text-[24px] font-bold">{fmtH(j.minutes)}</p></div>
      </div>
      <MCard className="mt-3"><p className="flex items-center gap-1 text-[14px] text-muted"><MapPin className="h-4 w-4" />{j.site}</p><p className="mt-2 text-[16px]">{j.reportedBy}</p><p className="mt-2 text-[15px] text-muted">{j.inspection}</p></MCard>
      <MCard className="mt-3">
        <p className="text-[14px] font-semibold text-muted">Tasks</p>
        {j.tasks.map((t, i) => (
          <button key={i} disabled={!working || t.extra?.status === 'waiting'} onClick={() => up(x => ({ ...x, minutes: x.minutes + (t.done ? 0 : 45), tasks: x.tasks.map((y, k) => (k === i ? { ...y, done: !y.done } : y)) }))} className="flex min-h-14 w-full items-center gap-3 border-b border-line text-start last:border-b-0">
            {t.done ? <CircleCheck className="h-7 w-7 shrink-0 text-finance" /> : <Circle className="h-7 w-7 shrink-0 text-faint" />}<span className={`text-[16px] ${t.done ? 'text-muted line-through' : 'font-medium'}`}>{t.name}{t.extra?.status === 'waiting' && ' · waiting for Rajesh'}</span>
          </button>
        ))}
        {canWork && !working && <p className="mt-2 flex gap-2 text-[14px] text-muted"><Info className="mt-0.5 h-4 w-4 shrink-0" />Start work to tick tasks.</p>}
      </MCard>
      <MCard className="mt-3">
        <p className="text-[14px] font-semibold text-muted">Parts</p>
        {j.parts.length === 0 && <p className="mt-1 text-[15px] text-muted">No parts requested yet.</p>}
        {j.parts.map(p => (
          <div key={p.id} className="border-b border-line py-2.5 last:border-b-0">
            <p className="text-[16px] font-medium">{p.part} × {p.qty}</p>
            <p className="text-[13px] text-muted">{p.partNo} · {p.id}</p>
            <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${stageOf(p) === 'issued' ? 'bg-finance-tint text-finance-ink' : stageOf(p) === 'collected' || stageOf(p) === 'dispatched' || stageOf(p) === 'toStore' ? 'bg-primary-tint text-primary' : 'bg-workshop-tint text-workshop-ink'}`}>{stageOf(p) === 'issued' ? 'With you · received' : PART_LABEL[stageOf(p)]}{p.collector && stageOf(p) !== 'issued' ? ` · ${p.collector}` : ''}</span>
            {stageOf(p) === 'collected' && <BigButton className="mt-2" onClick={() => m.toast(receivePart(j.id, p.id))}>I received it</BigButton>}
          </div>
        ))}
      </MCard>
      {canWork && <div className="mt-3 grid grid-cols-3 gap-2">
        {([['part', 'Request part', PackagePlus, () => setSheet('part')], ['removed', 'Old part', Recycle, () => setSheet('removed')], ['photo', j.afterPhotos ? 'Photos added' : 'After photos', Camera, () => { up(x => ({ ...x, afterPhotos: true })); m.toast('Photos added.') }]] as const).map(b => { const I = b[2]; return <button key={b[0]} onClick={b[3]} className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-[16px] border-2 bg-card text-[14px] font-semibold ${b[0] === 'photo' && j.afterPhotos ? 'border-finance' : 'border-line'}`}><I className="h-6 w-6 text-primary" />{b[1]}</button> })}
      </div>}
      {working && blockers.length > 0 && <MCard className="mt-3"><p className="text-[14px] font-semibold text-muted">Before you complete</p><ul className="mt-1 list-disc ps-5 text-[15px]">{blockers.map(b => <li key={b}>{b}</li>)}</ul></MCard>}

      {sheet === 'inspect' && <InspectSheet j={j} onClose={() => setSheet(null)} onDone={(stage, r) => { tell('inspect', `${r.where}: ${r.findings}`); setSheet(null); m.toast(stage === 'transport' ? 'Sent. Rajesh assigns an operator to take it to the workshop.' : 'Sent. Repair it on site.') }} />}
      {sheet === 'pause' && <Sheet title="Why pause?" onClose={() => setSheet(null)}><div className="space-y-2">{PAUSE.map(r => <BigButton key={r} tone="white" onClick={() => { up(x => ({ ...x, stage: 'paused', pauseReason: r })); tell('pause', r); setSheet(null) }}>{r}</BigButton>)}</div></Sheet>}
      {sheet === 'decline' && <Sheet title="Why not?" onClose={() => setSheet(null)}><div className="space-y-2">{DECLINE.map(r => <BigButton key={r} tone="white" onClick={() => { up(x => ({ ...x, stage: 'declined', note: r })); m.toast('Returned to Rajesh.'); onBack() }}>{r}</BigButton>)}</div></Sheet>}
      {sheet === 'part' && <PartSheet j={j} onClose={() => setSheet(null)} onSend={p => { up(x => ({ ...x, parts: [...x.parts, p] })); tell('part', `${p.partNo} × ${p.qty}`); setSheet(null); m.toast(requestMessage(p)) }} />}
      {sheet === 'removed' && <RemovedSheet j={j} onClose={() => setSheet(null)} onSave={r => { up(x => ({ ...x, removed: [...x.removed, r] })); tell('removed', `${r.part} · ${r.cond}`); setSheet(null); m.toast(`${r.id} saved. Hand it to the yard.`) }} />}
    </MobileShell>
  )
}

export const args = { job: '' }
export const argTypes = { job: { control: 'select', options: ['', 'JOB-0092', 'JOB-0088'] } }
