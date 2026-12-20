import React from 'react'
import { CircleCheck, Hourglass, Undo2, Lock, Play, Gauge, Clock3 } from 'lucide-react'
import { MobileShell, MCard, useMobile, assignmentOf } from '../../../shared/affa/mobile'
import { useStore } from '../../../shared/affa/store'
import { tsStore } from '../../../shared/affa/rentalStores'
import { useWorkDay, DAY_INFO, PAST_SHEETS } from '../../../shared/affa/workDay'

type Props = Partial<typeof args>

const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const STATUS = {
  approved: { label: 'Approved', cls: 'bg-finance-tint text-finance-ink', Icon: CircleCheck },
  locked: { label: 'Locked', cls: 'bg-finance-tint text-finance-ink', Icon: Lock },
  pending: { label: 'Waiting for Rental', cls: 'bg-workshop-tint text-workshop-ink', Icon: Hourglass },
  disputed: { label: 'Sent back', cls: 'bg-alert-tint text-alert-ink', Icon: Undo2 },
} as const

/** M02 · Timesheet: today's sheet as the day flow fills it, and the earlier shifts with what Rental decided. */
export default function M02Timesheet(_props: Props) {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const me = m.me?.name ?? 'Sunil Thomas'
  const a = assignmentOf(m.me)
  const info = DAY_INFO[me]
  const day = useWorkDay(me, a?.asset ?? '')
  const decided = useStore(tsStore)[info?.ts ?? '']
  const past = PAST_SHEETS[me] ?? []
  const total = (day.normal ?? 0) + (day.ot ?? 0)
  const todayState = !a ? null : day.end ? (decided === 'approved' ? 'approved' : decided === 'rejected' || decided === 'correction' ? 'disputed' : 'pending') : null
  const weekDone = past.filter(x => x.wk).reduce((s, x) => s + x.h, 0) + (day.end ? total : 0)

  return (
    <MobileShell back title={ar ? 'سجل الدوام' : 'Timesheet'} sub={ar ? 'ساعاتي والعدادات' : 'My hours and meter readings'}>
      {!a ? <MCard className="py-10 text-center"><p className="text-[18px] font-bold">No machine today</p><p className="mt-1 text-[15px] text-muted">Your timesheet starts when you have a machine.</p></MCard> : <>
        <section className="rounded-[22px] border border-line/70 bg-card p-4 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between gap-2">
            <div><p className="text-[13px] font-semibold text-muted">{ar ? 'اليوم' : 'Today'} · Wed 20 Jan</p><p className="text-[19px] font-bold">{a.asset} · {info?.ts}</p></div>
            {todayState ? <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ${STATUS[todayState].cls}`}>{React.createElement(STATUS[todayState].Icon, { className: 'h-4 w-4' })}{STATUS[todayState].label}</span>
              : <span className="rounded-full bg-page px-3 py-1 text-[13px] font-semibold text-muted">{day.start ? 'In progress' : 'Not started'}</span>}
          </div>
          {day.end && day.start ? (
            <>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[['Normal', day.normal ?? 0], ['Overtime', day.ot ?? 0], ['Total', total]].map(([k, v]) => <div key={String(k)} className="rounded-[12px] bg-page p-2.5"><p className="text-[12px] text-muted">{k}</p><p className="tabular text-[18px] font-bold">{fmt(v as number)} h</p></div>)}
              </div>
              <p className="mt-3 flex items-center gap-2 text-[14px] text-muted"><Gauge className="h-4 w-4" />Meter <b className="tabular text-ink">{fmt(day.start.meter)}</b> to <b className="tabular text-ink">{fmt(day.end.meter)} h</b> · {day.start.at} to {day.end.at}</p>
              {day.offline && <p className="mt-2 rounded-[10px] bg-workshop-tint p-2.5 text-[13px] text-workshop-ink">Saved on this phone. It goes to Rental when the signal is back.</p>}
            </>
          ) : (
            <p className="mt-3 flex items-start gap-2 text-[15px] text-muted"><Play className="mt-0.5 h-4 w-4 shrink-0" />{day.start ? `Working since ${day.start.at}. Finish work on My work to send today’s hours and the end meter.` : 'Start work on My work: check the machine, read the meter, then start. Your hours are sent when you finish.'}</p>
          )}
          <button onClick={() => m.go('M01')} className="mt-3 min-h-12 w-full rounded-[14px] border-2 border-line bg-page text-[16px] font-semibold">{day.end ? 'Back to my work' : 'Go to my work'}</button>
        </section>

        <div className="mt-4 flex items-center gap-3 rounded-[18px] bg-card p-3.5 ring-1 ring-line">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary-tint text-primary"><Clock3 className="h-5 w-5" /></span>
          <div><p className="tabular text-[22px] font-bold leading-6">{fmt(weekDone)} h</p><p className="text-[13px] text-muted">{ar ? 'ساعات الأسبوع المسجلة' : 'Hours on sheets this week'}</p></div>
        </div>

        <h3 className="mb-1.5 mt-5 text-[13px] font-semibold text-muted">{ar ? 'الأيام السابقة' : 'Earlier shifts'}</h3>
        {past.length === 0 ? <MCard className="text-center text-[15px] text-muted">No earlier sheets yet.</MCard> : (
          <ul className="divide-y divide-line overflow-hidden rounded-[18px] border border-line/70 bg-card">
            {past.map(s => {
              const st = STATUS[s.st]
              return (
                <li key={s.id} className="flex items-center gap-3 px-3.5 py-3">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${st.cls}`}>{React.createElement(st.Icon, { className: 'h-5 w-5' })}</span>
                  <span className="min-w-0 flex-1"><span className="block text-[16px] font-semibold">{s.date} · {s.machine}</span><span className="block text-[13px] text-muted">{s.id} · {st.label}</span></span>
                  <span className="tabular text-[17px] font-bold">{fmt(s.h)} h</span>
                </li>
              )
            })}
          </ul>
        )}
      </>}
    </MobileShell>
  )
}

export const args = {}
