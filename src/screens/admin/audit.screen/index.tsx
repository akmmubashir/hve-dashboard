import React, { useState } from 'react'
import { Download } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Avatar, StateGate, Segmented, type Tone } from '../../../shared/affa/ui'
import { THead, FilterNote } from '../../../shared/affa/lists'
import { useAffa } from '../../../shared/affa/context'
import { useAudit } from '../../../shared/affa/auditLog'
import { downloadCsv } from '../../../shared/affa/actions'

type Props = Partial<typeof args>

export default function AD06Audit(props: Props) {
  const { state, kind: kindArg } = { ...args, ...props }
  const ctx = useAffa()
  const [kind, setKind] = useState<string>(ctx.focus?.startsWith('kind:') ? ctx.focus.slice(5) : kindArg)
  const EVENTS = [...useAudit(), ...SAMPLE]
  const rows = EVENTS.filter(e => kind === 'all' || e.kind === kind)

  return (
    <Shell role="admin" active="audit" context="Group administration">
      <PageHeader title="Audit" sub="Every approval, change and sign-in, with who, when and before → after. Entries can’t be edited or deleted."
        actions={<Button icon={<Download className="h-4 w-4" />} onClick={() => { downloadCsv('audit 20 Jan 2027', [['When', 'Who', 'Action', 'Record', 'Before → after'], ...rows.map(e => [e.when, e.name, e.action, e.rec, e.diff])]); ctx.toast(`${rows.length} events downloaded.`) }}>Export</Button>} />
      <StateGate state={state} emptyTitle="No events in this period" emptyText="Try a wider date range.">
        <div className="mb-4"><Segmented size="sm" value={kind} onChange={setKind} options={KINDS.map(k => ({ value: k.value, label: `${k.label} ${k.value === 'all' ? EVENTS.length : EVENTS.filter(e => e.kind === k.value).length}` }))} /></div>
        {kind === 'flag' && <FilterNote label="Flagged events" count={rows.length} onClear={() => setKind('all')} />}
        <Card pad={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-[14px]">
              <THead cols={['When', 'Who', 'Action', 'Record', 'Before → after']} />
              <tbody>
                {rows.map((e, i) => (
                  <tr key={i} className="border-b border-line last:border-b-0">
                    <td className="tabular whitespace-nowrap px-5 py-3.5 text-[13px] text-muted">{e.when}</td>
                    <td className="px-5"><span className="flex items-center gap-2 whitespace-nowrap"><Avatar who={e.who} size={26} /><span className="text-[13px]">{e.name}</span></span></td>
                    <td className="px-5"><span className="flex flex-wrap items-center gap-2">{e.action}{e.kind === 'flag' && <Pill tone="red">Flagged</Pill>}</span></td>
                    <td className="tabular px-5 font-medium">{e.rec}</td>
                    <td className="px-5 text-[13px] text-muted">{e.diff}</td>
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

export const args = { state: 'ready', kind: 'all' }
export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'empty', 'error', 'denied'] },
  kind: { control: 'select', options: ['all', 'approval', 'change', 'access', 'flag'] },
}

const KINDS: { value: string; label: string; tone?: Tone }[] = [
  { value: 'all', label: 'All' }, { value: 'approval', label: 'Approvals' }, { value: 'change', label: 'Changes' }, { value: 'access', label: 'Access' }, { value: 'flag', label: 'Flagged' },
]

const SAMPLE = [
  { when: '20 Jan 09:14', who: 'fatma', name: 'Fatma Al Lawati', kind: 'approval', action: 'Requested discount', rec: 'INV-2027-0298', diff: 'OMR 2,500.000 → 2,200.000 (pending GM)' },
  { when: '20 Jan 08:58', who: 'maryam', name: 'Maryam Al Zadjali', kind: 'flag', action: 'Tried to approve own PO', rec: 'PO-0219', diff: 'Blocked — routed to GM' },
  { when: '20 Jan 08:40', who: 'huda', name: 'Huda Al Kindi', kind: 'access', action: 'Signed in', rec: '—', diff: 'Muscat office · 2FA' },
  { when: '19 Jan 16:22', who: 'huda', name: 'Huda Al Kindi', kind: 'change', action: 'Changed policy', rec: 'Deposit', diff: 'Optional → Mandatory (from 21 Jan, approved Nasser Al Said)' },
  { when: '19 Jan 11:05', who: 'salim', name: 'Salim Al Harthy', kind: 'approval', action: 'Approved timesheet', rec: 'TS-0084', diff: 'Pending → Approved · 9.5 h' },
  { when: '18 Jan 14:47', who: 'rajesh', name: 'Rajesh Kumar', kind: 'flag', action: '3 POs under limit same supplier, same day', rec: 'PO-0214–0216', diff: 'Total OMR 570.000 vs limit OMR 200.000 — possible split' },
  { when: '18 Jan 10:12', who: 'huda', name: 'Huda Al Kindi', kind: 'access', action: 'Disabled user', rec: 'Hamed Al Rawahi', diff: 'Active → Disabled (left company)' },
  { when: '17 Jan 09:30', who: 'nasser', name: 'Nasser Al Said', kind: 'approval', action: 'Approved PO', rec: 'PO-0211', diff: 'OMR 960.000 · Pending → Approved' },
]
