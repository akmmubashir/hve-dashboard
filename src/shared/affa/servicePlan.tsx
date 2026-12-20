// When is a machine's next service, and does a hire run into it? One rule, used by the reminders, the Preventive maintenance page
// and the machine pickers in Direct hire and Contract allocation. "Near" is set in Policy settings.
import React from 'react'
import { Wrench, TriangleAlert, CircleCheck } from 'lucide-react'
import { Pill } from './ui'
import { vehicleStore, type Vehicle } from './registry'
import { settingsStore, type Settings } from './settings'

const DAY = 864e5
/** The prototype's "today": Wed 20 Jan 2027. */
export const TODAY_MS = Date.UTC(2027, 0, 20)
/** Working hours a machine is assumed to run on a hire day. */
export const HOURS_PER_DAY = 8

export type SvcState = 'ok' | 'near' | 'overdue' | 'inshop' | 'none'
export type SvcInfo = {
  state: SvcState
  /** Engine hours to the next service (negative once overdue), when known. */
  remH: number | null
  /** When it falls due. */
  dueMs: number | null
  text: string
}

const dayText = (n: number) => `${n} day${n === 1 ? '' : 's'}`
const dateText = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' })

/** The window, in days, inside which a service counts as "near" (the longer of the hours and days rules). */
export const nearDays = (s: Pick<Settings, 'serviceNearHours' | 'serviceNearDays'>) => Math.max(s.serviceNearDays, Math.ceil(s.serviceNearHours / HOURS_PER_DAY))

/** Read a machine's next service from the fleet register (“250 h service in 40 h”, “03 Feb 2027”, “Overdue 3 days”). */
export function serviceInfo(v: Pick<Vehicle, 'service' | 'status' | 'own'> | undefined, s: Settings = settingsStore.get()): SvcInfo {
  if (!v) return { state: 'none', remH: null, dueMs: null, text: '' }
  const label = v.service.label
  if (v.status === 'workshop' || v.status === 'breakdown' || /workshop|breakdown/i.test(label)) return { state: 'inshop', remH: null, dueMs: null, text: 'In the workshop' }
  if (v.own === 'Hired-in' || /owner maintains/i.test(label)) return { state: 'none', remH: null, dueMs: null, text: 'Supplier maintains' }
  let remDays: number | null = null, remH: number | null = null
  const over = label.match(/overdue\s+(\d+)\s*day/i)
  const hrs = label.match(/in\s+(\d+)\s*h\b/i)
  const date = label.match(/(\d{1,2}\s+[A-Za-z]{3}\s+\d{4})/)
  if (over) { remDays = -Number(over[1]); remH = remDays * HOURS_PER_DAY }
  else if (hrs) { remH = Number(hrs[1]); remDays = Math.ceil(remH / HOURS_PER_DAY) }
  else if (date) { const ms = Date.parse(`${date[1]} UTC`); if (!Number.isNaN(ms)) { remDays = Math.round((ms - TODAY_MS) / DAY); remH = remDays * HOURS_PER_DAY } }
  else if (v.service.overdue) { remDays = -1; remH = -HOURS_PER_DAY }
  if (remDays === null || remH === null) return { state: 'none', remH: null, dueMs: null, text: label }
  const dueMs = TODAY_MS + remDays * DAY
  if (remDays < 0) return { state: 'overdue', remH, dueMs, text: `Service overdue by ${dayText(-remDays)}` }
  const near = remH <= s.serviceNearHours || remDays <= s.serviceNearDays
  const when = hrs ? `${remH} h (about ${dayText(remDays)})` : `${dayText(remDays)} · ${dateText(dueMs)}`
  return { state: near ? 'near' : 'ok', remH, dueMs, text: `Next service in ${when}` }
}
export const serviceOf = (assetId: string, s?: Settings) => serviceInfo(vehicleStore.get().find(v => v.id === assetId), s)

