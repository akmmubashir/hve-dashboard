import React from 'react'
import { MobileShell, useMobile } from '../../../shared/affa/mobile'
import { HistoryList } from '../../../shared/affa/historyView'

/** HI · Phone: the history of my work (work days, moves, service alerts, jobs, tests), newest first. */
export default function WorkHistory() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const name = m.me?.name ?? 'Sunil Thomas'
  return (
    <MobileShell title={ar ? 'سجل أعمالي' : 'Work history'} sub={name}>
      <HistoryList name={name} mobile />
    </MobileShell>
  )
}

export const args = {}
