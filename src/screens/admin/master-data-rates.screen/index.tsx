import React, { useState } from 'react'
import { Pencil } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, Tabs, Imported, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { THead, CountLink } from '../../../shared/affa/lists'
import { createStore, useStore } from '../../../shared/affa/store'
import { logAudit } from '../../../shared/affa/auditLog'
import { useAffa, asker, type ScreenKey } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'

type Props = Partial<typeof args>

export default function AD04MasterData(props: Props) {
  const { state, tab: tabArg } = { ...args, ...props }
  const ctx = useAffa()
  const [tab, setTab] = useState(tabArg)
  const changed = useStore(rateStore)
  const [edit, setEdit] = useState<Rate | null>(null)
  const version = 4 + Object.values(changed).reduce((a, x) => a + x.length, 0)
  const now = (r: Rate) => { const list = changed[r.cls] ?? []; return list.filter(x => x.from <= '2027-01-20').pop() ?? r }
  const next = (r: Rate) => (changed[r.cls] ?? []).filter(x => x.from > '2027-01-20').pop()

  return (
    <Shell role="admin" active="master" context="AFFA Heavy Equipment LLC">
      <PageHeader title="Master data & rates" sub={`Rate card v${version} · OMR excluding VAT · open contracts keep their agreed rate`} />
      <StateGate state={state} emptyTitle="No master data" emptyText="Import from Focus or add records to start.">
        <div className="mb-4"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
        <Card pad={false}>
          {tab === 'Rate card' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-[14px]">
                <THead cols={['Equipment class', 'Units', 'Daily', 'Weekly', 'Monthly', 'Minimum daily', 'Operator / hr', '']} end={[1, 2, 3, 4, 5, 6]} />
                <tbody>
                  {RATES.map(base => { const r = { ...base, ...now(base) }, n = next(base); return (
                    <tr key={r.cls} className="h-14 border-b border-line last:border-b-0">
                      <td className="px-5 font-medium">{r.cls}{n && <span className="block text-[12px] font-normal text-muted">{omr(n.d)} a day from {day(n.from)}</span>}</td>
                      <td className="px-5 text-end"><CountLink n={r.units} onClick={() => ctx.navigate('G03')} /></td>
                      <td className="tabular px-5 text-end">{omr(r.d, { bare: true })}</td>
                      <td className="tabular px-5 text-end">{omr(r.d * 6, { bare: true })}</td>
                      <td className="tabular px-5 text-end">{omr(r.m, { bare: true })}</td>
                      <td className="tabular px-5 text-end text-muted">{omr(r.min, { bare: true })}</td>
                      <td className="tabular px-5 text-end text-muted">{omr(r.op, { bare: true })}</td>
                      <td className="px-5 text-end"><Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => setEdit(n ? { ...base, ...n } : r)}>Edit</Button></td>
                    </tr>
                  ) })}
                </tbody>
              </table>
            </div>
          )}
          {tab !== 'Rate card' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-[14px]">
                <THead cols={['List', 'Records', 'Last changed', 'Source']} end={[1]} />
                <tbody>
                  {LISTS[tab].map(l => (
                    <tr key={l.name} className="h-14 border-b border-line last:border-b-0">
                      <td className="px-5 font-medium">{l.name}</td>
                      <td className="px-5 text-end"><CountLink n={l.n} onClick={() => ctx.navigate(l.to)} /></td>
                      <td className="tabular px-5 text-[13px] text-muted">{l.changed}</td>
                      <td className="px-5">{l.focus ? <Imported /> : <Pill tone="grey">Created in AFFA ERP</Pill>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>
      {edit && <RateModal r={edit} onClose={() => setEdit(null)} onSave={(v, reason) => { const me = asker(ctx.role); rateStore.set(x => ({ ...x, [edit.cls]: [...(x[edit.cls] ?? []).filter(y => y.from !== v.from), v].sort((a, b) => a.from.localeCompare(b.from)) })); logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Changed rate card', rec: edit.cls, diff: `${omr(edit.d)} → ${omr(v.d)} a day from ${day(v.from)} · ${reason}` }); setEdit(null); ctx.toast(`${edit.cls}: new rates apply from ${day(v.from)}.`) }} />}
    </Shell>
  )
}

type Ver = { d: number; m: number; min: number; op: number; from: string }
type Rate = { cls: string; units: number; d: number; m: number; min: number; op: number }
const rateStore = createStore<Record<string, Ver[]>>({}, 'rates')
const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
function RateModal({ r, onClose, onSave }: { r: Rate; onClose: () => void; onSave: (v: Ver, reason: string) => void }) {
  const [f, setF] = useState({ d: String(r.d), m: String(r.m), min: String(r.min), op: String(r.op) }), [from, setFrom] = useState('2027-02-01'), [why, setWhy] = useState(''), [tried, setTried] = useState(false)
  const n = { d: Number(f.d), m: Number(f.m), min: Number(f.min), op: Number(f.op) }
  const pos = (k: keyof typeof n) => (n[k] > 0 ? undefined : 'Enter an amount above zero.')
  const e = { d: pos('d'), m: pos('m') ?? (n.m > n.d * 30 ? 'Higher than 30 daily rates.' : undefined), min: pos('min') ?? (n.min > n.d ? 'The minimum can’t be above the daily rate.' : undefined), op: pos('op'), from: from >= '2027-01-20' ? undefined : 'Choose today or later.', why: why.trim() ? undefined : 'Say why; it stays in the audit log.' }
  const inp = (k: keyof typeof f, label: string) => <Field label={`${label} (OMR)`} required error={tried ? e[k] : undefined}><input value={f[k]} inputMode="decimal" onChange={x => setF({ ...f, [k]: x.target.value })} className={inputCls} /></Field>
  return (
    <Modal open onClose={onClose} title={`${r.cls} rates`} sub="Open contracts keep their agreed rate" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => { setTried(true); if (!Object.values(e).some(Boolean)) onSave({ ...n, from }, why.trim()) }}>Save new rates</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">{inp('d', 'Daily')}{inp('m', 'Monthly')}{inp('min', 'Minimum daily')}{inp('op', 'Operator per hour')}
        <Field label="Applies from" required error={tried ? e.from : undefined}><input type="date" min="2027-01-20" value={from} onChange={x => setFrom(x.target.value)} className={inputCls} /></Field>
        <Field label="Reason" required error={tried ? e.why : undefined}><input value={why} onChange={x => setWhy(x.target.value)} className={inputCls} /></Field></div>
    </Modal>
  )
}

export const args = { state: 'ready', tab: 'Rate card' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  tab: { control: 'select', options: ['Rate card', 'Customers & suppliers', 'Equipment & parts'] },
}

const TABS = ['Rate card', 'Customers & suppliers', 'Equipment & parts']

const RATES = [
  { cls: 'Excavator 20T', units: 24, d: 48, m: 1150, min: 45, op: 3.5 },
  { cls: 'Mobile crane 50T', units: 6, d: 165, m: 3900, min: 150, op: 5 },
  { cls: 'Mobile crane 25T', units: 9, d: 110, m: 2600, min: 100, op: 4.5 },
  { cls: 'Backhoe loader', units: 31, d: 45, m: 1050, min: 41.5, op: 3 },
  { cls: 'Road roller', units: 14, d: 38, m: 880, min: 35, op: 3 },
  { cls: 'Forklift 3–5T', units: 22, d: 28, m: 640, min: 25, op: 2.75 },
  { cls: 'Tar machine', units: 5, d: 72, m: 1700, min: 66, op: 3.5 },
]

const LISTS: Record<string, { name: string; n: number; changed: string; focus: boolean; to: ScreenKey }[]> = {
  'Customers & suppliers': [
    { name: 'Customers', n: 318, changed: '19 Jan 2027', focus: true, to: 'R03' },
    { name: 'Suppliers', n: 142, changed: '15 Jan 2027', focus: true, to: 'P09' },
    { name: 'Payment terms', n: 6, changed: '01 Jan 2027', focus: false, to: 'R03' },
  ],
  'Equipment & parts': [
    { name: 'Equipment units', n: 162, changed: '20 Jan 2027', focus: true, to: 'G03' },
    { name: 'Spare parts', n: 2410, changed: '18 Jan 2027', focus: true, to: 'ST01' },
    { name: 'Service intervals', n: 38, changed: '01 Jan 2027', focus: false, to: 'W10' },
  ],
}
