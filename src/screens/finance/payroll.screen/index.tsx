import React, { useState } from 'react'
import { FileDown, Send, BookCheck, Banknote, Info, CircleCheck, TriangleAlert } from 'lucide-react'
import { Card, CardHeader, Button, Pill, Tabs } from '../../../shared/affa/ui'
import { useAffa, asker } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { FinFrame, Fig, DataTable, KV, STATE_OPTIONS } from '../../../shared/affa/finance'
import { createStore, useStore } from '../../../shared/affa/store'
import { raise, useApprovals, APPROVER_NAME } from '../../../shared/affa/approvals'
import { useSettings } from '../../../shared/affa/settings'
import { logAudit } from '../../../shared/affa/auditLog'
import { postingBlocked } from '../../../shared/affa/books'

type Props = Partial<typeof args>
type Run = { step: 'none' | 'imported' | 'sent' | 'posted' | 'paid'; req?: string; resolved: boolean }
const runStore = createStore<Run>({ step: 'none', resolved: false }, 'payroll-2027-01')

const ACCRUED = 21400
const ROWS = [
  { dept: 'Operators and drivers', people: 31, basic: 7650, allow: 1890, ot: 1260, acct: '6110 Operator labour' },
  { dept: 'Workshop', people: 12, basic: 3180, allow: 640, ot: 385, acct: '6120 Workshop labour' },
  { dept: 'Rental office', people: 8, basic: 2240, allow: 410, ot: 0, acct: '6100 Salaries' },
  { dept: 'Store and purchase', people: 5, basic: 1150, allow: 210, ot: 65, acct: '6100 Salaries' },
  { dept: 'Finance and administration', people: 7, basic: 2160, allow: 400, ot: 0, acct: '6100 Salaries' },
]
const tot = (r: (typeof ROWS)[number]) => r.basic + r.allow + r.ot
const FINAL = ROWS.reduce((a, r) => a + tot(r), 0)
const LABOUR = [
  { to: 'CT-2027-0142 · Duqm Marine Works', hours: 412, amt: 2160 }, { to: 'CT-2027-0139 · Muscat Roads & Bridges', hours: 386, amt: 1980 }, { to: 'Other contracts and direct hires', hours: 941, amt: 4820 },
  { to: 'Transport trips', hours: 208, amt: 1090 }, { to: 'Not on a job (leave, waiting)', hours: 146, amt: 750 },
]

