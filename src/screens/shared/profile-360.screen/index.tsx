import React, { useState } from 'react'
import { Pencil, Ban, Plus, ArrowRight, Building2, Contact, UserRound, Users, RotateCcw, FileText, TriangleAlert } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Pill, Avatar, Tabs, StateGate, Breadcrumbs, KpiCard, Bar, Masked, Status, type Tone } from '../../../shared/affa/ui'
import { Facts } from '../../../shared/affa/rentalKit'
import { useAffa, asker, type ScreenKey } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useCustomers, customerStore, useSuppliers, supplierStore, upsert, CustomerFormModal, SupplierFormModal, type CustomerRec, type Supplier } from '../../../shared/affa/registry'
import { usePeople, peopleStore, canManage, UserFormModal, ROLE_NAMES, roleLimit, type Person } from '../../../shared/affa/people'
import { useSettings } from '../../../shared/affa/settings'
import { useMJobs, STAGE_LABEL, STAGE_TONE, fmtH } from '../../../shared/affa/mechanicJob'
import { ORDER_ROWS, OPERATORS } from '../../../shared/affa/rentalData'
import { DEPTS, CONTRACTS, costOf } from '../../../shared/affa/profitData'
import { raise, APPROVER_NAME } from '../../../shared/affa/approvals'
import { logAudit } from '../../../shared/affa/auditLog'

type Props = Partial<typeof args>
type Kpi = [string, React.ReactNode, string, (() => void)?, ('alert' | 'finance' | 'rental' | 'workshop' | 'fleet' | 'primary')?]
type View = {
  kind: string; title: string; icon: React.ReactNode; badges?: React.ReactNode; meta: React.ReactNode; crumb: [string, ScreenKey]
  alert?: React.ReactNode; kpis: Kpi[]; tabs: Record<string, React.ReactNode>; actions?: React.ReactNode
}

