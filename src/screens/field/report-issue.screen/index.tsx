import React, { useState } from 'react'
import { Camera, Send, ShieldAlert, ShieldCheck, CircleCheck, Phone, Plus, CloudOff } from 'lucide-react'
import { MobileShell, BigButton, MCard, useMobile, assignmentOf } from '../../../shared/affa/mobile'
import { IMG } from '../../../shared/affa/data'
import { submitReport } from '../../../shared/affa/outbox'

type Props = Partial<typeof args>

const FAULTS = ['Oil / hydraulic leak', 'Engine', 'Brakes', 'Tyres / tracks', 'Electrical', 'Noise / vibration', 'Accident damage', 'Other']

export default function M04ReportIssue(props: Props) {
  const { sent: sentArg } = { ...args, ...props }
  const m = useMobile()
  const ar = m.lang === 'ar'
  const a = assignmentOf(m.me)!
  const [note, setNote] = useState('')
  const [job, setJob] = useState(a.job)
  const [faults, setFaults] = useState<string[]>([])
  const [photos, setPhotos] = useState(0)
  const [safe, setSafe] = useState<'safe' | 'unsafe' | null>(null)
  const [sent, setSent] = useState(sentArg)

  if (sent) {
    return (
      <MobileShell back title={m.online ? (ar ? 'تم إرسال البلاغ' : 'Issue sent') : (ar ? 'محفوظ على الهاتف' : 'Saved on this phone')} sub={`${a.asset} · 20 Jan 10:48`}>
        <MCard className="text-center">
          {m.online ? <CircleCheck className="mx-auto h-14 w-14 text-finance" /> : <CloudOff className="mx-auto h-14 w-14 text-workshop" />}
          <p className="mt-3 text-[22px] font-bold">{m.online ? (ar ? `استلمته الورشة — ${job}` : `Received by Workshop · ${job}`) : (ar ? 'لم يُستلم بعد' : 'Not received yet')}</p>
          <p className="mt-1 text-[16px] text-muted">{m.online ? 'Rajesh Kumar and Salim Al Harthy are notified.' : 'Local ID M-7740 · 10:48. It sends by itself when signal returns. Call the workshop now if the machine is unsafe.'} {safe === 'unsafe' ? 'Machine is marked Unsafe: stop work and wait for the workshop. Do not try to repair it.' : 'Keep working; the workshop will inspect.'}</p>
        </MCard>
        <div className="mt-4 space-y-3">
          <BigButton tone="white" icon={<Phone className="h-5 w-5" />} onClick={() => m.toast('Calling Rajesh Kumar…')}>Call workshop</BigButton>
          <BigButton onClick={() => m.go('M01')}>Back to my work</BigButton>
        </div>
      </MobileShell>
    )
  }

  return (
    <MobileShell back title={ar ? 'الإبلاغ عن مشكلة' : 'Report issue'} sub={`${a.asset} · ${a.site} · 10:46`}
      footer={<BigButton tone="danger" disabled={!faults.length || !safe || !photos} icon={<Send className="h-5 w-5" />} onClick={() => {
        const id = submitReport({ kind: 'issue', job: a.job, asset: a.asset, faults, note, unsafe: safe === 'unsafe', by: m.me?.name ?? 'Sunil Thomas' }, m.online)
        if (id) setJob(id)
        m.mark('issue'); setSent(true) }}>{ar ? 'إرسال إلى الورشة' : 'Send to workshop'}</BigButton>}>
      <MCard>
        <p className="text-[14px] font-semibold text-muted">What is wrong? <span className="text-alert">*</span></p>
        <div className="mt-3 flex flex-wrap gap-2">
          {FAULTS.map(f => {
            const on = faults.includes(f)
            return <button key={f} onClick={() => setFaults(x => (on ? x.filter(y => y !== f) : [...x, f]))} className={`min-h-12 rounded-full border-2 px-4 text-[15px] font-medium ${on ? 'border-primary bg-primary text-white' : 'border-line bg-white'}`}>{f}</button>
          })}
        </div>
      </MCard>

      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Photos <span className="text-alert">*</span></p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {Array.from({ length: photos }).map((_, i) => <img key={i} src={i % 2 ? IMG.backhoe : IMG.leak} alt={`Issue photo ${i + 1}`} className="aspect-square w-full rounded-[12px] object-cover" />)}
          {photos < 6 && <button onClick={() => setPhotos(p => p + 1)} className="grid aspect-square place-items-center rounded-[12px] border-2 border-dashed border-border bg-page" aria-label="Add photo"><span className="flex flex-col items-center gap-1 text-[13px] text-muted"><Camera className="h-7 w-7" /><Plus className="h-4 w-4" /></span></button>}
        </div>
      </MCard>

      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Is it safe to keep working? <span className="text-alert">*</span></p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button onClick={() => setSafe('safe')} className={`flex min-h-16 items-center justify-center gap-2 rounded-[14px] border-2 text-[17px] font-semibold ${safe === 'safe' ? 'border-[#15803D] bg-finance-tint text-finance-ink' : 'border-line'}`}><ShieldCheck className="h-6 w-6" />{ar ? 'آمن' : 'Safe'}</button>
          <button onClick={() => setSafe('unsafe')} className={`flex min-h-16 items-center justify-center gap-2 rounded-[14px] border-2 text-[17px] font-semibold ${safe === 'unsafe' ? 'border-[#B91C1C] bg-alert-tint text-[#991B1B]' : 'border-line'}`}><ShieldAlert className="h-6 w-6" />{ar ? 'غير آمن' : 'Unsafe'}</button>
        </div>
        {safe === 'unsafe' && <p className="mt-3 rounded-[12px] bg-alert-tint p-3 text-[15px] font-medium text-[#991B1B]">Stop the machine now. Nobody may use it until the workshop clears it.</p>}
      </MCard>

      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Notes (optional)</p>
        <textarea value={note} onChange={e => setNote(e.target.value)} className="mt-2 h-24 w-full rounded-[12px] border-2 border-line p-3 text-[16px] outline-none focus:border-primary" />
      </MCard>
    </MobileShell>
  )
}

export const args = {
  sent: false,
}

export const argTypes = {
  sent: { control: 'boolean' },
}
