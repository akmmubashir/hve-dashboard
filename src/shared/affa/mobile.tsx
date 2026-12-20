import React, { createContext, useContext } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { ClipboardList, FileClock, ChevronRight, Menu, History, Bell, ArrowLeft, CloudOff, Languages, CircleCheck, Minus, Plus, House, Clock3, TriangleAlert, Inbox, UserRound, Wrench, PackageSearch, Recycle } from 'lucide-react'
import { Avatar } from './ui'
import { IMG } from './data'
import type { Person } from './people'
import { useStore } from './store'
import { useMJobs, mjobStore, STAGE_LABEL, type MJob } from './mechanicJob'
import { outbox } from './outbox'
import { tsStore } from './rentalStores'
import { useNotifications } from './notifications'
import { useOpAlerts, pendingFor } from './opAlertStore'

export type MKey = 'M01' | 'M02' | 'M04' | 'M06' | 'QC' | 'M03' | 'M05' | 'ME' | 'HRS' | 'M07' | 'IN' | 'NT' | 'HI'

/** The URL path each field-app screen lives at. */
export const M_ROUTES: Record<MKey, string> = {
  M01: '/my-work', M02: '/timesheet', M04: '/report-issue', M06: '/pending-submissions', QC: '/operator-qc-test', M03: '/mechanic-job', M05: '/parts', ME: '/me', HRS: '/my-hours', M07: '/removed-parts', IN: '/sign-in', NT: '/activity', HI: '/jobs',
}

export const ROUTE_M: Record<string, MKey> = Object.fromEntries(
  Object.entries(M_ROUTES).map(([key, path]) => [path, key as MKey]),
)

export type MobileCtx = {
  /** Who is signed in on this phone. */
  me: Person | null
  signIn: (p: Person) => void
  signOut: () => void
  lang: 'en' | 'ar'
  online: boolean
  go: (k: MKey) => void
  back: () => void
  setLang: (l: 'en' | 'ar') => void
  toast: (m: string) => void
  toastMsg: { msg: string; id: number } | null
  submitted: { ts: boolean; issue: boolean; qc: boolean }
  mark: (k: 'ts' | 'issue' | 'qc') => void
}

const fallback: MobileCtx = {
  me: null, signIn: () => {}, signOut: () => {},
  lang: 'en', online: true, go: () => {}, back: () => {}, setLang: () => {}, toast: () => {}, toastMsg: null,
  submitted: { ts: false, issue: false, qc: false }, mark: () => {},
}

export const MobileContext = createContext<MobileCtx | null>(null)
export const useMobile = () => useContext(MobileContext) ?? fallback

/** Today's machine for an operator. Operators without one can sign in but have nothing to submit. */
export type Assignment = { asset: string; name: string; img: string; site: string; customer: string; order: string; ts: string; job: string; start: number; end: number; signer: string; note: string }
const ASSIGNMENTS: Record<string, Assignment> = {
  'Sunil Thomas': { asset: 'JCB-031', name: 'Backhoe 3CX', img: IMG.backhoe, site: 'Sohar Port Expansion', customer: 'Al Batinah Contracting LLC', order: 'DH-0381', ts: 'TS-0084', job: 'JOB-0093', start: 2318, end: 2327.5, signer: 'Rashid Al Saadi', note: 'Hose near the boom leaking oil, pressure low when lifting.' },
  'Mohammed Al Rashdi': { asset: 'EX-024', name: 'Excavator CAT 320', img: IMG.excavator, site: 'Duqm SEZ Phase 3', customer: 'Duqm Marine Works', order: 'CT-2027-0142', ts: 'TS-0085', job: 'JOB-0094', start: 4781, end: 4790.5, signer: 'Hamad Al Junaibi', note: '' },
}
export const assignmentOf = (p: Person | null): Assignment | undefined => ASSIGNMENTS[p?.name ?? 'Sunil Thomas']

