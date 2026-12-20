import React, { useState } from 'react'
import { Building2, Eye, EyeOff, Languages, LockKeyhole, Mail, ShieldCheck, ArrowRight, TriangleAlert } from 'lucide-react'
import { useSettings } from '../../../shared/affa/settings'
import { useAffa, ROLE_LABEL, type Role } from '../../../shared/affa/context'
import { Avatar } from '../../../shared/affa/ui'
import { ThemeToggle } from '../../../shared/affa/theme'
import { COMPANY_TREE, homeScope, saveScope, type Scope } from '../../../shared/affa/scope'
import { Select } from '../../../components/ui/select'

type Props = Partial<typeof args> & { onSignIn?: (role: Role) => void }

export default function Login(props: Props) {
  const { state, email: emailArg } = { ...args, ...props }
  const ctx = useAffa()
  const { ownWorkshop, auditorRole } = useSettings()
  const ar = ctx.lang === 'ar'
  const [email, setEmail] = useState(emailArg)
  const [password, setPassword] = useState('••••••••••')
  const [show, setShow] = useState(false)
  const [company, setCompany] = useState(COMPANY_TREE[0].company)
  const [busy, setBusy] = useState<string | null>(state === 'signing' ? 'form' : null)
  const [error, setError] = useState(state === 'error')

  const enter = (role: Role, scope?: Scope) => {
    const s = scope ?? homeScope(role)
    saveScope(role, s)
    ctx.setScope?.(s)
    if (props.onSignIn) props.onSignIn(role)
    else if (ctx.signIn) ctx.signIn(role)
    else ctx.toast(`Signed in as ${ROLE_LABEL[role]?.en ?? role}.`)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const match = QUICK.find(q => q.email.toLowerCase() === email.trim().toLowerCase())
    if (!match || !password) { setError(true); return }
    setError(false)
    setBusy('form')
    const home = homeScope(match.role)
    const scope: Scope = home.company === null ? home : { company, branch: home.company === company ? home.branch : null }
    setTimeout(() => { setBusy(null); enter(match.role, scope) }, 450)
  }

  const roles = QUICK.filter(q => (ownWorkshop || q.role !== 'mech') && (auditorRole || q.role !== 'aud'))
  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="relative min-h-dvh w-full bg-page text-ink lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="absolute end-4 top-4 z-10 flex items-center gap-2 sm:end-6 lg:top-6">
      <ThemeToggle label={false} className="!h-9 !rounded-[10px] !bg-card" />
        <button onClick={() => ctx.setLang(ar ? 'en' : 'ar')} className="flex h-9 items-center gap-1 rounded-[10px] border border-border bg-card px-2.5 text-[12px] font-semibold" aria-label="Switch language">
          <Languages className="h-4 w-4 text-muted" />
          <span className="text-primary sm:hidden">{ar ? 'EN' : 'عربي'}</span>
            <span className="hidden items-center gap-1 sm:flex"><span className={!ar ? 'text-primary' : 'text-faint'}>EN</span><span className="text-faint">|</span><span className={ar ? 'text-primary' : 'text-faint'}>عربي</span></span>
        </button>
      </div>


      {/* Brand panel: a slim band on phones, a full side panel on laptops */}
      <aside className="relative overflow-hidden bg-[linear-gradient(135deg,#065f46_0%,#047857_45%,#10b981_130%)] px-6 pb-16 pt-6 text-white sm:px-10 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:px-12 lg:pb-12 lg:pt-10">
        <svg aria-hidden className="pointer-events-none absolute -bottom-10 -end-10 h-64 w-64 text-white/10 lg:h-[420px] lg:w-[420px]" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="100" cy="100" r="95" /><circle cx="100" cy="100" r="70" /><circle cx="100" cy="100" r="45" /><circle cx="100" cy="100" r="20" /></svg>
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-white text-[15px] font-bold tracking-tight text-[#047857]">AF</span>
          <div><p className="text-[18px] font-semibold leading-5 tracking-tight">AAFA SMART</p><p className="text-[12px] text-white/75">{ar ? 'تأجير المعدات والورش والمالية' : 'Rental · Workshop · Finance'}</p></div>
        </div>
        <div className="relative mt-8 lg:mt-0">
          <h2 className="max-w-md text-[26px] font-semibold leading-8 tracking-tight sm:text-[30px] sm:leading-9 lg:text-[40px] lg:leading-[48px]">{ar ? 'كل آلة وعقد وفاتورة في مكان واحد' : 'Every machine, contract and invoice in one place.'}</h2>
          <p className="mt-3 hidden max-w-md text-[15px] leading-6 text-white/80 sm:block">{ar ? 'نظام لشركات تأجير المعدات في سلطنة عمان.' : 'Built for equipment rental companies in the Sultanate of Oman.'}</p>
          <ul className="mt-8 hidden gap-3 text-[14px] lg:grid">
            {(ar ? ['حجز وتسليم وإرجاع المعدات', 'ورشة وأوامر عمل وقطع غيار', 'فواتير ومستحقات بالريال العماني'] : ['Book, dispatch and return machines', 'Workshop jobs, mechanics and spare parts', 'Invoices and receivables in OMR']).map(t => (
              <li key={t} className="flex items-center gap-2.5"><span className="grid h-6 w-6 place-items-center rounded-full bg-white/20"><ShieldCheck className="h-3.5 w-3.5" /></span>{t}</li>
            ))}
          </ul>
        </div>
        <dl className="relative mt-6 hidden grid-cols-3 gap-3 lg:grid">
          {[['162', ar ? 'آلة' : 'machines'], ['4', ar ? 'فروع' : 'branches'], ['10', ar ? 'أدوار' : 'roles']].map(([n, l]) => (
            <div key={l} className="rounded-[14px] bg-white/12 px-4 py-3 ring-1 ring-white/20 backdrop-blur"><dt className="text-[12px] text-white/75">{l}</dt><dd className="text-[24px] font-semibold leading-8">{n}</dd></div>
          ))}
        </dl>
      </aside>

      <main className="relative z-[1]">
        <div className="mx-auto w-full max-w-[760px] px-4 pb-10 sm:px-8 lg:px-10 lg:pt-16">
          {/* Sign-in card: overlaps the green band on phones */}
          <section className="-mt-10 rounded-[22px] border border-line bg-card p-5 shadow-[var(--shadow-soft)] sm:p-8 lg:mt-0">
            <h1 className="text-[26px] font-semibold leading-8 tracking-tight">{ar ? 'تسجيل الدخول' : 'Sign in'}</h1>
            <p className="mt-1 text-[14px] text-muted">{ar ? 'استخدم بريد العمل الخاص بك.' : 'Use your AAFA work email.'}</p>
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[12px] font-medium text-muted">{ar ? 'البريد الإلكتروني' : 'Work email'}</span>
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                    <input value={email} onChange={e => { setEmail(e.target.value); setError(false) }} type="email" autoComplete="username" className={`${inputBase} ps-9 ${error ? 'border-alert' : ''}`} />
                  </span>
                </label>
                <label className="block">
                  <span className="mb-1.5 flex items-center justify-between text-[12px] font-medium text-muted">
                    {ar ? 'كلمة المرور' : 'Password'}
                    <button type="button" onClick={() => ctx.toast('This demo has no passwords. In the live system, ask Huda Al Kindi (Administrator) to reset yours.', 'info')} className="font-medium text-primary hover:underline">{ar ? 'نسيت كلمة المرور؟' : 'Forgot password?'}</button>
                  </span>
                  <span className="relative block">
                    <LockKeyhole className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                    <input value={password} onChange={e => { setPassword(e.target.value); setError(false) }} type={show ? 'text' : 'password'} autoComplete="current-password" className={`${inputBase} ps-9 pe-10 ${error ? 'border-alert' : ''}`} />
                    <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute end-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted hover:bg-page">
                      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-muted">{ar ? 'الشركة' : 'Company'}</span>
                <span className="relative block">
                  <Building2 className="pointer-events-none absolute start-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-faint" />
                  <Select value={company} onChange={e => setCompany(e.target.value)} className={`${inputBase} appearance-none ps-9`}>
                    {COMPANY_TREE.map(c => <option key={c.company} value={c.company}>{c.company} — {c.branches.join(', ')}</option>)}
                  </Select>
                </span>
                <span className="mt-1 block text-[12px] text-muted">{ar ? 'يمكنك التبديل لاحقاً من الشريط العلوي.' : 'You can switch later from the top bar, within your access.'}</span>
              </label>

              {error && (
                <p role="alert" className="flex items-start gap-2 rounded-[10px] bg-alert-tint px-3 py-2.5 text-[13px] text-alert-ink">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />That email and password don’t match an AAFA account. 2 attempts left before a 15-minute lock.
                </p>
              )}

              <button type="submit" disabled={!!busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-primary text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 ease-out hover:bg-primary-strong active:scale-[0.98] disabled:opacity-60">
                {busy === 'form' ? (ar ? 'جارٍ الدخول…' : 'Signing in…') : (ar ? 'دخول' : 'Sign in')}
                {busy !== 'form' && <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              </button>
            </form>
            <p className="mt-4 flex items-center gap-1.5 text-[12px] text-muted"><ShieldCheck className="h-4 w-4 shrink-0 text-finance" />Two-step verification is required for Finance and Admin.</p>
          </section>

          {/* Quick sign-in for reviewers */}
          <section className="mt-8">
            <h2 className="text-[17px] font-semibold tracking-tight">{ar ? 'دخول سريع للمراجعة' : 'Enter as a role'}</h2>
            <p className="mt-1 text-[13px] leading-5 text-muted">Prototype reviewers can open the app as any AAFA user. Each lands on their own home with their company scope and approval limits.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {roles.map(q => {
                const label = ROLE_LABEL[q.role]
                return (
                  <button key={q.role} onClick={() => enter(q.role)} className="group flex min-w-0 flex-col rounded-[16px] border border-line bg-card p-4 text-start transition-[border-color,box-shadow] duration-150 hover:border-primary hover:shadow-[var(--shadow-soft)]">
                    <span className="flex items-center gap-3">
                      <Avatar who={q.who} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{label ? (ar ? label.ar : label.en) : q.role}</span>
                        <span className="block truncate text-[12px] text-muted">{label?.person ?? q.email}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-primary rtl:rotate-180" />
                    </span>
                    <span className="mt-3 block text-[12px] leading-5 text-muted">{q.lands}</span>
                    <span className="mt-2 block truncate text-[12px] text-faint">{q.scope}</span>
                  </button>
                )
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

export const args = {
  state: 'default',
  email: 'salim.harthy@affa.om',
}

export const argTypes = {
  state: { control: 'select', options: ['default', 'error', 'signing'] },
  email: { control: 'text' },
}

const inputBase = 'h-11 w-full rounded-[10px] border border-border bg-card px-3 text-[14px] text-ink outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary/10'

const QUICK: { role: Role; who: string; email: string; lands: string; scope: string }[] = [
  { role: 'gm', who: 'nasser', email: 'nasser.said@affa.om', lands: 'Group overview, approvals and risks across both companies.', scope: 'All companies' },
  { role: 'rm', who: 'salim', email: 'salim.harthy@affa.om', lands: 'Rental dashboard, timesheets to approve, enquiries.', scope: 'Heavy Equipment · Sohar' },
  { role: 're', who: 'ahmed', email: 'ahmed.balushi@affa.om', lands: 'My work: today’s dispatches, quotes and follow-ups.', scope: 'Heavy Equipment · Sohar' },
  { role: 'wm', who: 'rajesh', email: 'rajesh.kumar@affa.om', lands: 'Workshop dashboard and the job board.', scope: 'Heavy Equipment · Sohar' },
  { role: 'ps', who: 'maryam', email: 'maryam.zadjali@affa.om', lands: 'Requisitions, purchase orders and stock.', scope: 'Heavy Equipment · Sohar' },
  { role: 'fm', who: 'fatma', email: 'fatma.lawati@affa.om', lands: 'Finance dashboard, billing queue and period close.', scope: 'Heavy Equipment LLC' },
  { role: 'admin', who: 'huda', email: 'huda.kindi@affa.om', lands: 'Users, approval rules and policy settings.', scope: 'Group administration' },
  { role: 'op', who: 'rashdi', email: 'm.rashdi@affa.om', lands: 'Assigned machine, today’s timesheet and QC checks.', scope: 'Heavy Equipment · Sohar' },
  { role: 'mech', who: 'anil', email: 'anil@affa.om', lands: 'Assigned jobs, parts requests and time on job.', scope: 'Heavy Equipment · Sohar' },
  { role: 'aud', who: 'khamis', email: 'khamis@auditfirm.om', lands: 'Read-only books, reports and audit trail, one company at a time.', scope: 'Heavy Equipment LLC' },
]
