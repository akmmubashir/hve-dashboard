import React from 'react'
import { Clock3, TriangleAlert, Gauge, MapPin, ChevronRight, ClipboardCheck, Inbox, CalendarClock } from 'lucide-react'
import { DailyCheck } from '../../../shared/affa/dailyCheck'
import { MobileShell, BigButton, MCard, useMobile, assignmentOf } from '../../../shared/affa/mobile'
import { useMJobs } from '../../../shared/affa/mechanicJob'

type Props = Partial<typeof args>

export default function M01MyWork(props: Props) {
  const { pending } = { ...args, ...props }
  const m = useMobile()
  const ar = m.lang === 'ar'
  const a = assignmentOf(m.me)
  const me = m.me?.name ?? 'Sunil Thomas'
  // Machines repaired and waiting for this operator's test.
  const tests = useMJobs().filter(j => j.stage === 'complete' && j.operator === me)
  const count = (a ? pending : 0) + (m.submitted.ts ? 1 : 0) + (m.submitted.issue ? 1 : 0)
  return (
    <MobileShell title={ar ? 'عملي اليوم' : 'My work'} sub={ar ? `${me} · مشغل` : `${me} · Operator · Wed 20 Jan`}>
      {!a ? <MCard className="py-10 text-center"><p className="text-[18px] font-bold">No machine today</p><p className="mt-1 text-[15px] text-muted">Salim Al Harthy assigns your next machine. It appears here.</p></MCard> : <>
      <MCard className="overflow-hidden !p-0">
        <img src={a.img} alt={`${a.asset} ${a.name}`} className="h-36 w-full object-cover" />
        <div className="p-4">
          <p className="text-[13px] font-semibold text-rental">{ar ? 'مهمة اليوم' : 'Today’s assignment'}</p>
          <p className="mt-0.5 text-[24px] font-bold">{a.asset} · {a.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[16px]"><MapPin className="h-4 w-4 text-muted" />{a.site}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[16px]"><Clock3 className="h-4 w-4 text-muted" /><span className="tabular">07:00 – 17:00</span></p>
          <p className="mt-2 text-[14px] text-muted">{a.customer} · {a.order}</p>
        </div>
      </MCard>

      <div className="mt-4"><DailyCheck mobile asset={a.asset} onReport={() => m.go('M04')} onSent={b => m.toast(b ? 'Check sent. The Workshop is told.' : 'Check sent. All fine.')} /></div>

      <div className="mt-4 space-y-3">
        <BigButton icon={<Clock3 className="h-6 w-6" />} onClick={() => m.go('M02')}>{ar ? 'إرسال الساعات' : 'Submit hours'}</BigButton>
        <BigButton tone="danger" icon={<TriangleAlert className="h-6 w-6" />} onClick={() => m.go('M04')}>{ar ? 'الإبلاغ عن مشكلة' : 'Report issue'}</BigButton>
        <BigButton tone="white" icon={<Gauge className="h-6 w-6" />} onClick={() => m.go('M02')}>{ar ? 'قراءة العداد' : 'Meter reading'}</BigButton>
      </div>
      </>}

      {tests.map(t => (
        <MCard key={t.id} className="mt-4 border-primary-line bg-primary-tint">
          <button onClick={() => m.go('QC')} className="flex w-full items-center gap-3 text-start">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-card text-primary"><ClipboardCheck className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">Test {t.asset} after repair</span><span className="block text-[14px] text-muted">Asked by Rajesh Kumar · {t.id}</span></span>
            <ChevronRight className="h-5 w-5 rtl:rotate-180" />
          </button>
        </MCard>
      ))}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={() => m.go('M06')} className="rounded-[18px] border border-line bg-card p-4 text-start">
          <Inbox className="h-6 w-6 text-workshop" />
          <p className="tabular mt-2 text-[24px] font-bold">{count}</p>
          <p className="text-[14px] text-muted">{ar ? 'بانتظار الإرسال' : 'Pending submissions'}</p>
        </button>
        <div className="rounded-[18px] border border-line bg-card p-4">
          <CalendarClock className="h-6 w-6 text-rental" />
          <p className="mt-2 text-[16px] font-bold">Thu 21 Jan</p>
          <p className="text-[14px] text-muted">{a ? `Next: ${a.asset} · same site` : 'Nothing planned'}</p>
        </div>
      </div>
    </MobileShell>
  )
}

export const args = {
  pending: 3,
}

export const argTypes = {
  pending: { control: 'number' },
}
