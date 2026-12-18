import React, { useState } from 'react'
import { Camera, PenLine, Upload, Save, ArrowRight, Send, CircleCheck, CloudOff, Pencil } from 'lucide-react'
import { MobileShell, BigButton, MCard, Stepper, useMobile, assignmentOf } from '../../../shared/affa/mobile'
import { IMG } from '../../../shared/affa/data'
import { submitReport } from '../../../shared/affa/outbox'

type Props = Partial<typeof args>

export default function M02Timesheet(props: Props) {
  const { step: stepArg } = { ...args, ...props }
  const m = useMobile()
  const ar = m.lang === 'ar'
  const [step, setStep] = useState(stepArg)
  const [h, setH] = useState({ normal: 8, ot: 1.5, standby: 0, breakdown: 0 })
  const [photos, setPhotos] = useState({ start: true, end: false })
  const [signed, setSigned] = useState(false)
  const a = assignmentOf(m.me)!
  const h1 = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1 })
  const total = h.normal + h.ot + h.standby + h.breakdown
  const ready = photos.start && photos.end && signed

  if (step === 'done') {
    return (
      <MobileShell back title="Timesheet sent" sub={`${a.ts} · ${a.asset}`}>
        <MCard className="text-center">
          {m.online ? <CircleCheck className="mx-auto h-14 w-14 text-finance" /> : <CloudOff className="mx-auto h-14 w-14 text-workshop" />}
          <p className="mt-3 text-[22px] font-bold">{m.online ? 'Received by office' : 'Saved on this phone'}</p>
          <p className="mt-1 text-[16px] text-muted">{m.online ? 'Server confirmed 17:12. Waiting for Salim Al Harthy to approve.' : 'Local ID M-7731 · 17:12. It will send by itself when signal returns. Not yet received.'}</p>
        </MCard>
        <div className="mt-4 space-y-3">
          <BigButton onClick={() => m.go('M06')}>See my submissions</BigButton>
          <BigButton tone="white" onClick={() => m.go('M01')}>Back to my work</BigButton>
        </div>
      </MobileShell>
    )
  }

  return (
    <MobileShell back title={step === 'review' ? (ar ? 'راجع قبل الإرسال' : 'Check before sending') : (ar ? 'إرسال الساعات' : 'Submit hours')} sub={`Tue 19 Jan · ${a.asset} · ${a.site}`}
      footer={step === 'review' ? (
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <BigButton tone="white" icon={<Pencil className="h-5 w-5" />} onClick={() => setStep('form')}>{ar ? 'تعديل' : 'Edit'}</BigButton>
          <BigButton icon={<Send className="h-5 w-5" />} onClick={() => { m.mark('ts'); submitReport({ kind: 'timesheet', id: a.ts, asset: a.asset, hours: total, operator: m.me?.name ?? 'Sunil Thomas' }, m.online); setStep('done') }}>{ar ? 'إرسال' : 'Submit'}</BigButton>
        </div>
      ) : (
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <BigButton tone="white" icon={<Save className="h-5 w-5" />} onClick={() => m.toast(ar ? 'تم حفظ المسودة — لم تُرسل بعد.' : 'Draft saved — not sent yet.')}>{ar ? 'مسودة' : 'Draft'}</BigButton>
          <BigButton disabled={!ready} icon={<ArrowRight className="h-5 w-5 rtl:rotate-180" />} onClick={() => setStep('review')}>{ar ? 'مراجعة' : 'Review'}</BigButton>
        </div>
      )}>
      {step === 'form' ? (
        <>
          <MCard>
            <p className="text-[14px] font-semibold text-muted">{ar ? 'الساعات' : 'Hours'}</p>
            <Stepper label={ar ? 'عادي' : 'Normal'} value={h.normal} onChange={v => setH({ ...h, normal: v })} />
            <Stepper label={ar ? 'إضافي' : 'Overtime'} value={h.ot} onChange={v => setH({ ...h, ot: v })} />
            <Stepper label={ar ? 'انتظار' : 'Standby'} value={h.standby} onChange={v => setH({ ...h, standby: v })} />
            <Stepper label={ar ? 'عطل' : 'Breakdown'} value={h.breakdown} onChange={v => setH({ ...h, breakdown: v })} />
            <div className="mt-2 flex justify-between border-t border-line pt-3 text-[18px] font-bold"><span>Total</span><span className="tabular">{total.toFixed(1)} h</span></div>
          </MCard>

          <MCard className="mt-4">
            <p className="text-[14px] font-semibold text-muted">Meter <span className="text-alert">* photo required</span></p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {(['start', 'end'] as const).map(k => (
                <button key={k} onClick={() => setPhotos(p => ({ ...p, [k]: true }))} className={`overflow-hidden rounded-[14px] border-2 text-start ${photos[k] ? 'border-finance' : 'border-dashed border-border'}`}>
                  {photos[k] ? <img src={IMG.meter} alt={`${k} meter`} className="h-24 w-full object-cover" /> : <div className="grid h-24 place-items-center bg-page"><Camera className="h-8 w-8 text-muted" /></div>}
                  <p className="px-3 py-2 text-[15px]"><span className="text-muted">{k === 'start' ? 'Start' : 'End'}</span> <b className="tabular">{photos[k] ? h1(k === 'start' ? a.start : a.end) : 'Tap for photo'}</b></p>
                </button>
              ))}
            </div>
          </MCard>

          <MCard className="mt-4">
            <p className="text-[14px] font-semibold text-muted">Customer sign-off <span className="text-alert">*</span></p>
            <button onClick={() => setSigned(true)} className={`mt-3 grid h-28 w-full place-items-center rounded-[14px] border-2 ${signed ? 'border-finance bg-finance-tint' : 'border-dashed border-border bg-page'}`}>
              {signed ? <span className="font-[cursive] text-[26px] text-finance-ink">{a.signer}</span> : <span className="flex items-center gap-2 text-[16px] text-muted"><PenLine className="h-5 w-5" />Customer signs here</span>}
            </button>
            <button onClick={() => { setSigned(true); m.toast('Signed sheet photo attached.') }} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[12px] border-2 border-line text-[15px] font-medium"><Upload className="h-5 w-5" />Or upload signed paper sheet</button>
          </MCard>
          {!ready && <p className="mt-3 text-center text-[14px] text-alert">Add end meter photo and customer sign-off to continue.</p>}
        </>
      ) : (
        <MCard>
          {[['Date', 'Tue 19 Jan 2027'], ['Machine', `${a.asset} ${a.name}`], ['Site', a.site], ['Normal', `${h.normal.toFixed(1)} h`], ['Overtime', `${h.ot.toFixed(1)} h`], ['Standby', `${h.standby.toFixed(1)} h`], ['Breakdown', `${h.breakdown.toFixed(1)} h`], ['Meter', `${h1(a.start)} → ${h1(a.end)}`], ['Signed by', a.signer]].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-line py-3 text-[16px] last:border-b-0"><span className="text-muted">{k}</span><span className="tabular font-semibold">{v}</span></div>
          ))}
          <p className="mt-3 rounded-[12px] bg-primary-tint p-3 text-[15px] text-primary-strong">Total {total.toFixed(1)} h. After approval it is locked — changes need a correction.</p>
        </MCard>
      )}
    </MobileShell>
  )
}

export const args = {
  step: 'form',
}

export const argTypes = {
  step: { control: 'radio', options: ['form', 'review', 'done'] },
}