/** What the "Sent" tab lists for the signed-in person. Shared with the tab badge so the two always agree. */
export type SubItem = { id: string; title: string; when: string; s: 'draft' | 'uploaded' | 'awaiting' | 'rejected' | 'unsynced' | 'conflict' | 'approved'; note?: string }
/** A timesheet the phone sent, as Rental has decided on it so far. */
function sheetItem(id: string, title: string, when: string, sheets: Record<string, string>, online = true): SubItem {
  const d = sheets[id]
  if (d === 'approved') return { id, title, when: 'Approved by Salim Al Harthy · locked', s: 'approved' }
  if (d === 'rejected' || d === 'correction') return { id, title, when: `${d === 'correction' ? 'Correction asked' : 'Rejected'} by Salim Al Harthy`, s: 'rejected', note: 'Rental sent this sheet back. Correct it and send it again.' }
  return { id, title, when, s: online ? 'awaiting' : 'unsynced' }
}
export function submissionItems(m: Pick<MobileCtx, 'me' | 'online' | 'submitted'>, sheets: Record<string, string> = {}, jobs: MJob[] = mjobStore.get()): SubItem[] {
  const stageOf = (id: string) => { const j = jobs.find(x => x.id === id); return j ? STAGE_LABEL[j.stage] : 'with the Workshop Manager' }
  const a = assignmentOf(m.me)
  if (!a) return []
  if (m.me && m.me.name !== 'Sunil Thomas') return [
    ...(m.submitted.issue ? [{ id: a.job, title: `Issue report · ${a.asset}`, when: `Today 10:48 · ${stageOf(a.job)}`, s: 'uploaded' as const }] : []),
    ...(m.submitted.ts ? [sheetItem(a.ts, 'Timesheet 19 Jan', 'Today · server confirmed', sheets)] : []),
  ]
  return [
    ...(m.submitted.issue ? [{ id: 'JOB-0093', title: 'Issue report · JCB-031 hydraulic hose', when: `Today 10:48 · ${stageOf('JOB-0093')}`, s: 'uploaded' as const }] : []),
    sheetItem('TS-0084', 'Timesheet 19 Jan · 9.5 h', m.online ? '19 Jan 18:40 · server confirmed' : 'Saved offline 19 Jan 17:12 · local M-7731', sheets, m.online),
    { id: 'TS-0080', title: 'Timesheet 16 Jan · 10.0 h', when: 'Rejected by Salim Al Harthy · 17 Jan', s: 'rejected', note: 'Meter end photo is blurred — retake from the 16 Jan photo roll or add a note.' },
    { id: 'MR-0412', title: 'Meter reading 18 Jan · 2,309 h', when: 'Saved offline 18 Jan 06:58 · local M-7720', s: 'conflict', note: 'Office already has 2,310 h for 18 Jan from Ahmed Al Balushi.' },
    { id: 'TS-0086', title: 'Timesheet 20 Jan', when: 'Draft · not sent', s: 'draft' },
    { id: 'TS-0077', title: 'Timesheet 15 Jan · 8.0 h', when: 'Approved 16 Jan', s: 'approved' },
  ]
}
export const needsAction = (i: SubItem) => i.s === 'draft' || i.s === 'rejected' || i.s === 'unsynced' || i.s === 'conflict'