export type HireLevel = 'ok' | 'near' | 'during' | 'overdue' | 'none'
export type HireCheck = { level: HireLevel; text: string; info: SvcInfo }
/** Does a hire from `fromMs` to `toMs` run into the machine's service? */
export function serviceCheck(assetId: string, fromMs: number, toMs: number, s: Settings = settingsStore.get()): HireCheck {
  const info = serviceOf(assetId, s)
  if (info.state === 'none' || info.state === 'inshop' || info.dueMs === null) return { level: 'none', text: info.text, info }
  const win = nearDays(s) * DAY
  if (info.state === 'overdue') return { level: 'overdue', text: `${info.text}. It must be serviced before it can go out.`, info }
  if (info.dueMs < fromMs) return { level: 'overdue', text: `Service falls due on ${dateText(info.dueMs)}, before this hire starts. Service it first.`, info }
  if (info.dueMs <= toMs) { const day = Math.max(1, Math.round((info.dueMs - fromMs) / DAY) + 1); return { level: 'during', text: `Service falls due on ${dateText(info.dueMs)}, day ${day} of this hire.`, info } }
  if (info.dueMs <= toMs + win) return { level: 'near', text: `Service falls due on ${dateText(info.dueMs)}, ${dayText(Math.max(0, Math.round((info.dueMs - toMs) / DAY)))} after the hire ends.`, info }
  return { level: 'ok', text: info.text, info }
}
export const flagged = (c: HireCheck) => c.level === 'near' || c.level === 'during' || c.level === 'overdue'
/** An overdue machine is always blocked; one that is only near follows the policy. */
export const blocked = (c: HireCheck, s: Settings = settingsStore.get()) => c.level === 'overdue' || ((c.level === 'near' || c.level === 'during') && s.serviceNearAction === 'block')

/** A small chip for a machine card: nothing for machines that need no service check. */
export function ServiceChip({ check }: { check: HireCheck }) {
  if (check.level === 'none') return null
  if (check.level === 'ok') return <Pill tone="grey" icon={<Wrench className="h-3 w-3" />}>Service OK</Pill>
  if (check.level === 'overdue') return <Pill tone="red" icon={<TriangleAlert className="h-3 w-3" />}>Service overdue</Pill>
  return <Pill tone="amber" icon={<Wrench className="h-3 w-3" />}>{check.level === 'during' ? 'Service in hire' : 'Near service'}</Pill>
}

/** The panel under the machine list when the chosen machine is flagged. */
export function ServicePanel({ check, ack, onAck, onBook, booked, id }: { check: HireCheck; ack: boolean; onAck: (v: boolean) => void; onBook: () => void; booked?: string; id: string }) {
  const s = settingsStore.get()
  if (!flagged(check)) return null
  const hard = blocked(check, s)
  return (
    <div className={`mt-4 rounded-[14px] border px-4 py-3 text-[13px] ${hard ? 'border-alert-line bg-alert-tint text-alert-ink' : 'border-workshop-line bg-workshop-tint text-workshop-ink'}`} role="alert">
      <p className="flex items-start gap-2 font-semibold"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{id}: {hard ? 'cannot be assigned' : 'near its service'}</p>
      <p className="mt-1">{check.text}{hard ? (check.level === 'overdue' ? '' : ' Policy settings block machines this close to service.') : ' The Workshop Manager will plan the service around this hire.'}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {booked ? <span className="inline-flex items-center gap-1.5 font-medium"><CircleCheck className="h-4 w-4" />Service requested · {booked}</span> : <button type="button" onClick={onBook} className="h-9 rounded-[10px] border border-current px-3 font-medium hover:bg-card/60">Book service first</button>}
        {!hard && <label className="flex items-center gap-2 font-medium"><input type="checkbox" checked={ack} onChange={e => onAck(e.target.checked)} className="h-4 w-4 accent-[#B45309]" />Hire it anyway</label>}
        {hard && <span className="font-medium">Pick another machine, or hire one in.</span>}
      </div>
    </div>
  )
}
