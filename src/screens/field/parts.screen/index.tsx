import React, { useState } from 'react'
import { PackageCheck, PackagePlus, Undo2 } from 'lucide-react'
import { MobileShell, MCard, BigButton, useMobile } from '../../../shared/affa/mobile'
import { useMJobs, updateJob } from '../../../shared/affa/mechanicJob'
import { createStore, useStore } from '../../../shared/affa/store'
import { partsStore } from '../../../shared/affa/parts'
import { useJobSheet } from '../../../shared/affa/partSheets'
import { PART_LABEL, stageOf, receivePart } from '../../../shared/affa/partFlow'

const CLS = { issued: 'bg-finance-tint text-finance-ink', toStore: 'bg-primary-tint text-primary', dispatched: 'bg-primary-tint text-primary', collected: 'bg-primary-tint text-primary', purReq: 'bg-workshop-tint text-workshop-ink', purApproved: 'bg-workshop-tint text-workshop-ink', po: 'bg-workshop-tint text-workshop-ink' }
/** Unused parts a mechanic gave back, by request number. */
export const givenBackStore = createStore<string[]>([], 'partsBack')

/** M05 · Request a part: ask the store for one, and see everything asked for so far. */
export default function M05Parts() {
  const m = useMobile()
  const jobs = useMJobs().filter(j => j.stage !== 'declined')
  const back = useStore(givenBackStore)
  const sheet = useJobSheet('part')
  const [ask, setAsk] = useState<string | null>(null)
  const parts = jobs.flatMap(j => j.parts.map(p => ({ ...p, stage: stageOf(p), job: j.id, asset: j.asset, open: !['closed', 'complete'].includes(j.stage) })))

  return (
    <MobileShell back title="Request a part" sub={m.me?.name} footer={<BigButton icon={<PackagePlus className="h-5 w-5" />} onClick={sheet.open}>Request a part</BigButton>}>
      <div className="space-y-3">
        {parts.map(p => {
          const gone = back.includes(p.id)
          return (
            <MCard key={p.id}>
              <div className="flex items-start gap-3">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${CLS[p.stage]}`}>{p.stage === 'issued' ? <PackageCheck className="h-5 w-5" /> : <PackagePlus className="h-5 w-5" />}</span>
                <div className="min-w-0 flex-1"><p className="text-[16px] font-semibold">{p.part} × {p.qty}</p><p className="text-[14px] text-muted">{p.partNo} · {p.job} · {p.asset}</p><span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-[13px] font-semibold ${gone ? 'bg-page text-muted' : CLS[p.stage]}`}>{gone ? 'Given back to the store' : PART_LABEL[p.stage]}{!gone && p.collector && p.stage !== 'issued' ? ` · ${p.collector}` : ''}{!gone && p.po && p.stage === 'po' ? ` · ${p.po}` : ''}</span></div>
              </div>
              {p.stage === 'collected' && p.open && <BigButton className="mt-3" onClick={() => m.toast(receivePart(p.job, p.id))}>I received it</BigButton>}
              {p.stage === 'issued' && !gone && p.open && (ask === p.id ? (
                <div className="mt-3 grid grid-cols-2 gap-2"><BigButton tone="white" onClick={() => setAsk(null)}>Keep it</BigButton><BigButton onClick={() => {
                  givenBackStore.set(x => [...x, p.id]); partsStore.set(x => x.map(y => (y.no === p.partNo ? { ...y, qty: y.qty + p.qty } : y)))
                  updateJob(p.job, j => ({ ...j, note: `${j.note ? `${j.note} ` : ''}${p.part} not used, given back.` })); setAsk(null); m.toast(`${p.part} is back in stock. The job is not charged for it.`)
                }}>Give back</BigButton></div>
              ) : <button onClick={() => setAsk(p.id)} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] border-2 border-line text-[15px] font-semibold"><Undo2 className="h-4 w-4" />Not used, give back</button>)}
            </MCard>
          )
        })}
        {parts.length === 0 && <MCard className="py-10 text-center"><p className="text-[16px] font-semibold">No parts requested</p><p className="mt-1 text-[15px] text-muted">Tap Request a part. If the store has it, an operator brings it to you. If not, Purchase buys it first.</p></MCard>}
      </div>
      {sheet.node}
    </MobileShell>
  )
}