/** One profile page for customers, suppliers, employees, departments and companies: `focus` says which record. */
export default function CU01Profile(props: Props) {
  const { state, record } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  const customers = useCustomers(), suppliers = useSuppliers(), people = usePeople(), jobs = useMJobs()
  const focus = ctx.focus?.includes(':') ? ctx.focus : record
  const kind = focus.slice(0, focus.indexOf(':')), id = focus.slice(focus.indexOf(':') + 1)
  const [tab, setTab] = useState(ctx.tab ?? 'Overview')
  const [edit, setEdit] = useState<null | { c: CustomerRec } | { s: Supplier } | { p: Person }>(null)
  const money = ['gm', 'fm', 'aud'].includes(ctx.role ?? 'gm')
  const me = asker(ctx.role)

  const customer = (c: CustomerRec): View => {
    const orders = ORDER_ROWS.filter(o => o.customer === c.name)
    const free = c.limit - c.used
    return {
      kind: 'Customer', title: c.name, crumb: ['Customers', 'R03'], icon: <Avatar name={c.name} color="#2563EB" size={56} />,
      badges: <><Pill tone={c.credit === 'hold' ? 'red' : c.credit === 'watch' ? 'amber' : 'green'}>{c.credit === 'hold' ? 'On credit hold' : c.credit === 'watch' ? 'Credit watch' : 'Credit OK'}</Pill>{c.trade && <Pill tone="violet">Trade</Pill>}</>,
      meta: `${c.id} · ${c.cr} · ${c.city} · customer since ${c.since}`,
      alert: c.credit === 'hold' ? <>On credit hold: {omr(c.overdue)} overdue.{ctx.role === 'fm' || ctx.role === 'gm' ? '' : ' Finance can release it.'}</> : c.limitAsked ? <>Credit limit {omr(c.limitAsked)} is waiting for Finance.</> : undefined,
      kpis: [
        ['Credit limit', omr(c.limit), `${omr(Math.max(0, free))} free`, undefined, 'primary'],
        ['Used', omr(c.used), c.limit ? `${Math.round((c.used / c.limit) * 100)}% of limit` : 'No limit yet', undefined, c.limit && c.used > c.limit ? 'alert' : 'rental'],
        ['Overdue', omr(c.overdue), 'Invoiced, past due date', () => ctx.navigate(money ? 'F04' : 'F03'), c.overdue ? 'alert' : 'finance'],
        ['Active orders', c.active, 'Formal and direct', () => setTab('Orders'), 'fleet'],
      ],
      tabs: {
        Overview: <div className="grid gap-6 xl:grid-cols-2">
          <Card><CardHeader title="Account" /><Facts rows={[['Contact', `${c.contact} · ${c.phone}`], ['Billing email', c.email ?? '—'], ['VAT number', c.vat || 'Not VAT registered'], ['Payment terms', c.terms ?? '30 days'], ['Account owner', c.exec]]} /></Card>
          <Card><CardHeader title="Credit" sub="Invoiced and not collected, against the limit set by Finance" /><Bar value={c.used} max={Math.max(c.limit, c.used, 1)} color={c.used > c.limit ? '#DC2626' : '#2563EB'} h={10} />
            <p className="mt-3 text-[13px] text-muted">{c.limit === 0 ? 'No credit limit: rentals are paid in advance.' : free < 0 ? `${omr(-free)} over the limit.` : `${omr(free)} can still be used.`} {st.creditBreach === 'block' ? 'New rentals are blocked while on hold.' : st.creditBreach === 'warn' ? 'New rentals show a warning while on hold.' : 'Credit is not checked on new rentals.'}</p></Card>
        </div>,
        Orders: <List empty="No orders yet." rows={orders.map(o => ({ k: o.id, t: `${o.id} · ${o.assets.join(', ')}`, s: `${o.site} · ${o.start} – ${o.end}`, r: <span className="tabular">{omr(o.value)}</span>, b: <Status s={o.status} label={o.statusLabel} />, go: () => ctx.navigate(o.id === 'CT-2027-0142' ? 'R19' : 'R08') }))} />,
        Contacts: <List empty="No one is registered to collect machines. Add a name and email in Edit." rows={(c.reps ?? []).map(r => ({ k: r.email, t: r.name, s: `${r.email}${r.phone ? ` · ${r.phone}` : ''}`, b: <Pill tone="grey">May collect machines</Pill> }))} />,
        Documents: <List empty="" rows={[['Commercial registration', c.cr], ['VAT certificate', c.vat || 'Not given'], ['Signed terms', 'Cancellation, early return and damage rules']].map(d => ({ k: d[0], t: d[0], s: d[1] }))} />,
      },
      actions: <>
        {ctx.role !== 'aud' && <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEdit({ c })}>Edit</Button>}
        {c.credit === 'hold' && (ctx.role === 'fm' || ctx.role === 'gm') && <Button variant="success" onClick={() => { upsert(customerStore, { ...c, credit: 'watch' as const }); logAudit({ who: me.byKey, name: me.by, kind: 'approval', action: 'Released credit hold', rec: c.id, diff: `${omr(c.overdue)} still overdue` }); ctx.toast(`Credit hold on ${c.name} released. It stays on watch.`) }}>Release hold</Button>}
        <Button variant="primary" disabled={c.credit === 'hold' && st.creditBreach === 'block'} icon={<Plus className="h-4 w-4" />} onClick={() => ctx.navigate('R16', { focus: `customer:${c.id}` })}>New rental</Button>
      </>,
    }
  }

  const supplier = (s: Supplier): View => {
    const blocked = s.status === 'blocked'
    const pos: Record<string, [string, string, string][]> = {
      'S-201': [['PO-0217', '3 lines · partially received', 'OMR 2,150.000'], ['PO-0211', 'Batteries · 2 to come', 'OMR 960.000']], 'S-204': [['PO-0209', 'Slew ring bearing · received', 'OMR 1,491.000']], 'S-210': [['EX-031', 'Hired in to 10 Mar 2027', 'OMR 3,600.000 / month']], 'S-220': [['JOB-0091', 'Small oil leak at site', 'OMR 320.000']],
    }
    return {
      kind: 'Supplier', title: s.name, crumb: ['Suppliers', 'P09'], icon: <Avatar name={s.name} color="#D97706" size={56} />,
      badges: <><Pill tone={SUP[s.status][1]}>{SUP[s.status][0]}</Pill><Pill tone="grey">{s.kind}</Pill></>, meta: `${s.id} · ${s.cr} · ${s.city}`,
      alert: s.status === 'new' ? <>Papers are missing. No order can be sent until they are attached in Edit.</> : blocked ? <>Blocked: no new orders. Open orders continue.</> : undefined,
      kpis: [
        ['On time', s.orders ? `${s.onTime}%` : '—', s.orders ? `${s.orders} orders` : 'No orders yet', undefined, s.onTime && s.onTime < 80 ? 'alert' : 'finance'],
        ['Quality', s.quality ? `${s.quality} / 5` : '—', 'From rejected goods', undefined, 'primary'],
        ['Bought', omr(s.spend), 'Last 12 months · Billed to us', undefined, 'workshop'],
        ['We owe', money || ctx.role === 'ps' ? omr(s.payable) : <Masked label="Balance" />, 'Open bills', money ? () => ctx.navigate('F05') : undefined, 'rental'],
      ],
      tabs: {
        Overview: <div className="grid gap-6 xl:grid-cols-2">
          <Card><CardHeader title="Contact" /><Facts rows={[['Contact', `${s.contact} · ${s.phone}`], ['Order email', s.email], ['Payment terms', `${s.terms} · ${s.currency}`], ['Usual warranty', s.warranty], ['Bank details', <Masked key="b" label="Bank details" />]]} /></Card>
          <Card><CardHeader title="What we know" sub="From deliveries, rejected goods and warranty claims" /><p className="text-[14px]">{s.note}</p></Card>
        </div>,
        Orders: <List empty="No open orders." rows={(pos[s.id] ?? []).map(p => ({ k: p[0], t: p[0], s: p[1], r: <span className="tabular">{p[2]}</span>, go: () => (p[0].startsWith('PO') ? ctx.navigate('P06', { focus: p[0] }) : p[0].startsWith('JOB') ? ctx.navigate('W14', { focus: p[0] }) : ctx.navigate('V01', { focus: p[0] })) }))} />,
        Documents: <List empty="" rows={['CR copy', 'VAT certificate', ...(s.kind === 'Equipment hire' ? ['Insurance certificate'] : [])].map(d => ({ k: d, t: d, s: s.status === 'new' ? 'Missing' : 'On file', b: s.status === 'new' ? <Pill tone="red">Missing</Pill> : undefined }))} />,
      },
      actions: ctx.role !== 'aud' && <>
        <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEdit({ s })}>Edit</Button>
        {s.status !== 'new' && <Button variant={blocked ? 'secondary' : 'danger'} icon={blocked ? <RotateCcw className="h-4 w-4" /> : <Ban className="h-4 w-4" />} onClick={() => { upsert(supplierStore, { ...s, status: blocked ? ('approved' as const) : ('blocked' as const) }); logAudit({ who: me.byKey, name: me.by, kind: 'change', action: blocked ? 'Unblocked supplier' : 'Blocked supplier', rec: s.id, diff: s.name }); ctx.toast(blocked ? `${s.name} can receive orders again.` : `${s.name} blocked. No new orders can be sent.`, blocked ? 'success' : 'warn') }}>{blocked ? 'Unblock' : 'Block'}</Button>}
        <Button variant="primary" disabled={blocked || s.status === 'new'} onClick={() => ctx.navigate(s.kind === 'Equipment hire' ? 'R10' : 'P04')}>{s.kind === 'Equipment hire' ? 'Hire in' : 'Ask for a quote'}</Button>
      </>,
    }
  }

  const employee = (p: Person): View => {
    const op = OPERATORS.find(o => o.name === p.name)
    const mine = p.role === 'mech' && p.key === 'anil' ? jobs : []
    const own = ctx.role && asker(ctx.role).by === p.name
    return {
      kind: 'Employee', title: p.name, crumb: ['People', p.role === 'op' ? 'R11' : p.role === 'mech' ? 'W05' : 'AD02'], icon: <Avatar who={p.key || undefined} name={p.name} size={56} />,
      badges: <><Pill tone={p.status === 'active' ? 'green' : p.status === 'disabled' ? 'grey' : 'amber'}>{p.status === 'active' ? 'Active' : p.status === 'disabled' ? 'Deactivated' : p.status === 'draft' ? 'Draft' : 'Invited'}</Pill><Pill tone="indigo">{ROLE_NAMES[p.role]}</Pill></>,
      meta: `${p.id} · ${p.title} · ${p.company}${p.branch !== '—' ? ` · ${p.branch}` : ''}`,
      alert: p.status === 'disabled' ? <>Deactivated{p.disabledReason ? `: ${p.disabledReason}` : ''}. Past records keep this name.</> : undefined,
      kpis: p.role === 'op' ? [
        ['Hours this month', `${op?.hoursMonth ?? 0} h`, 'Approved timesheets', () => ctx.navigate('R12'), 'rental'], ['Missing timesheets', op?.missing ?? 0, 'This month', () => ctx.navigate('R12', { focus: 'missing' }), op?.missing ? 'alert' : 'finance'],
        ['Now on', op?.machine ?? '—', op?.site ?? 'Free to assign', undefined, 'fleet'], ['Licence', p.licenceExpiry ?? op?.licenceExpiry ?? '—', 'Expiry date', undefined, op?.expiring ? 'alert' : 'primary'],
      ] : p.role === 'mech' ? [
        ['Open jobs', mine.filter(j => !['closed', 'declined'].includes(j.stage)).length || p.open, 'Assigned now', () => ctx.navigate('W05'), 'workshop'], ['Hours on jobs', mine.length ? fmtH(mine.reduce((a, j) => a + j.minutes, 0)) : '—', 'This month', undefined, 'rental'],
        ['Repeat faults', mine.filter(j => j.qcNote).length, 'Failed operator test', undefined, 'primary'], ['Skills', (p.trades ?? []).length, (p.trades ?? []).join(', ') || 'None recorded', undefined, 'fleet'],
      ] : [['Approval limit', roleLimit(p.role), 'From the role', undefined, 'primary'], ['Open items', p.open, 'Waiting on this person', undefined, 'workshop'], ['Last sign-in', p.last, p.branch === '—' ? 'All branches' : p.branch, undefined, 'fleet']],
      tabs: {
        Overview: <Card><Facts rows={[['Email', p.email || '—'], ['Phone', p.phone || '—'], ['Works in', `${p.company}${p.branch !== '—' ? ` · ${p.branch}` : ''}`], ['Employment', p.employment === 'agency' ? 'Agency' : 'AFFA staff'], ['Salary', money ? 'Kept in the payroll service' : <Masked key="s" label="Salary" />], ['Signs in with', p.role === 'op' || p.role === 'mech' ? (st.fieldSignIn === 'pin' ? 'Phone and PIN' : 'Email and password') : 'Email and password']]} /></Card>,
        ...(p.role === 'op' ? { Certificates: <List empty="No certificates recorded." rows={(p.certs ?? op?.skills ?? []).map(c => ({ k: c, t: c, s: `Certified operator · licence ${p.licence ?? op?.licence ?? '—'}` }))} /> } : {}),
        ...(p.role === 'mech' ? { Jobs: <List empty="No jobs assigned." rows={mine.map(j => ({ k: j.id, t: `${j.id} · ${j.asset}`, s: `${j.work} · ${fmtH(j.minutes)}`, b: <Pill tone={STAGE_TONE[j.stage]}>{STAGE_LABEL[j.stage]}</Pill>, go: () => ctx.navigate('W14', { focus: j.id }) }))} /> } : {}),
        Access: <List empty="" rows={[{ k: 'r', t: ROLE_NAMES[p.role], s: 'Role' }, { k: 's', t: p.company === 'All companies' ? 'All companies' : `${p.company} · ${p.branch === '—' ? 'all branches' : p.branch}`, s: 'Records this person can see' }]} />,
      },
      actions: (canManage(ctx.role, p.role, st.userCreators) || own) && ctx.role !== 'aud' && <>{own && !canManage(ctx.role, p.role, st.userCreators) ? <Button onClick={() => ctx.navigate('PROFILE')}>My profile settings</Button> : <Button icon={<Pencil className="h-4 w-4" />} onClick={() => setEdit({ p })}>Edit</Button>}</>,
    }
  }

  const department = (name: string): View => {
    const d = DEPTS.find(x => x.name === name) ?? DEPTS[0]
    const over = d.cost - d.budget
    return {
      kind: 'Department', title: d.name, crumb: ['Profitability', 'G07'], icon: <span className="grid h-14 w-14 place-items-center rounded-full bg-fleet-tint text-fleet"><Users className="h-6 w-6" /></span>,
      badges: <Pill tone={over > 0 ? 'red' : 'green'}>{over > 0 ? 'Over budget' : 'Within budget'}</Pill>, meta: `${d.head} · ${d.people} people · Jan 2027 to date`,
      alert: over > 0 ? <>{omr(over)} over the January budget.</> : undefined,
      kpis: [['Revenue', d.rev ? omr(d.rev) : '—', d.rev ? 'Recognized' : 'Internal service', undefined, 'rental'], ['Cost', omr(d.cost), 'Recognized', () => setTab('Cost'), 'workshop'], ['Budget', omr(d.budget), `${Math.round((d.cost / d.budget) * 100)}% used`, money ? () => ctx.navigate('F11') : undefined, over > 0 ? 'alert' : 'finance'], ['Main measure', d.kpi, 'Today', () => ctx.navigate(d.to), 'primary']],
      tabs: {
        Overview: <Card><CardHeader title="Cost against budget" sub="January to date" /><Bar value={d.cost} max={Math.max(d.cost, d.budget)} color={over > 0 ? '#DC2626' : '#16A34A'} h={10} /><p className="mt-3 text-[14px]">{d.rev ? <>Earned {omr(d.rev)} and cost {omr(d.cost)}: contribution <b className={d.rev < d.cost ? 'text-alert' : ''}>{omr(d.rev - d.cost)}</b>.</> : <>This department serves the others, so it has cost but no revenue of its own.</>}</p></Card>,
        Cost: <List empty="" rows={d.costs.map(c => ({ k: c[0], t: c[0], s: `${Math.round((c[1] / d.cost) * 100)}% of department cost`, r: <span className="tabular">{omr(c[1])}</span> }))} />,
        People: <List empty="No users recorded for this department." rows={people.filter(p => (d.name === 'Rental' ? ['rm', 're', 'op'] : d.name === 'Workshop' ? ['wm', 'mech'] : d.name.startsWith('Purchase') ? ['ps'] : d.name.startsWith('Finance') ? ['fm', 'admin'] : []).includes(p.role)).map(p => ({ k: p.id, t: p.name, s: `${p.title} · ${p.branch}`, go: () => ctx.navigate('CU01', { focus: `employee:${p.id}` }) }))} />,
      },
      actions: <Button icon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />} onClick={() => ctx.navigate(d.to)}>Open its dashboard</Button>,
    }
  }

  const company = (name: string): View => {
    const c = COMPANY.find(x => x.name === name) ?? COMPANY[0]
    return {
      kind: 'Company', title: c.name, crumb: ['Companies & branches', 'G02'], icon: <span className="grid h-14 w-14 place-items-center rounded-full bg-primary-tint text-primary"><Building2 className="h-6 w-6" /></span>,
      badges: <Pill tone="green">Active</Pill>, meta: `CR ${c.cr} · VAT ${c.vat} · base currency OMR · fiscal year Jan–Dec`,
      kpis: [['Revenue', omr(c.rev), 'Jan 2027 · Recognized', undefined, 'rental'], ['Cost', omr(c.cost), 'Jan 2027 · Recognized', undefined, 'workshop'], ['Profit', omr(c.rev - c.cost), `${Math.round(((c.rev - c.cost) / c.rev) * 100)}% of revenue`, undefined, 'finance'], ['Overdue', omr(c.ar), 'Receivables', money ? () => ctx.navigate('F04') : undefined, 'alert']],
      tabs: {
        Overview: <Card><Facts rows={[['Branches', c.branches.join(', ')], ['Machines', `${c.units} units`], ['Users', `${c.users}`], ['Uses own workshop', st.ownWorkshop ? 'Yes, with mechanics' : 'No, outside repair only']]} /></Card>,
        Branches: <List empty="" rows={c.branches.map(b => ({ k: b, t: b, s: 'Open its vehicles', go: () => ctx.navigate('G03', { focus: `branch:${b}` }) }))} />,
        Customers: <List empty="" rows={customers.slice(0, 8).map(x => ({ k: x.id, t: x.name, s: `${x.active} active orders`, go: () => ctx.navigate('CU01', { focus: `customer:${x.id}` }) }))} />,
      },
    }
  }

  const c = customers.find(x => x.id === id), s = suppliers.find(x => x.id === id), p = people.find(x => x.id === id)
  const v: View | null = kind === 'customer' && c ? customer(c) : kind === 'supplier' && s ? supplier(s) : kind === 'employee' && p ? employee(p) : kind === 'department' ? department(id) : kind === 'company' ? company(id) : null
  const tabs = v ? Object.keys(v.tabs) : []
  const cur = tabs.includes(tab) ? tab : 'Overview'

  return (
    <Shell role="gm" active={kind === 'customer' ? 'customers' : kind === 'supplier' ? 'suppliers' : kind === 'department' ? 'profit' : kind === 'company' ? 'companies' : 'users'}>
      {!v ? <Card className="mx-auto mt-10 max-w-md text-center"><p className="text-[16px] font-semibold">Record not found</p><p className="mt-1 text-[14px] text-muted">It may have been removed by a demo reset.</p><Button className="mt-4" onClick={ctx.back}>Back</Button></Card> : <>
        <PageHeader crumbs={<Breadcrumbs items={[{ label: v.crumb[0], onClick: () => ctx.navigate(v.crumb[1]) }, { label: v.title }]} />}
          title={<span className="flex items-center gap-4">{v.icon}<span><span className="flex flex-wrap items-center gap-2">{v.title}{v.badges}</span><span className="mt-0.5 block text-[14px] font-normal text-muted">{v.meta}</span></span></span>} actions={v.actions} />
        <StateGate state={state}>
          {v.alert && <p className="mb-6 flex gap-2 rounded-[14px] bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /><span>{v.alert}</span></p>}
          <div className={`grid grid-cols-2 gap-4 ${v.kpis.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
            {v.kpis.map(k => <KpiCard key={k[0]} tint={k[4] ?? 'primary'} icon={KIND_ICON[v.kind]} label={k[0]} value={k[1] as string} basis={k[2]} onClick={k[3]} />)}
          </div>
          <div className="mt-6"><Tabs tabs={tabs} value={cur} onChange={setTab} /></div>
          <div className="mt-6">{v.tabs[cur]}</div>
          {kind === 'customer' && c && cur === 'Overview' && money && CONTRACTS.some(x => x.customer === c.name) && (
            <Card className="mt-6"><CardHeader title="Profit by contract" sub="To date · Recognized" onViewAll={() => ctx.navigate('G07', { tab: 'Contracts' })} />
              <List flat empty="" rows={CONTRACTS.filter(x => x.customer === c.name).map(x => ({ k: x.id, t: x.id, s: `${omr(x.rev)} revenue`, r: <span className={`tabular font-semibold ${x.rev < costOf(x) ? 'text-alert' : ''}`}>{omr(x.rev - costOf(x))}</span> }))} /></Card>
          )}
        </StateGate>
      </>}
      {edit && 'c' in edit && <CustomerFormModal initial={edit.c} onClose={() => setEdit(null)} onSaved={(n, m, asked) => {
        upsert(customerStore, n)
        if (asked) raise({ ...me, type: 'Credit limit', title: `Credit limit for ${n.name}`, approver: 'fm', amount: asked, amountLabel: omr(asked), route: 'Credit limits are set by the Finance Manager.', reason: `Now ${omr(n.limit)}.`, evidence: 'Customer 360', to: 'CU01', focus: `customer:${n.id}`, link: `limit:${n.id}:${asked}`, approved: `Approved. ${n.name} can use ${omr(asked)} credit.`, rejected: `Rejected. The limit stays ${omr(n.limit)}.` })
        logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Edited customer', rec: n.id, diff: n.name }); setEdit(null); ctx.toast(m)
      }} />}
      {edit && 's' in edit && <SupplierFormModal initial={edit.s} onClose={() => setEdit(null)} onSaved={(n, m) => { upsert(supplierStore, n); logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Edited supplier', rec: n.id, diff: n.name }); setEdit(null); ctx.toast(m) }} />}
      {edit && 'p' in edit && <UserFormModal initial={edit.p} onClose={() => setEdit(null)} onSaved={(n, m) => { upsert(peopleStore, n); logAudit({ who: me.byKey, name: me.by, kind: 'access', action: 'Edited user', rec: n.id, diff: n.name }); setEdit(null); ctx.toast(m) }} />}
    </Shell>
  )
}

type Item = { k: string; t: string; s: string; r?: React.ReactNode; b?: React.ReactNode; go?: () => void }
function List({ rows, empty, flat }: { rows: Item[]; empty: string; flat?: boolean }) {
  const body = rows.length === 0 ? <p className="p-8 text-center text-[14px] text-muted">{empty}</p> : (
    <ul className="divide-y divide-line">{rows.map(r => {
      const inner = <><span className="min-w-0 flex-1"><span className="block text-[14px] font-medium">{r.t}</span><span className="block text-[12px] text-muted">{r.s}</span></span>{r.b}{r.r && <span className="text-[14px]">{r.r}</span>}</>
      const cls = `flex w-full flex-wrap items-center gap-3 py-3 text-start ${flat ? '' : 'px-6'}`
      return <li key={r.k}>{r.go ? <button onClick={r.go} className={`${cls} hover:bg-page`}>{inner}<ArrowRight className="h-4 w-4 text-faint rtl:rotate-180" /></button> : <div className={cls}>{inner}</div>}</li>
    })}</ul>
  )
  return flat ? body : <Card pad={false}>{body}</Card>
}

const KIND_ICON: Record<string, React.ReactNode> = { Customer: <UserRound className="h-5 w-5" />, Supplier: <Contact className="h-5 w-5" />, Employee: <UserRound className="h-5 w-5" />, Department: <Users className="h-5 w-5" />, Company: <FileText className="h-5 w-5" /> }
export const SUP: Record<Supplier['status'], [string, Tone]> = { preferred: ['Preferred', 'green'], approved: ['Approved', 'blue'], new: ['Papers missing', 'amber'], blocked: ['Blocked', 'red'] }
const COMPANY = [
  { name: 'AFFA Heavy Equipment LLC', cr: '1048213', vat: 'OM1100048213', rev: 76700, cost: 55650, ar: 16400, units: 144, users: 99, branches: ['Muscat', 'Sohar', 'Duqm'] },
  { name: 'AFFA Logistics & Cranes LLC', cr: '1192734', vat: 'OM1100192734', rev: 8700, cost: 6500, ar: 1900, units: 18, users: 14, branches: ['Salalah'] },
]

export const args = { state: 'ready', record: 'customer:C-1021' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] },
  record: { control: 'select', options: ['customer:C-1021', 'supplier:S-201', 'employee:U-090', 'department:Workshop', 'company:AFFA Heavy Equipment LLC'] },
}