export default function F14Payroll(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const st = useSettings()
  const run = useStore(runStore)
  const req = useApprovals().find(r => r.id === run.req)
  const [tab, setTab] = useState('Salary cost')
  const me = asker(ctx.role)
  const approved = req?.status === 'approved'
  const back = req?.status === 'rejected' || req?.status === 'correction'
  const step = run.step === 'sent' && back ? 'imported' : run.step
  const at = step === 'none' ? 0 : step === 'imported' ? 1 : step === 'sent' ? (approved ? 3 : 2) : step === 'posted' ? 4 : 5
  const set = (p: Partial<Run>) => runStore.set(r => ({ ...r, ...p }))

  return (
    <FinFrame active="payroll" crumb="Payroll" state={state} title="Payroll accounting" sub="Salaries are worked out by the payroll service. The ERP checks them against approved hours, posts the cost and shares it across contracts."
      actions={<>
        {at === 0 && <Button variant="success" icon={<FileDown className="h-4 w-4" />} onClick={() => { set({ step: 'imported' }); ctx.toast(`January payroll file imported: ${ROWS.reduce((a, r) => a + r.people, 0)} people, ${omr(FINAL)}.`) }}>Import January file</Button>}
        {at === 1 && <Button variant="success" disabled={!run.resolved} icon={<Send className="h-4 w-4" />} onClick={() => {
          const r = raise({ ...me, type: 'Payroll', title: 'January 2027 payroll', approver: 'gm', amount: FINAL, amountLabel: omr(FINAL), route: 'Payroll is approved by the GM before it is posted or paid.', reason: `${omr(FINAL - ACCRUED, { sign: true })} against the accrual of 15 Jan, from overtime.`, evidence: 'Payroll file · approved timesheets', to: 'F14', link: 'payroll:2027-01', approved: 'Approved. Finance can post and pay January payroll.', rejected: 'Rejected. January payroll went back to Finance.' })
          set({ step: 'sent', req: r.id }); ctx.toast(`${r.id} sent to ${APPROVER_NAME[r.approver]}.`, 'info')
        }}>Send for approval</Button>}
        {at === 3 && <Button variant="success" icon={<BookCheck className="h-4 w-4" />} onClick={() => { if (postingBlocked(ctx.toast)) return; set({ step: 'posted' }); logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Posted payroll', rec: 'JV-2027-0631', diff: `${omr(FINAL - ACCRUED)} true-up` }); ctx.toast(`JV-2027-0631 posted: ${omr(FINAL - ACCRUED)} added to the accrual, cost shared across contracts.`) }}>Post to ledger</Button>}
        {at === 4 && <Button variant="success" icon={<Banknote className="h-4 w-4" />} onClick={() => { set({ step: 'paid' }); ctx.toast(`Payment of ${omr(FINAL)} recorded from Bank Muscat 0123. Match it in Cash & bank when the statement arrives.`) }}>Record payment</Button>}
      </>}>
      {st.payroll === 'full' && <p className="mb-6 flex gap-2 rounded-[14px] bg-workshop-tint px-4 py-3 text-[14px] text-workshop-ink"><Info className="mt-0.5 h-4 w-4 shrink-0" />Full payroll is chosen in Policy settings, but its calculation rules are not defined yet. Until they are, this page keeps using the payroll service’s file.</p>}
      <Card className="mb-6">
        <div className="flex flex-wrap gap-1.5">{['Imported', 'Checked', 'GM approval', 'Posted', 'Paid'].map((s, i) => <div key={s} className={`min-w-[100px] flex-1 rounded-[10px] px-3 py-2 text-[12px] font-medium ${i < at ? 'bg-finance-tint text-finance-ink' : i === at ? 'bg-primary text-white' : 'bg-page text-muted'}`}>{s}</div>)}</div>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <Fig label="January payroll" v={at === 0 ? '—' : FINAL} period={at === 0 ? 'File not imported' : 'Jan 2027'} basis={at >= 4 ? 'Recognized' : 'Estimated'} />
          <Fig label="Accrued on 15 Jan" v={ACCRUED} period="JV-2027-0602" basis="Recognized" onClick={() => ctx.navigate('F07')} />
          <Fig label="Difference to post" v={at === 0 ? '—' : at >= 4 ? 0 : FINAL - ACCRUED} period="Mostly overtime" basis={at >= 4 ? 'Recognized' : 'Estimated'} tone={at > 0 && at < 4 ? 'workshop' : 'ink'} />
        </div>
        {run.step === 'sent' && !approved && !back && <p className="mt-4 text-[13px] text-muted">{run.req} is with {APPROVER_NAME[req?.approver ?? 'gm']}.</p>}
        {back && <p className="mt-4 text-[13px] text-alert">{run.req} came back: {req?.trail[req.trail.length - 1]}</p>}
      </Card>

      {at === 0 ? <Card className="py-12 text-center"><p className="text-[15px] font-semibold">No January file yet</p><p className="mt-1 text-[14px] text-muted">Import the file from the payroll service to check it.</p></Card> : <>
        <Card className={`mb-6 ${run.resolved ? '' : 'border-workshop-line'}`}>
          <CardHeader title="Overtime against approved timesheets" />
          {run.resolved ? <p className="flex gap-2 text-[14px]"><CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-finance" />All overtime hours match approved timesheets.</p> : (
            <div className="flex flex-wrap items-center gap-3 text-[14px]"><TriangleAlert className="h-4 w-4 shrink-0 text-workshop" /><p className="min-w-0 flex-1">Mohammed Al Rashdi: payroll file has 14 h, approved timesheets have 12 h.</p><Button size="sm" onClick={() => ctx.navigate('R12')}>Open timesheets</Button><Button size="sm" variant="primary" onClick={() => { set({ resolved: true }); ctx.toast('Approved hours used. The payroll service will carry the 2 h to February.', 'info') }}>Use approved 12 h</Button></div>
          )}
        </Card>
        <div className="mb-4"><Tabs tabs={['Salary cost', 'Shared to contracts', 'Journal']} value={tab} onChange={setTab} /></div>
        {tab === 'Salary cost' && <Card pad={false}><DataTable rows={ROWS} rowKey={r => r.dept} minW={720} cols={[
          { h: 'Department', r: r => <b>{r.dept}</b> }, { h: 'People', end: true, r: r => r.people }, { h: 'Basic', end: true, r: r => omr(r.basic, { bare: true }) }, { h: 'Allowances', end: true, r: r => omr(r.allow, { bare: true }) }, { h: 'Overtime', end: true, r: r => omr(r.ot, { bare: true }) }, { h: 'Total', end: true, r: r => <b>{omr(tot(r))}</b> },
        ]} foot={<tr className="border-t-2 border-line font-semibold"><td className="px-6 py-3">Total</td><td className="tabular px-4 text-end">{ROWS.reduce((a, r) => a + r.people, 0)}</td><td className="tabular px-4 text-end">{omr(ROWS.reduce((a, r) => a + r.basic, 0), { bare: true })}</td><td className="tabular px-4 text-end">{omr(ROWS.reduce((a, r) => a + r.allow, 0), { bare: true })}</td><td className="tabular px-4 text-end">{omr(ROWS.reduce((a, r) => a + r.ot, 0), { bare: true })}</td><td className="tabular px-4 pe-6 text-end">{omr(FINAL)}</td></tr>} />
          <p className="px-6 py-4 text-[12px] text-muted">Individual salaries stay in the payroll service. Social protection and end-of-service figures are added once the accountant confirms the rates.</p></Card>}
        {tab === 'Shared to contracts' && <Card pad={false}><DataTable rows={LABOUR} rowKey={r => r.to} minW={560} cols={[{ h: 'Operators and drivers worked on', r: r => <b>{r.to}</b> }, { h: 'Approved hours', end: true, r: r => r.hours }, { h: 'Labour cost', end: true, r: r => omr(r.amt) }]}
          foot={<tr className="border-t-2 border-line font-semibold"><td className="px-6 py-3">Total operators and drivers</td><td className="tabular px-4 text-end">{LABOUR.reduce((a, r) => a + r.hours, 0).toLocaleString('en-US')}</td><td className="tabular px-4 pe-6 text-end">{omr(LABOUR.reduce((a, r) => a + r.amt, 0))}</td></tr>} /></Card>}
        {tab === 'Journal' && <Card><CardHeader title="JV-2027-0631" sub={at >= 4 ? 'Posted and locked' : 'Preview · posts after approval'} action={<Pill tone={at >= 4 ? 'green' : 'grey'}>{at >= 4 ? 'Posted' : 'Draft'}</Pill>} />
          <KV rows={[['Dr 6110 Operator labour', omr(tot(ROWS[0]))], ['Dr 6120 Workshop labour', omr(tot(ROWS[1]))], ['Dr 6100 Salaries', omr(tot(ROWS[2]) + tot(ROWS[3]) + tot(ROWS[4]))], ['Cr 6100 Salaries (reverse the 15 Jan accrual)', omr(ACCRUED)], ['Cr 2300 Payroll payable', omr(FINAL - ACCRUED)]]} /></Card>}
      </>}
    </FinFrame>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: STATE_OPTIONS } }
