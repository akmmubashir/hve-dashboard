import React, { createContext, useContext } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ThemeToggle } from './theme'
import { InstallButton } from './pwa'
import { ArrowLeft, CloudOff, Cloud, Languages, CircleCheck, Minus, Plus } from 'lucide-react'
import { Avatar } from './ui'
import { IMG } from './data'
import type { Person } from './people'

export type MKey = 'M01' | 'M02' | 'M04' | 'M06' | 'QC' | 'M03' | 'M05' | 'IN'

/** The URL path each field-app screen lives at. */
export const M_ROUTES: Record<MKey, string> = {
  M01: '/my-work', M02: '/timesheet', M04: '/report-issue', M06: '/pending-submissions', QC: '/operator-qc-test', M03: '/mechanic-job', M05: '/parts', IN: '/sign-in',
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

/** Phone screen frame: high-contrast header, offline banner, scrolling body, sticky footer actions. */
export function MobileShell({ title, sub, back, onBack, children, footer }: { title: string; sub?: string; back?: boolean; onBack?: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const [menu, setMenu] = React.useState(false)
  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="mx-auto flex h-dvh w-full max-w-[520px] flex-col bg-page text-ink">
      <header className="shrink-0 bg-card px-4 pb-3 pt-4 shadow-[0_1px_0_var(--color-line)]">
        <div className="flex items-center gap-3">
          {back || onBack ? (
            <button onClick={onBack ?? m.back} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full bg-page"><ArrowLeft className="h-5 w-5 rtl:rotate-180" /></button>
          ) : <div className="relative">
            <button onClick={() => setMenu(!menu)} aria-label="Account" className="block rounded-full"><Avatar who={m.me?.key || undefined} name={m.me?.name ?? 'Sunil Thomas'} size={44} /></button>
            {menu && <div className="absolute start-0 top-12 z-30 w-56 rounded-[14px] border border-line bg-card p-2 shadow-xl"><p className="px-3 py-2 text-[14px]"><b>{m.me?.name}</b><span className="block text-muted">{m.me?.phone}</span></p><InstallButton className="flex min-h-12 w-full items-center gap-2 rounded-[10px] px-3 text-[15px] font-semibold text-primary hover:bg-page" /><button onClick={m.signOut} className="flex min-h-12 w-full items-center rounded-[10px] px-3 text-[15px] font-semibold text-alert hover:bg-page">Sign out</button></div>}
          </div>}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[20px] font-bold leading-6">{title}</h1>
            {sub && <p className="truncate text-[14px] text-muted">{sub}</p>}
          </div>
          <ThemeToggle label={false} className="!h-11 !rounded-full" />
          <button onClick={() => m.setLang(ar ? 'en' : 'ar')} className="flex h-11 items-center gap-1 rounded-full border border-line px-3 text-[13px] font-semibold" aria-label="Switch language">
            <Languages className="h-4 w-4" />{ar ? 'EN' : 'عربي'}
          </button>
        </div>
      </header>
      {!m.online ? (
        <div className="flex shrink-0 items-center gap-2 bg-[#78350F] px-4 py-2.5 text-[14px] font-medium text-white"><CloudOff className="h-4 w-4" />{ar ? 'غير متصل — يتم الحفظ على الهاتف' : 'Offline — saved on this phone, sends when signal returns'}</div>
      ) : (
        <div className="flex shrink-0 items-center gap-2 bg-finance-tint px-4 py-1.5 text-[13px] font-medium text-finance-ink"><Cloud className="h-4 w-4" />{ar ? 'متصل · تمت المزامنة 08:41' : 'Online · synced 08:41'}</div>
      )}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</main>
      {footer && <footer className="shrink-0 border-t border-line bg-card p-4">{footer}</footer>}
      <MToast />
    </div>
  )
}

function MToast() {
  const { toastMsg } = useMobile()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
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
