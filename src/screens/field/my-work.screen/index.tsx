import React from 'react'
import { Clock3, TriangleAlert, Gauge, MapPin, ChevronRight, ClipboardCheck, CalendarClock } from 'lucide-react'
import { WorkDayCard, useWorkDay } from '../../../shared/affa/workDay'
import { MobileShell, MCard, useMobile, assignmentOf } from '../../../shared/affa/mobile'
import { useMJobs } from '../../../shared/affa/mechanicJob'
import { OperatorAlertBanner } from '../../../shared/affa/operatorAlert'

type Props = Partial<typeof args>

export default function M01MyWork(_props: Props) {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const a = assignmentOf(m.me)
  const me = m.me?.name ?? 'Sunil Thomas'
  // Machines repaired and waiting for this operator's test.
  const day = useWorkDay(me, a?.asset ?? '')
  const tests = useMJobs().filter(j => j.stage === 'complete' && !j.sign?.operator && j.operator === me)
  const actions = [
    { key: 'hours', label: ar ? 'ساعاتي' : 'My hours', Icon: Clock3, to: 'M02' as const, cls: 'border-2 border-line bg-card text-ink' },
    { key: 'issue', label: ar ? 'الإبلاغ عن مشكلة' : 'Report issue', Icon: TriangleAlert, to: 'M04' as const, cls: 'bg-[#B91C1C] text-white' },
    { key: 'sent', label: ar ? 'المرسل' : 'Sent', Icon: Gauge, to: 'M06' as const, cls: 'border-2 border-line bg-card text-ink' },
  ]
  return (
    <MobileShell title={ar ? 'عملي اليوم' : 'My work'} sub={ar ? 'مشغل · الأربعاء 20 يناير' : 'Operator · Wed 20 Jan'}>
      <OperatorAlertBanner name={me} mobile toast={m.toast} />
      {tests.map(t => (
        <button key={t.id} onClick={() => m.go('QC')} className="mb-4 flex w-full items-center gap-3 rounded-[18px] border border-primary-line bg-primary-tint p-4 text-start">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-card text-primary"><ClipboardCheck className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{ar ? `اختبر ${t.asset} بعد الإصلاح` : `Test ${t.asset} after repair`}</span><span className="block text-[14px] text-muted">Asked by Rajesh Kumar · {t.id}</span></span>
          <ChevronRight className="h-5 w-5 rtl:rotate-180" />
        </button>
      ))}

      {!a ? <MCard className="py-10 text-center"><p className="text-[18px] font-bold">No machine today</p><p className="mt-1 text-[15px] text-muted">Salim Al Harthy assigns your next machine. It appears here.</p></MCard> : <>
        <section className="relative overflow-hidden rounded-[22px] bg-card shadow-[var(--shadow-soft)] ring-1 ring-line">
          <img src={a.img} alt={`${a.asset} ${a.name}`} className="h-44 w-full object-cover" />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3"><span className="rounded-full bg-black/55 px-3 py-1 text-[13px] font-semibold text-white backdrop-blur-sm">{day.end ? 'Day finished' : day.start ? `Working since ${day.start.at}` : ar ? 'مهمة اليوم' : 'Today’s assignment'}</span><span className="rounded-full bg-black/55 px-3 py-1 text-[13px] font-semibold text-white backdrop-blur-sm">{a.order}</span></div>
          <div className="p-4">
            <p className="text-[24px] font-bold leading-7">{a.asset} · {a.name}</p>
            <p className="mt-2 flex items-center gap-1.5 text-[16px]"><MapPin className="h-4 w-4 shrink-0 text-muted" />{a.site}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[16px]"><Clock3 className="h-4 w-4 shrink-0 text-muted" /><bdi className="tabular whitespace-nowrap">07:00 – 17:00</bdi></p>
            <p className="mt-2 text-[14px] text-muted">{a.customer}</p>
          </div>
        </section>

        <div className="mt-4 grid grid-cols-3 gap-3">
          {actions.map(x => <button key={x.key} onClick={() => m.go(x.to)} className={`flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-[18px] px-2 text-center text-[14px] font-semibold leading-4 transition-transform active:scale-[0.97] ${x.cls}`}><x.Icon className="h-6 w-6" />{x.label}</button>)}
        </div>

        <div className="mt-4"><WorkDayCard mobile operator={me} asset={a.asset} online={m.online} toast={m.toast} onReport={() => m.go('M04')} /></div>

        <MCard className="mt-4 flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-rental-tint text-rental"><CalendarClock className="h-5 w-5" /></span>
          <div className="min-w-0"><p className="text-[16px] font-bold">Thu 21 Jan</p><p className="text-[14px] text-muted">{`Next: ${a.asset} · same site`}</p></div>
        </MCard>
      </>}
    </MobileShell>
  )
}

export const args = {
  pending: 3,
}

export const argTypes = {
  pending: { control: 'number' },
}
