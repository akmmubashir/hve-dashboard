import React from 'react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { useAffa, ROLE_LABEL, type Role } from '../../../shared/affa/context'
import { HistoryList } from '../../../shared/affa/historyView'

/** HS01 · My history: everything that happened to this operator's or mechanic's work. The phone lists the same events. */
export default function MyHistory() {
  const ctx = useAffa()
  const role = (ctx.role === 'mech' ? 'mech' : 'op') as Role
  const name = ROLE_LABEL[role].person
  return (
    <Shell role={role} active="history">
      <PageHeader title="My history" sub={`${name} · moves, service alerts, jobs, tests and work days, newest first. The same list is on your phone.`} />
      <div className="max-w-3xl"><HistoryList name={name} /></div>
    </Shell>
  )
}

export const args = {}
