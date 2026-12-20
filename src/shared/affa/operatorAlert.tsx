// The red alert an operator sees, in the ERP and on the phone.
// A service alert is read and confirmed. A move to the workshop is accepted (or declined with a reason), then confirmed on arrival.
import React, { useState } from 'react'
import { TriangleAlert, Check, X, Warehouse, Truck } from 'lucide-react'
import { Button } from './ui'
import { useOpAlerts, pendingFor, ackOpAlert, stateOf, type OpAlert } from './opAlertStore'
import { respondMove, arrivedAtWorkshop } from './moveFlow'
import { collectPart } from './partFlow'

export * from './opAlertStore'

function Card({ a, mobile, toast }: { a: OpAlert; mobile: boolean; toast?: (m: string) => void }) {
  const [asking, setAsking] = useState(false)
  const [why, setWhy] = useState('')
  const state = stateOf(a)
  const say = (m: string) => toast?.(m)
  const move = a.kind === 'move'
  const part = a.kind === 'part'
  const txt = mobile ? 'text-[15px] leading-6' : 'text-[13px] leading-5'
  const size = mobile ? 'md' : 'sm'
  const accepted = move && state === 'accepted'
  return (
    <div role="alert" className={`flex gap-3 border ${accepted ? 'border-primary-line bg-primary-tint text-ink' : 'border-alert-line bg-alert-tint text-alert-ink'} ${mobile ? 'rounded-[18px] p-4' : 'rounded-[14px] px-4 py-3.5'}`}>
      {accepted ? <Truck className={`mt-0.5 shrink-0 text-primary ${mobile ? 'h-6 w-6' : 'h-5 w-5'}`} /> : <TriangleAlert className={`mt-0.5 shrink-0 text-alert ${mobile ? 'h-6 w-6' : 'h-5 w-5'}`} />}
      <div className="min-w-0 flex-1">
        <p className={`font-semibold ${mobile ? 'text-[17px]' : 'text-[14px]'}`}>{part ? `Collect ${a.partName} from the store` : accepted ? `You are taking ${a.asset} to the workshop` : move ? `${a.asset} needs to go to the workshop` : `${a.asset} is going for service`}</p>
        <p className={`mt-0.5 ${txt}`}>{accepted ? 'The truck is arranged outside the system. Go with the machine and hand it to the mechanic. Confirm when you are there.' : a.msg}</p>
        <p className={`mt-1 opacity-80 ${mobile ? 'text-[13px]' : 'text-[12px]'}`}>{a.site} · {a.ref} · from {a.by}</p>
        {part && <Button variant="primary" size={size} className="mt-3" icon={<Check className="h-4 w-4" />} onClick={() => say(collectPart(a.id))}>I have collected it</Button>}
        {!move && !part && <Button variant="danger" size={size} className="mt-3" icon={<Check className="h-4 w-4" />} onClick={() => ackOpAlert(a.id)}>I have read this</Button>}
        {move && state === 'new' && !asking && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" size={size} icon={<Check className="h-4 w-4" />} onClick={() => say(respondMove(a.id, true))}>Accept</Button>
            <Button size={size} icon={<X className="h-4 w-4" />} onClick={() => setAsking(true)}>I can’t do it</Button>
          </div>
        )}
        {move && state === 'new' && asking && (
          <div className="mt-3 space-y-2">
            <input value={why} onChange={e => setWhy(e.target.value)} placeholder="Why not? e.g. on another job until noon" className={`w-full rounded-[10px] border border-border bg-card px-3 text-ink ${mobile ? 'h-12 text-[16px]' : 'h-10 text-[14px]'}`} />
            <div className="flex gap-2"><Button size={size} onClick={() => setAsking(false)}>Back</Button><Button variant="danger" size={size} disabled={!why.trim()} onClick={() => say(respondMove(a.id, false, why))}>Send</Button></div>
          </div>
        )}
        {accepted && <Button variant="primary" size={size} className="mt-3" icon={<Warehouse className="h-4 w-4" />} onClick={() => { arrivedAtWorkshop(a.ref, a.operator); say(`${a.asset} is at the workshop. Thank you.`) }}>I have arrived with it</Button>}
      </div>
    </div>
  )
}

export function OperatorAlertBanner({ name, mobile = false, toast }: { name: string; mobile?: boolean; toast?: (m: string) => void }) {
  const mine = pendingFor(useOpAlerts(), name)
  if (!mine.length) return null
  return <div className={`space-y-3 ${mobile ? 'mb-4' : 'mb-6'}`}>{mine.map(a => <Card key={a.id} a={a} mobile={mobile} toast={toast} />)}</div>
}
