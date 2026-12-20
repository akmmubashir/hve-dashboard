// Operator alerts: when a machine on hire is going for service, the operator on it is told.
// A machine with no operator gets one assigned first, and the alert goes to that person.
import React from 'react'
import { TriangleAlert, Check } from 'lucide-react'
import { createStore, useStore, nextNo } from './store'
import { OPERATORS } from './rentalData'
import { Button } from './ui'

export type OpAlert = { id: string; kind?: 'service' | 'move'; asset: string; operator: string; site: string; msg: string; ref: string; by: string; at: string; seen: boolean }
export const opAlertStore = createStore<OpAlert[]>([], 'opAlerts')
export const useOpAlerts = () => useStore(opAlertStore)

/** The operator working on a machine today, if there is one. */
export const operatorOn = (asset: string) => OPERATORS.find(o => o.machine === asset && o.status !== 'leave')

export function sendOperatorAlert(a: { asset: string; operator: string; site: string; svc: string; ref: string; by: string; assigned: boolean }) {
  const msg = `The ${a.svc} is booked. ${a.assigned ? 'You are assigned to this machine until the service is done. ' : ''}Stop work at the end of this shift, keep the machine clear for the mechanic, and wait for the Workshop to say it is back. Do not start a new shift on it.`
  const rec: OpAlert = { id: nextNo('OPA', 1), asset: a.asset, operator: a.operator, site: a.site, msg, ref: a.ref, by: a.by, at: 'Today', seen: false }
  opAlertStore.set(x => [rec, ...x])
  return rec
}
/** The operator who takes a machine to the workshop. The truck and driver are outside the system. */
export function sendMoveAlert(a: { asset: string; operator: string; site: string; ref: string; by: string }) {
  const msg = `Take ${a.asset} to the workshop. The truck is arranged outside the system: go with the machine and hand it to the mechanic when it arrives.`
  const rec: OpAlert = { id: nextNo('OPA', 1), kind: 'move', asset: a.asset, operator: a.operator, site: a.site, msg, ref: a.ref, by: a.by, at: 'Today', seen: false }
  opAlertStore.set(x => [rec, ...x])
  return rec
}
export const ackOpAlert = (id: string) => opAlertStore.set(x => x.map(a => (a.id === id ? { ...a, seen: true } : a)))
export const pendingFor = (list: OpAlert[], name: string) => list.filter(a => a.operator === name && !a.seen)

/** The red alert an operator sees, in the ERP and on the phone, until they confirm it. */
export function OperatorAlertBanner({ name, mobile = false }: { name: string; mobile?: boolean }) {
  const mine = pendingFor(useOpAlerts(), name)
  if (!mine.length) return null
  return (
    <div className={`space-y-3 ${mobile ? 'mb-4' : 'mb-6'}`}>
      {mine.map(a => (
        <div key={a.id} role="alert" className={`flex gap-3 border border-alert-line bg-alert-tint text-alert-ink ${mobile ? 'rounded-[18px] p-4' : 'rounded-[14px] px-4 py-3.5'}`}>
          <TriangleAlert className={`mt-0.5 shrink-0 text-alert ${mobile ? 'h-6 w-6' : 'h-5 w-5'}`} />
          <div className="min-w-0 flex-1">
            <p className={`font-semibold ${mobile ? 'text-[17px]' : 'text-[14px]'}`}>{a.kind === 'move' ? `${a.asset} goes to the workshop` : `${a.asset} is going for service`}</p>
            <p className={`mt-0.5 ${mobile ? 'text-[15px] leading-6' : 'text-[13px] leading-5'}`}>{a.msg}</p>
            <p className={`mt-1 text-alert-ink/80 ${mobile ? 'text-[13px]' : 'text-[12px]'}`}>{a.site} · {a.ref} · from {a.by}</p>
            <Button variant="danger" size={mobile ? 'md' : 'sm'} className="mt-3" icon={<Check className="h-4 w-4" />} onClick={() => ackOpAlert(a.id)}>I have read this</Button>
          </div>
        </div>
      ))}
    </div>
  )
}
