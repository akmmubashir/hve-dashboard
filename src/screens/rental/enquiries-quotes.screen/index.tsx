import React, { useState } from 'react'
import { Plus, Phone, TriangleAlert, ArrowRight, Clock3, Pencil, Info } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Modal, Field, inputCls, type Tone , Segmented } from '../../../shared/affa/ui'
import { CountChips, SearchBox, THead, NoMatch, Drawer, Facts } from '../../../shared/affa/rentalKit'
import { useAffa, asker } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { EXEC_COLOR } from '../../../shared/affa/rentalData'
import { FORMAL, quoteTotals, STAGE_LABEL, needText } from '../../../shared/affa/formalKit'
import { NewRentalChooser, startFormal } from '../../../shared/affa/newRental'
import { useEnquiries, enquiryEditStore, activeEnquiry, type EnquiryEdit } from '../../../shared/affa/enquiries'
import { formalArchive, formalParked, reopenFormal } from '../../../shared/affa/formalKit'
import { formalAtLeast } from '../../../shared/affa/context'
import { machineOf } from '../../../shared/affa/hireClass'
import { useStore } from '../../../shared/affa/store'
import { logAudit } from '../../../shared/affa/auditLog'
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
  const customers = useCustomers()
  const archive = useStore(formalArchive)
  const parked = useStore(formalParked)
  const parkedRows: Enq[] = [...parked].reverse().map(p => ({ kind: 'Formal' as Kind, id: p.quote, customer: customers.find(c => c.id === p.need.custId)?.name ?? 'No customer yet', need: p.need.lines.map(l => `${l.qty} × ${l.cls}`).join(' + '), site: p.need.site || '—', dates: `${shortDay(p.need.from)} – ${shortDay(p.need.to)}`, stage: stageOf(p.stage), follow: STAGE_LABEL[p.stage], exec: 'Ahmed Al Balushi', value: null, log: [['20 Jan', 'Set aside when a new enquiry was started. Open it to carry on.'] as [string, string]] }))
  const isParked = (id: string) => parked.some(p => p.quote === id)
  const archived: Enq[] = archive.map(a => ({ kind: 'Formal' as Kind, id: a.quote, customer: a.customer, need: `${a.need}`, site: a.site, dates: `${a.from.slice(0, 6)} – ${a.to.slice(0, 6)}`, stage: (a.stage === 'lost' ? 'Lost' : 'Won') as Stage, follow: '—', exec: a.exec, value: a.value, log: [['20 Jan', a.stage === 'lost' ? 'Marked lost' : `Contract ${a.contract} created`] as [string, string]] })).reverse()
  const contacts = useContacts()
  const edits = useStore(enquiryEditStore)
  const [editing, setEditing] = useState<Enq | null>(null)
  const rows = [...(formal ? [formal] : []), ...parkedRows, ...archived, ...(created as Enq[]), ...ENQ].filter(e => !edits[e.id]?.merged).filter(e => !re || e.exec === 'Ahmed Al Balushi').map(e => {
    const ed = edits[e.id]
    if (ed) e = { ...e, stage: ed.won ? 'Won' as Stage : e.stage, follow: ed.won ? '—' : ed.follow ?? e.follow, customer: ed.customer ?? e.customer, need: ed.need ?? e.need, site: ed.site ?? e.site, dates: ed.dates ?? e.dates, log: [...e.log, ...ed.log] }
    const c = contacts.filter(x => x.id === e.id)
    return c.length ? { ...e, overdue: false, follow: `Contacted ${c[0].when}`, log: [...e.log, ...c.map(x => [x.when, `${x.how} by ${x.by}: ${x.note}`] as [string, string]).reverse()] } : e
  })
  const kindOf = (e: Enq): Kind => e.kind ?? 'Direct'
  // Open until the contract or direct hire is made. The live formal quote has its own screen.
  const canEdit = (e: Enq) => e.stage !== 'Won' && e.stage !== 'Lost' && e.id !== FORMAL.quote && !isParked(e.id)
  const reopen = (e: Enq) => {
    const r = reopenFormal(e.id, ctx.flags.formalStage, ctx.flags.formalDiscount, 'Ahmed Al Balushi')
    if (!r) return
    ctx.setFlag('formalStage', r.stage); ctx.setFlag('formalDiscount', r.discount); ctx.navigate('R13')
  }
  // Start the quote or the hire from this enquiry, so the form opens with the enquiry's customer and site.
  const start = (e: Enq) => {
    const c = customers.find(x => x.name === e.customer)
    activeEnquiry.set(e.id)
    if (kindOf(e) === 'Formal') {
      const prefill = { site: e.site, ...(c ? { custId: c.id, contact: c.reps?.[0]?.name ?? c.contact ?? '', email: c.reps?.[0]?.email ?? c.email ?? '' } : {}) }
      const stage = ctx.flags.formalStage
      void stage
      startFormal(ctx, prefill)
      enquiryEditStore.set(x => ({ ...x, [e.id]: { ...x[e.id], merged: true, log: x[e.id]?.log ?? [] } }))
      ctx.navigate('R13')
    } else ctx.navigate('R16', c ? { focus: `customer:${c.id}|${e.site}|${machineOf(e.need)}` } : undefined)
  }
  const [kind, setKind] = useState<'all' | Kind>('all')
  const byKind = rows.filter(e => kind === 'all' || kindOf(e) === kind)
  const shown = byKind.filter(e => filter === 'all' || (filter === 'overdue' ? e.overdue : e.stage === filter)).filter(e => !q || (e.id + e.customer + e.need).toLowerCase().includes(q.toLowerCase()))
  const sel = rows.find(e => e.id === selId) ?? null
  const count = (s: F) => byKind.filter(e => (s === 'overdue' ? e.overdue : e.stage === s)).length

  return (
    <Shell role={re ? 're' : 'rm'} active="enquiries" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader
        title={re ? 'Enquiries & quotes' : 'Enquiries'}
        sub="One record from first call to won order. Quote values are pipeline, not earned revenue."
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>New enquiry</Button>}
      />
      <StateGate state={state} emptyTitle="No open enquiries" emptyText="Log a customer call or email to start one.">
        <Card pad={false}>
          <div className="flex flex-col gap-3 p-4 sm:p-6 sm:pb-4">
            <Segmented size="sm" value={kind} onChange={setKind} options={[{ value: 'all', label: `All ${rows.length}` }, { value: 'Formal', label: `Formal contracts ${rows.filter(e => kindOf(e) === 'Formal').length}` }, { value: 'Direct', label: `Direct hiring ${rows.filter(e => kindOf(e) === 'Direct').length}` }]} />
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'all', label: 'All', count: byKind.length },
              { value: 'Enquiry', label: 'New', count: count('Enquiry') },
              { value: 'Quoted', label: 'Quoted', count: count('Quoted') },
              { value: 'Awaiting approval', label: 'Awaiting approval', count: count('Awaiting approval'), tone: 'warn' },
              { value: 'Won', label: 'Won', count: count('Won') },
              { value: 'Lost', label: 'Lost', count: count('Lost') },
              { value: 'overdue', label: 'Follow-up overdue', count: count('overdue'), tone: 'alert' },
            ]} />
            <SearchBox value={q} onChange={setQ} placeholder="Enquiry, customer, machine" className="w-full lg:ms-auto lg:w-56" />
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

      {editing && <EditEnquiry e={editing} names={customers.map(c => c.name)} onClose={() => setEditing(null)} onSave={(patch, what) => {
        const me = asker(ctx.role)
        enquiryEditStore.set(x => ({ ...x, [editing.id]: { ...x[editing.id], ...patch, log: [...(x[editing.id]?.log ?? []), ['20 Jan', `Edited by ${me.by}: ${what}`] as [string, string]] } as EnquiryEdit }))
        logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Edited enquiry', rec: editing.id, diff: what })
        setEditing(null); ctx.toast(`${editing.id} updated.${editing.stage !== 'Enquiry' ? ' It was already quoted: re-issue the quote if the need or dates changed.' : ''}`)
      }} />}
      <NewRentalChooser open={newOpen} onClose={() => setNewOpen(false)} />
      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel ? `${sel.id} · ${sel.customer}` : ''} sub={sel?.need}
        footer={sel && <>
          {canEdit(sel) && <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(sel)}>Edit enquiry</Button>}
          <Button icon={<Phone className="h-4 w-4" />} onClick={() => { const c = customers.find(x => x.name === sel.customer); askContact({ id: sel.id, name: c?.contact ?? sel.customer, phone: c?.phone, about: `${sel.id} · ${sel.customer} · ${sel.need}` }) }}>Log follow-up</Button>
          {isParked(sel.id) && <Button variant="primary" icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => reopen(sel)}>Open quote</Button>}
          {!isParked(sel.id) && sel.stage === 'Enquiry' && (kindOf(sel) === 'Formal' ? <Button variant="primary" onClick={() => start(sel)}>Create quote</Button> : <Button variant="primary" onClick={() => start(sel)}>Create direct hire</Button>)}
          {!isParked(sel.id) && sel.stage === 'Quoted' && <Button variant="primary" icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => ctx.navigate('R13')}>Open quote</Button>}
          {sel.stage === 'Won' && <Button variant="primary" icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => ctx.navigate('R08', { focus: kindOf(sel) === 'Formal' ? 'formal' : 'direct' })}>{kindOf(sel) === 'Formal' ? 'Open contract' : 'Open direct hire'}</Button>}
          {!isParked(sel.id) && sel.stage === 'Awaiting approval' && <Button variant="primary" onClick={() => ctx.navigate('R10', { focus: 'conflict' })}>See availability</Button>}
        </>}>
        {sel && <div className="space-y-4">
          {sel.id === FORMAL.quote && sel.stage !== 'Won' && sel.stage !== 'Lost' && <div className="flex gap-2 rounded-[12px] bg-primary-tint px-4 py-3 text-[13px] text-primary"><Info className="mt-0.5 h-4 w-4 shrink-0" />This quote’s machines, dates and rates are edited in the quote.</div>}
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

function EditEnquiry({ e, names, onClose, onSave }: { e: Enq; names: string[]; onClose: () => void; onSave: (p: Partial<EnquiryEdit>, what: string) => void }) {
  const [f, setF] = useState({ customer: e.customer, need: e.need, site: e.site, dates: e.dates, follow: e.follow })
  const [tried, setTried] = useState(false)
  const bad = { need: !f.need.trim(), site: !f.site.trim(), dates: !f.dates.trim() }
  const set = (k: keyof typeof f) => (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF(x => ({ ...x, [k]: ev.target.value }))
  const save = () => {
    setTried(true)
    if (Object.values(bad).some(Boolean)) return
    const labels: Record<string, string> = { customer: 'customer', need: 'need', site: 'site', dates: 'dates', follow: 'follow-up' }
    const changed = (Object.keys(f) as (keyof typeof f)[]).filter(k => f[k] !== e[k])
    if (!changed.length) { onClose(); return }
    onSave(Object.fromEntries(changed.map(k => [k, f[k]])), changed.map(k => `${labels[k]} ${e[k]} → ${f[k]}`).join('; '))
  }
  return (
    <Modal open onClose={onClose} title="Edit enquiry" sub={`${e.id} · open until the contract is made`} width={520}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save changes</Button></>}>
      <div className="space-y-4">
        <Field label="Customer"><select value={f.customer} onChange={set('customer')} className={inputCls}>{[...new Set([e.customer, ...names])].map(n => <option key={n} value={n}>{n}</option>)}</select></Field>
        <Field label="What they need" required error={tried && bad.need ? 'Say what the customer needs.' : undefined}><input value={f.need} onChange={set('need')} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Site" required error={tried && bad.site ? 'Add the site.' : undefined}><input value={f.site} onChange={set('site')} className={inputCls} /></Field>
          <Field label="Dates" required error={tried && bad.dates ? 'Add the dates.' : undefined}><input value={f.dates} onChange={set('dates')} className={inputCls} /></Field>
        </div>
        <Field label="Next follow-up"><input value={f.follow} onChange={set('follow')} className={inputCls} /></Field>
        {e.stage !== 'Enquiry' && <p className="flex gap-2 rounded-[12px] bg-workshop-tint px-3 py-2 text-[12px] text-workshop-ink"><TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />A quote already exists. Changing the need or dates does not re-price it: re-issue the quote afterwards.</p>}
      </div>
    </Modal>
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
const shortDay = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
const stageOf = (stage: FormalStage): Stage => (stage === 'lost' ? 'Lost' : stage === 'draft' || stage === 'rejected' || stage === 'none' ? 'Enquiry' : stage === 'withRm' || stage === 'withGm' ? 'Awaiting approval' : stage === 'approved' || stage === 'sent' ? 'Quoted' : 'Won')
function formalRow(stage: FormalStage, discount: number): Enq | null {
  if (stage === 'none') return null
  const st: Stage = stageOf(stage)
  return { kind: 'Formal', id: FORMAL.quote, customer: FORMAL.customer, need: `${needText()}, ${FORMAL.months} month${FORMAL.months === 1 ? '' : 's'}`, site: FORMAL.site, dates: `${FORMAL.from.slice(0, 6)} – ${FORMAL.to.slice(0, 6)}`, stage: st, follow: STAGE_LABEL[stage], exec: FORMAL.exec, value: quoteTotals(discount).sub, log: [] }
}