type Tab = { to: MKey; en: string; ar: string; Icon: React.ComponentType<{ className?: string }>; also?: MKey[]; /** Opens the "More" sheet instead of a screen. */ more?: boolean }
const OP_TABS: Tab[] = [
  { to: 'M01', en: 'Work', ar: 'عملي', Icon: House, also: ['QC'] },
  { to: 'HI', en: 'Jobs', ar: 'الأعمال', Icon: ClipboardList },
  { to: 'M06', en: 'Sent', ar: 'المرسل', Icon: Inbox },
  { to: 'ME', en: 'Me', ar: 'أنا', Icon: UserRound },
  { to: 'M02', en: 'More', ar: 'المزيد', Icon: Menu, more: true, also: ['M02', 'NT'] },
]
/** What the "More" tab holds: everything an operator uses less often than the five main screens. */
const OP_MORE: { to: MKey; en: string; ar: string; Icon: React.ComponentType<{ className?: string }>; tone: string }[] = [
  { to: 'M02', en: 'Timesheet', ar: 'سجل الدوام', Icon: FileClock, tone: 'bg-primary-tint text-primary' },
  { to: 'NT', en: 'Notifications', ar: 'الإشعارات', Icon: Bell, tone: 'bg-workshop-tint text-workshop-ink' },
]
const MECH_TABS: Tab[] = [
  { to: 'M03', en: 'Jobs', ar: 'أعمالي', Icon: Wrench },
  { to: 'M05', en: 'Request', ar: 'طلب قطعة', Icon: PackageSearch },
  { to: 'HI', en: 'History', ar: 'السجل', Icon: History },
  { to: 'ME', en: 'Me', ar: 'أنا', Icon: UserRound },
  { to: 'HRS', en: 'More', ar: 'المزيد', Icon: Menu, more: true, also: ['HRS', 'M07', 'NT'] },
]
/** What the mechanic's "More" tab holds. */
const MECH_MORE: typeof OP_MORE = [
  { to: 'M07', en: 'Removed parts', ar: 'القطع المفككة', Icon: Recycle, tone: 'bg-workshop-tint text-workshop-ink' },
  { to: 'HRS', en: 'My hours', ar: 'ساعاتي', Icon: Clock3, tone: 'bg-primary-tint text-primary' },
  { to: 'NT', en: 'Notifications', ar: 'الإشعارات', Icon: Bell, tone: 'bg-alert-tint text-alert-ink' },
]
/** The screens that are a tab of their own: the header shows no back arrow there. */
const tabRoots = (role?: string): MKey[] => (role === 'mech' ? MECH_TABS : OP_TABS).filter(t => !t.more).map(t => t.to)

