import React, { useState } from 'react'
import { Plus, Phone, TriangleAlert, ArrowRight, Clock3 } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, type Tone , Segmented } from '../../../shared/affa/ui'
import { CountChips, SearchBox, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { EXEC_COLOR } from '../../../shared/affa/rentalData'
import { FORMAL, quoteTotals, STAGE_LABEL, needText } from '../../../shared/affa/formalKit'
import { NewRentalChooser } from '../../../shared/affa/newRental'
import { useEnquiries } from '../../../shared/affa/enquiries'
import type { FormalStage } from '../../../shared/affa/context'
import { askContact, useContacts } from '../../../shared/affa/actions'
import { useCustomers } from '../../../shared/affa/registry'

type Props = Partial<typeof args>
type Stage = 'Enquiry' | 'Quoted' | 'Awaiting approval' | 'Won' | 'Lost'
type F = 'all' | Stage | 'overdue'

export default function R05EnquiriesQuotes(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const re = ctx.role === 're'
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const [q, setQ] = useState('')
  const [newOpen, setNewOpen] = useState(false)
  const [selId, setSelId] = useState<string | null>(null)
  const setSel = (e: Enq | null) => setSelId(e?.id ?? null)
  const created = useEnquiries()
  const formal = formalRow(ctx.flags.formalStage, ctx.flags.formalDiscount)
  const contacts = useContacts(), customers = useCustomers()
  const rows = [...(formal ? [formal] : []), ...(created as Enq[]), ...ENQ].filter(e => !re || e.exec === 'Ahmed Al Balushi').map(e => {
    const c = contacts.filter(x => x.id === e.id)
    return c.length ? { ...e, overdue: false, follow: `Contacted ${c[0].when}`, log: [...e.log, ...c.map(x => [x.when, `${x.how} by ${x.by}: ${x.note}`] as [string, string]).reverse()] } : e
  })
  const kindOf = (e: Enq): Kind => e.kind ?? 'Direct'
  const [kind, setKind] = useState<'all' | Kind>('all')
  const byKind = rows.filter(e => kind === 'all' || kindOf(e) === kind)
  const shown = byKind.filter(e => filter === 'all' || (filter === 'overdue' ? e.overdue : e.stage === filter)).filter(e => !q || (e.id + e.customer + e.need).toLowerCase().includes(q.toLowerCase()))
  const sel = rows.find(e => e.id === selId) ?? null
  const count = (s: F) => byKind.filter(e => (s === 'overdue' ? e.overdue : e.stage === s)).length

  return (
    <Shell role={re ? 're' : 'rm'} active="enquiries" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title={re ? 'Enquiries & quotes' : 'Enquiries'}
        sub="One record from first call to won order. Quote values are pipeline, not earned revenue."
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>New enquiry</Button>}
      />
      <StateGate state={state} emptyTitle="No open enquiries" emptyText="Log a customer call or email to start one.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:p-6 sm:pb-4">
            <Segmented size="sm" value={kind} onChange={setKind} options={[{ value: 'all', label: `All ${rows.length}` }, { value: 'Formal', label: `Formal contracts ${rows.filter(e => kindOf(e) === 'Formal').length}` }, { value: 'Direct', label: `Direct hiring ${rows.filter(e => kindOf(e) === 'Direct').length}` }]} />
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'all', label: 'All', count: byKind.length },
              { value: 'Enquiry', label: 'New', count: count('Enquiry') },
              { value: 'Quoted', label: 'Quoted', count: count('Quoted') },
              { value: 'Awaiting approval', label: 'Awaiting approval', count: count('Awaiting approval'), tone: 'warn' },
              { value: 'Won', label: 'Won', count: count('Won') },
              { value: 'Lost', label: 'Lost', count: count('Lost') },
              { value: 'overdue', label: 'Follow-up overdue', count: count('overdue'), tone: 'alert' },
            ]} />
            <SearchBox value={q} onChange={setQ} placeholder="Enquiry, customer, machine" className="w-full sm:ms-auto sm:w-56" />
            </div>
          </div>
          {shown.length === 0 ? <NoMatch text="Nothing at this stage." onClear={() => setFilter('all')} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-[14px]">
                <THead cols={['Ref', 'Type', 'Customer', 'Need', 'Dates', 'Stage', 'Next follow-up', 'Owner', 'Quote value']} end={['Quote value']} />
                <tbody>
                  {shown.map(e => (
                    <tr key={e.id} onClick={() => (e.id === FORMAL.quote ? ctx.navigate('R13') : setSel(e))} className="h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6 font-semibold">{e.id}</td>
                      <td className="px-4"><Pill tone={kindOf(e) === 'Formal' ? 'indigo' : 'blue'}>{kindOf(e) === 'Formal' ? 'Formal contract' : 'Direct hiring'}</Pill></td>
                      <td className="px-4 font-medium">{e.customer}</td>
                      <td className="px-4 text-muted">{e.need}{e.clash && <TriangleAlert className="ms-1.5 inline h-3.5 w-3.5 text-alert" />}</td>
                      <td className="tabular px-4 text-[13px] text-muted">{e.dates}</td>
                      <td className="px-4"><Pill tone={STAGE_TONE[e.stage]}>{e.stage}</Pill></td>
                      <td className={`tabular px-4 text-[13px] ${e.overdue ? 'font-medium text-alert' : 'text-muted'}`}>{e.follow}</td>
                      <td className="px-4"><Avatar name={e.exec} color={EXEC_COLOR[e.exec]} size={26} /></td>
                      <td className="tabular px-4 pe-6 text-end">{e.value ? omr(e.value) : <span className="text-faint">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="border-t border-line px-6 py-3 text-[12px] text-muted">Enquiry → won conversion this month <b className="text-rental">42.9%</b></p>
        </Card>
      </StateGate>

      <NewRentalChooser open={newOpen} onClose={() => setNewOpen(false)} />
      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel ? `${sel.id} · ${sel.customer}` : ''} sub={sel?.need}
        footer={sel && <>
          <Button icon={<Phone className="h-4 w-4" />} onClick={() => { const c = customers.find(x => x.name === sel.customer); askContact({ id: sel.id, name: c?.contact ?? sel.customer, phone: c?.phone, about: `${sel.id} · ${sel.customer} · ${sel.need}` }) }}>Log follow-up</Button>
          {sel.stage === 'Enquiry' && (kindOf(sel) === 'Formal' ? <Button variant="primary" onClick={() => ctx.navigate('R13')}>Create quote</Button> : <Button variant="primary" onClick={() => ctx.navigate('R16')}>Create direct hire</Button>)}
          {sel.stage === 'Quoted' && <Button variant="primary" icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => ctx.navigate('R13')}>Open quote</Button>}
          {sel.stage === 'Won' && <Button variant="primary" icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => ctx.navigate('R08', { focus: kindOf(sel) === 'Formal' ? 'formal' : 'direct' })}>{kindOf(sel) === 'Formal' ? 'Open contract' : 'Open direct hire'}</Button>}
          {sel.stage === 'Awaiting approval' && <Button variant="primary" onClick={() => ctx.navigate('R10', { focus: 'conflict' })}>See availability</Button>}
        </>}>
        {sel && <div className="space-y-4">
          {sel.clash && <div className="flex gap-2 rounded-[12px] bg-alert-tint px-4 py-3 text-[13px] text-alert-ink"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{sel.clash}</div>}
          <Facts rows={[['Type', kindOf(sel) === 'Formal' ? 'Formal contract' : 'Direct hiring'], ['Stage', <Pill key="s" tone={STAGE_TONE[sel.stage]}>{sel.stage}</Pill>], ['Dates', sel.dates], ['Site', sel.site], ['Quote value', sel.value ? `${omr(sel.value)} excl. VAT 5%` : 'Not quoted'], ['Owner', sel.exec], ['Next follow-up', sel.follow]]} />
          <ol className="space-y-2 text-[13px]">
            {sel.log.map(([t, e], i) => <li key={t + i} className="flex gap-3"><Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" /><span className="tabular w-24 shrink-0 text-muted">{t}</span><span>{e}</span></li>)}
          </ol>
        </div>}
      </Drawer>
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'all' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'Enquiry', 'Quoted', 'Awaiting approval', 'Won', 'overdue'] },
}

const STAGE_TONE: Record<Stage, Tone> = { Enquiry: 'grey', Quoted: 'blue', 'Awaiting approval': 'amber', Won: 'green', Lost: 'red' }

type Kind = 'Formal' | 'Direct'
type Enq = { kind?: Kind; id: string; customer: string; need: string; site: string; dates: string; stage: Stage; follow: string; overdue?: boolean; exec: string; value: number | null; clash?: string; log: [string, string][] }

const ENQ: Enq[] = [
  { id: 'Q-0177', kind: 'Direct', customer: 'Sohar Industrial Builders', need: 'Excavator 20T + operator', site: 'Sohar Freezone Block C', dates: '21 – 23 Jan', stage: 'Awaiting approval', follow: 'Today 14:00', exec: 'Ahmed Al Balushi', value: 1140, clash: 'The only matching excavator (EX-031) was booked by DH-0390. Offer EX-031 from 24 Jan or external hire.', log: [['19 Jan 10:12', 'Call logged by Ahmed'], ['19 Jan 15:40', 'Quote sent · OMR 1,140.000'], ['20 Jan 08:20', 'Sent for RM approval (below floor rate)']] },
  { id: 'ENQ-0412', kind: 'Formal', customer: 'Al Batinah Contracting LLC', need: 'Backhoe loader + road roller, 3 months', site: 'Sohar Port Expansion', dates: '01 Feb – 30 Apr', stage: 'Enquiry', follow: '18 Jan', overdue: true, exec: 'Ahmed Al Balushi', value: null, log: [['17 Jan 09:05', 'WhatsApp from Eng. Hamed Al Saadi']] },
  { id: 'Q-0175', kind: 'Formal', customer: 'Muscat Roads & Bridges', need: 'Road roller, monthly', site: 'Muscat Expressway Interchange 7', dates: '01 Feb – 30 Apr', stage: 'Quoted', follow: 'Thu 21 Jan', exec: 'Aisha Al Farsi', value: 4350, log: [['15 Jan', 'Site visit'], ['18 Jan', 'Quote sent · OMR 4,350.000']] },
  { id: 'Q-0172', kind: 'Formal', customer: 'Al Wusta Infra Co', need: 'Crane 50T + roller', site: 'Salalah Airport Apron', dates: '01 Feb – 30 Apr', stage: 'Won', follow: '—', exec: 'Yousuf Al Mahrouqi', value: 22500, log: [['12 Jan', 'Quote accepted'], ['14 Jan', 'Contract CT-2027-0144 drafted']] },
  { id: 'ENQ-0415', kind: 'Direct', customer: 'Nizwa Builders Est.', need: 'Forklift 5T, 1 week', site: 'Nizwa Souq Car Park', dates: '25 – 31 Jan', stage: 'Enquiry', follow: 'Wed 20 Jan', exec: 'Yousuf Al Mahrouqi', value: null, log: [['19 Jan', 'Email received']] },
  { id: 'Q-0176', kind: 'Formal', customer: 'Oman Gas Pipelines LLC', need: 'Excavator, extension', site: 'Fahud Station 4', dates: '10 Mar – 10 Apr', stage: 'Quoted', follow: '19 Jan', overdue: true, exec: 'Aisha Al Farsi', value: 3600, log: [['16 Jan', 'Quote sent · OMR 3,600.000']] },
  { id: 'ENQ-0409', kind: 'Direct', customer: 'Duqm Marine Works', need: 'Tar machine, 3 days', site: 'Duqm SEZ Phase 3', dates: '02 – 04 Feb', stage: 'Enquiry', follow: 'Fri 22 Jan', exec: 'Ahmed Al Balushi', value: null, log: [['18 Jan', 'Call · credit on watch, deposit needed']] },
]

/** ENQ-0418 / Q-0181, the formal rental of flow 8, shown with its live stage. */
function formalRow(stage: FormalStage, discount: number): Enq | null {
  if (stage === 'none') return null
  const st: Stage = stage === 'lost' ? 'Lost' : stage === 'draft' || stage === 'rejected' ? 'Enquiry' : stage === 'withRm' || stage === 'withGm' ? 'Awaiting approval' : stage === 'approved' || stage === 'sent' ? 'Quoted' : 'Won'
  return { kind: 'Formal', id: FORMAL.quote, customer: FORMAL.customer, need: `${needText()}, ${FORMAL.months} month${FORMAL.months === 1 ? '' : 's'}`, site: FORMAL.site, dates: `${FORMAL.from.slice(0, 6)} – ${FORMAL.to.slice(0, 6)}`, stage: st, follow: STAGE_LABEL[stage], exec: FORMAL.exec, value: quoteTotals(discount).sub, log: [] }
}
