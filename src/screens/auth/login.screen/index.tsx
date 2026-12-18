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

  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="min-h-dvh w-full bg-page text-ink">
      <div className="mx-auto grid min-h-dvh w-full max-w-[1280px] lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        {/* Sign-in form */}
        <section className="flex flex-col border-line bg-card px-6 py-8 sm:px-10 lg:border-e">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-[11px] bg-primary text-[14px] font-bold tracking-tight text-white">AF</span>
              <div>
                <p className="text-[17px] font-semibold leading-5 tracking-tight">AFFA ERP</p>
                <p className="text-[12px] text-muted">{ar ? 'تأجير المعدات والورش والمالية' : 'Rental · Workshop · Finance'}</p>
              </div>
            </div>
            <span className="flex items-center gap-2"><ThemeToggle label={false} className="!h-9 !rounded-[10px]" />
            <button onClick={() => ctx.setLang(ar ? 'en' : 'ar')} className="flex h-9 items-center gap-1 rounded-[10px] border border-border px-2.5 text-[12px] font-semibold" aria-label="Switch language">
              <Languages className="h-4 w-4 text-muted" />
              <span className={!ar ? 'text-primary' : 'text-faint'}>EN</span><span className="text-faint">|</span><span className={ar ? 'text-primary' : 'text-faint'}>عربي</span>
            </button></span>
          </div>

          <div className="my-auto py-10">
            <h1 className="text-[28px] font-semibold leading-9 tracking-tight">{ar ? 'تسجيل الدخول' : 'Sign in'}</h1>
            <p className="mt-1 text-[14px] text-muted">{ar ? 'استخدم بريد العمل الخاص بك.' : 'Use your AFFA work email.'}</p>

            <form onSubmit={submit} className="mt-7 space-y-4">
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
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-muted">{ar ? 'الشركة' : 'Company'}</span>
                <span className="relative block">
                  <Building2 className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                  <Select value={company} onChange={e => setCompany(e.target.value)} className={`${inputBase} appearance-none ps-9`}>
                    {COMPANY_TREE.map(c => <option key={c.company} value={c.company}>{c.company} — {c.branches.join(', ')}</option>)}
                  </Select>
                </span>
                <span className="mt-1 block text-[12px] text-muted">{ar ? 'يمكنك التبديل لاحقاً من الشريط العلوي.' : 'You can switch later from the top bar, within your access.'}</span>
              </label>

              {error && (
                <p role="alert" className="flex items-start gap-2 rounded-[10px] bg-alert-tint px-3 py-2.5 text-[13px] text-alert-ink">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />That email and password don’t match an AFFA account. 2 attempts left before a 15-minute lock.
                </p>
              )}

              <button type="submit" disabled={!!busy} className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary text-[14px] font-semibold text-white transition-[background-color,transform] duration-150 ease-out hover:bg-primary-strong active:scale-[0.98] disabled:opacity-60">
                {busy === 'form' ? (ar ? 'جارٍ الدخول…' : 'Signing in…') : (ar ? 'دخول' : 'Sign in')}
                {busy !== 'form' && <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              </button>
            </form>
          </div>

          <p className="flex items-center gap-1.5 text-[12px] text-muted"><ShieldCheck className="h-4 w-4 text-finance" />Two-step verification is required for Finance and Admin.</p>
        </section>

        {/* Quick sign-in for reviewers */}
        <section className="px-6 py-8 sm:px-10 lg:py-12">
          <h2 className="text-[18px] font-semibold tracking-tight">{ar ? 'دخول سريع للمراجعة' : 'Enter as a role'}</h2>
          <p className="mt-1 max-w-xl text-[14px] text-muted">Prototype reviewers can open the app as any AFFA user. Each lands on their own home with their company scope and approval limits.</p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {QUICK.filter(q => (ownWorkshop || q.role !== 'mech') && (auditorRole || q.role !== 'aud')).map(q => {
              const label = ROLE_LABEL[q.role]
              return (
                <button
                  key={q.role}
                  onClick={() => enter(q.role)}
                  className="group flex min-w-0 flex-col rounded-[14px] border border-line bg-card p-4 text-start transition-[border-color,box-shadow] duration-150 hover:border-primary hover:shadow-[var(--shadow-soft)]"
                >
                  <span className="flex items-center gap-3">
                    <Avatar who={q.who} size={40} />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold">{label ? (ar ? label.ar : label.en) : q.role}</span>
                      <span className="block truncate text-[12px] text-muted">{label?.person ?? q.email}</span>
                    </span>
                  </span>
                  <span className="mt-3 block text-[12px] leading-5 text-muted">{q.lands}</span>
                  <span className="mt-auto flex items-center justify-between gap-2 pt-3 text-[12px]">
                    <span className="truncate text-faint">{q.scope}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-primary rtl:rotate-180" />
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      </div>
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
