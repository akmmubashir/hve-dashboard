import React, { useState } from 'react'
import { ChevronRight, Camera } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Status, Pill, StateGate, Thumb, Modal, Field, inputCls } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch } from '../../../shared/affa/rentalKit'
import { useView, ViewBar, ViewToggle, RecordCards } from '../../../shared/affa/view'
import { useAffa } from '../../../shared/affa/context'
import { omr, ASSETS, IMG, type AssetId } from '../../../shared/affa/data'
import { useStore } from '../../../shared/affa/store'
import { returnStore } from '../../../shared/affa/rentalStores'
import { useBillingPlans, billOnReturn } from '../../../shared/affa/billingPlan'
import { asker } from '../../../shared/affa/context'
import { logAudit } from '../../../shared/affa/auditLog'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args>
const assetOf = (id: string) => (ASSETS as Record<string, { name: string; img: string }>)[id] ?? { name: id, img: IMG.excavator }
type F = 'today' | 'week' | 'inspection' | 'damage' | 'closed'

export default function R20Returns(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const re = ctx.role === 're'
  const [filter, setFilter] = useState<F>((ctx.focus as F) || (filterArg as F))
  const checks = useStore(returnStore)
  const [collect, setCollect] = useState(false)
  const [view, setView] = useView('returns')
  const plans = useBillingPlans()
  // Direct hires confirmed in the system join the list so their return can be recorded.
  const live: Ret[] = plans.filter(p => p.kind === 'Direct hire').map(p => ({ asset: p.summary.split(' ')[0], order: p.ref, customer: p.customer, due: 'Today 15:00', stage: 'Collection booked', ops: 'pending', fin: 'pending', damage: 0, group: 'today' as const }))
  const rows = [...live, ...RET].map(r => (checks[r.asset] && r.group === 'today' ? { ...r, group: 'inspection' as const, due: 'Collected 20 Jan', ops: 'pending', stage: `Waiting for inspection · ${checks[r.asset].meter.toLocaleString()} h${checks[r.asset].damage ? ` · ${checks[r.asset].damage}` : ''}` } : r.order === 'CT-2027-0142' && ctx.flags.returnStarted ? { ...r, group: 'inspection' as const, stage: 'Inspection started' } : r))
  const shown = rows.filter(r => (filter === 'week' ? r.group === 'today' || r.group === 'week' : r.group === filter || (filter === 'damage' && !!r.damage)))

  return (
    <Shell role={re ? 're' : 'rm'} active="returns" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Returns" sub="Each return closes twice: operations (inspection, meter, damage) and finance (final bill, deposit). Open a row for dual closure." />
      <StateGate state={state} emptyTitle="No returns due" emptyText="Returns appear here when a contract or direct hire nears its end date.">
        <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4">
            <CountChips<F> value={filter} onChange={setFilter} items={[
              { value: 'today', label: 'Due today', count: rows.filter(r => r.group === 'today').length, tone: 'warn' },
              { value: 'week', label: 'Due this week', count: rows.filter(r => r.group === 'today' || r.group === 'week').length },
              { value: 'inspection', label: 'In inspection', count: rows.filter(r => r.group === 'inspection').length },
              { value: 'damage', label: 'Damage to charge', count: rows.filter(r => r.damage).length, tone: 'alert' },
              { value: 'closed', label: 'Closed this month', count: rows.filter(r => r.group === 'closed').length },
            ]} />
          </div>
          <ViewBar value={view} onChange={setView} />
          {shown.length === 0 ? <NoMatch text="No returns in this view." onClear={() => setFilter('week')} /> : view === 'cards' ? (
            <RecordCards items={shown.map(r => ({
              key: r.order + r.asset, title: r.asset, sub: `${assetOf(r.asset).name} · ${r.order}`, lead: <Thumb src={assetOf(r.asset).img} size={40} />, onClick: () => ctx.navigate('R24'), tone: r.damage ? 'alert' as const : undefined,
              fields: [['Customer', r.customer], ['Due', r.due], ['Stage', r.stage], ['Damage', r.damage ? <span className="font-semibold text-alert">{omr(r.damage)}</span> : <span className="text-faint">—</span>], ['Ops closure', <Status s={r.ops} />], ['Finance closure', <Status s={r.fin} />]],
            }))} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-[14px]">
                <THead cols={['Machine', 'Order', 'Customer', 'Due', 'Stage', 'Ops closure', 'Finance closure', 'Damage', '']} end={['Damage']} />
                <tbody>
                  {shown.map(r => (
                    <tr key={r.order + r.asset} onClick={() => ctx.navigate('R24')} className="h-16 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                      <td className="px-4 ps-6"><span className="flex items-center gap-3"><Thumb src={assetOf(r.asset).img} size={30} /><span><span className="block font-semibold">{r.asset}</span><span className="block text-[12px] text-muted">{assetOf(r.asset).name}</span></span></span></td>
                      <td className="px-4 font-medium">{r.order}</td>
                      <td className="px-4 text-muted">{r.customer}</td>
                      <td className="tabular px-4 text-[13px]">{r.due}</td>
                      <td className="px-4 text-[13px]">{r.stage}</td>
                      <td className="px-4"><Status s={r.ops} /></td>
                      <td className="px-4"><Status s={r.fin} /></td>
                      <td className="tabular px-4 text-end">{r.damage ? <span className="font-medium text-alert">{omr(r.damage)}</span> : <span className="text-faint">—</span>}</td>
                      <td className="px-4 pe-6 text-end"><ChevronRight className="inline h-4 w-4 text-faint rtl:rotate-180" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-6 py-3 text-[12px] text-muted">
            <Camera className="h-3.5 w-3.5" />Record the final meter and four photos when you collect a machine. Inspection slot today 15:00.
            {rows.some(r => r.group === 'today') && <Button size="sm" className="ms-auto" onClick={() => setCollect(true)}>Record a return</Button>}
          </div>
        </Card>
      </StateGate>
      {collect && <CollectModal due={rows.filter(r => r.group === 'today')} onClose={() => setCollect(false)} />}
    </Shell>
  )
}

const VIEWS = ['Front', 'Rear', 'Left', 'Right']
/** Last known meter, so a wrong reading is caught on the spot. */
const LAST: Partial<Record<AssetId, number>> = { 'TM-003': 3120, 'FL-008': 2210 }
function CollectModal({ due, onClose }: { due: Ret[]; onClose: () => void }) {
  const ctx = useAffa()
  const [asset, setAsset] = useState(due[0].asset), [meter, setMeter] = useState(''), [photos, setPhotos] = useState<string[]>([]), [damage, setDamage] = useState(''), [tried, setTried] = useState(false)
  const last = LAST[asset] ?? 0, m = Number(meter)
  const bad = !meter || !(m > 0) ? 'Enter the reading on the meter.' : m < last ? `The last reading was ${last.toLocaleString()} h. Check the meter again.` : undefined
  const save = () => {
    setTried(true)
    if (bad || photos.length < VIEWS.length) return
    returnStore.set(x => ({ ...x, [asset]: { meter: m, photos, damage: damage.trim() } }))
    const me = asker(ctx.role)
    logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Recorded a return', rec: asset, diff: `${m} h · ${photos.length} photos` })
    const bill = billOnReturn(asset)
    onClose(); ctx.toast(`${asset} is back. The workshop inspects it next; it can’t be booked until it is released.${bill ? ` ${bill}` : ''}`)
  }
  return (
    <Modal open onClose={onClose} title="Record a return" sub="What you see when you collect the machine" footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save return</Button></>}>
      <div className="space-y-4">
        <Field label="Machine" required><Select value={asset} onChange={e => setAsset(e.target.value as AssetId)} className={inputCls}>{due.map(r => <option key={r.asset} value={r.asset}>{r.asset} · {r.customer}</option>)}</Select></Field>
        <Field label="Meter reading (h)" required hint={`Last reading ${last.toLocaleString()} h`} error={tried ? bad : undefined}><input value={meter} onChange={e => setMeter(e.target.value)} inputMode="decimal" className={inputCls} /></Field>
        <Field label="Photos" required error={tried && photos.length < VIEWS.length ? `Take all four: ${VIEWS.filter(v => !photos.includes(v)).join(', ')} missing.` : undefined}>
          <div className="grid grid-cols-4 gap-2">{VIEWS.map(v => <button key={v} type="button" aria-pressed={photos.includes(v)} onClick={() => setPhotos(p => (p.includes(v) ? p.filter(x => x !== v) : [...p, v]))} className={`rounded-[10px] border border-dashed px-2 py-3 text-[12px] font-medium ${photos.includes(v) ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}><Camera className="mx-auto mb-1 h-4 w-4" />{v}</button>)}</div>
        </Field>
        <Field label="Damage or missing parts" hint="Leave empty if there is none"><input value={damage} onChange={e => setDamage(e.target.value)} className={inputCls} /></Field>
      </div>
    </Modal>
  )
}

export const args = { state: 'ready', filter: 'week' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['today', 'week', 'inspection', 'damage', 'closed'] },
}

type Ret = { asset: AssetId; order: string; customer: string; due: string; stage: string; ops: string; fin: string; damage: number; group: 'today' | 'week' | 'inspection' | 'closed' }

const RET: Ret[] = [
  { asset: 'TM-003', order: 'DH-0381', customer: 'Al Batinah Contracting LLC', due: 'Today 15:00', stage: 'Collection booked', ops: 'pending', fin: 'pending', damage: 0, group: 'today' },
  { asset: 'FL-008', order: 'CT-2027-0131', customer: 'Sohar Industrial Builders', due: 'Today 15:00', stage: 'Awaiting pickup', ops: 'pending', fin: 'pending', damage: 0, group: 'today' },
  { asset: 'RR-007', order: 'CT-2027-0128', customer: 'Batinah Coastal Road JV', due: 'Sun 24 Jan', stage: 'Customer notified', ops: 'draft', fin: 'draft', damage: 0, group: 'week' },
  { asset: 'EX-024', order: 'CT-2027-0142', customer: 'Duqm Marine Works', due: 'Sun 31 Jan', stage: 'Extend or return?', ops: 'draft', fin: 'draft', damage: 0, group: 'week' },
  { asset: 'JCB-031', order: 'DH-0379', customer: 'Muscat Roads & Bridges', due: 'Returned 17 Jan', stage: 'Bucket teeth missing', ops: 'approved', fin: 'pending', damage: 185.5, group: 'inspection' },
  { asset: 'EX-031', order: 'DH-0374', customer: 'Oman Gas Pipelines LLC', due: 'Returned 12 Jan', stage: 'Closed', ops: 'approved', fin: 'approved', damage: 0, group: 'closed' },
  { asset: 'CR-012', order: 'CT-2026-0118', customer: 'Al Wusta Infra Co', due: 'Returned 05 Jan', stage: 'Closed · deposit refunded', ops: 'approved', fin: 'approved', damage: 0, group: 'closed' },
]
