import React from 'react'
import { Recycle, Camera } from 'lucide-react'
import { MobileShell, MCard, BigButton, useMobile } from '../../../shared/affa/mobile'
import { useMJobs } from '../../../shared/affa/mechanicJob'
import { useJobSheet } from '../../../shared/affa/partSheets'

/** M07 · Removed parts: old parts taken off a machine, each registered so the yard can take custody. */
export default function M07Removed() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const sheet = useJobSheet('removed')
  const jobs = useMJobs().filter(j => j.stage !== 'declined')
  const removed = jobs.flatMap(j => j.removed.map(r => ({ ...r, job: j.id, asset: j.asset })))
  // The old hydraulic pump on JOB-0092 must be registered before that job can close.
  const todo = jobs.filter(j => j.id === 'JOB-0092' && !j.removed.length && !['closed', 'complete'].includes(j.stage))
  const t = (en: string, a: string) => (ar ? a : en)

  return (
    <MobileShell back title={t('Removed parts', 'القطع المفككة')} sub={m.me?.name} footer={<BigButton icon={<Camera className="h-5 w-5" />} onClick={sheet.open}>{t('Register old part', 'تسجيل قطعة قديمة')}</BigButton>}>
      <div className="space-y-3">
        {todo.map(j => (
          <MCard key={j.id} className="flex items-center gap-3 border-2 border-workshop">
            <Recycle className="h-6 w-6 shrink-0 text-workshop" />
            <div className="min-w-0 flex-1"><p className="text-[16px] font-semibold">{t('Hydraulic pump (old)', 'مضخة هيدروليكية (قديمة)')}</p><p className="text-[14px] text-muted">{j.id} · {j.asset} · {t('register it before the job can close', 'سجلها قبل إغلاق المهمة')}</p></div>
            <span className="rounded-full bg-workshop-tint px-2.5 py-1 text-[13px] font-semibold text-workshop-ink">{t('To register', 'للتسجيل')}</span>
          </MCard>
        ))}
        {removed.map(r => (
          <MCard key={r.id} className="flex items-center gap-3">
            <Recycle className="h-6 w-6 shrink-0 text-muted" />
            <div className="min-w-0 flex-1"><p className="text-[16px] font-semibold">{r.part} · <bdi>{r.kg} kg</bdi></p><p className="text-[14px] text-muted">{r.id} · {r.job} · {r.asset}</p></div>
            <span className="rounded-full bg-page px-2.5 py-1 text-[13px] font-semibold">{r.cond}</span>
          </MCard>
        ))}
        {removed.length === 0 && todo.length === 0 && <MCard className="py-10 text-center"><p className="text-[16px] font-semibold">{t('Nothing taken off yet', 'لم تُفكّك أي قطعة بعد')}</p><p className="mt-1 text-[15px] text-muted">{t('Tap Register old part when you remove one from a machine.', 'اضغط تسجيل قطعة قديمة عند فكّ قطعة من آلة.')}</p></MCard>}
      </div>
      {sheet.node}
    </MobileShell>
  )
}
