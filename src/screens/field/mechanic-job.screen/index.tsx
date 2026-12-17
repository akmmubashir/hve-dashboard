import React, { useEffect, useState } from 'react'
import { Play, Pause, CheckCheck, Square, CircleCheck, Circle, Search, Camera, PackagePlus, Info, Timer, MapPin } from 'lucide-react'
import { MobileShell, BigButton, MCard, useMobile } from '../../../shared/affa/mobile'
import { IMG } from '../../../shared/affa/data'
import { sendFieldEvent } from '../../../shared/affa/fieldBridge'

type Props = Partial<typeof args>

const REASONS = ['Waiting for parts', 'Inspection', 'External repair', 'Other']
const TASKS = ['Isolate hydraulics & drain', 'Replace boom hose', 'Replace main pump', 'Bleed & pressure test']

export default function M03Mechanic(props: Props) {
  const { status: statusArg } = { ...args, ...props }
  const m = useMobile()
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'complete'>(statusArg as 'idle')
  const [reasonOpen, setReasonOpen] = useState(false)
  const [reason, setReason] = useState('Waiting for parts')
  const [tasks, setTasks] = useState([true, true, false, false])
  const [sheet, setSheet] = useState<null | 'part' | 'removed'>(null)
  const [mins, setMins] = useState(312)
  const [cond, setCond] = useState<'Reusable' | 'Repairable' | 'Scrap' | null>(null)
  const ar = m.lang === 'ar'
  useEffect(() => { if (status !== 'running') return; const t = setInterval(() => setMins(x => x + 1), 1500); return () => clearInterval(t) }, [status])

  return (
    <MobileShell who="anil" title="JOB-0092 · EX-024" sub="Anil · Mechanic · On-site Duqm SEZ Phase 3"
      footer={
        status === 'complete' ? <p className="text-center text-[15px] font-medium text-muted">Waiting for operator test — vehicle not released</p> :
        status === 'running' ? (
          <div className="grid grid-cols-2 gap-3">
            <BigButton tone="amber" icon={<Pause className="h-6 w-6" />} onClick={() => setReasonOpen(true)}>{ar ? 'إيقاف مؤقت' : 'Pause'}</BigButton>
            <BigButton tone="success" disabled={!tasks.every(Boolean)} icon={<CheckCheck className="h-6 w-6" />} onClick={() => { setStatus('complete'); sendFieldEvent({ kind: 'mechanic', id: 'JOB-0092', action: 'complete' }); m.toast('Job complete. Workshop notified to arrange operator test.') }}>{ar ? 'إنهاء' : 'Complete'}</BigButton>
          </div>
        ) : <BigButton icon={<Play className="h-6 w-6" />} onClick={() => { sendFieldEvent({ kind: 'mechanic', id: 'JOB-0092', action: status === 'paused' ? 'resume' : 'start' }); setStatus('running') }}>{status === 'paused' ? (ar ? 'استئناف' : 'Resume') : (ar ? 'بدء' : 'Start')}</BigButton>
      }>
      <MCard className="flex items-center gap-3">
        <img src={IMG.excavator} alt="EX-024" className="h-16 w-20 rounded-[12px] object-cover" />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold">Hydraulic pump & seals</p>
          <p className="flex items-center gap-1 text-[14px] text-muted"><MapPin className="h-3.5 w-3.5" />On-site · P1 · Unsafe</p>
        </div>
      </MCard>

      <div className={`mt-3 flex items-center gap-3 rounded-[14px] p-4 ${status === 'running' ? 'bg-primary text-white' : status === 'paused' ? 'bg-workshop-tint text-workshop-ink' : status === 'complete' ? 'bg-finance-tint text-finance-ink' : 'bg-white'}`}>
        <Timer className="h-7 w-7" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{status === 'running' ? 'Working — labour timed automatically' : status === 'paused' ? `Paused · ${reason}` : status === 'complete' ? 'Completed' : 'Not started today'}</p>
          <p className="tabular text-[24px] font-bold">{Math.floor(mins / 60)} h {String(mins % 60).padStart(2, '0')} m</p>
        </div>
      </div>

      <p className="mt-3 flex gap-2 rounded-[14px] bg-rental-tint p-3 text-[15px] text-[#1E3A8A]"><Info className="mt-0.5 h-5 w-5 shrink-0" />Completion does not release the vehicle — operator QC required.</p>

      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Tasks</p>
        {TASKS.map((t, i) => (
          <button key={t} onClick={() => setTasks(x => x.map((y, j) => (j === i ? !y : y)))} className="flex min-h-14 w-full items-center gap-3 border-b border-line text-start last:border-b-0">
            {tasks[i] ? <CircleCheck className="h-7 w-7 text-finance" /> : <Circle className="h-7 w-7 text-faint" />}
            <span className={`text-[16px] ${tasks[i] ? 'text-muted line-through' : 'font-medium'}`}>{t}</span>
          </button>
        ))}
      </MCard>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={() => setSheet('part')} className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-[16px] border-2 border-line bg-white text-[15px] font-semibold"><PackagePlus className="h-6 w-6 text-primary" />Request part</button>
        <button onClick={() => setSheet('removed')} className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-[16px] border-2 border-line bg-white text-[15px] font-semibold"><Camera className="h-6 w-6 text-workshop" />Removed part</button>
      </div>

      {reasonOpen && (
        <div className="fixed inset-0 z-40 flex items-end bg-ink/40" onClick={() => setReasonOpen(false)}>
          <div className="mx-auto w-full max-w-[520px] rounded-t-[24px] bg-white p-4" onClick={e => e.stopPropagation()}>
            <p className="mb-3 text-[18px] font-bold">Why pause?</p>
            <div className="space-y-2">{REASONS.map(r => <BigButton key={r} tone="white" onClick={() => { setReason(r); setStatus('paused'); setReasonOpen(false); sendFieldEvent({ kind: 'mechanic', id: 'JOB-0092', action: 'pause', detail: r }) }}>{r}</BigButton>)}</div>
          </div>
        </div>
      )}

      {sheet && (
        <div className="fixed inset-0 z-40 flex items-end bg-ink/40" onClick={() => setSheet(null)}>
          <div className="mx-auto max-h-[85%] w-full max-w-[520px] overflow-y-auto rounded-t-[24px] bg-white p-4" onClick={e => e.stopPropagation()}>
            {sheet === 'part' ? (
              <>
                <p className="mb-3 text-[18px] font-bold">Request part</p>
                <div className="flex h-14 items-center gap-2 rounded-[12px] border-2 border-line px-3"><Search className="h-5 w-5 text-muted" /><input defaultValue="Pump seal kit" className="w-full bg-transparent text-[16px] outline-none" /></div>
                <div className="mt-3 rounded-[12px] border-2 border-primary bg-primary-tint p-3 text-[15px]">
                  <p className="font-semibold">HSK-320-B · Pump seal kit</p>
                  <p className="text-muted">Fits CAT 320 · serial range ok</p>
                  <span className="mt-2 inline-block rounded-full bg-alert-tint px-2.5 py-1 text-[13px] font-semibold text-[#991B1B]">Out of stock — purchase needed</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[15px]">
                  <label className="rounded-[12px] border-2 border-line p-3"><span className="block text-[13px] text-muted">Qty</span><b>2</b></label>
                  <label className="rounded-[12px] border-2 border-line p-3"><span className="block text-[13px] text-muted">Machine serial</span><b>CAT0320DKZ4</b></label>
                </div>
                <label className="mt-2 block rounded-[12px] border-2 border-line p-3 text-[15px]"><span className="block text-[13px] text-muted">Reason</span>Old seals damaged during pump removal</label>
                <BigButton className="mt-4" onClick={() => { setSheet(null); sendFieldEvent({ kind: 'mechanic', id: 'JOB-0092', action: 'part', detail: 'HSK-320-B × 2 · out of stock' }); m.toast('Request sent to store — RQ-0142, needed today.') }}>Send request</BigButton>
              </>
            ) : (
              <>
                <p className="mb-3 text-[18px] font-bold">Register removed part</p>
                <img src={IMG.pump} alt="Removed pump" className="h-40 w-full rounded-[14px] object-cover" />
                <p className="mt-3 text-[15px] font-semibold">Hydraulic pump (old) · 38 kg</p>
                <p className="mb-2 mt-3 text-[13px] font-semibold text-muted">Condition</p>
                <div className="grid grid-cols-3 gap-2">{(['Reusable', 'Repairable', 'Scrap'] as const).map(c => <button key={c} onClick={() => setCond(c)} aria-pressed={cond === c} className={`min-h-12 rounded-[12px] border-2 text-[15px] font-semibold ${cond === c ? 'border-primary bg-primary text-white' : 'border-line'}`}>{c}</button>)}</div>
                <p className="mt-3 text-[15px]"><span className="text-muted">Hand to:</span> <b>Yard B Sohar · Maryam Al Zadjali</b></p>
                {!cond && <p className="mt-3 text-[14px] text-alert">Choose a condition to save.</p>}
                <BigButton className="mt-4" disabled={!cond} onClick={() => { setSheet(null); sendFieldEvent({ kind: 'mechanic', id: 'JOB-0092', action: 'removed', detail: `Hydraulic pump · ${cond}` }); m.toast(`SCP-00084 registered as ${cond}. Custody: Yard B.`) }}>Save</BigButton>
              </>
            )}
          </div>
        </div>
      )}
      {status === 'complete' && <div className="sr-only"><Square /></div>}
    </MobileShell>
  )
}

export const args = {
  status: 'paused',
}

export const argTypes = {
  status: { control: 'radio', options: ['idle', 'running', 'paused', 'complete'] },
}
