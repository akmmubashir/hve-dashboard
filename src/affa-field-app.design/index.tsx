import React, { useCallback, useEffect, useMemo, useState } from 'react'

import M01MyWork from '../screens/field/m01-my-work.screen'
import M02Timesheet from '../screens/field/m02-timesheet.screen'
import M04ReportIssue from '../screens/field/m04-report-issue.screen'
import M06Pending from '../screens/field/m06-pending-submissions.screen'
import OperatorQC from '../screens/field/operator-qc-test.screen'
import M03Mechanic from '../screens/field/m03-m05-mechanic-job.screen'

import { MobileContext, type MKey, type MobileCtx } from '../shared/affa/mobile'

/** The size every screen draws at, unless one exports its own. */
export const viewport = 'mobile'

export const args = {
  lang: 'en',
  online: true,
}

export const argTypes = {
  lang: { control: 'radio', options: ['en', 'ar'] },
  online: { control: 'boolean' },
}

export const folders = [
  { id: 'operator', name: 'Operator · Sunil Thomas', screens: ['m01-my-work', 'm02-timesheet', 'm04-report-issue', 'm06-pending-submissions', 'operator-qc-test'] },
  { id: 'mechanic', name: 'Mechanic · Anil', screens: ['m03-m05-mechanic-job'] },
]

const IDS: Record<MKey, string> = {
  M01: 'm01-my-work', M02: 'm02-timesheet', M04: 'm04-report-issue', M06: 'm06-pending-submissions', QC: 'operator-qc-test', M03: 'm03-m05-mechanic-job',
}
const BY_ID = Object.fromEntries(Object.entries(IDS).map(([k, v]) => [v, k])) as Record<string, MKey>

type Props = Partial<typeof args> & { start?: string }

export default function AffaFieldApp(props: Props) {
  const { lang: langArg, online, start } = { ...args, ...props }
  const [stack, setStack] = useState<MKey[]>([(start && BY_ID[start]) || 'M01'])
  const [lang, setLang] = useState<'en' | 'ar'>(langArg as 'en' | 'ar')
  const [toastMsg, setToast] = useState<MobileCtx['toastMsg']>(null)
  const [submitted, setSubmitted] = useState({ ts: false, issue: false, qc: false })
  useEffect(() => setLang(langArg as 'en' | 'ar'), [langArg])
  useEffect(() => { if (!toastMsg) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t) }, [toastMsg])

  const go = useCallback((k: MKey) => setStack(s => [...s, k]), [])
  const back = useCallback(() => setStack(s => (s.length > 1 ? s.slice(0, -1) : ['M01'])), [])
  const value = useMemo<MobileCtx>(() => ({
    lang, online: !!online, go, back, setLang, toastMsg, submitted,
    toast: (msg: string) => setToast({ msg, id: Date.now() }),
    mark: k => setSubmitted(s => ({ ...s, [k]: true })),
  }), [lang, online, go, back, toastMsg, submitted])

  const cur = stack[stack.length - 1]
  const screens: Record<MKey, React.ReactNode> = {
    M01: <M01MyWork />, M02: <M02Timesheet />, M04: <M04ReportIssue />, M06: <M06Pending />, QC: <OperatorQC />, M03: <M03Mechanic />,
  }
  return <MobileContext.Provider value={value}><div key={stack.length} className="h-full">{screens[cur]}</div></MobileContext.Provider>
}
