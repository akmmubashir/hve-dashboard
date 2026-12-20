import React, { useState } from 'react'
import { Check, X, PenLine, ShieldCheck, RotateCcw, Phone, ShieldAlert } from 'lucide-react'
import { MobileShell, BigButton, MCard, useMobile } from '../../../shared/affa/mobile'
import { useMJobs, signTest, failTest } from '../../../shared/affa/mechanicJob'
import { vehicleStore } from '../../../shared/affa/registry'
import { sendFieldEvent } from '../../../shared/affa/fieldBridge'

type Props = Partial<typeof args>

const CHECKS_OF: Record<string, string[]> = {
  EX: ['Lift boom with full bucket', 'No oil leak after 30 minutes', 'Swing and travel work normally', 'Pressure gauge in green zone', 'Guards and covers fitted'],
  FL: ['Lift 5T to full height', 'Mast moves without jerks', 'Brakes hold on the ramp', 'No oil leak after 30 minutes', 'Guards and covers fitted'],
}
const OTHER = ['Runs 30 minutes without a fault', 'No oil or fuel leak', 'Brakes and steering work', 'Controls respond normally', 'Guards and covers fitted']

export default function OperatorQC(props: Props) {
  const { result: resultArg } = { ...args, ...props }
  const m = useMobile()
  const me = m.me?.name ?? 'Mohammed Al Rashdi'
  // Fixed when the screen opens, so it still shows this job after the result is sent.
  const [j] = useState(useMJobs().find(x => x.stage === 'complete' && !x.sign?.operator && (x.operator === me || !m.me)))
  const CHECKS = CHECKS_OF[j?.asset.split('-')[0] ?? ''] ?? OTHER
  const asset = j?.asset ?? '', name = vehicleStore.get().find(v => v.id === asset)
  const [checks, setChecks] = useState<(boolean | null)[]>(CHECKS.map(() => null))
  const [signed, setSigned] = useState(false)
  const [result, setResult] = useState<'none' | 'approved' | 'rejected'>(resultArg as 'none' | 'approved' | 'rejected')
  // True when the Workshop Manager had already signed, so this signature approved the job.
  const [both, setBoth] = useState(false)
  const done = checks.every(c => c !== null)
  const fail = checks.some(c => c === false)

  if (!j) return <MobileShell back title="Test after repair" sub={me}><MCard className="py-10 text-center"><p className="text-[18px] font-bold">Nothing to test</p><p className="mt-1 text-[15px] text-muted">Rajesh asks you when a repair is done. You and he both sign.</p></MCard></MobileShell>

  if (result !== 'none') {
    const ok = result === 'approved'
    return (
      <MobileShell back title={ok ? (both ? `${asset} approved` : 'You signed') : `${asset} rejected`} sub={`${j.id} · quality check`}>
        <MCard className="text-center">
          {ok ? <ShieldCheck className="mx-auto h-14 w-14 text-finance" /> : <RotateCcw className="mx-auto h-14 w-14 text-alert" />}
          <p className="mt-3 text-[22px] font-bold">{ok ? (both ? 'Ready for rental' : 'Waiting for Rajesh Kumar') : 'Sent back to inspection'}</p>
          <p className="mt-1 text-[16px] text-muted">{ok ? (both ? 'Both signatures are in. Rental is told, and you can start work when the Rental team confirms.' : 'The Workshop Manager signs too. The machine stays blocked until that is done.') : 'The mechanic inspects it again. Do not operate this machine.'}</p>
        </MCard>
        <BigButton className="mt-4" onClick={() => m.go('M01')}>Back to my work</BigButton>
      </MobileShell>
    )
  }

  return (
    <MobileShell back title={`Test ${asset} after repair`} sub={`${me} · ${j.site}`}
      footer={
        <div className="grid grid-cols-2 gap-3">
          <BigButton tone="danger" disabled={!done || !fail} icon={<X className="h-5 w-5" />} onClick={() => { m.mark('qc'); failTest(j.id, `${me}: ${CHECKS.filter((_, i) => checks[i] === false).join(', ')} failed`); sendFieldEvent({ kind: 'qc', id: j.id, asset, result: 'fail', operator: me }); setResult('rejected') }}>{m.lang === 'ar' ? 'رفض' : 'Reject'}</BigButton>
          <BigButton tone="success" disabled={!done || fail || !signed} icon={<Check className="h-5 w-5" />} onClick={() => { m.mark('qc'); setBoth(signTest(j.id, 'operator', me)); sendFieldEvent({ kind: 'qc', id: j.id, asset, result: 'pass', operator: me }); setResult('approved') }}>{m.lang === 'ar' ? 'موافقة' : 'Approve'}</BigButton>
        </div>
      }>
      <MCard className="flex items-center gap-3">
        <img src={name?.img} alt={asset} className="h-16 w-20 rounded-[12px] object-cover" />
        <div className="min-w-0 flex-1"><p className="text-[17px] font-bold">{asset} · {name?.name}</p><p className="text-[14px] text-muted">{j.work} · done by Anil</p></div>
      </MCard>
      <div className="mt-3 flex items-center gap-2 rounded-[14px] bg-alert-tint p-3 text-[15px] font-medium text-alert-ink"><ShieldAlert className="h-5 w-5 shrink-0" />Test only with the area clear. Stop if anything is wrong.</div>

      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Checklist</p>
        {CHECKS.map((c, i) => (
          <div key={c} className="border-b border-line py-3 last:border-b-0">
            <p className="text-[16px] font-medium">{c}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button onClick={() => setChecks(x => x.map((y, j) => (j === i ? true : y)))} className={`flex min-h-12 items-center justify-center gap-1.5 rounded-[12px] border-2 text-[16px] font-semibold ${checks[i] === true ? 'border-[#15803D] bg-finance-tint text-finance-ink' : 'border-line'}`}><Check className="h-5 w-5" />OK</button>
              <button onClick={() => setChecks(x => x.map((y, j) => (j === i ? false : y)))} className={`flex min-h-12 items-center justify-center gap-1.5 rounded-[12px] border-2 text-[16px] font-semibold ${checks[i] === false ? 'border-[#B91C1C] bg-alert-tint text-alert-ink' : 'border-line'}`}><X className="h-5 w-5" />Problem</button>
            </div>
          </div>
        ))}
      </MCard>

      {done && !fail && !signed && <p className="mt-3 text-center text-[14px] text-alert">Sign to approve.</p>}
      {fail && <p className="mt-3 rounded-[12px] bg-alert-tint p-3 text-[15px] font-medium text-alert-ink">A problem is marked — you can only reject. The job reopens for the mechanic.</p>}
      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Your signature</p>
        <button onClick={() => setSigned(true)} className={`mt-3 grid h-24 w-full place-items-center rounded-[14px] border-2 ${signed ? 'border-finance bg-finance-tint' : 'border-dashed border-border bg-page'}`}>
          {signed ? <span className="font-[cursive] text-[24px] text-finance-ink">{me}</span> : <span className="flex items-center gap-2 text-[16px] text-muted"><PenLine className="h-5 w-5" />Sign here</span>}
        </button>
      </MCard>
      <button onClick={() => m.toast('Calling Rajesh Kumar…')} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 text-[15px] font-medium text-primary"><Phone className="h-4 w-4" />Call workshop manager</button>
    </MobileShell>
  )
}

export const args = {
  result: 'none',
}

export const argTypes = {
  result: { control: 'radio', options: ['none', 'approved', 'rejected'] },
}
