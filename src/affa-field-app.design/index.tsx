import React, { useCallback, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'

import M01MyWork from '../screens/field/my-work.screen'
import M02Timesheet from '../screens/field/timesheet.screen'
import M04ReportIssue from '../screens/field/report-issue.screen'
import M06Pending from '../screens/field/pending-submissions.screen'
import OperatorQC from '../screens/field/operator-qc-test.screen'
import M03Mechanic from '../screens/field/mechanic-job.screen'

import { MobileContext, M_ROUTES, type MKey, type MobileCtx } from '../shared/affa/mobile'

/** The size every screen draws at, unless one exports its own. */
export const viewport = 'mobile'

export default function AffaFieldApp() {
  const goTo = useNavigate()
  const [lang, setLang] = useState<'en' | 'ar'>('en')
  const [toastMsg, setToast] = useState<MobileCtx['toastMsg']>(null)
  const [submitted, setSubmitted] = useState({ ts: false, issue: false, qc: false })
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t) }, [toastMsg])

  const go = useCallback((k: MKey) => goTo(M_ROUTES[k]), [goTo])
  const back = useCallback(() => goTo(-1), [goTo])
  const value: MobileCtx = {
    lang, online: true, go, back, setLang, toastMsg, submitted,
    toast: (msg: string) => setToast({ msg, id: Date.now() }),
    mark: k => setSubmitted(s => ({ ...s, [k]: true })),
  }

  const screens: Record<MKey, React.ReactNode> = {
    M01: <M01MyWork />, M02: <M02Timesheet />, M04: <M04ReportIssue />, M06: <M06Pending />, QC: <OperatorQC />, M03: <M03Mechanic />,
  }

  return (
    <MobileContext.Provider value={value}>
      <Routes>
        {(Object.keys(screens) as MKey[]).map(key => (
          <Route key={key} path={M_ROUTES[key]} element={screens[key]} />
        ))}
        <Route path="*" element={<Navigate to={M_ROUTES.M01} replace />} />
      </Routes>
    </MobileContext.Provider>
  )
}
