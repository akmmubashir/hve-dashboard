import React, { useCallback, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'

import M01MyWork from '../screens/field/my-work.screen'
import M02Timesheet from '../screens/field/timesheet.screen'
import M04ReportIssue from '../screens/field/report-issue.screen'
import M06Pending from '../screens/field/pending-submissions.screen'
import OperatorQC from '../screens/field/operator-qc-test.screen'
import M00SignIn from '../screens/field/sign-in.screen'
import M05Parts from '../screens/field/parts.screen'
import M07Removed from '../screens/field/removed-parts.screen'
import { flushOutbox } from '../shared/affa/outbox'
import { usePeople, type Person } from '../shared/affa/people'
import M03Mechanic from '../screens/field/mechanic-job.screen'
import MMe from '../screens/field/me.screen'
import MHours from '../screens/field/my-hours.screen'
import MActivity from '../screens/field/activity.screen'
import MHistory from '../screens/field/history.screen'

import { MobileContext, M_ROUTES, type MKey, type MobileCtx } from '../shared/affa/mobile'

/** The size every screen draws at, unless one exports its own. */
export const viewport = 'mobile'

const ME = 'affa:field-user'
const savedId = () => { try { return sessionStorage.getItem(ME) } catch { return null } }

export default function AffaFieldApp() {
  const goTo = useNavigate()
  const [lang, setLang] = useState<'en' | 'ar'>('en')
  const [toastMsg, setToast] = useState<MobileCtx['toastMsg']>(null)
  const [submitted, setSubmitted] = useState({ ts: false, issue: false, qc: false })
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t) }, [toastMsg])

  const people = usePeople()
  const [myId, setMyId] = useState<string | null>(savedId)
  // Someone deactivated in the office is signed out of the phone as well.
  const me = people.find(p => p.id === myId && p.status !== 'disabled') ?? null
  const signIn = useCallback((p: Person) => {
    try { sessionStorage.setItem(ME, p.id) } catch { /* storage unavailable */ }
    setMyId(p.id); setSubmitted({ ts: false, issue: false, qc: false })
    goTo(M_ROUTES[p.role === 'mech' ? 'M03' : 'M01'])
  }, [goTo])
  const signOut = useCallback(() => {
    try { sessionStorage.removeItem(ME) } catch { /* storage unavailable */ }
    setMyId(null); goTo(M_ROUTES.IN)
  }, [goTo])
  const go = useCallback((k: MKey) => goTo(M_ROUTES[k]), [goTo])
  const back = useCallback(() => goTo(-1), [goTo])
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    // Reports saved without a signal go to the office as soon as the phone is back online.
    const sync = () => { setOnline(navigator.onLine); if (navigator.onLine) { const sent = flushOutbox(); if (sent.length) setToast({ msg: `Back online. Sent to the office: ${sent.join(', ')}.`, id: Date.now() }) } }
    sync()
    window.addEventListener('online', sync); window.addEventListener('offline', sync)
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync) }
  }, [])
  const value: MobileCtx = {
    me, signIn, signOut,
    lang, online, go, back, setLang, toastMsg, submitted,
    toast: (msg: string) => setToast({ msg, id: Date.now() }),
    mark: k => setSubmitted(s => ({ ...s, [k]: true })),
  }

  const screens: Record<MKey, React.ReactNode> = {
    M01: <M01MyWork />, M02: <M02Timesheet />, M04: <M04ReportIssue />, M06: <M06Pending />, QC: <OperatorQC />, M03: <M03Mechanic />, M05: <M05Parts />, ME: <MMe />, NT: <MActivity />, HI: <MHistory />, HRS: <MHours />, M07: <M07Removed />, IN: <M00SignIn />,
  }

  const home: MKey = !me ? 'IN' : me.role === 'mech' ? 'M03' : 'M01'
  const allowed = (k: MKey) => (!me ? k === 'IN' : me.role === 'mech' ? ['M03', 'M05', 'M07', 'HRS', 'ME', 'NT', 'HI'].includes(k) : !['M03', 'M05', 'M07', 'HRS', 'IN'].includes(k))

  return (
    <MobileContext.Provider value={value}>
      <Routes>
        {(Object.keys(screens) as MKey[]).map(key => (
          <Route key={key} path={M_ROUTES[key]} element={allowed(key) ? screens[key] : <Navigate to={M_ROUTES[home]} replace />} />
        ))}
        <Route path="*" element={<Navigate to={M_ROUTES[home]} replace />} />
      </Routes>
    </MobileContext.Provider>
  )
}