/** Bottom navigation: one tap to any main screen of the signed-in role, with a count where something waits for them. */
export function BottomNav() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const here = ROUTE_M[useLocation().pathname]
  const jobs = useMJobs()
  const waiting = useStore(outbox)
  const sheets = useStore(tsStore)
  const [moreOpen, setMoreOpen] = React.useState(false)
  const { unread } = useNotifications(m.me?.role === 'mech' ? 'mech' : 'op', m.me?.name)
  const opAlerts = useOpAlerts()
  React.useEffect(() => { setMoreOpen(false) }, [here])
  if (!m.me) return null
  const mech = m.me.role === 'mech'
  const tabs = mech ? MECH_TABS : OP_TABS
  const badge = (t: MKey): number => {
    if (mech) {
      const mine = m.me!.key === 'anil' ? jobs : []
      const removedWaiting = mine.filter(j => j.id === 'JOB-0092' && !j.removed.length && !['closed', 'complete'].includes(j.stage)).length
      if (t === 'M03') return mine.filter(j => j.stage === 'assigned' || (j.stage === 'inspecting' && !!j.qcNote)).length
      if (t === 'M05') return mine.filter(j => !['closed', 'declined'].includes(j.stage)).flatMap(j => j.parts).filter(p => p.status === 'collected').length
      if (t === 'M07') return removedWaiting
      if (t === 'HRS') return removedWaiting + unread
      return 0
    }
    const tests = jobs.filter(j => j.stage === 'complete' && j.operator === m.me!.name && !j.sign?.operator).length
    if (t === 'HI') return pendingFor(opAlerts, m.me!.name).length + tests
    if (t === 'M01') return 0
    if (t === 'M06') return submissionItems(m, sheets, jobs).filter(needsAction).length + waiting.length
    if (t === 'M02') return unread
    return 0
  }
  return (
    <>
    <AnimatePresence>
      {moreOpen && (
        <>
          <motion.button key="scrim" type="button" aria-label={ar ? 'إغلاق' : 'Close'} onClick={() => setMoreOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/40" />
          <motion.div key="sheet" role="dialog" aria-label={ar ? 'المزيد' : 'More'} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.18 }}
            className="fixed inset-x-0 bottom-[calc(68px+env(safe-area-inset-bottom))] z-40 mx-auto w-full max-w-[520px] rounded-t-[26px] border border-line bg-card px-4 pb-4 pt-3 shadow-[0_-12px_32px_-12px_rgba(0,0,0,.35)]">
            <span aria-hidden className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-line" />
            <p className="mb-2 text-[14px] font-semibold text-muted">{ar ? 'المزيد' : 'More'}</p>
            <ul className="grid gap-2">
              {(mech ? MECH_MORE : OP_MORE).map(x => (
                <li key={x.to}>
                  <button onClick={() => m.go(x.to)} className="flex min-h-[60px] w-full items-center gap-3 rounded-[16px] border border-line bg-page px-3.5 text-start active:scale-[0.99]">
                    <span className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full ${x.tone}`}><x.Icon className="h-5 w-5" />{(x.to === 'NT' ? unread : x.to === 'M07' ? badge('M07') : 0) > 0 && <span className="tabular absolute -end-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-alert px-1 text-[11px] font-bold leading-none text-white ring-2 ring-card">{x.to === 'NT' ? unread : badge('M07')}</span>}</span>
                    <span className="min-w-0 flex-1 text-[17px] font-semibold">{ar ? x.ar : x.en}</span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-faint rtl:rotate-180" />
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </>
      )}
    </AnimatePresence>
    <nav aria-label={ar ? 'التنقل الرئيسي' : 'Main navigation'} className="relative z-50 shrink-0 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-12px_rgba(0,0,0,.25)]">
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map(t => {
          const on = t.more ? moreOpen || !!t.also?.includes(here) : t.to === here || !!t.also?.includes(here)
          const n = badge(t.to)
          return (
            <li key={t.more ? 'more' : t.to}>
              <button onClick={() => (t.more ? setMoreOpen(o => !o) : m.go(t.to))} aria-expanded={t.more ? moreOpen : undefined} aria-current={on && !t.more ? 'page' : undefined} aria-label={n ? `${ar ? t.ar : t.en}, ${n}` : undefined} className={`flex h-[68px] w-full flex-col items-center justify-center gap-1 text-[12px] font-semibold transition-colors ${on ? 'text-primary' : 'text-muted'}`}>
                <span className={`relative grid h-8 w-16 place-items-center rounded-full transition-colors duration-200 ${on ? 'bg-primary-tint' : ''}`}>
                  <t.Icon className="h-[22px] w-[22px]" />
                  {n > 0 && <span className="tabular absolute -top-1 end-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-alert px-1 text-[11px] font-bold leading-none text-white ring-2 ring-card">{n}</span>}
                </span>
                {ar ? t.ar : t.en}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
    </>
  )
}

/** Phone screen frame: green header, offline banner, scrolling body, sticky footer actions and the bottom navigation. */
export function MobileShell({ title, sub, back, onBack, children, footer, nav = true }: { title: string; sub?: string; back?: boolean; onBack?: () => void; children: React.ReactNode; footer?: React.ReactNode; nav?: boolean }) {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const here = ROUTE_M[useLocation().pathname]
  const showNav = nav && !!m.me
  // On a tab's own screen the arrow would only repeat the tab bar; flows opened from a tab keep it.
  const arrow = !!onBack || (!!back && !(showNav && here && tabRoots(m.me?.role).includes(here)))
  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="mx-auto flex h-dvh w-full max-w-[520px] flex-col bg-page text-ink">
      <header className="shrink-0 rounded-b-[26px] bg-[linear-gradient(135deg,#064E3B,#047857_70%,#059669)] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white shadow-[0_8px_24px_-14px_rgba(4,120,87,.7)]">
        <div className="flex items-center gap-3">
          {arrow ? (
            <button onClick={onBack ?? m.back} aria-label={ar ? 'رجوع' : 'Back'} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15 active:bg-white/25"><ArrowLeft className="h-5 w-5 rtl:rotate-180" /></button>
          ) : (
            <button onClick={() => m.go('ME')} aria-label={ar ? 'حسابي' : 'My account'} className="relative block shrink-0 rounded-full"><Avatar who={m.me?.key || undefined} name={m.me?.name ?? 'Sunil Thomas'} size={44} /><span aria-hidden className={`absolute bottom-0 end-0 h-3 w-3 rounded-full ring-2 ring-[#047857] ${m.online ? 'bg-[#4ADE80]' : 'bg-[#F59E0B]'}`} /></button>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[20px] font-bold leading-6">{title}</h1>
            {sub && <p className="truncate text-[14px] text-white/80">{sub}</p>}
          </div>
          {m.me && <BellButton />}
          <button onClick={() => m.setLang(ar ? 'en' : 'ar')} className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-[13px] font-semibold active:bg-white/25" aria-label={ar ? 'Switch to English' : 'Switch language'}>
            <Languages className="h-4 w-4" />{ar ? 'EN' : 'عربي'}
          </button>
        </div>
      </header>
      {!m.online && (
        <div role="status" className="mx-4 mt-3 flex shrink-0 items-center gap-2 rounded-[12px] bg-[#78350F] px-3.5 py-2.5 text-[14px] font-medium text-white"><CloudOff className="h-4 w-4 shrink-0" />{ar ? 'غير متصل — يتم الحفظ على الهاتف' : 'Offline — saved on this phone, sends when signal returns'}</div>
      )}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</main>
      {footer && <footer className="shrink-0 border-t border-line bg-card p-3">{footer}</footer>}
      {showNav && <BottomNav />}
      <MToast />
    </div>
  )
}

/** The bell in the header: unread notifications for the signed-in person. Opens notifications and history. */
function BellButton() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const role = m.me?.role === 'mech' ? 'mech' : 'op'
  const { unread } = useNotifications(role, m.me?.name)
  return (
    <button onClick={() => m.go('NT')} aria-label={ar ? 'الإشعارات' : unread ? `Notifications, ${unread} unread` : 'Notifications'} className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15 active:bg-white/25">
      <Bell className="h-5 w-5" />
      {unread > 0 && <span className="tabular absolute -end-0.5 -top-0.5 grid h-[20px] min-w-[20px] place-items-center rounded-full bg-alert px-1 text-[12px] font-bold leading-none text-white ring-2 ring-[#047857]">{unread}</span>}
    </button>
  )
}

function MToast() {
  const { toastMsg } = useMobile()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-36 z-50 flex justify-center px-4">
      <AnimatePresence>
        {toastMsg && (
          <motion.div key={toastMsg.id} initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="flex max-w-sm items-start gap-2 rounded-[14px] bg-solid px-4 py-3 text-[15px] text-white shadow-xl">
            <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#4ADE80]" />{toastMsg.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function BigButton({ children, icon, tone = 'primary', onClick, disabled, className = '' }: { children: React.ReactNode; icon?: React.ReactNode; tone?: 'primary' | 'white' | 'danger' | 'success' | 'amber'; onClick?: () => void; disabled?: boolean; className?: string }) {
  const t = {
    primary: 'bg-primary text-white',
    white: 'bg-card text-ink border-2 border-line',
    danger: 'bg-[#B91C1C] text-white',
    success: 'bg-[#15803D] text-white',
    amber: 'bg-[#B45309] text-white',
  }[tone]
  return (
    <button onClick={onClick} disabled={disabled} className={`flex min-h-14 w-full items-center justify-center gap-2.5 rounded-[14px] px-4 text-[17px] font-semibold transition-transform duration-100 active:scale-[0.98] disabled:opacity-40 ${t} ${className}`}>
      {icon}{children}
    </button>
  )
}

export function MCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-[18px] border border-line bg-card p-4 ${className}`}>{children}</div>
}

export function Stepper({ label, value, onChange, step = 0.5 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="min-w-0 flex-1 text-[16px] font-medium">{label}</span>
      <button aria-label={`Less ${label}`} onClick={() => onChange(Math.max(0, value - step))} className="grid h-12 w-12 place-items-center rounded-[12px] border-2 border-line bg-card"><Minus className="h-5 w-5" /></button>
      <span className="tabular w-14 text-center text-[20px] font-bold">{value.toFixed(1)}</span>
      <button aria-label={`More ${label}`} onClick={() => onChange(value + step)} className="grid h-12 w-12 place-items-center rounded-[12px] border-2 border-line bg-card"><Plus className="h-5 w-5" /></button>
    </div>
  )
}
