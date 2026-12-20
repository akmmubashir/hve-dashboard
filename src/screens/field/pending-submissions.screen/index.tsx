import { useMJobs } from '../../../shared/affa/mechanicJob'
import React, { useState } from 'react'
import { Pencil, Upload, Clock3, X, CloudOff, GitMerge, RefreshCw, CircleCheck, Wrench } from 'lucide-react'
import { useStore } from '../../../shared/affa/store'
import { tsStore } from '../../../shared/affa/rentalStores'
import { MobileShell, MCard, useMobile, submissionItems, type SubItem } from '../../../shared/affa/mobile'

type Props = Partial<typeof args>

const S = {
  draft: { label: 'Draft', cls: 'bg-line text-ink', Icon: Pencil },
  uploaded: { label: 'Uploaded', cls: 'bg-rental-tint text-rental', Icon: Upload },
  awaiting: { label: 'Awaiting approval', cls: 'bg-workshop-tint text-workshop-ink', Icon: Clock3 },
  rejected: { label: 'Rejected', cls: 'bg-alert-tint text-alert-ink', Icon: X },
  unsynced: { label: 'Unsynced', cls: 'bg-workshop-tint text-workshop-ink', Icon: CloudOff },
  conflict: { label: 'Conflict', cls: 'bg-alert-tint text-alert-ink', Icon: GitMerge },
  approved: { label: 'Approved · locked', cls: 'bg-finance-tint text-finance-ink', Icon: CircleCheck },
}

export default function M06Pending(props: Props) {
  const { empty } = { ...args, ...props }
  const m = useMobile()
  const [retrying, setRetrying] = useState(false)
  const items: SubItem[] = submissionItems(m, useStore(tsStore), useMJobs())

  return (
    <MobileShell title="My submissions" sub="Nothing shows as sent until the server confirms">
      {empty || items.length === 0 ? (
        <MCard className="py-10 text-center"><CircleCheck className="mx-auto h-12 w-12 text-finance" /><p className="mt-3 text-[18px] font-bold">All caught up</p><p className="text-[15px] text-muted">No drafts or pending items.</p></MCard>
      ) : (
        <>
          {!m.online && (
            <button onClick={() => { setRetrying(true); setTimeout(() => { setRetrying(false); m.toast('Still offline — kept safely. No duplicates will be sent.') }, 900) }} className="mb-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-[14px] bg-[#B45309] text-[17px] font-semibold text-white">
              <RefreshCw className={`h-5 w-5 ${retrying ? 'animate-spin' : ''}`} />Retry sending (1)
            </button>
          )}
          <div className="space-y-3">
            {items.map(it => {
              const st = S[it.s]
              return (
                <MCard key={it.id}>
                  <div className="flex items-start gap-3">
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${st.cls}`}>{it.id.startsWith('JOB') ? <Wrench className="h-5 w-5" /> : <st.Icon className="h-5 w-5" />}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-semibold">{it.title}</p>
                      <p className="text-[13px] text-muted">{it.id} · {it.when}</p>
                      <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold ${st.cls}`}><st.Icon className="h-3.5 w-3.5" />{st.label}</span>
                    </div>
                  </div>
                  {it.note && <p className="mt-3 rounded-[12px] bg-page p-3 text-[15px]">{it.note}</p>}
                  {it.s === 'rejected' && <button onClick={() => m.go('M02')} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-primary text-[16px] font-semibold text-white"><Pencil className="h-5 w-5" />Correct and resend</button>}
                  {it.s === 'conflict' && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button onClick={() => m.toast('Kept office value 2,310 h. Your reading saved as note.')} className="min-h-12 rounded-[12px] border-2 border-line text-[15px] font-semibold">Keep office</button>
                      <button onClick={() => m.toast('Sent yours for Rental Executive to decide.')} className="min-h-12 rounded-[12px] bg-primary text-[15px] font-semibold text-white">Send mine</button>
                    </div>
                  )}
                  {it.s === 'draft' && <button onClick={() => m.go('M02')} className="mt-3 min-h-12 w-full rounded-[12px] border-2 border-line text-[16px] font-semibold">Continue draft</button>}
                </MCard>
              )
            })}
          </div>
        </>
      )}
    </MobileShell>
  )
}

export const args = {
  empty: false,
}

export const argTypes = {
  empty: { control: 'boolean' },
}
