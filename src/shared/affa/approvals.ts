// One approvals inbox for the whole ERP. Any screen calls raise(); the request lands with the right person,
// nobody approves their own request, and the decision flows back to the screen that asked.
import { createStore, useStore, nextNo } from './store'
import type { Flags, Role, ScreenKey } from './context'

export type Verb = 'approve' | 'reject' | 'correct' | 'forward'
export type Req = {
  id: string; type: string; title: string
  by: string; byKey: string; byRole: Role
  company: string; branch: string; age: string
  amount: number; amountLabel: string
  route: string; reason: string; evidence: string
  to: ScreenKey; focus?: string; tab?: string
  /** Who decides now, and who decides after them. */
  approver: Role; next?: Role
  approved: string; rejected: string
  status: 'waiting' | 'approved' | 'rejected' | 'correction'
  trail: string[]
  /** The record that asked, so its own screen can show the decision. */
  link?: string
}

const HE = 'AFFA Heavy Equipment LLC'
const seed = (r: Partial<Req> & Pick<Req, 'id' | 'type' | 'title' | 'by' | 'byKey' | 'byRole' | 'approver' | 'amount' | 'amountLabel' | 'route' | 'reason' | 'evidence' | 'to' | 'approved' | 'rejected'>): Req => ({
  company: HE, branch: 'Sohar', age: 'Yesterday', status: 'waiting', trail: [`${r.by} asked`], ...r,
})

const INITIAL: Req[] = [
  seed({ id: 'RQ-RM-0071', type: 'Rate below minimum', title: 'Forklift week at 6% below minimum for Nizwa Builders Est.', by: 'Ahmed Al Balushi', byKey: 'ahmed', byRole: 're', approver: 'rm', amount: 10, amountLabel: '−6% · OMR 23.500/day', route: 'Rates below the minimum go to the Rental Manager up to 10%.', reason: 'Seven-day booking in a quiet week; forklift FL-014 idle in the yard.', evidence: 'ENQ-0415', to: 'R05', approved: 'Approved. Ahmed can quote OMR 23.500/day.', rejected: 'Rejected. The quote returns to Ahmed at the minimum rate OMR 25.000/day.' }),
  seed({ id: 'RQ-RM-0072', type: 'Direct hire over limit', title: 'Direct hire of 35 days — Muscat Roads & Bridges', by: 'Ahmed Al Balushi', byKey: 'ahmed', byRole: 're', approver: 'rm', amount: 1575, amountLabel: 'OMR 1,575.000', route: 'Direct hires longer than the limit in Policy settings need a formal contract or the Rental Manager’s OK.', reason: 'Customer asked for one paper for the whole job.', evidence: 'Direct hires', to: 'R08', focus: 'direct', approved: 'Approved. The direct hire can run 35 days.', rejected: 'Rejected. Ahmed converts it to a formal contract.' }),
  seed({ id: 'RQ-WM-0031', type: 'Emergency purchase', title: 'Track tensioner spring from a local shop, OMR 85.000', by: 'Maryam Al Zadjali', byKey: 'maryam', byRole: 'ps', approver: 'wm', amount: 85, amountLabel: 'OMR 85.000', route: 'Emergency purchases within the limit in Policy settings go to the Workshop Manager; above it, the GM.', reason: 'PO-0215 supplier cannot confirm a date; JOB-0087 is blocked.', evidence: 'JOB-0087 parts', to: 'P02', approved: 'Approved. Maryam buys it today against JOB-0087.', rejected: 'Rejected. JOB-0087 waits for PO-0215.' }),
  seed({ id: 'RQ-FM-0054', type: 'Credit release', title: 'Release credit hold for Sohar Industrial Builders', by: 'Salim Al Harthy', byKey: 'salim', byRole: 'rm', approver: 'fm', amount: 2310, amountLabel: 'OMR 2,310.000 overdue', route: 'Credit holds are released by the Finance Manager.', reason: 'Customer sent proof of a transfer of OMR 2,000.000 on 19 Jan.', evidence: 'Customer 360', to: 'CU01', focus: 'customer:C-1045', approved: 'Approved. New rentals are allowed for 7 days; the hold returns if the transfer does not arrive.', rejected: 'Rejected. The hold stays until the overdue amount is collected.' }),
  seed({ id: 'RQ-PS-0018', type: 'Parts request', title: 'Issue 2 × brake pads to JOB-0090', by: 'Joseph', byKey: 'joseph', byRole: 'mech', approver: 'ps', amount: 24, amountLabel: '2 pcs · OMR 24.000', route: 'Mechanic part requests go to the store.', reason: 'FL-008 brake check.', evidence: 'Stock', to: 'ST01', link: 'issue:BRK-FL5:2', approved: 'Issued 2 × brake pads to JOB-0090. Stock reduced.', rejected: 'Not issued. Joseph is told to pick another part.' }),
]

