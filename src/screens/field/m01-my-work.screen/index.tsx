import React from 'react'
import { Clock3, TriangleAlert, Gauge, MapPin, ChevronRight, ClipboardCheck, Inbox, Wrench, CalendarClock } from 'lucide-react'
import { MobileShell, BigButton, MCard, useMobile } from '../../../shared/affa/mobile'
import { IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function M01MyWork(props: Props) {
  const { pending } = { ...args, ...props }
  const m = useMobile()
  const ar = m.lang === 'ar'
  const count = pending + (m.submitted.ts ? 1 : 0) + (m.submitted.issue ? 1 : 0)
  return (
    <MobileShell title={ar ? 'عملي اليوم' : 'My work'} sub={ar ? 'سونيل توماس · مشغل' : 'Sunil Thomas · Operator · Wed 20 Jan'}>
      <MCard className="overflow-hidden !p-0">
        <img src={IMG.backhoe} alt="JCB-031 backhoe" className="h-36 w-full object-cover" />
        <div className="p-4">
          <p className="text-[13px] font-semibold text-rental">{ar ? 'مهمة اليوم' : 'Today’s assignment'}</p>
          <p className="mt-0.5 text-[24px] font-bold">JCB-031 · Backhoe 3CX</p>
          <p className="mt-1 flex items-center gap-1.5 text-[16px]"><MapPin className="h-4 w-4 text-muted" />Sohar Port Expansion</p>
          <p className="mt-1 flex items-center gap-1.5 text-[16px]"><Clock3 className="h-4 w-4 text-muted" /><span className="tabular">07:00 – 17:00</span></p>
          <p className="mt-2 text-[14px] text-muted">Al Batinah Contracting LLC · DH-0381</p>
        </div>
      </MCard>

      <div className="mt-4 space-y-3">
        <BigButton icon={<Clock3 className="h-6 w-6" />} onClick={() => m.go('M02')}>{ar ? 'إرسال الساعات' : 'Submit hours'}</BigButton>
        <BigButton tone="danger" icon={<TriangleAlert className="h-6 w-6" />} onClick={() => m.go('M04')}>{ar ? 'الإبلاغ عن مشكلة' : 'Report issue'}</BigButton>
        <BigButton tone="white" icon={<Gauge className="h-6 w-6" />} onClick={() => m.go('M02')}>{ar ? 'قراءة العداد' : 'Meter reading'}</BigButton>
      </div>

      <MCard className="mt-4 border-[#C7D2FE] bg-primary-tint">
        <button onClick={() => m.go('QC')} className="flex w-full items-center gap-3 text-start">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-primary"><ClipboardCheck className="h-6 w-6" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold">Test EX-024 after repair</span><span className="block text-[14px] text-muted">Requested by Rajesh Kumar · JOB-0092</span></span>
          <ChevronRight className="h-5 w-5 rtl:rotate-180" />
        </button>
      </MCard>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={() => m.go('M06')} className="rounded-[18px] border border-line bg-white p-4 text-start">
          <Inbox className="h-6 w-6 text-workshop" />
          <p className="tabular mt-2 text-[24px] font-bold">{count}</p>
          <p className="text-[14px] text-muted">{ar ? 'بانتظار الإرسال' : 'Pending submissions'}</p>
        </button>
        <div className="rounded-[18px] border border-line bg-white p-4">
          <CalendarClock className="h-6 w-6 text-rental" />
          <p className="mt-2 text-[16px] font-bold">Thu 21 Jan</p>
          <p className="text-[14px] text-muted">Next: JCB-031 · same site</p>
        </div>
      </div>

      <button onClick={() => m.go('M03')} className="mt-4 flex w-full items-center justify-center gap-2 py-3 text-[14px] font-medium text-muted"><Wrench className="h-4 w-4" />Preview mechanic app (Anil)</button>
    </MobileShell>
  )
}

export const args = {
  pending: 3,
}

export const argTypes = {
  pending: { control: 'number' },
}
