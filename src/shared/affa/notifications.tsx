// Notifications: what has happened or arrived for the signed-in role, with a read mark per person's browser.
// The bell shows the latest few; the Notifications page shows all of them.
import { Stamp, Wrench, Siren, Banknote, FileText, CalendarClock, ShoppingCart, Truck } from 'lucide-react'
import type React from 'react'
import { createStore, useStore } from './store'
import { ROLE_LABEL, type Role, type ScreenKey, type NavOpts } from './context'
import { useApprovals } from './approvals'
import { useApprovalCenter } from './approvalCenter'
import { useSvcReqs } from './serviceFlow'
import { useMJobs } from './mechanicJob'
import { useOpAlerts, pendingFor } from './operatorAlert'
import { useActivity, actFor, type ActKind } from './activity'
import { useFocus, type FocusItem } from './focus'

export type NoteCat = 'emergency' | 'approval' | 'service' | 'job' | 'money' | 'fleet' | 'contract' | 'purchase'
export type Note = { id: string; cat: NoteCat; title: string; sub?: string; when: string; to: ScreenKey; opts?: NavOpts }

export const CATS: Record<NoteCat, { label: string; Icon: React.ComponentType<{ className?: string }>; chip: string }> = {
  emergency: { label: 'Emergency', Icon: Siren, chip: 'bg-alert-tint text-alert-ink' },
  approval: { label: 'Approvals', Icon: Stamp, chip: 'bg-primary-tint text-primary' },
  service: { label: 'Service', Icon: CalendarClock, chip: 'bg-workshop-tint text-workshop-ink' },
  job: { label: 'Jobs', Icon: Wrench, chip: 'bg-workshop-tint text-workshop-ink' },
  money: { label: 'Finance', Icon: Banknote, chip: 'bg-finance-tint text-finance-ink' },
  fleet: { label: 'Fleet', Icon: Truck, chip: 'bg-workshop-tint text-workshop-ink' },
  purchase: { label: 'Purchase & stock', Icon: ShoppingCart, chip: 'bg-primary-tint text-primary' },
  contract: { label: 'Rental', Icon: FileText, chip: 'bg-rental-tint text-rental-ink' },
}

/** Ids of notifications this person has read. A notification whose content changes gets a new id and is unread again. */
export const notifRead = createStore<string[]>([], 'notifRead')
export const useNotifRead = () => useStore(notifRead)
export const markRead = (ids: string[]) => notifRead.set(r => Array.from(new Set([...r, ...ids])))
export const markUnread = (id: string) => notifRead.set(r => r.filter(x => x !== id))

const k = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

/** Which module a Focus Point line belongs to, from the screen it opens. */
export function moduleCat(i: Pick<FocusItem, 'kind' | 'to'>): NoteCat {
  const to = String(i.to)
  if (i.kind === 'emergency') return 'emergency'
  if (to.startsWith('R') || to === 'CU01') return 'contract'
  if (to.startsWith('F') && to !== 'FP01') return 'money'
  if (to === 'G07') return 'money'
  if (to.startsWith('P') || to.startsWith('ST') || to === 'S02') return 'purchase'
  if (to.startsWith('V') || to.startsWith('G')) return 'fleet'
  if (i.kind === 'approval') return 'approval'
  return 'job'
}

