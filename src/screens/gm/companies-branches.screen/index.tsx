import React, { useState } from 'react'
import { ChevronDown, FileText, Truck, AlarmClock, Wrench, Users, Building2, Plus, ShieldCheck } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shell, PageHeader, ContextBar } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Bar, StateGate, Avatar, Imported, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { THead, CountLink } from '../../../shared/affa/lists'
import { createStore, useStore } from '../../../shared/affa/store'
import { usePeople } from '../../../shared/affa/people'
import { logAudit } from '../../../shared/affa/auditLog'
import { useAffa, asker, type ScreenKey, type NavOpts } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useView, ViewToggle, RecordCards } from '../../../shared/affa/view'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>

export default function G02Companies(props: Props) {
  const { state, view: viewArg } = { ...args, ...props }
  const ctx = useAffa()
  const view = ctx.role === 'admin' ? 'setup' : ctx.role === 'gm' ? 'performance' : viewArg
  const [open, setOpen] = useState<string | null>(ctx.focus ?? 'Sohar')
  const [layout, setLayout] = useView('companies')
  const go = (to: ScreenKey, opts?: NavOpts) => ctx.navigate(to, opts)

  if (view === 'setup') return <Setup state={state} />

  const tot = BRANCHES.reduce((a, b) => ({ rev: a.rev + b.rev, cost: a.cost + b.cost, ar: a.ar + b.ar, units: a.units + b.units }), { rev: 0, cost: 0, ar: 0, units: 0 })

  return (
    <Shell role="gm" active="companies" context="All companies (consolidated)">
      <PageHeader title="Companies & branches" sub="2 companies · 4 branches. Open a branch to see the records behind its numbers." actions={<ViewToggle value={layout} onChange={setLayout} />} />
      {/* <ContextBar items={[{ label: 'Scope', value: 'All companies (consolidated)' }, { label: 'Period', value: 'Jan 2027 (MTD)' }, { label: 'Basis', value: 'Recognized' }, { label: 'Utilization', value: 'Billable ÷ available hours' }]} /> */}

      <StateGate state={state} emptyTitle="No branches in your scope" emptyText="Your user is not assigned to any company. Ask an administrator to add one.">
        {layout === 'cards' ? (
          <div className="space-y-6">
            {COMPANIES.map(co => {
              const rows = BRANCHES.filter(b => b.co === co.name)
              const s = rows.reduce((a, b) => ({ rev: a.rev + b.rev, cost: a.cost + b.cost, ar: a.ar + b.ar, units: a.units + b.units }), { rev: 0, cost: 0, ar: 0, units: 0 })
              return (
                <Card key={co.name} pad={false}>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 pb-0 sm:p-6 sm:pb-0">
                    <div><p className="flex items-center gap-2 text-[16px] font-semibold"><Building2 className="h-4 w-4 text-primary" />{co.name}</p><p className="text-[12px] text-muted">{rows.length} {rows.length === 1 ? 'branch' : 'branches'} · {s.units} units</p></div>
                    <div className="flex flex-wrap gap-2 text-[12px]"><Pill tone="green">Revenue {omr(s.rev)}</Pill><Pill tone="grey">Profit {omr(s.rev - s.cost)}</Pill><Pill tone="red">Overdue {omr(s.ar)}</Pill></div>
                  </div>
                  <RecordCards items={rows.map(b => ({
                    key: b.name, title: b.name, sub: `Manager · ${b.manager}`, lead: <Avatar name={b.manager} size={40} />, onClick: () => go('G03', { focus: `branch:${b.name}` }),
                    badge: b.over ? <Pill tone="red">+18% maint.</Pill> : undefined,
                    fields: [['Units', `${b.units} · ${b.onRent} on rent`], ['Revenue', omr(b.rev)], ['Cost', omr(b.cost)], ['Profit', <b>{omr(b.rev - b.cost)}</b>],
                      ['Utilization', <span className="flex items-center gap-2"><Bar value={b.util} color={b.util < 70 ? '#D97706' : '#2563EB'} /><span className="tabular text-[12px]">{b.util}%</span></span>], ['Overdue AR', <span className="text-alert">{omr(b.ar)}</span>]],
                    foot: <span className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted"><span>{b.contracts} contracts</span><span>{b.jobs} workshop jobs</span><span>{b.approvals} approvals</span></span>,
                  }))} />
                </Card>
              )
            })}
          </div>
        ) : (
        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-[14px]">
              <THead cols={['Company / branch', 'Units', 'Revenue', 'Cost', 'Profit', 'Utilization', 'Overdue AR', '']} end={[1, 2, 3, 4, 6]} />
              {COMPANIES.map(co => {
                const rows = BRANCHES.filter(b => b.co === co.name)
                const s = rows.reduce((a, b) => ({ rev: a.rev + b.rev, cost: a.cost + b.cost, ar: a.ar + b.ar, units: a.units + b.units }), { rev: 0, cost: 0, ar: 0, units: 0 })
                return (
                  <tbody key={co.name}>
                    <tr className="border-b border-line bg-page/40">
                      <td className="px-5 py-3"><p className="flex items-center gap-2 font-semibold"><Building2 className="h-4 w-4 text-primary" />{co.name}</p><p className="text-[12px] text-muted">{rows.length} {rows.length === 1 ? 'branch' : 'branches'} · CR {co.cr}</p></td>
                      <td className="tabular px-5 text-end font-semibold">{s.units}</td>
                      <td className="tabular px-5 text-end font-semibold">{omr(s.rev)}</td>
                      <td className="tabular px-5 text-end font-semibold">{omr(s.cost)}</td>
                      <td className="tabular px-5 text-end font-semibold">{omr(s.rev - s.cost)}</td>
                      <td className="px-5" />
                      <td className="tabular px-5 text-end font-semibold text-alert">{omr(s.ar)}</td>
                      <td />
                    </tr>
                    {rows.map(b => {
                      const isOpen = open === b.name
                      return (
                        <React.Fragment key={b.name}>
                          <tr onClick={() => setOpen(isOpen ? null : b.name)} className={`h-14 cursor-pointer border-b border-line hover:bg-page/60 ${isOpen ? 'bg-primary-tint/30' : ''}`}>
                            <td className="ps-11 pe-5"><p className="font-medium">{b.name}</p><p className="text-[12px] text-muted">Manager · {b.manager}</p></td>
                            <td className="tabular px-5 text-end"><CountLink n={b.units} onClick={() => go('G03', { focus: `branch:${b.name}` })} title={`Open ${b.units} units at ${b.name}`} /></td>
                            <td className="tabular px-5 text-end">{omr(b.rev)}</td>
                            <td className="tabular px-5 text-end">{omr(b.cost)}{b.over && <Pill tone="red" className="ms-2">+18% maint.</Pill>}</td>
                            <td className="tabular px-5 text-end font-semibold">{omr(b.rev - b.cost)}</td>
                            <td className="px-5"><div className="flex w-36 items-center gap-2"><Bar value={b.util} color={b.util < 70 ? '#D97706' : '#2563EB'} /><span className="tabular w-9 text-end text-[13px]">{b.util}%</span></div></td>
                            <td className="tabular px-5 text-end text-alert">{omr(b.ar)}</td>
                            <td className="w-10 pe-4"><ChevronDown className={`h-4 w-4 text-muted transition-transform duration-200 ease-out ${isOpen ? 'rotate-180' : ''}`} /></td>
                          </tr>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <tr className="border-b border-line">
                                <td colSpan={8} className="p-0">
                                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="overflow-hidden">
                                    <div className="grid gap-2 bg-page/50 px-5 py-4 ps-11 sm:grid-cols-2 xl:grid-cols-5">
                                      {[
                                        { Icon: FileText, label: 'Active contracts', n: b.contracts, to: 'R19' as ScreenKey },
                                        { Icon: Truck, label: 'Units on rent', n: b.onRent, to: 'G03' as ScreenKey, focus: `branch:${b.name}` },
                                        { Icon: Wrench, label: 'Open workshop jobs', n: b.jobs, to: 'W01' as ScreenKey },
                                        { Icon: AlarmClock, label: 'Overdue invoices', n: b.overdueInv, to: 'F01' as ScreenKey, focus: 'overdue', alert: true },
                                        { Icon: ShieldCheck, label: 'Approvals waiting', n: b.approvals, to: 'G04' as ScreenKey, focus: `branch:${b.name}` },
                                      ].map(r => (
                                        <button key={r.label} onClick={() => go(r.to, r.focus ? { focus: r.focus } : undefined)} className="flex items-center gap-3 rounded-[12px] border border-line bg-card px-3 py-2.5 text-start transition-colors hover:border-primary-line">
                                          <r.Icon className={`h-4 w-4 shrink-0 ${r.alert ? 'text-alert' : 'text-muted'}`} />
                                          <span className="min-w-0 flex-1 truncate text-[13px] text-muted">{r.label}</span>
                                          <span className={`tabular text-[15px] font-semibold ${r.alert ? 'text-alert' : ''}`}>{r.n}</span>
                                        </button>
                                      ))}
                                    </div>
                                  </motion.div>
                                </td>
                              </tr>
                            )}
                          </AnimatePresence>
                        </React.Fragment>
                      )
                    })}
                  </tbody>
                )
              })}
              <tfoot>
                <tr className="border-t-2 border-border">
                  <td className="px-5 py-3 font-semibold">Group total</td>
                  <td className="tabular px-5 text-end font-semibold">{tot.units}</td>
                  <td className="tabular px-5 text-end font-semibold">{omr(tot.rev)}</td>
                  <td className="tabular px-5 text-end font-semibold">{omr(tot.cost)}</td>
                  <td className="tabular px-5 text-end font-semibold">{omr(tot.rev - tot.cost)}</td>
                  <td className="px-5 text-[12px] text-muted">Weighted 79%</td>
                  <td className="tabular px-5 text-end font-semibold text-alert">{omr(tot.ar)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>)}
        <p className="mt-3 text-[12px] text-muted">Inter-company rentals between the two companies are eliminated from group totals. Costs before 01 Jul 2026 are imported from Focus.</p>
      </StateGate>
    </Shell>
  )
}

