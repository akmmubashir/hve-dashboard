import React from 'react'
import { Timer } from 'lucide-react'
import { MobileShell, MCard, useMobile } from '../../../shared/affa/mobile'
import { useMJobs, fmtH, STAGE_LABEL } from '../../../shared/affa/mechanicJob'
import { WeekChart, MECH_WEEK } from '../../../shared/affa/fieldKit'

/** HRS: a mechanic's hours. Labour is timed on the job, so this page only shows what the timers logged. */
export default function MHours() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const jobs = useMJobs().filter(j => j.stage !== 'declined' && (!m.me || m.me.key === 'anil'))
  const t = (en: string, a: string) => (ar ? a : en)
  return (
    <MobileShell title={t('My hours', 'ساعاتي')} sub={t('Wed 20 Jan · from job timers', 'من مؤقتات المهام')}>
      <MCard>
        <p className="text-[14px] font-semibold text-muted">{t('This week', 'هذا الأسبوع')}</p>
        <p className="tabular text-[36px] font-bold leading-10">41 h</p>
        <p className="text-[14px] text-muted">{t('Today 8.5 h planned of a 9 h shift', 'اليوم 8.5 ساعة مخطط من 9')}</p>
        <div className="mt-4"><WeekChart days={MECH_WEEK} max={10} limit={9} color="#D97706" /></div>
        <p className="mt-3 text-[13px] text-muted">{t('Thursday is planned, not logged yet.', 'الخميس مخطط ولم يسجل بعد.')}</p>
      </MCard>
      <p className="mb-2 mt-5 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{t('Time on jobs', 'الوقت على المهام')}</p>
      {jobs.length === 0 ? <MCard className="py-8 text-center text-[15px] text-muted">{t('No jobs yet.', 'لا توجد مهام بعد.')}</MCard> : (
        <div className="space-y-3">{jobs.map(j => (
          <MCard key={j.id} className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-workshop-tint text-workshop"><Timer className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-semibold">{j.id} · {j.asset}</p><p className="truncate text-[14px] text-muted">{j.work} · {STAGE_LABEL[j.stage]}</p></div>
            <span className="tabular shrink-0 text-[17px] font-bold">{fmtH(j.minutes)}</span>
          </MCard>
        ))}</div>
      )}
    </MobileShell>
  )
}
