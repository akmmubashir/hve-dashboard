import React from 'react'
import { Lock, ArrowRight, Pencil } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, StateGate } from '../../../shared/affa/ui'
import { THead, CountLink } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'

type Props = Partial<typeof args>

export default function AD03ApprovalRules(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  return (
    <Shell role="admin" active="rules" context="AFFA Heavy Equipment LLC">
      <PageHeader title="Approval rules" sub="Who approves what, up to which amount. Changes take effect from a date and never re-route requests already open." />

      <StateGate state={state} emptyTitle="No approval rules" emptyText="Without rules every request goes to the GM.">
        <Card className="mb-6">
          <p className="mb-3 text-[14px] font-semibold">Fixed controls</p>
          <ul className="grid gap-2 text-[13px] md:grid-cols-3">
            {LOCKED.map(l => (
              <li key={l} className="flex gap-2 rounded-[12px] bg-slate-tint p-3 text-slate"><Lock className="mt-0.5 h-4 w-4 shrink-0" />{l}</li>
            ))}
          </ul>
        </Card>

        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <THead cols={['Transaction', 'Route', 'Limits', 'Open now', 'Version', '']} end={[3]} />
              <tbody>
                {RULES.map(r => (
                  <tr key={r.name} className="border-b border-line last:border-b-0">
                    <td className="px-5 py-4 font-medium">{r.name}</td>
                    <td className="px-5"><span className="flex flex-wrap items-center gap-1.5 text-[13px]">{r.route.map((s, i) => <React.Fragment key={s}>{i > 0 && <ArrowRight className="h-3.5 w-3.5 text-faint rtl:rotate-180" />}<Pill tone={i === r.route.length - 1 ? 'indigo' : 'grey'}>{s}</Pill></React.Fragment>)}</span></td>
                    <td className="tabular px-5 text-[13px] text-muted">{r.limits}</td>
                    <td className="px-5 text-end">{r.open ? <CountLink n={r.open} onClick={() => ctx.navigate('G04')} /> : <span className="text-muted">0</span>}</td>
                    <td className="px-5 text-[13px] text-muted">{r.ver}</td>
                    <td className="px-5 text-end"><Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => ctx.toast(`Editing “${r.name}” creates a new version — it needs an effective date, a reason and GM approval.`, 'info')}>Edit</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </StateGate>
    </Shell>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] } }

const LOCKED = [
  'No one approves a request they raised — it moves to the next approver.',
  'A request above the approver’s limit can only be forwarded, never approved.',
  'Splitting one purchase into smaller ones to stay under a limit is flagged in Audit.',
]

const RULES = [
  { name: 'Invoice discount', route: ['Finance Manager', 'GM'], limits: 'FM up to OMR 250.000 · GM up to OMR 50,000.000', open: 1, ver: 'v3 · 01 Jan 2027' },
  { name: 'Rate below minimum', route: ['Rental Manager', 'GM'], limits: 'RM up to 10% · GM above', open: 1, ver: 'v2 · 01 Jan 2027' },
  { name: 'Emergency purchase', route: ['Workshop Manager', 'Branch GM'], limits: 'WM up to OMR 200.000 · GM above', open: 1, ver: 'v2 · 01 Jan 2027' },
  { name: 'Scrap disposal', route: ['Store Manager', 'GM'], limits: 'Any amount needs GM', open: 1, ver: 'v1 · 01 Jan 2027' },
  { name: 'Write-off', route: ['Finance Manager', 'GM'], limits: 'FM up to OMR 500.000 · GM above', open: 1, ver: 'v2 · 01 Jan 2027' },
  { name: 'Capital purchase', route: ['GM', 'Board'], limits: 'GM up to OMR 50,000.000 · Board above', open: 1, ver: 'v1 · 01 Jan 2027' },
  { name: 'Hire-in agreement', route: ['Rental Manager', 'GM'], limits: 'RM up to OMR 1,000.000 · GM above', open: 1, ver: 'v1 · 01 Jan 2027' },
]