export const approvalStore = createStore<Req[]>(INITIAL, 'approvals')
export const useApprovals = () => useStore(approvalStore)
/** Decisions on the GM's sample requests (kept apart from raised requests). */
export const gmDoneStore = createStore<Record<string, Verb>>({}, 'gmDone')

/** One level up, when the person who should approve is the person asking. */
const ABOVE: Partial<Record<Role, Role>> = { re: 'rm', rm: 'gm', wm: 'gm', ps: 'wm', fm: 'gm', admin: 'gm' }
export const APPROVER_NAME: Partial<Record<Role, string>> = { gm: 'Nasser Al Said', rm: 'Salim Al Harthy', wm: 'Rajesh Kumar', fm: 'Fatma Al Lawati', ps: 'Maryam Al Zadjali', re: 'Ahmed Al Balushi', admin: 'Huda Al Kindi' }

type New = Omit<Req, 'id' | 'age' | 'status' | 'trail' | 'company' | 'branch'> & { company?: string; branch?: string }
/** Send a request. Returns the stored request: its approver may be one level up from the one asked for. */
export function raise(r: New): Req {
  const self = r.approver === r.byRole
  const approver = self ? ABOVE[r.approver] ?? 'gm' : r.approver
  const req: Req = {
    company: HE, branch: 'Sohar', ...r, approver, next: r.next === approver ? undefined : r.next,
    route: self ? `${r.route} ${r.by} raised it, and no one approves their own request, so it moves up to ${APPROVER_NAME[approver]}.` : r.route,
    id: nextNo('APR', 201), age: 'Just now', status: 'waiting', trail: [`${r.by} asked`],
  }
  approvalStore.set(x => [req, ...x])
  return req
}

/** Decide a request. Approving passes it on when a second approver is needed. Returns what to tell the user. */
export function decideReq(id: string, verb: Verb, who: string, note = ''): string {
  let msg = ''
  approvalStore.set(list => list.map(r => {
    if (r.id !== id) return r
    const trail = [...r.trail, `${who} ${verb === 'approve' ? 'approved' : verb === 'correct' ? 'asked for a correction' : 'rejected'}${note ? `: ${note}` : ''}`]
    if (verb === 'approve' && r.next) { msg = `Approved. ${r.id} now goes to ${APPROVER_NAME[r.next]}.`; return { ...r, approver: r.next, next: undefined, trail } }
    if (verb === 'approve') { msg = r.approved; return { ...r, status: 'approved', trail } }
    if (verb === 'correct') { msg = `${r.id} went back to ${r.by} with your note. It stays open.`; return { ...r, status: 'correction', trail } }
    msg = r.rejected
    return { ...r, status: 'rejected', trail }
  }))
  return msg
}
/** Sample requests on the GM's desk, shown next to raised ones in G04. */
export const GM_SAMPLE = ['INV-2027-0298', 'Q-0177', 'PO-0219', 'SCR-0031', 'CAPEX-0012', 'WO-0044', 'HI-0019']
/** The number on the inbox and the Approvals menu item: exactly what G04 lists as waiting. */
export function inboxCount(role: Role, reqs: Req[], done: Record<string, Verb>, flags: Flags) {
  const raised = waitingFor(reqs, role).length
  if (role === 'gm') return raised + GM_SAMPLE.filter(id => !done[id] && !(id === 'INV-2027-0298' && flags.amendmentApproved)).length + (flags.formalStage === 'withGm' ? 1 : 0)
  return raised + (role === 'rm' && flags.formalStage === 'withRm' ? 1 : 0)
}
/** State of a record's own request, for the screen that asked. */
export const linked = (list: Req[], link: string) => list.find(r => r.link === link)
export const waitingFor = (list: Req[], role: Role | null) => list.filter(r => r.status === 'waiting' && r.approver === role)
