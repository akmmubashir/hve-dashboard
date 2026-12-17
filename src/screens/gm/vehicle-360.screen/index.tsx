import React, { useState } from 'react'
import { TrendingUp, Wallet, PiggyBank, Percent, CalendarX, Wrench, Recycle, Info, ChevronRight, FileCheck2, ShieldAlert, Gauge, MapPin, HardHat, ClipboardCheck, Scale } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, KpiCard, Button, Status, Pill, Avatar, Tabs, StateGate, Breadcrumbs, Imported } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { omr, IMG } from '../../../shared/affa/data'

type Props = Partial<typeof args>
const TABS = ['Overview', 'Financial performance', 'Rental history', 'Maintenance & health', 'Meter readings', 'Parts & scrap', 'Documents', 'Timeline']

export default function V01Vehicle(props: Props) {
  const { state, asset: assetArg } = { ...args, ...props }
  const ctx = useAffa()
  const id = (ctx.focus === 'CR-012' ? 'CR-012' : assetArg) as 'EX-024' | 'CR-012'
  const v = V[id]
  const [tab, setTab] = useState('Overview')
  const [depth, setDepth] = useState(-1)
  const TRAIL = TRAILS[id]

  return (
    <Shell role="gm" active="fleet" context="AFFA Heavy Equipment LLC">
      <PageHeader crumbs={<Breadcrumbs items={id === 'CR-012' ? [{ label: 'Overview', onClick: () => ctx.canGoBack ? ctx.back() : ctx.navigate('G06') }, { label: 'Attention centre · loss alert' }, { label: id }] : [{ label: 'Fleet', onClick: () => ctx.canGoBack ? ctx.back() : ctx.navigate('G06') }, { label: id }]} />} title="" />
      <Card className="-mt-6 mb-6">
        <div className="flex flex-wrap gap-5">
          <img src={v.img} alt={v.name} className="h-32 w-44 rounded-[14px] object-cover" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><h1 className="text-[24px] font-semibold">{id} · {v.name}</h1>{v.status}</div>
            <p className="mt-1 text-[14px] text-muted">{v.meta}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {v.chips.map(c => <span key={c} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-page px-3 py-1 text-[12px]">{c}</span>)}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {id === 'CR-012' ? <Button variant="primary" icon={<Scale className="h-4 w-4" />} onClick={() => ctx.toast('Replacement review scheduled 11:30 with Rajesh Kumar and Fatma Al Lawati. Management decides — age alone never does.', 'info')}>Start replacement review</Button> : <Button onClick={() => ctx.navigate('W14')}>Open JOB-0092</Button>}
          </div>
        </div>
      </Card>

      <StateGate state={state}>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 2xl:grid-cols-7">
          <KpiCard tint="rental" icon={<TrendingUp className="h-5 w-5" />} label="Lifetime revenue" value={omr(v.rev)} basis={`${id === 'CR-012' ? '2016' : 'Mar 2022'} – Jan 2027 · Recognized`} onClick={() => setTab('Financial performance')} />
          <KpiCard tint="workshop" icon={<Wallet className="h-5 w-5" />} label="Recognized cost" value={omr(v.cost)} basis="Lifetime · Recognized · incl. depreciation" onClick={() => setTab('Financial performance')} />
          <KpiCard tint={v.rev - v.cost < 0 ? 'alert' : 'finance'} icon={<PiggyBank className="h-5 w-5" />} label="Operating profit" value={omr(v.rev - v.cost)} basis={v.rev - v.cost < 0 ? 'Lifetime · Recognized loss, not a projection' : 'Lifetime · Recognized'} onClick={() => setTab('Financial performance')} />
          <div title={`${(v.rev - v.cost).toLocaleString()} / ${v.inv.toLocaleString()} investment, not annualized`}>
            <KpiCard tint="fleet" icon={<Percent className="h-5 w-5" />} label="Accounting ROI" value={v.roi} basis={`${(v.rev - v.cost).toLocaleString()} / ${v.inv.toLocaleString()} investment, not annualized`} onClick={() => setTab('Financial performance')} />
          </div>
          <KpiCard tint="alert" icon={<CalendarX className="h-5 w-5" />} label="Downtime" value={`${v.down} days`} basis="Lifetime" onClick={() => setTab('Maintenance & health')} />
          <KpiCard tint="workshop" icon={<Wrench className="h-5 w-5" />} label="Repairs" value={`${v.rep}`} basis={id === 'CR-012' ? '9 this year · 3 repeat' : '3 this year'} onClick={() => setTab('Maintenance & health')} />
          <KpiCard tint="neutral" icon={<Recycle className="h-5 w-5" />} label="Scrap components" value={`${v.scrap}`} basis="Removed & registered" onClick={() => setTab('Parts & scrap')} />
        </div>

        <div className="mt-6"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>

        <div className="mt-6">
          {(tab === 'Overview' || tab === 'Financial performance') && (
            <div className="grid gap-6 xl:grid-cols-2">
              <Card pad={false}>
                <div className="p-6 pb-3"><CardHeader title="Revenue by source" sub="Lifetime · Recognized · OMR" /></div>
                <table className="w-full text-[14px]">
                  <thead><tr className="border-y border-line bg-page/60 text-[12px] text-muted">{['Source', 'Revenue', 'Cost', 'Profit'].map((h, i) => <th key={h} className={`px-6 py-2.5 font-medium ${i ? 'text-end' : 'text-start'}`}>{h}</th>)}</tr></thead>
                  <tbody>
                    {v.src.map(s => (
                      <tr key={s[0]} className="h-12 border-b border-line"><td className="px-6">{s[0]}</td><td className="tabular px-6 text-end">{s[1].toLocaleString()}</td><td className="tabular px-6 text-end">{s[2].toLocaleString()}</td><td className={`tabular px-6 text-end font-semibold ${s[1] - s[2] < 0 ? 'text-alert' : 'text-finance'}`}>{(s[1] - s[2]).toLocaleString()}</td></tr>
                    ))}
                    <tr className="h-12 font-semibold"><td className="px-6">Total</td><td className="tabular px-6 text-end">{v.rev.toLocaleString()}</td><td className="tabular px-6 text-end">{v.cost.toLocaleString()}</td><td className="tabular px-6 text-end">{(v.rev - v.cost).toLocaleString()}</td></tr>
                  </tbody>
                </table>
                {id === 'CR-012' && <div className="flex flex-wrap items-center gap-2 px-6 py-3 text-[12px] text-muted"><Imported />2016 – Jun 2026 figures migrated; repair costs before 2019 unknown, not zero.</div>}
              </Card>

              <Card>
                <CardHeader title="Where the cost comes from" sub="Click a cost to trace it to the journal" />
                <div className="space-y-1">
                  {v.costs.map(c => (
                    <button key={c[0]} onClick={() => c[2] && setDepth(0)} className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-start text-[14px] ${c[2] ? 'hover:bg-page' : 'cursor-default'}`}>
                      <span className="min-w-0 flex-1">{c[0]}</span>
                      <span className="tabular font-medium">{omr(c[1] as number)}</span>
                      {c[2] ? <ChevronRight className="h-4 w-4 text-primary rtl:rotate-180" /> : <span className="w-4" />}
                    </button>
                  ))}
                </div>
                {depth >= 0 && (
                  <div className="mt-4 rounded-[14px] border border-[#C7D2FE] bg-primary-tint/40 p-4">
                    <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-2">
                      {TRAIL.map((t, i) => (
                        <React.Fragment key={t.k}>
                          {i > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint rtl:rotate-180" />}
                          <button onClick={() => setDepth(i)} className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ${i === depth ? 'bg-primary text-white' : i < depth ? 'bg-white text-primary' : 'text-faint'}`}>{t.k}</button>
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="mt-2 rounded-[12px] bg-white p-4">
                      <p className="text-[12px] font-medium text-muted">{TRAIL[depth].k}</p>
                      <p className="text-[15px] font-semibold">{TRAIL[depth].title}</p>
                      <p className="mt-1 text-[13px] text-muted">{TRAIL[depth].body}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {depth < TRAIL.length - 1 && <Button size="sm" variant="primary" onClick={() => setDepth(depth + 1)}>Next: {TRAIL[depth + 1].k}</Button>}
                        {TRAIL[depth].to && <Button size="sm" onClick={() => ctx.navigate(TRAIL[depth].to!)}>Open record</Button>}
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {(tab === 'Overview' || tab === 'Maintenance & health') && (
            <Card className="mt-6">
              <CardHeader title="Maintenance & health" sub={id === 'CR-012' ? 'Repeat fault: boom slew bearing (3× in 12 months)' : 'Next service in 250 h · last service 4,500 h'} />
              <div className="grid gap-3 md:grid-cols-3">
                {v.jobs.map(j => (
                  <button key={j[0]} onClick={() => j[0] === 'JOB-0092' && ctx.navigate('W14')} className="rounded-[12px] border border-line p-3 text-start hover:bg-page">
                    <div className="flex items-center justify-between"><p className="text-[14px] font-semibold">{j[0]}</p><Status s={j[3]} /></div>
                    <p className="text-[13px]">{j[1]}</p><p className="text-[12px] text-muted">{j[2]}</p>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {tab === 'Meter readings' && (
            <Card><CardHeader title="Meter readings" sub="Who entered each one" />
              {[['18 Jan', '4,790 h', 'Mohammed Al Rashdi · photo'], ['11 Jan', '4,712 h', 'Mohammed Al Rashdi · photo'], ['01 Jan', '4,503 h', 'Ahmed Al Balushi · dispatch']].map(r => <div key={r[0]} className="flex gap-4 border-b border-line py-3 text-[14px] last:border-b-0"><Gauge className="h-4 w-4 text-muted" /><span className="w-16 text-muted">{r[0]}</span><span className="tabular w-20 font-semibold">{r[1]}</span><span className="text-muted">{r[2]}</span></div>)}
            </Card>
          )}
          {['Rental history', 'Parts & scrap', 'Documents', 'Timeline'].includes(tab) && (
            <Card><CardHeader title={tab} sub="Who entered each record is in its audit trail · imported records are labelled" />
              <ul className="divide-y divide-line text-[14px]">
                {HISTORY[id][tab].map(r => <li key={r[0] + r[1]} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"><span className="w-28 shrink-0 text-muted">{r[0]}</span><span className="min-w-0 flex-1">{r[1]}</span>{r[2] && <Imported />}</li>)}
              </ul>
            </Card>
          )}
        </div>
      </StateGate>
    </Shell>
  )
}

export const args = {
  state: 'ready',
  asset: 'EX-024',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'nodata', 'error', 'denied'] },
  asset: { control: 'radio', options: ['EX-024', 'CR-012'] },
}

const V = {
  'EX-024': {
    name: 'Excavator CAT 320', img: IMG.excavator,
    status: <><Status s="onrent" label="On rent · Duqm SEZ Phase 3" /><Pill tone="amber" icon={<Wrench className="h-3 w-3" />}>Under repair · JOB-0092</Pill></>,
    meta: 'Owned · AFFA Heavy Equipment LLC · model year 2022 · ~4 years · acquired Mar 2022 · OMR 30,000.000',
    chips: ['Operator: Mohammed Al Rashdi', 'Contract CT-2027-0142', 'Next service in 250 h', 'Insurance expires 14 Feb 2027'],
    rev: 48000, cost: 33000, inv: 30000, roi: '50.0%', down: 24, rep: 12, scrap: 14,
    src: [['Contract', 30000, 22000], ['Daily direct hire', 12000, 7000], ['Hourly direct hire', 6000, 4000]] as [string, number, number][],
    costs: [['Depreciation', 12000, false], ['Operator labour (allocated)', 9600, false], ['Repairs & parts', 6200, true], ['Transport & mobilization', 2400, false], ['Allocated overhead', 2800, false]] as [string, number, boolean][],
    jobs: [['JOB-0092', 'Hydraulic pump & seals', 'On-site · open 8 days', 'workshop'], ['JOB-0061', '4,500 h service', 'Workshop · Dec 2026', 'approved'], ['JOB-0048', 'Track roller', 'Workshop · Oct 2026', 'approved']] as [string, string, string, string][],
  },
  'CR-012': {
    name: 'Mobile Crane 50T', img: IMG.crane,
    status: <><Status s="workshop" /><Pill tone="red" icon={<ShieldAlert className="h-3 w-3" />}>Replacement review</Pill></>,
    meta: 'Owned · AFFA Logistics & Cranes LLC · model year 2016 · ~10 years · acquired 2016 · OMR 85,000.000',
    chips: ['Workshop Sohar · JOB-0086', 'Load test certificate expires 02 Feb 2027', 'Service 140 h overdue'],
    rev: 61000, cost: 70000, inv: 85000, roi: '−10.6%', down: 112, rep: 42, scrap: 31,
    src: [['Contract', 38000, 43500], ['Daily direct hire', 17000, 19500], ['Hourly direct hire', 6000, 7000]] as [string, number, number][],
    costs: [['Depreciation', 30600, false], ['Operator labour (allocated)', 12400, false], ['Repairs & parts', 21800, true], ['Transport & mobilization', 3100, false], ['Allocated overhead', 2100, false]] as [string, number, boolean][],
    jobs: [['JOB-0086', 'Boom slew bearing (repeat)', 'Workshop · open 9 days', 'workshop'], ['JOB-0081', 'Slew motor', 'Workshop · Dec 2026', 'approved'], ['JOB-0063', 'Slew bearing', 'Workshop · Aug 2026', 'approved']] as [string, string, string, string][],
  },
}

type Step = { k: string; title: string; body: string; to?: 'W14' | 'W01' | 'P01' | 'F01' }
const TRAIL_EX: Step[] = [
  { k: 'Expense', title: 'Repairs & parts · Jan 2027 · OMR 742.400', body: 'Recognized maintenance expense on EX-024, linked to CT-2027-0142 for contract P&L.' },
  { k: 'Job card', title: 'JOB-0092 · hydraulic pump & seals', body: 'On-site at Duqm SEZ Phase 3 · Anil, Faisal · 17.5 h labour.', to: 'W14' },
  { k: 'Part', title: 'A10VO-45 hydraulic main pump · Rexroth · SN R9021877', body: 'Issued from Sohar main store 19 Jan to JOB-0092 · OMR 410.000 · 12-month warranty.' },
  { k: 'Purchase order', title: 'PO-0217 · Gulf Hydraulics LLC', body: '3 lines · partially received (GRN-0334, 19 Jan) · approved by Rajesh Kumar.', to: 'P01' },
  { k: 'Supplier invoice', title: 'SI-GH-4471 · OMR 430.500 incl. VAT', body: 'Matched to GRN-0334 — no duplicate expense. Due 18 Feb 2027.' },
  { k: 'Journal', title: 'JV-2027-0588 · posted 19 Jan by Fatma Al Lawati', body: 'Dr Inventory 410.000 · Dr Input VAT 20.500 · Cr AP Gulf Hydraulics 430.500. Then Dr Maintenance expense / Cr Inventory on issue.', to: 'F01' },
]

const TRAIL_CR: Step[] = [
  { k: 'Expense', title: 'Repairs & parts · Jan 2027 · OMR 1,960.000', body: 'Recognized maintenance expense on CR-012 · AFFA Logistics & Cranes LLC · no contract attached (off-hire in workshop).' },
  { k: 'Job card', title: 'JOB-0086 · boom slew bearing (3rd time in 12 months)', body: 'Workshop Sohar · Joseph, Faisal · 31 h labour · repeat-fault flag raised by Rajesh Kumar.', to: 'W01' },
  { k: 'Part', title: 'Slew ring bearing · Liebherr OEM · SN LB-77310', body: 'Issued from Sohar main store 14 Jan to JOB-0086 · OMR 1,420.000 · 6-month warranty.' },
  { k: 'Purchase order', title: 'PO-0209 · Al Mazroui Crane Parts', body: '1 line · fully received (GRN-0329, 13 Jan) · emergency purchase approved by Nasser Al Said.', to: 'P01' },
  { k: 'Supplier invoice', title: 'SI-AMC-1188 · OMR 1,491.000 incl. VAT', body: 'Matched to GRN-0329 — no duplicate expense. Paid 18 Jan.' },
  { k: 'Journal', title: 'JV-2027-0571 · posted 13 Jan by Fatma Al Lawati', body: 'Dr Inventory 1,420.000 · Dr Input VAT 71.000 · Cr AP Al Mazroui 1,491.000. Issue to job: Dr Maintenance expense / Cr Inventory.', to: 'F01' },
]

const TRAILS: Record<'EX-024' | 'CR-012', Step[]> = { 'EX-024': TRAIL_EX, 'CR-012': TRAIL_CR }

type Row = [string, string, boolean?]
const HISTORY: Record<'EX-024' | 'CR-012', Record<string, Row[]>> = {
  'EX-024': {
    'Rental history': [['01 Jan 2027', 'CT-2027-0142 · Duqm Marine Works · Duqm SEZ Phase 3 · with operator Mohammed Al Rashdi'], ['Nov 2026', 'DH-0344 · daily direct hire · Muscat Roads & Bridges · 6 days'], ['Mar 2026', 'Sohar Port Expansion · Al Batinah Contracting LLC · 4 months', true]],
    'Parts & scrap': [['20 Jan 2027', 'SCP-00084 hydraulic pump removed (JOB-0092) → scrap · est. OMR 35.000 · sold OMR 30.000'], ['19 Jan 2027', 'A10VO-45 pump issued to JOB-0092 · PO-0217'], ['Oct 2026', 'Track roller replaced (JOB-0048) → repairable, returned to stock']],
    'Documents': [['14 Feb 2027', 'Insurance policy — expires in 25 days'], ['Mar 2027', 'Registration card — valid'], ['2022', 'Purchase invoice & warranty', true]],
    'Timeline': [['20 Jan 2027', 'Scrap SCP-00084 sold · OMR 30.000 · Recognized'], ['12 Jan 2027', 'Breakdown reported by Mohammed Al Rashdi · JOB-0092 opened'], ['01 Jan 2027', 'Dispatched to Duqm SEZ Phase 3 · meter 4,503 h'], ['Mar 2022', 'Acquired · OMR 30,000.000 · AFFA Heavy Equipment LLC', true]],
  },
  'CR-012': {
    'Rental history': [['Nov 2026', 'DH-0352 · hourly direct hire · Sohar Industrial Builders · 22 h'], ['Jun 2026', 'Salalah Airport Apron · Al Wusta Infra Co · 3 months', true], ['2016–2025', '61 rentals — customer names before 2019 unknown', true]],
    'Parts & scrap': [['14 Jan 2027', 'Slew ring bearing issued to JOB-0086 · PO-0209'], ['13 Jan 2027', 'Old slew bearing removed → scrap · weight 186 kg'], ['Dec 2026', 'Slew motor replaced (JOB-0081) → scrap']],
    'Documents': [['02 Feb 2027', 'Load test certificate — expires in 13 days'], ['2016', 'Purchase invoice', true]],
    'Timeline': [['11 Jan 2027', 'Moved to workshop · JOB-0086 · repeat fault'], ['08 Jan 2027', 'Flagged loss-making · Replacement review'], ['2016', 'Acquired · OMR 85,000.000 · AFFA Logistics & Cranes LLC', true]],
  },
}
