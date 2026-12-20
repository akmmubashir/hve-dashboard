import React from 'react'
import { Clock3, TriangleAlert, MapPin, ChevronRight, ClipboardCheck, CalendarClock } from 'lucide-react'
import { WorkDayCard, useWorkDay } from '../../../shared/affa/workDay'
import { MobileShell, MCard, BigButton, useMobile, assignmentOf } from '../../../shared/affa/mobile'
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
  return (
    <MobileShell title={ar ? 'عملي اليوم' : 'My work'} sub={ar ? 'مشغل · الأربعاء 20 يناير' : 'Operator · Wed 20 Jan'}
      footer={a ? <BigButton tone="danger" icon={<TriangleAlert className="h-5 w-5" />} onClick={() => m.go('M04')}>{ar ? 'الإبلاغ عن مشكلة' : 'Report an issue'}</BigButton> : undefined}>
      <OperatorAlertBanner name={me} mobile toast={m.toast} />
      {tests.map(t => (
        <button key={t.id} onClick={() => m.go('QC')} className="mb-4 flex w-full items-center gap-3 rounded-[18px] border border-primary-line bg-primary-tint p-4 text-start">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-card text-primary"><ClipboardCheck className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">{ar ? `اختبر ${t.asset} بعد الإصلاح` : `Test ${t.asset} after repair`}</span><span className="block text-[14px] text-muted">Asked by Rajesh Kumar · {t.id}</span></span>
          <ChevronRight className="h-5 w-5 rtl:rotate-180" />
        </button>
      ))}

      {!a ? <MCard className="py-10 text-center"><p className="text-[18px] font-bold">No machine today</p><p className="mt-1 text-[15px] text-muted">Salim Al Harthy assigns your next machine. It appears here.</p></MCard> : <>
        <section className="overflow-hidden rounded-[22px] bg-card shadow-[var(--shadow-soft)] ring-1 ring-line">
          <div className="relative">
            <img src={a.img} alt={`${a.asset} ${a.name}`} className="h-36 w-full object-cover" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
            <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold text-white backdrop-blur-sm ${day.end ? 'bg-black/55' : day.start ? 'bg-[#15803D]/90' : 'bg-black/55'}`}>
                <span aria-hidden className={`h-2 w-2 rounded-full ${day.end ? 'bg-white/60' : day.start ? 'animate-pulse bg-white' : 'bg-amber-300'}`} />
                {day.end ? (ar ? 'انتهى اليوم' : 'Day finished') : day.start ? (ar ? `يعمل منذ ${day.start.at}` : `Working since ${day.start.at}`) : (ar ? 'لم يبدأ بعد' : 'Not started')}
              </span>
              <span className="rounded-full bg-black/55 px-3 py-1 text-[13px] font-semibold text-white backdrop-blur-sm">{a.order}</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 p-3.5 text-white"><p className="text-[22px] font-bold leading-6">{a.asset}</p><p className="text-[15px] text-white/85">{a.name}</p></div>
          </div>
          <dl className="grid grid-cols-2 divide-x divide-line rtl:divide-x-reverse">
            <div className="flex items-start gap-2 p-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted" /><div className="min-w-0"><dt className="text-[12px] text-muted">{ar ? 'الموقع' : 'Site'}</dt><dd className="text-[14px] font-semibold leading-5">{a.site}</dd></div></div>
            <div className="flex items-start gap-2 p-3"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-muted" /><div className="min-w-0"><dt className="text-[12px] text-muted">{ar ? 'الوردية' : 'Shift'}</dt><dd className="text-[14px] font-semibold leading-5"><bdi className="tabular whitespace-nowrap">07:00 – 17:00</bdi></dd><dd className="truncate text-[12px] text-muted">{a.customer}</dd></div></div>
          </dl>
        </section>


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
