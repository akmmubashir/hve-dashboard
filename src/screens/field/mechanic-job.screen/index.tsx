import React, { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Play, Pause, CheckCheck, CircleCheck, Circle, Camera, PackagePlus, Info, Timer, MapPin, ChevronRight, Recycle, TriangleAlert, Check, X } from 'lucide-react'
import { MobileShell, BigButton, MCard, useMobile } from '../../../shared/affa/mobile'
import { useMJobs, updateJob, STAGE_LABEL, fmtH, type MJob, type Removed, type PartReq } from '../../../shared/affa/mechanicJob'
import { partsStore } from '../../../shared/affa/parts'
import { vehicleStore } from '../../../shared/affa/registry'
import { IMG } from '../../../shared/affa/data'
import { sendFieldEvent } from '../../../shared/affa/fieldBridge'
import { useSettings } from '../../../shared/affa/settings'
import { nextNo } from '../../../shared/affa/store'
import { Select } from '../../../components/ui/select'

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
          <span className="mt-3 flex items-center justify-between gap-2"><span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${x.stage === 'working' ? 'bg-primary text-white' : x.stage === 'qcFailed' ? 'bg-alert-tint text-alert-ink' : 'bg-page'}`}>{STAGE_LABEL[x.stage]}</span><span className="tabular text-[14px] font-semibold">{fmtH(x.minutes)} · {x.tasks.filter(t => t.done).length}/{x.tasks.length}</span></span></span>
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
            {stat(jobs.filter(x => ['accepted', 'working', 'paused', 'qcFailed'].includes(x.stage)).length, ar ? 'قيد العمل' : 'In progress', 'text-rental')}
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
  const [sheet, setSheet] = useState<null | 'pause' | 'part' | 'removed' | 'decline'>(null)
  const up = (f: (x: MJob) => MJob) => updateJob(j.id, f)
  const tell = (action: 'start' | 'pause' | 'resume' | 'complete' | 'part' | 'removed', detail?: string) => sendFieldEvent({ kind: 'mechanic', id: j.id, action, detail })
  const working = j.stage === 'working', canWork = ['working', 'paused', 'accepted', 'qcFailed'].includes(j.stage)
  const blockers = [
    j.tasks.some(t => !t.done) && `${j.tasks.filter(t => !t.done).length} tasks to finish`, j.id === 'JOB-0092' && !j.removed.length && 'Register the old pump', !j.afterPhotos && 'Add photos after the repair', j.parts.some(p => p.status !== 'issued') && 'A requested part is not fitted',
  ].filter(Boolean) as string[]

  return (
    <MobileShell onBack={onBack} title={`${j.id} · ${j.asset}`} sub={`${j.work} · ${j.site}`}
      footer={j.stage === 'assigned' ? <div className="grid grid-cols-2 gap-3"><BigButton tone="white" icon={<X className="h-5 w-5" />} onClick={() => setSheet('decline')}>Can’t take it</BigButton><BigButton icon={<Check className="h-5 w-5" />} onClick={() => { up(x => ({ ...x, stage: 'accepted' })); m.toast('Accepted. Rajesh sees it.') }}>Accept</BigButton></div>
        : j.stage === 'complete' ? <p className="text-center text-[15px] font-medium text-muted">Waiting for {j.operator} to test it. The machine is not released yet.</p>
        : j.stage === 'closed' ? <p className="text-center text-[15px] font-medium text-finance-ink">Closed. {j.asset} is ready for rental.</p>
        : working ? <div className="grid grid-cols-2 gap-3"><BigButton tone="amber" icon={<Pause className="h-6 w-6" />} onClick={() => setSheet('pause')}>{ar ? 'إيقاف مؤقت' : 'Pause'}</BigButton><BigButton tone="success" disabled={blockers.length > 0} icon={<CheckCheck className="h-6 w-6" />} onClick={() => { up(x => ({ ...x, stage: st.opQc ? 'complete' : 'closed' })); tell('complete'); m.toast(st.opQc ? `Done. ${j.operator} tests it next.` : `Done. ${j.asset} is ready.`) }}>{ar ? 'إنهاء' : 'Complete'}</BigButton></div>
        : <BigButton icon={<Play className="h-6 w-6" />} onClick={() => { tell(j.stage === 'paused' ? 'resume' : 'start'); up(x => ({ ...x, stage: 'working', pauseReason: undefined })) }}>{j.stage === 'paused' ? (ar ? 'استئناف' : 'Resume') : (ar ? 'بدء العمل' : 'Start work')}</BigButton>}>
      {j.stage === 'qcFailed' && <p className="mb-3 flex gap-2 rounded-[14px] bg-alert-tint p-3 text-[15px] font-medium text-alert-ink"><TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" />Test failed. {j.qcNote}</p>}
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
      {canWork && <div className="mt-3 grid grid-cols-3 gap-2">
        {([['part', 'Request part', PackagePlus, () => setSheet('part')], ['removed', 'Old part', Recycle, () => setSheet('removed')], ['photo', j.afterPhotos ? 'Photos added' : 'After photos', Camera, () => { up(x => ({ ...x, afterPhotos: true })); m.toast('Photos added.') }]] as const).map(b => { const I = b[2]; return <button key={b[0]} onClick={b[3]} className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-[16px] border-2 bg-card text-[14px] font-semibold ${b[0] === 'photo' && j.afterPhotos ? 'border-finance' : 'border-line'}`}><I className="h-6 w-6 text-primary" />{b[1]}</button> })}
      </div>}
      {working && blockers.length > 0 && <MCard className="mt-3"><p className="text-[14px] font-semibold text-muted">Before you complete</p><ul className="mt-1 list-disc ps-5 text-[15px]">{blockers.map(b => <li key={b}>{b}</li>)}</ul></MCard>}

      {sheet === 'pause' && <Sheet title="Why pause?" onClose={() => setSheet(null)}><div className="space-y-2">{PAUSE.map(r => <BigButton key={r} tone="white" onClick={() => { up(x => ({ ...x, stage: 'paused', pauseReason: r })); tell('pause', r); setSheet(null) }}>{r}</BigButton>)}</div></Sheet>}
      {sheet === 'decline' && <Sheet title="Why not?" onClose={() => setSheet(null)}><div className="space-y-2">{DECLINE.map(r => <BigButton key={r} tone="white" onClick={() => { up(x => ({ ...x, stage: 'declined', note: r })); m.toast('Returned to Rajesh.'); onBack() }}>{r}</BigButton>)}</div></Sheet>}
      {sheet === 'part' && <PartSheet j={j} onClose={() => setSheet(null)} onSend={p => { up(x => ({ ...x, parts: [...x.parts, p] })); tell('part', `${p.partNo} × ${p.qty}`); setSheet(null); m.toast(p.status === 'withWm' ? `${p.id} sent to Rajesh.` : p.status === 'toStore' ? `${p.id} sent. The store has it.` : `${p.id} sent. Not in stock, so Purchase orders it.`) }} />}
      {sheet === 'removed' && <RemovedSheet j={j} onClose={() => setSheet(null)} onSave={r => { up(x => ({ ...x, removed: [...x.removed, r] })); tell('removed', `${r.part} · ${r.cond}`); setSheet(null); m.toast(`${r.id} saved. Hand it to the yard.`) }} />}
    </MobileShell>
  )
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-40 flex items-end bg-black/50" onClick={onClose}><div role="dialog" aria-label={title} className="mx-auto max-h-[85%] w-full max-w-[520px] overflow-y-auto rounded-t-[24px] bg-card p-4" onClick={e => e.stopPropagation()}><div className="mb-3 flex items-center justify-between"><p className="text-[18px] font-bold">{title}</p><button onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full bg-page"><X className="h-5 w-5" /></button></div>{children}</div></div>
}
const field = 'h-14 w-full rounded-[12px] border-2 border-line bg-card px-3 text-[16px] outline-none focus:border-primary'