/** `who` is the person's name when it is not the sample person of the role (the phone signs in real people). */
export function useNotifications(role: Role, who?: string): { notes: Note[]; unread: number; read: string[] } {
  const reqs = useApprovals()
  const center = useApprovalCenter(role)
  const svc = useSvcReqs()
  const mjobs = useMJobs()
  const read = useNotifRead()
  const opAlerts = useOpAlerts()
  const acts = useActivity()
  const focus = useFocus(role).items
  const me = who ?? ROLE_LABEL[role].person
  const notes: Note[] = []
  const add = (n: Note) => { if (!notes.some(x => x.id === n.id)) notes.push(n) }
  const field = role === 'op' || role === 'mech'

  // Every Focus Point line becomes a notification in its own module, so nothing waits only on that page.
  // The office roles get their emergencies first; the rest follow once the specific notes below are in.
  const note = (i: FocusItem, when: string): Note => ({ id: `fp-${i.id}`, cat: moduleCat(i), title: i.title, sub: i.sub, when: i.chip ?? when, to: i.to, opts: i.opts })
  if (!who && !field) focus.filter(i => !i.section && i.kind === 'emergency').forEach(i => add(note(i, 'Now')))

  // Approvals waiting for this role, one line each.
  if (!field && role !== 'admin' && role !== 'aud') {
    center.waiting.forEach(i => add({ id: `req-${i.id}`, cat: 'approval', title: i.title, sub: `${i.type} · ${i.amountLabel} · from ${i.requester}`, when: i.age, to: 'FP01', opts: { focus: i.id } }))
  }
  // Answers to this person's own requests.
  reqs.filter(r => r.by === me && r.status !== 'waiting').forEach(r => add({ id: `ans-${r.id}-${r.status}`, cat: 'approval', title: `${r.title}: ${r.status === 'approved' ? 'approved' : r.status === 'rejected' ? 'rejected' : 'correction asked'}`, sub: r.type, when: 'Today', to: 'FP01', opts: { tab: 'asked' } }))

  // Service reminders and the replacement request.
  const waitingSvc = svc.filter(r => r.status === 'waiting' && r.kind === 'preventive')
  if (role === 'wm') {
    const ok = svc.filter(r => r.status === 'approved')
    if (ok.length) add({ id: `svc-ok-${ok.length}`, cat: 'service', title: `${k(ok.length, 'service')} approved by Rental: create the job card`, sub: ok.slice(0, 3).map(r => r.asset).join(', '), when: 'Today', to: 'FP01', opts: { focus: 'service' } })
    if (waitingSvc.length) add({ id: `svc-wait-${waitingSvc.length}`, cat: 'service', title: `${k(waitingSvc.length, 'machine')} near service, waiting for Rental to approve`, sub: `${waitingSvc.filter(r => r.overdue).length} overdue`, when: 'Today', to: 'FP01', opts: { focus: 'service' } })
  }
  if (role === 'rm' || role === 're') {
    if (waitingSvc.length) add({ id: `svc-decide-${waitingSvc.length}`, cat: 'service', title: `${k(waitingSvc.length, 'machine')} near service: approve to let the Workshop take them in`, sub: `${waitingSvc.filter(r => r.overdue).length} overdue`, when: 'Today', to: 'FP01', opts: { focus: 'service' } })
    svc.filter(r => r.kind === 'replacement' && r.status === 'waiting').forEach(r => add({ id: `rep-${r.id}`, cat: 'fleet', title: `${r.asset} needs a replacement machine for its hire`, sub: `${r.jobId}: ${r.svc}`, when: 'Today', to: 'FP01', opts: { focus: 'service' } }))
  }

  // Job events for the people who act on them.
  if (role === 'wm') {
    mjobs.filter(j => j.stage === 'complete' && !j.sign?.wm).forEach(j => add({ id: `test-${j.id}-${j.sign?.operator ? 'op' : 'none'}`, cat: 'job', title: `${j.asset} is fixed and waiting for your test sign-off`, sub: j.sign?.operator ? `${j.sign.operator} has signed` : `Waiting for ${j.operator} too`, when: 'Today', to: 'W03', opts: { focus: j.id } }))
  }
  if (role === 'wm' || role === 'rm' || role === 're') mjobs.filter(j => j.stage === 'transport' && j.transport === 'requested').forEach(j => add({ id: `tr-${j.id}`, cat: 'job', title: `${j.asset} must move to the workshop: assign an operator`, sub: j.id, when: 'Today', to: 'FP01', opts: { focus: `move:${j.id}` } }))
  if (role === 'op') pendingFor(opAlerts, me).forEach(a => add({ id: `opa-${a.id}`, cat: 'fleet', title: a.kind === 'part' ? `Collect ${a.partName} from the store for ${a.asset}` : a.kind === 'move' ? `Take ${a.asset} to the workshop: read and confirm` : `${a.asset} is going for service: read and confirm`, sub: a.site, when: a.at, to: 'OP01' }))
  if (role === 'op') mjobs.filter(j => j.stage === 'complete' && !j.sign?.operator && j.operator === me).forEach(j => add({ id: `optest-${j.id}`, cat: 'job', title: `${j.asset} is repaired: test it and sign`, sub: j.work, when: 'Today', to: 'OP01' }))
  if (role === 'mech') {
    mjobs.filter(j => j.stage === 'assigned').forEach(j => add({ id: `new-${j.id}`, cat: 'job', title: `New job: ${j.asset} · ${j.work}`, sub: `${j.id} · ${j.p}`, when: 'Today', to: 'MC02', opts: { focus: j.id } }))
    mjobs.filter(j => j.stage === 'inspecting' && j.qcNote).forEach(j => add({ id: `rej-${j.id}-${j.qcNote}`, cat: 'job', title: `Test rejected on ${j.asset}`, sub: j.qcNote, when: 'Today', to: 'MC02', opts: { focus: j.id } }))
  }

  // What happened today to this person's work, from the history. Their own actions are not news to them.
  const CAT: Record<ActKind, NoteCat> = { move: 'fleet', service: 'service', job: 'job', test: 'job', work: 'job' }
  actFor(acts, me).filter(a => a.day === 'Today' && a.actor !== me && !a.text.startsWith('Read the alert') && !(role === 'mech' && a.text.startsWith('Test rejected')))
    .forEach(a => add({ id: `act-${a.id}`, cat: CAT[a.kind], title: a.text, sub: [a.asset, a.ref].filter(Boolean).join(' · '), when: a.at, to: role === 'op' ? 'HS01' : role === 'mech' ? 'HS01' : 'FP01' }))

  // A Focus line is skipped when a notification above already says the same thing (same title; for approvals, service and moves also the same record).
  if (!who) {
    const covered = (i: FocusItem) => notes.some(x => x.title === i.title || (!!i.section && x.to === i.to && !!x.opts?.focus && x.opts.focus === i.opts?.focus))
    focus.filter(i => !covered(i)).forEach(i => add(note(i, 'Today')))
  }

  // Other records that changed.
  ;([
    ['dis', 'TS-0091 disputed: operator 10 h vs customer 8 h', 'Khalid Al Hinai · EX-031', 'contract', 'R12', ['rm', 're'], 'disputed', 'Yesterday'],
    ['po', 'JOB-0092 waiting on PO-0217 (ETA 2 days)', 'Gulf Hydraulics LLC', 'job', 'W14', ['wm', 'ps', 'rm'], undefined, 'Today'],
    ['inv', 'INV-2027-0298 amendment awaiting GM', 'Customer invoice correction', 'money', 'F10', ['fm', 'gm'], undefined, 'Yesterday'],
    ['ins', 'EX-024 insurance expires 14 Feb', '25 days left', 'fleet', 'V01', ['wm', 'admin', 'gm'], 'EX-024', '2 days ago'],
    ['pay', 'Draft January payroll is ready to check', undefined, 'money', 'F14', ['fm'], undefined, 'Today'],
  ] as [string, string, string | undefined, NoteCat, ScreenKey, Role[], string | undefined, string][])
    .filter(n => n[5].includes(role) && !notes.some(x => x.title === n[1]))
    .forEach(n => add({ id: `fix-${n[0]}`, cat: n[3], title: n[1], sub: n[2], when: n[7], to: n[4], opts: n[6] ? { focus: n[6] } : undefined }))

  const unread = notes.filter(n => !read.includes(n.id)).length
  return { notes, unread, read }
}
