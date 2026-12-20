import React, { useState } from 'react'
import { ChevronRight, ClipboardCheck, Inbox } from 'lucide-react'
import { MobileShell, useMobile } from '../../../shared/affa/mobile'
import { HistoryList } from '../../../shared/affa/historyView'
import { OperatorAlertBanner, useOpAlerts, pendingFor } from '../../../shared/affa/operatorAlert'
import { useMJobs } from '../../../shared/affa/mechanicJob'

/** HI · Phone. Operator: Jobs, with the requests waiting for a yes and the history of finished ones. Mechanic: the history of their work. */
export default function Jobs() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const name = m.me?.name ?? 'Sunil Thomas'
  const op = m.me?.role !== 'mech'
  const alerts = pendingFor(useOpAlerts(), name)
  const tests = useMJobs().filter(j => j.stage === 'complete' && !j.sign?.operator && j.operator === name)
  const waiting = alerts.length + tests.length
  const [tab, setTab] = useState<'req' | 'history'>(op ? 'req' : 'history')

  const seg = (k: 'req' | 'history', label: string, n = 0) => (
    <button onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[14px] text-[16px] font-semibold ${tab === k ? 'bg-primary text-white' : 'bg-card text-ink ring-1 ring-line'}`}>{label}{n > 0 && <span className="tabular rounded-full bg-alert px-2 text-[12px] font-bold text-white">{n}</span>}</button>
  )
  return (
    <MobileShell title={op ? (ar ? 'الأعمال' : 'Jobs') : (ar ? 'سجل أعمالي' : 'Work history')} sub={op ? (ar ? 'الطلبات والسجل' : 'Requests and history') : name}>
      {op && <div className="mb-4 flex gap-2">{seg('req', ar ? 'الطلبات' : 'Job requests', waiting)}{seg('history', ar ? 'السجل' : 'History')}</div>}
      {tab === 'history' ? <HistoryList name={name} mobile /> : (
        <>
          <OperatorAlertBanner name={name} mobile toast={m.toast} />
          {tests.map(t => (
            <button key={t.id} onClick={() => m.go('QC')} className="mb-4 flex w-full items-center gap-3 rounded-[18px] border border-primary-line bg-primary-tint p-4 text-start">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-card text-primary"><ClipboardCheck className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">Test {t.asset} after repair</span><span className="block text-[14px] text-muted">Asked by Rajesh Kumar · {t.id}</span></span>
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          ))}
          {waiting === 0 && (
            <p className="flex flex-col items-center gap-2 rounded-[18px] bg-card px-6 py-12 text-center text-[15px] text-muted"><Inbox className="h-7 w-7 text-faint" />{ar ? 'لا طلبات الآن' : 'No job requests right now.'}<span className="text-[14px]">Moves to the workshop, service alerts and repair tests from the Workshop or Rental appear here.</span></p>
          )}
        </>
      )}
    </MobileShell>
  )
}

export const args = {}