function PartSheet({ j, onClose, onSend }: { j: MJob; onClose: () => void; onSend: (p: PartReq) => void }) {
  const { partsApproval } = useSettings()
  const parts = partsStore.get()
  const [no, setNo] = useState(parts[0].no), [qty, setQty] = useState(1), [serial, setSerial] = useState('')
  const p = parts.find(x => x.no === no)!, free = p.qty - p.res, ok = free >= qty
  return (
    <Sheet title="Request a part" onClose={onClose}>
      <label className="block text-[15px] font-medium">Part<Select value={no} onChange={e => setNo(e.target.value)} className={`${field} mt-1`}>{parts.map(x => <option key={x.no} value={x.no}>{x.name} · {x.no}</option>)}</Select></label>
      <div className="mt-3 grid grid-cols-2 gap-3"><label className="block text-[15px] font-medium">Quantity<input type="number" min={1} value={qty} onChange={e => setQty(Math.max(1, Math.round(Number(e.target.value)) || 1))} className={`${field} mt-1`} /></label><label className="block text-[15px] font-medium">Serial on old part<input value={serial} onChange={e => setSerial(e.target.value)} className={`${field} mt-1`} /></label></div>
      <p className={`mt-3 rounded-[12px] p-3 text-[15px] ${ok ? 'bg-finance-tint text-finance-ink' : 'bg-workshop-tint text-workshop-ink'}`}>{ok ? `In stock · ${p.bin}` : 'Not enough in stock. Purchase will order it.'}</p>
      <BigButton className="mt-4" onClick={() => onSend({ id: nextNo('RQ', 143), part: p.name, partNo: p.no, model: j.model.split(' · ')[0], serial: serial.trim() || '—', qty, need: 'today', status: partsApproval === 'wm' ? 'withWm' : ok ? 'toStore' : 'ordered' })}>Send request</BigButton>
    </Sheet>
  )
}
function RemovedSheet({ j, onClose, onSave }: { j: MJob; onClose: () => void; onSave: (r: Removed) => void }) {
  const [part, setPart] = useState(j.id === 'JOB-0092' && !j.removed.length ? 'Hydraulic pump (old)' : ''), [kg, setKg] = useState(j.id === 'JOB-0092' && !j.removed.length ? '38' : ''), [cond, setCond] = useState<Removed['cond'] | null>(null), [photo, setPhoto] = useState(false)
  const missing = [!part.trim() && 'the name', !(Number(kg) > 0) && 'the weight', !cond && 'its condition', !photo && 'a photo'].filter(Boolean)
  return (
    <Sheet title="Register old part" onClose={onClose}>
      <div className="grid grid-cols-[1fr_110px] gap-3"><label className="block text-[15px] font-medium">Part<input value={part} onChange={e => setPart(e.target.value)} className={`${field} mt-1`} /></label><label className="block text-[15px] font-medium">Weight, kg<input value={kg} inputMode="decimal" onChange={e => setKg(e.target.value)} className={`${field} mt-1`} /></label></div>
      <div className="mt-3 grid grid-cols-3 gap-2">{(['Reusable', 'Repairable', 'Scrap'] as const).map(c => <button key={c} onClick={() => setCond(c)} aria-pressed={cond === c} className={`min-h-12 rounded-[12px] border-2 text-[15px] font-semibold ${cond === c ? 'border-primary bg-primary-tint' : 'border-line'}`}>{c}</button>)}</div>
      <button onClick={() => setPhoto(true)} className={`mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-[12px] border-2 text-[15px] font-semibold ${photo ? 'border-finance bg-finance-tint text-finance-ink' : 'border-dashed border-border'}`}><Camera className="h-5 w-5" />{photo ? 'Photo added' : 'Take photo'}</button>
      {missing.length > 0 && <p className="mt-3 text-[14px] text-muted">Still needed: {missing.join(', ')}.</p>}
      <BigButton className="mt-3" disabled={missing.length > 0} onClick={() => onSave({ part: part.trim(), kg: Number(kg), cond: cond!, id: nextNo('SCP', 90, 5) })}>Save</BigButton>
    </Sheet>
  )
}

export const args = { job: '' }
export const argTypes = { job: { control: 'select', options: ['', 'JOB-0092', 'JOB-0088'] } }
