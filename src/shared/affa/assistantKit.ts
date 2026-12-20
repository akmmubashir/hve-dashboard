// Shared helpers for the assistant: dates, free machines, customer matching and the list of pages it can open.
import { vehicleStore, customerStore } from './registry'
import { ORDER_ROWS } from './rentalData'
import type { ScreenKey } from './context'

export const PAGES: [RegExp, ScreenKey, string][] = [
  [/approval/, 'G04', 'Approvals'], [/invoice/, 'F03', 'Invoices'], [/receivable/, 'F04', 'Receivables'], [/payable|bills?\b/, 'F05', 'Payables'], [/ledger|journal/, 'F07', 'Ledger'],
  [/payroll/, 'F14', 'Payroll accounting'], [/expense/, 'F15', 'Expense claims'], [/fleet health|replace/, 'W09', 'Fleet health'], [/fleet|vehicles|machines/, 'G03', 'Fleet'], [/calendar|allocation/, 'R10', 'Allocation calendar'],
  [/enquir|quote/, 'R05', 'Enquiries'], [/return/, 'R20', 'Returns'], [/timesheet/, 'R12', 'Timesheets'], [/customer/, 'R03', 'Customers'], [/supplier/, 'P09', 'Suppliers'], [/stock count/, 'ST06', 'Stock count'], [/stock|parts/, 'ST01', 'Stock'],
  [/job/, 'W03', 'Job board'], [/setting|polic/, 'AD05', 'Policy settings'], [/users?\b/, 'AD02', 'Users & roles'], [/profit/, 'G07', 'Profitability'],
]
export const CLS: [RegExp, string][] = [[/excavator/, 'Excavator'], [/crane/, 'Mobile crane'], [/backhoe|jcb/, 'Backhoe loader'], [/roller/, 'Road roller'], [/forklift/, 'Forklift'], [/tar machine/, 'Tar machine']]
export const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
export const TODAY = Date.UTC(2027, 0, 20), DAY = 86400000
export const fmtDay = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
const orderDay = (s: string) => { const [d, m, y] = s.split(' '); return Date.UTC(Number(y ?? 2027), MON.indexOf(m.toLowerCase()), Number(d)) }

/** Every date written in the text, in order: "25 jan", "jan 25", "tomorrow", and "25 to 28 jan". */
export function parseDates(q: string): number[] {
  const s = q.toLowerCase().replace(/(\d{1,2})\s*(?:-|–|to|until)\s*(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*/g, '$1 $3 to $2 $3')
  const out: number[] = []
  const re = /(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*(?:\s+(20\d\d))?|\b(today|tomorrow)\b/g
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m[4]) { out.push(TODAY + (m[4] === 'tomorrow' ? DAY : 0)); continue }
    const d = Number(m[1]), mon = MON.indexOf(m[2]), t = Date.UTC(Number(m[3] ?? 2027), mon, d)
    if (new Date(t).getUTCMonth() === mon && d > 0) out.push(t)
  }
  const days = /for (\d{1,3}) days?/.exec(s)
  if (days && out.length === 1) out.push(out[0] + (Number(days[1]) - 1) * DAY)
  return out
}
/** Machines of a class with no order on any of the days, and not in the workshop, broken down or for sale. */
export function freeMachines(cls: string, from: number, to: number) {
  return vehicleStore.get().filter(v => v.cls === cls && !['workshop', 'breakdown', 'pending'].includes(v.status))
    .filter(v => !ORDER_ROWS.some(o => o.assets.includes(v.id) && orderDay(o.start) <= to && orderDay(o.end) >= from)).map(v => v.id)
}
export const findCustomer = (q: string) => customerStore.get().find(c => {
  const words = c.name.toLowerCase().split(' ').filter(w => w.length > 3 && !['llc', 'builders', 'contracting'].includes(w))
  return q.includes(c.id.toLowerCase()) || words.some(w => q.includes(w))
})
export const list = (x: string[]) => x.join(', ')
export const n = (c: number, one: string, many = `${one}s`) => `${c} ${c === 1 ? one : many}`


/** A long list, shortened: first six, then how many more. */
export const brief = (x: string[], k = 6) => (x.length > k ? `${x.slice(0, k).join(', ')} and ${x.length - k} more` : x.join(', '))