function Setup({ state }: { state: string }) {
  const ctx = useAffa()
  const added = useStore(branchStore)
  const [adding, setAdding] = useState(false)
  const [layout, setLayout] = useView('companies-setup')
  return (
    <Shell role="admin" active="companies" context="Group administration">
      <PageHeader
        title="Companies & branches"
        sub="Legal entities and the branches under them. Users, approval limits and policies are scoped to these."
        actions={<><ViewToggle value={layout} onChange={setLayout} /><Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>Add branch</Button></>}
      />
      <StateGate state={state} emptyTitle="No companies set up" emptyText="Add the first legal entity to start assigning users and branches.">
        <div className="space-y-6">
          {COMPANIES.map(co => {
            const rows = [...BRANCHES, ...added].filter(b => b.co === co.name)
            return (
              <Card key={co.name} pad={false}>
                <div className="flex flex-wrap items-start justify-between gap-3 p-6 pb-4">
                  <div>
                    <h2 className="text-[16px] font-semibold">{co.name}</h2>
                    <p className="mt-0.5 text-[12px] text-muted">CR {co.cr} · VAT TRN {co.trn} · Base currency OMR · Fiscal year Jan–Dec</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2"><Pill tone="green">Active</Pill>{co.focus && <Imported />}</div>
                </div>
                {layout === 'cards' ? (
                  <RecordCards items={rows.map(b => ({
                    key: b.name, title: b.name, sub: b.code, lead: <Avatar name={b.manager} size={40} />,
                    badge: 'draft' in b ? <Pill tone="grey">Opens {b.live}</Pill> : b.migrating ? <Pill tone="amber">Migration</Pill> : <Pill tone="green">Live</Pill>,
                    fields: [['Branch manager', b.manager], ['Live since', b.live], ['Users', <CountLink n={b.users} onClick={() => ctx.navigate('AD02', { focus: `branch:${b.name}` })} />], ['Units', <CountLink n={b.units} onClick={() => ctx.navigate('G03', { focus: `branch:${b.name}` })} />]],
                  }))} />
                ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-[14px]">
                    <THead cols={['Branch', 'Code', 'Branch manager', 'Users', 'Units', 'Live since', 'Status']} end={[3, 4]} />
                    <tbody>
                      {rows.map(b => (
                        <tr key={b.name} className="h-14 border-b border-line last:border-b-0">
                          <td className="px-5 font-medium">{b.name}</td>
                          <td className="tabular px-5 text-muted">{b.code}</td>
                          <td className="px-5"><span className="flex items-center gap-2"><Avatar name={b.manager} size={26} />{b.manager}</span></td>
                          <td className="px-5 text-end"><CountLink n={b.users} onClick={() => ctx.navigate('AD02', { focus: `branch:${b.name}` })} title={`Open ${b.users} users at ${b.name}`} /></td>
                          <td className="px-5 text-end"><CountLink n={b.units} onClick={() => ctx.navigate('G03', { focus: `branch:${b.name}` })} /></td>
                          <td className="tabular px-5 text-muted">{b.live}</td>
                          <td className="px-5">{'draft' in b ? <Pill tone="grey">Opens {b.live}</Pill> : b.migrating ? <Pill tone="amber">Migration in progress</Pill> : <Pill tone="green">Live</Pill>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>)}
              </Card>
            )
          })}
          <p className="flex items-center gap-2 text-[12px] text-muted"><Users className="h-4 w-4" />A user scoped to a branch sees only that branch’s records. Moving a branch between companies is not allowed once it has posted transactions.</p>
        </div>
      </StateGate>
      {adding && <BranchModal codes={[...BRANCHES, ...added].map(b => b.code)} onClose={() => setAdding(false)} onSave={b => { const me = asker(ctx.role); branchStore.set(x => [...x, b]); logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Added branch', rec: b.code, diff: `${b.name} · ${b.co}` }); setAdding(false); ctx.toast(`${b.name} added. It opens on ${b.live}; assign its users in Users & roles.`) }} />}
    </Shell>
  )
}

type Branch = Omit<(typeof BRANCHES)[number], 'over'> & { draft: true }
const branchStore = createStore<Branch[]>([], 'branches')
function BranchModal({ codes, onClose, onSave }: { codes: string[]; onClose: () => void; onSave: (b: Branch) => void }) {
  const managers = usePeople().filter(p => ['rm', 'gm'].includes(p.role) && p.status === 'active')
  const [co, setCo] = useState(COMPANIES[0].name), [name, setName] = useState(''), [code, setCode] = useState(''), [manager, setManager] = useState(''), [live, setLive] = useState('2027-02-01'), [tried, setTried] = useState(false)
  const e = { name: !name.trim() ? 'Enter the branch name.' : undefined, code: !/^[A-Z]{2}-[A-Z]{3}$/.test(code) ? 'Use the pattern HE-NZW.' : codes.includes(code) ? 'This code is already used.' : undefined, manager: manager ? undefined : 'Choose who approves for this branch.', live: live && live >= '2027-01-20' ? undefined : 'Choose today or later.' }
  const save = () => { setTried(true); if (!Object.values(e).some(Boolean)) onSave({ co, name: name.trim(), code, manager, rev: 0, cost: 0, util: 0, ar: 0, units: 0, onRent: 0, contracts: 0, jobs: 0, overdueInv: 0, approvals: 0, users: 0, live: new Date(live).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }), migrating: false, draft: true }) }
  return (
    <Modal open onClose={onClose} title="Add branch" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add branch</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Company" required><Select value={co} onChange={x => setCo(x.target.value)} className={inputCls}>{COMPANIES.map(c => <option key={c.name}>{c.name}</option>)}</Select></Field></div>
        <Field label="Branch name" required error={tried ? e.name : undefined}><input value={name} onChange={x => setName(x.target.value)} className={inputCls} /></Field>
        <Field label="Code" required error={tried ? e.code : undefined}><input value={code} onChange={x => setCode(x.target.value.toUpperCase())} placeholder="HE-NZW" className={inputCls} /></Field>
        <Field label="Branch manager" required error={tried ? e.manager : undefined}><Select value={manager} onChange={x => setManager(x.target.value)} className={inputCls}><option value="">Choose…</option>{managers.map(p => <option key={p.id}>{p.name}</option>)}</Select></Field>
        <Field label="Opens on" required error={tried ? e.live : undefined}><input type="date" min="2027-01-20" value={live} onChange={x => setLive(x.target.value)} className={inputCls} /></Field>
      </div>
    </Modal>
  )
}

export const args = {
  state: 'ready',
  view: 'performance',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  view: { control: 'radio', options: ['performance', 'setup'] },
}

const COMPANIES = [
  { name: 'AFFA Heavy Equipment LLC', cr: '1048213', trn: 'OM1100048213', focus: true },
  { name: 'AFFA Logistics & Cranes LLC', cr: '1192734', trn: 'OM1100192734', focus: false },
]

const BRANCHES = [
  { name: 'Muscat', code: 'HE-MCT', co: 'AFFA Heavy Equipment LLC', manager: 'Saif Al Mamari', rev: 31200, cost: 22400, util: 84, ar: 5100, units: 58, onRent: 44, contracts: 38, jobs: 7, overdueInv: 4, approvals: 2, users: 41, live: '01 Jan 2027', migrating: false },
  { name: 'Sohar', code: 'HE-SOH', co: 'AFFA Heavy Equipment LLC', manager: 'Salim Al Harthy', rev: 27900, cost: 20950, util: 81, ar: 7400, units: 52, onRent: 38, contracts: 33, jobs: 9, overdueInv: 5, approvals: 3, users: 36, live: '01 Jan 2027', migrating: false, over: true },
  { name: 'Duqm', code: 'HE-DQM', co: 'AFFA Heavy Equipment LLC', manager: 'Yousuf Al Wahaibi', rev: 17600, cost: 12300, util: 76, ar: 3900, units: 34, onRent: 21, contracts: 19, jobs: 6, overdueInv: 2, approvals: 2, users: 22, live: '01 Jan 2027', migrating: false },
  { name: 'Salalah', code: 'LC-SLL', co: 'AFFA Logistics & Cranes LLC', manager: 'Ali Al Shanfari', rev: 8700, cost: 6500, util: 68, ar: 1900, units: 18, onRent: 9, contracts: 11, jobs: 2, overdueInv: 1, approvals: 0, users: 14, live: '15 Jan 2027', migrating: true },
]
