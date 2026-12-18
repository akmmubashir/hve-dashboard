import React, { useState } from 'react'
import { TriangleAlert, Scale, Clock3, Gauge, FileWarning } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate, inputCls, type Tone } from '../../../shared/affa/ui'
import { CountChips, THead, NoMatch, Drawer, Facts, StatButton } from '../../../shared/affa/rentalKit'
import { canOpen, useAffa, type ScreenKey } from '../../../shared/affa/context'
import { omr } from '../../../shared/affa/data'
import { useSheets, sheetFixStore } from '../../../shared/affa/billing'

type Props = Partial<typeof args>
type Kind = 'all' | 'dispute' | 'missing' | 'meter' | 'rate' | 'min'

export default function R22BillingExceptions(props: Props) {
  const { state, filter: filterArg } = { ...args, ...props }
  const ctx = useAffa()
  const [filter, setFilter] = useState<Kind>((ctx.focus as Kind) || (filterArg as Kind))
  const [sel, setSel] = useState<Ex | null>(null)
  const sent = useSheets(ctx.flags).filter(s => s.sent)
  const [fix, setFix] = useState<Record<string, string>>({})
  const shown = EX.filter(e => filter === 'all' || e.kind === filter)
  const atRisk = EX.reduce((s, e) => s + e.amount, 0)
  const c = (k: Kind) => EX.filter(e => e.kind === k).length

  return (
    <Shell role="rm" active="billing" context="AFFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Billing exceptions" sub="Hours that cannot be invoiced until Rental fixes them. Finance sees the same list from the billing queue." actions={canOpen(ctx.role, 'F01') && <Button onClick={() => ctx.navigate('F01', { focus: 'billing' })}>Finance billing queue</Button>} />
      <StateGate state={state} emptyTitle="No billing exceptions" emptyText="Every approved hour this period has reached Finance cleanly.">
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <StatButton label="Revenue held" value={omr(atRisk)} note="Estimated at contract rates · not invoiced" tone="alert" onClick={() => setFilter('all')} active={filter === 'all'} />
          <StatButton label="Oldest exception" value="6 days" note="CT-2027-0139 · missing meter" tone="warn" onClick={() => setFilter('meter')} active={filter === 'meter'} />
          <StatButton label="Period close" value="31 Jan" note="Unresolved items roll to February" onClick={canOpen(ctx.role, 'F01') ? () => ctx.navigate('F01') : undefined} />
        </div>
        {sent.length > 0 && <Card className="mb-6">
          <p className="text-[16px] font-semibold">Sent back by Finance</p>
          <p className="mb-2 text-[12px] text-muted">Write what you fixed. The sheet then goes back to Finance, ready to bill.</p>
          {sent.map(s => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 border-b border-line py-3 text-[13px] last:border-b-0">
              <span className="min-w-0 flex-1 basis-60"><b>{s.id}</b> · {s.a} · {s.c}<span className="block text-[12px] text-muted">{s.flag} · {s.h} h · {omr(s.h * s.rate)}</span></span>
              <input aria-label={`What you fixed on ${s.id}`} value={fix[s.id] ?? ''} onChange={e => setFix(x => ({ ...x, [s.id]: e.target.value }))} placeholder="e.g. Signed copy received" className={`${inputCls} !w-64`} />
              <Button size="sm" variant="primary" disabled={!(fix[s.id] ?? '').trim()} onClick={() => { sheetFixStore.set(x => ({ ...x, [s.id]: { s: 'fixed', note: fix[s.id].trim() } })); ctx.toast(`${s.id} is back with Finance, ready to bill.`) }}>Mark fixed</Button>
            </div>
          ))}
        </Card>}
        <Card pad={false}>
          <div className="p-4 sm:p-6 sm:pb-4">
            <CountChips<Kind> value={filter} onChange={setFilter} items={[
              { value: 'all', label: 'All', count: EX.length },
              { value: 'dispute', label: 'Disputed hours', count: c('dispute'), tone: 'alert' },
              { value: 'missing', label: 'Missing timesheet', count: c('missing'), tone: 'alert' },
              { value: 'meter', label: 'No meter evidence', count: c('meter'), tone: 'warn' },
              { value: 'rate', label: 'Rate mismatch', count: c('rate'), tone: 'warn' },
              { value: 'min', label: 'Minimum hours', count: c('min') },
            ]} />
          </div>
          {shown.length === 0 ? <NoMatch text="No exceptions of this type." onClear={() => setFilter('all')} /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-[14px]">
                <THead cols={['Exception', 'Order', 'Customer', 'Hours', 'Age', 'Owner', 'Held']} end={['Held', 'Hours']} />
                <tbody>
                  {shown.map(e => {
                    const k = KIND[e.kind]
                    return (
                      <tr key={e.id} onClick={() => setSel(e)} className="h-14 cursor-pointer border-b border-line last:border-b-0 hover:bg-page/60">
                        <td className="px-4 ps-6"><span className="flex items-center gap-2"><Pill tone={k.tone} icon={<k.Icon className="h-3 w-3" />}>{k.label}</Pill><span className="text-[13px] text-muted">{e.ref}</span></span></td>
                        <td className="px-4 font-medium">{e.order}</td>
                        <td className="px-4 text-muted">{e.customer}</td>
                        <td className="tabular px-4 text-end">{e.hours} h</td>
                        <td className={`tabular px-4 ${e.age >= 4 ? 'font-medium text-alert' : 'text-muted'}`}>{e.age} d</td>
                        <td className="px-4 text-[13px]">{e.owner}</td>
                        <td className="tabular px-4 pe-6 text-end font-semibold">{omr(e.amount)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </StateGate>

      <Drawer open={!!sel} onClose={() => setSel(null)} title={sel ? `${KIND[sel.kind].label} · ${sel.ref}` : ''} sub={sel ? `${sel.order} · ${sel.customer}` : ''}
        footer={sel && <><Button onClick={() => ctx.navigate('R19')}>Open order</Button><Button variant="primary" onClick={() => ctx.navigate(sel.fix.to, sel.fix.focus ? { focus: sel.fix.focus } : undefined)}>{sel.fix.label}</Button></>}>
        {sel && <div className="space-y-4">
          <p className="text-[14px]">{sel.detail}</p>
          <Facts rows={[['Hours affected', `${sel.hours} h`], ['Revenue held', omr(sel.amount)], ['Age', `${sel.age} days`], ['Owner', sel.owner]]} />
          <p className="rounded-[12px] bg-rental-tint px-4 py-3 text-[13px] text-rental-ink">Fixing this releases the hours to the Finance billing queue. Invoiced periods are never edited — late fixes post as an adjustment.</p>
        </div>}
      </Drawer>
    </Shell>
  )
}

export const args = { state: 'ready', filter: 'all' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'nodata', 'error', 'denied'] },
  filter: { control: 'select', options: ['all', 'dispute', 'missing', 'meter', 'rate', 'min'] },
}

const KIND: Record<Exclude<Kind, 'all'>, { label: string; tone: Tone; Icon: React.ComponentType<{ className?: string }> }> = {
  dispute: { label: 'Disputed', tone: 'red', Icon: Scale },
  missing: { label: 'Missing sheet', tone: 'red', Icon: Clock3 },
  meter: { label: 'No meter', tone: 'amber', Icon: Gauge },
  rate: { label: 'Rate mismatch', tone: 'amber', Icon: FileWarning },
  min: { label: 'Minimum hours', tone: 'grey', Icon: TriangleAlert },
}

type Ex = { id: string; kind: Exclude<Kind, 'all'>; ref: string; order: string; customer: string; hours: number; age: number; owner: string; amount: number; detail: string; fix: { label: string; to: ScreenKey; focus?: string } }

const EX: Ex[] = [
  { id: '1', kind: 'dispute', ref: 'TS-0091', order: 'DH-0390', customer: 'Sohar Industrial Builders', hours: 10, age: 2, owner: 'Salim Al Harthy', amount: 150, detail: 'Operator says 10 h, customer signed 8 h, meter shows 8.5 h. Decide which hours bill.', fix: { label: 'Resolve dispute', to: 'R12', focus: 'disputed' } },
  { id: '2', kind: 'missing', ref: 'EX-024 · 20 Jan', order: 'CT-2027-0142', customer: 'Duqm Marine Works', hours: 8, age: 1, owner: 'Mohammed Al Rashdi', amount: 123.077, detail: 'No timesheet for 20 Jan. The monthly minimum is 208 h, so missing days can change the bill.', fix: { label: 'Chase timesheet', to: 'R12', focus: 'missing' } },
  { id: '3', kind: 'missing', ref: 'EX-031 · 19–20 Jan', order: 'DH-0390', customer: 'Sohar Industrial Builders', hours: 16, age: 2, owner: 'Khalid Al Hinai', amount: 240, detail: 'Two days without a timesheet from the operator.', fix: { label: 'Chase timesheet', to: 'R12', focus: 'missing' } },
  { id: '4', kind: 'meter', ref: 'RR-007 · 18 Jan', order: 'CT-2027-0128', customer: 'Batinah Coastal Road JV', hours: 24, age: 3, owner: 'Ahmed Al Balushi', amount: 167.308, detail: 'Equipment-only line billed on meter every 3 days; the 18 Jan reading has no photo.', fix: { label: 'Open meter readings', to: 'R15' } },
  { id: '5', kind: 'meter', ref: 'TM-003 · 14 Jan', order: 'CT-2027-0139', customer: 'Muscat Roads & Bridges', hours: 30, age: 6, owner: 'Aisha Al Farsi', amount: 412.5, detail: 'Reading entered by hand without a photo. Policy needs photo evidence to bill.', fix: { label: 'Open meter readings', to: 'R15' } },
  { id: '6', kind: 'rate', ref: 'DH-0388', order: 'DH-0388', customer: 'Nizwa Builders Est.', hours: 16, age: 1, owner: 'Yousuf Al Mahrouqi', amount: 192, detail: 'Daily rate OMR 96.000 is below the floor OMR 110.000 and was not approved.', fix: { label: 'Open order', to: 'R08', focus: 'direct' } },
  { id: '7', kind: 'min', ref: 'TS-0089', order: 'CT-2027-0139', customer: 'Muscat Roads & Bridges', hours: 7, age: 1, owner: 'Salim Al Harthy', amount: 15, detail: '7 h worked against an 8 h daily minimum. Confirm 8 h bills.', fix: { label: 'Open timesheet', to: 'R12', focus: 'pending' } },
]
