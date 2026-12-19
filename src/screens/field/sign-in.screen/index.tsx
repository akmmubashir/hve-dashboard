import React, { useState } from 'react'
import { Delete, Languages, LogIn } from 'lucide-react'
import { BigButton, useMobile } from '../../../shared/affa/mobile'
import { Avatar } from '../../../shared/affa/ui'
import { usePeople, ROLE_NAMES, type Person } from '../../../shared/affa/people'
import { useSettings } from '../../../shared/affa/settings'
import { ThemeToggle } from '../../../shared/affa/theme'

type Props = Partial<typeof args>
const digits = (s: string) => s.replace(/\D/g, '').slice(-8)

/** Operators and mechanics sign in with their phone number and PIN, or email and password, as Policy settings says. */
export default function M00SignIn(props: Props) {
  const { phone: phoneArg } = { ...args, ...props }
  const m = useMobile()
  const st = useSettings()
  const ar = m.lang === 'ar'
  const team = usePeople().filter(p => p.role === 'op' || (p.role === 'mech' && st.ownWorkshop))
  const [id, setId] = useState(phoneArg)
  const [pin, setPin] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const byPin = st.fieldSignIn === 'pin'
  const who = team.find(p => (byPin ? digits(id).length === 8 && digits(p.phone) === digits(id) : !!p.email && p.email.toLowerCase() === id.trim().toLowerCase()))

  const enter = (p: Person | undefined, code: string) => {
    if (!p) return setErr(byPin ? 'This number is not registered. Ask your manager to add you.' : 'This email is not registered. Ask your manager to add you.')
    if (p.status === 'disabled') return setErr('Your account is switched off. Call your manager.')
    if (p.status === 'draft') return setErr('Your account is waiting for a second administrator.')
    if (byPin ? !/^\d{4}$/.test(code) : !code) return setErr(byPin ? 'Enter your 4-digit PIN.' : 'Enter your password.')
    m.signIn(p)
  }
  const press = (d: string) => { setErr(''); if (d === 'del') return setPin(x => x.slice(0, -1)); const n = (pin + d).slice(0, 4); setPin(n); if (n.length === 4) enter(who, n) }
  const t = (en: string, a: string) => (ar ? a : en)

  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col bg-page px-5 py-6 text-ink sm:my-6 sm:min-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:border sm:border-line sm:px-8">
      <div className="flex items-center justify-between"><p className="flex items-center gap-2.5 text-[18px] font-bold"><span className="grid h-10 w-10 place-items-center rounded-[12px] bg-primary text-[14px] font-bold text-white">AF</span>AFFA Field App</p><span className="flex items-center gap-2"><ThemeToggle label={false} className="!h-11 !rounded-full" /><button onClick={() => m.setLang(ar ? 'en' : 'ar')} className="flex h-11 items-center gap-1 rounded-full border border-line bg-card px-3 text-[13px] font-semibold" aria-label="Switch language"><Languages className="h-4 w-4" />{ar ? 'EN' : 'عربي'}</button></span></div>
      <div className="mt-8 rounded-[22px] bg-[linear-gradient(135deg,#065f46,#059669)] p-5 text-white"><h1 className="text-[26px] font-bold">{t('Sign in', 'تسجيل الدخول')}</h1><p className="mt-1 text-[14px] text-white/80">{byPin ? t('Your phone number and a 4-digit PIN.', 'رقم هاتفك ورقم سري من 4 أرقام.') : t('Your work email and password.', 'بريدك الإلكتروني وكلمة المرور.')}</p></div>
      <label className="mt-5 block"><span className="mb-1.5 block text-[15px] font-medium">{byPin ? t('Phone number', 'رقم الهاتف') : t('Email', 'البريد الإلكتروني')}</span>
        <input value={id} onChange={e => { setId(e.target.value); setErr('') }} inputMode={byPin ? 'tel' : 'email'} dir="ltr" placeholder={byPin ? '+968 9233 4410' : 'name@affa.om'} className="h-14 w-full rounded-[14px] border-2 border-line bg-card px-4 text-[18px] outline-none focus:border-primary" /></label>
      {who && <p className="mt-3 flex items-center gap-3 rounded-[14px] bg-card p-3"><Avatar who={who.key || undefined} name={who.name} size={40} /><span><b className="block text-[16px]">{who.name}</b><span className="text-[14px] text-muted">{ROLE_NAMES[who.role]} · {who.branch}</span></span></p>}
      {byPin ? <>
        <p className="mt-5 text-[15px] font-medium">{t('PIN', 'الرقم السري')}</p>
        <div className="mt-2 flex justify-center gap-4" aria-label={`${pin.length} of 4 digits entered`}>{[0, 1, 2, 3].map(i => <span key={i} className={`h-4 w-4 rounded-full border-2 ${i < pin.length ? 'border-primary bg-primary' : 'border-border'}`} />)}</div>
        <div dir="ltr" className="mt-5 grid grid-cols-3 gap-2.5">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((d, i) => d === '' ? <span key="gap" /> : <button key={d} onClick={() => press(d)} aria-label={d === 'del' ? 'Delete digit' : d} className="grid h-14 place-items-center rounded-[14px] border border-line bg-card text-[22px] font-semibold active:bg-page">{d === 'del' ? <Delete className="h-6 w-6" /> : d}</button>)}</div>
      </> : <>
        <label className="mt-4 block"><span className="mb-1.5 block text-[15px] font-medium">{t('Password', 'كلمة المرور')}</span><input type="password" value={pw} onChange={e => { setPw(e.target.value); setErr('') }} className="h-14 w-full rounded-[14px] border-2 border-line bg-card px-4 text-[18px] outline-none focus:border-primary" /></label>
        <BigButton className="mt-5" icon={<LogIn className="h-5 w-5" />} onClick={() => enter(who, pw)}>{t('Sign in', 'دخول')}</BigButton>
      </>}
      {err && <p role="alert" className="mt-4 rounded-[12px] bg-alert-tint p-3 text-[15px] font-medium text-alert-ink">{err}</p>}

      <div className="mt-auto pt-8">
        <p className="mb-2 text-[13px] text-muted">Prototype: open the app as a sample person. Any 4-digit PIN works.</p>
        <div className="flex flex-wrap gap-2">{team.filter(p => p.status === 'active').slice(0, 5).map(p => <button key={p.id} onClick={() => m.signIn(p)} className="min-h-11 rounded-full border border-line bg-card px-4 text-[14px] font-medium">{p.name} · {p.role === 'op' ? 'Operator' : 'Mechanic'}</button>)}</div>
      </div>
    </div>
  )
}

export const args = { phone: '' }
export const argTypes = { phone: { control: 'text' } }
