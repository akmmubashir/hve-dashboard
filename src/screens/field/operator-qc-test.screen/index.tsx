import React, { useState } from 'react'
import { Check, X, PenLine, ShieldCheck, RotateCcw, Phone, ShieldAlert } from 'lucide-react'
import { MobileShell, BigButton, MCard, useMobile } from '../../../shared/affa/mobile'
import { IMG } from '../../../shared/affa/data'
import { sendFieldEvent } from '../../../shared/affa/fieldBridge'

type Props = Partial<typeof args>

const CHECKS = ['Lift boom with full bucket', 'No oil leak after 30 minutes', 'Swing and travel work normally', 'Pressure gauge in green zone', 'Guards and covers fitted']

export default function OperatorQC(props: Props) {
  const { result: resultArg } = { ...args, ...props }
  const m = useMobile()
  const [checks, setChecks] = useState<(boolean | null)[]>(CHECKS.map(() => null))
  const [signed, setSigned] = useState(false)
  const [result, setResult] = useState<'none' | 'approved' | 'rejected'>(resultArg as 'none' | 'approved' | 'rejected')
  const done = checks.every(c => c !== null)
  const fail = checks.some(c => c === false)

  if (result !== 'none') {
    const ok = result === 'approved'
    return (
      <MobileShell back who="rashdi" title={ok ? 'EX-024 approved' : 'EX-024 rejected'} sub="JOB-0092 · quality check">
        <MCard className="text-center">
          {ok ? <ShieldCheck className="mx-auto h-14 w-14 text-finance" /> : <RotateCcw className="mx-auto h-14 w-14 text-alert" />}
          <p className="mt-3 text-[22px] font-bold">{ok ? 'Ready for rental' : 'Sent back to workshop'}</p>
          <p className="mt-1 text-[16px] text-muted">{ok ? 'Rajesh Kumar and Salim Al Harthy are notified. You can start work when the Rental team confirms.' : 'The job is reopened for the mechanic. Do not operate EX-024.'}</p>
        </MCard>
        <BigButton className="mt-4" onClick={() => m.go('M01')}>Back to my work</BigButton>
      </MobileShell>
    )
  }

  return (
    <MobileShell back who="rashdi" title="Test EX-024 after repair" sub="Mohammed Al Rashdi · Duqm SEZ Phase 3"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <BigButton tone="danger" disabled={!done || !fail} icon={<X className="h-5 w-5" />} onClick={() => { m.mark('qc'); sendFieldEvent({ kind: 'qc', id: 'JOB-0092', asset: 'EX-024', result: 'fail', operator: 'Mohammed Al Rashdi' }); setResult('rejected') }}>{m.lang === 'ar' ? 'رفض' : 'Reject'}</BigButton>
          <BigButton tone="success" disabled={!done || fail || !signed} icon={<Check className="h-5 w-5" />} onClick={() => { m.mark('qc'); sendFieldEvent({ kind: 'qc', id: 'JOB-0092', asset: 'EX-024', result: 'pass', operator: 'Mohammed Al Rashdi' }); setResult('approved') }}>{m.lang === 'ar' ? 'موافقة' : 'Approve'}</BigButton>
        </div>
      }>
      <MCard className="flex items-center gap-3">
        <img src={IMG.excavator} alt="EX-024" className="h-16 w-20 rounded-[12px] object-cover" />
        <div className="min-w-0 flex-1"><p className="text-[17px] font-bold">EX-024 · CAT 320</p><p className="text-[14px] text-muted">Pump and seals replaced by Anil</p></div>
      </MCard>
      <div className="mt-3 flex items-center gap-2 rounded-[14px] bg-alert-tint p-3 text-[15px] font-medium text-[#991B1B]"><ShieldAlert className="h-5 w-5 shrink-0" />Test only with the area clear. Stop if anything is wrong.</div>

      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Checklist</p>
        {CHECKS.map((c, i) => (
          <div key={c} className="border-b border-line py-3 last:border-b-0">
            <p className="text-[16px] font-medium">{c}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button onClick={() => setChecks(x => x.map((y, j) => (j === i ? true : y)))} className={`flex min-h-12 items-center justify-center gap-1.5 rounded-[12px] border-2 text-[16px] font-semibold ${checks[i] === true ? 'border-[#15803D] bg-finance-tint text-finance-ink' : 'border-line'}`}><Check className="h-5 w-5" />OK</button>
              <button onClick={() => setChecks(x => x.map((y, j) => (j === i ? false : y)))} className={`flex min-h-12 items-center justify-center gap-1.5 rounded-[12px] border-2 text-[16px] font-semibold ${checks[i] === false ? 'border-[#B91C1C] bg-alert-tint text-[#991B1B]' : 'border-line'}`}><X className="h-5 w-5" />Problem</button>
            </div>
          </div>
        ))}
      </MCard>

      {done && !fail && !signed && <p className="mt-3 text-center text-[14px] text-alert">Sign to approve.</p>}
      {fail && <p className="mt-3 rounded-[12px] bg-alert-tint p-3 text-[15px] font-medium text-[#991B1B]">A problem is marked — you can only reject. The job reopens for the mechanic.</p>}
      <MCard className="mt-4">
        <p className="text-[14px] font-semibold text-muted">Your signature</p>
        <button onClick={() => setSigned(true)} className={`mt-3 grid h-24 w-full place-items-center rounded-[14px] border-2 ${signed ? 'border-finance bg-finance-tint' : 'border-dashed border-border bg-page'}`}>
          {signed ? <span className="font-[cursive] text-[24px] text-finance-ink">M. Al Rashdi</span> : <span className="flex items-center gap-2 text-[16px] text-muted"><PenLine className="h-5 w-5" />Sign here</span>}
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
