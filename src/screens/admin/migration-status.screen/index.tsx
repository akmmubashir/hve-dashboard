import React, { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Bar, StateGate, Imported } from '../../../shared/affa/ui'
import { THead, CountLink, FilterNote } from '../../../shared/affa/lists'
import { canOpen, useAffa } from '../../../shared/affa/context'

type Props = Partial<typeof args>

export default function AD07Migration(props: Props) {
  const { state } = { ...args, ...props }
  const ctx = useAffa()
  const [onlyEx, setOnlyEx] = useState(ctx.focus === 'exceptions')
  const [last, setLast] = useState('19 Jan 23:10')
  const rows = ENTITIES.filter(e => !onlyEx || e.ex > 0)
  const ex = ENTITIES.reduce((a, e) => a + e.ex, 0)

  return (
    <Shell role="admin" active="migration" context="Group administration">
      <PageHeader title="Migration status" sub={<>Data from Focus up to 31 Dec 2026. Imported records carry <Imported /> everywhere they appear.</>}
        actions={<Button icon={<RefreshCw className="h-4 w-4" />} onClick={() => { setLast(`20 Jan ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`); setOnlyEx(true); ctx.toast(`Checked again: ${ENTITIES.filter(e => e.ex > 0).map(e => `${e.ex} ${e.name.toLowerCase()}`).join(', ')} still differ from Focus. Nothing was changed.`, 'warn') }}>Re-check exceptions</Button>} />
      <StateGate state={state} emptyTitle="No migration runs" emptyText="Start the first Focus import to see progress here.">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-muted">Exceptions to resolve:</span>
          <CountLink n={ex} tone="alert" onClick={() => setOnlyEx(true)} />
          <span className="text-muted">· Cut-over 01 Jan 2027 · last checked {last}</span>
        </div>
        {onlyEx && <FilterNote label="Entities with exceptions" count={rows.length} onClear={() => setOnlyEx(false)} />}
        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-[14px]">
              <THead cols={['Entity', 'In Focus', 'Imported', 'Progress', 'Exceptions', 'Status']} end={[1, 2, 4]} />
              <tbody>
                {rows.map(e => {
                  const pct = (e.imp / e.src) * 100
                  return (
                    <tr key={e.name} className="h-14 border-b border-line last:border-b-0">
                      <td className="px-5"><p className="font-medium">{e.name}</p><p className="text-[12px] text-muted">{e.note}</p></td>
                      <td className="tabular px-5 text-end text-muted">{e.src.toLocaleString()}</td>
                      <td className="px-5 text-end">{canOpen(ctx.role, e.to) ? <CountLink n={e.imp.toLocaleString()} onClick={() => ctx.navigate(e.to)} /> : <span className="tabular">{e.imp.toLocaleString()}</span>}</td>
                      <td className="px-5"><div className="flex w-40 items-center gap-2"><Bar value={pct} color={pct < 100 ? '#D97706' : '#16A34A'} /><span className="tabular w-12 text-end text-[13px]">{pct.toFixed(1)}%</span></div></td>
                      <td className="px-5 text-end">{e.ex && canOpen(ctx.role, e.to) ? <CountLink n={e.ex} tone="alert" onClick={() => ctx.navigate(e.to)} /> : e.ex ? <span className="tabular font-semibold text-alert">{e.ex}</span> : <span className="text-muted">0</span>}</td>
                      <td className="px-5">{e.ex ? <Pill tone="amber">Needs review</Pill> : <Pill tone="green">Complete</Pill>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-[12px] text-muted">Periods before 01 Jul 2026 were imported as monthly totals only — reports show them as “Imported from Focus”, and earlier than 01 Jan 2026 as no data, not zero.</p>
        </Card>
      </StateGate>
    </Shell>
  )
}

export const args = { state: 'ready' }
export const argTypes = { state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] } }

const ENTITIES = [
  { name: 'Customers', note: 'Masters with credit limits', src: 318, imp: 318, ex: 0, to: 'R03' as const },
  { name: 'Suppliers', note: 'Masters with bank details', src: 146, imp: 142, ex: 4, to: 'P09' as const },
  { name: 'Equipment units', note: 'With purchase cost and age', src: 162, imp: 162, ex: 0, to: 'G03' as const },
  { name: 'Open receivables', note: 'Unpaid invoices at 31 Dec 2026', src: 1284, imp: 1072, ex: 212, to: 'F01' as const },
  { name: 'Open payables', note: 'Unpaid bills at 31 Dec 2026', src: 406, imp: 406, ex: 0, to: 'F01' as const },
  { name: 'Spare parts stock', note: 'Quantities and average cost', src: 2431, imp: 2410, ex: 21, to: 'ST01' as const },
  { name: 'GL balances', note: 'Monthly totals Jan 2026 – Dec 2026', src: 12, imp: 12, ex: 0, to: 'F01' as const },
]
