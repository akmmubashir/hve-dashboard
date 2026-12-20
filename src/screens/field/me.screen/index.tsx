import React from 'react'
import { LogOut, Moon, Sun, Languages, Wifi, WifiOff, BadgeCheck, Phone, MapPin, Wrench, IdCard, Download } from 'lucide-react'
import { MobileShell, MCard, BigButton, useMobile } from '../../../shared/affa/mobile'
import { Avatar } from '../../../shared/affa/ui'
import { ROLE_NAMES } from '../../../shared/affa/people'
import { useTheme } from '../../../shared/affa/theme'
import { useInstall } from '../../../shared/affa/pwa'
import { useStore } from '../../../shared/affa/store'
import { outbox } from '../../../shared/affa/outbox'

/** ME: who is signed in, language and night mode, connection, and sign out. */
export default function MMe() {
  const m = useMobile()
  const ar = m.lang === 'ar'
  const p = m.me
  const [theme, toggleTheme] = useTheme()
  const { canInstall, install } = useInstall()
  const waiting = useStore(outbox).length
  const t = (en: string, a: string) => (ar ? a : en)
  if (!p) return null
  const facts: [React.ComponentType<{ className?: string }>, string, string][] = [
    [Phone, t('Phone', 'الهاتف'), p.phone],
    [MapPin, t('Branch', 'الفرع'), `${p.branch} · ${p.company}`],
    ...(p.role === 'op'
      ? [[IdCard, t('Licence', 'الرخصة'), `${p.licence ?? '—'}${p.licenceExpiry ? ` · ${t('expires', 'تنتهي')} ${p.licenceExpiry}` : ''}`] as [React.ComponentType<{ className?: string }>, string, string], [BadgeCheck, t('Certified on', 'معتمد على'), (p.certs ?? []).join(', ') || '—'] as [React.ComponentType<{ className?: string }>, string, string]]
      : [[Wrench, t('Trades', 'التخصصات'), `${(p.trades ?? []).join(', ') || '—'}${p.grade ? ` · ${p.grade}` : ''}`] as [React.ComponentType<{ className?: string }>, string, string]]),
  ]
  const row = 'flex min-h-14 items-center gap-3 border-b border-line py-2 last:border-b-0'
  return (
    <MobileShell title={t('My account', 'حسابي')} sub={ROLE_NAMES[p.role]}>
      <MCard className="flex items-center gap-4">
        <Avatar who={p.key || undefined} name={p.name} size={68} />
        <div className="min-w-0"><p className="truncate text-[22px] font-bold leading-7">{p.name}</p><p className="text-[15px] text-muted">{p.title}</p><p className="mt-1 text-[13px] text-muted">{p.id}</p></div>
      </MCard>

      <MCard className="mt-3 !py-2">
        {facts.map(([Icon, label, value]) => (
          <div key={label} className={row}><Icon className="h-5 w-5 shrink-0 text-muted" /><div className="min-w-0"><p className="text-[13px] text-muted">{label}</p><p className="text-[16px] font-medium"><bdi>{value}</bdi></p></div></div>
        ))}
      </MCard>

      <p className="mb-2 mt-5 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">{t('Settings', 'الإعدادات')}</p>
      <MCard className="!py-2">
        <div className={row}><Languages className="h-5 w-5 shrink-0 text-muted" /><span className="flex-1 text-[16px] font-medium">{t('Language', 'اللغة')}</span>
          <div role="group" aria-label={t('Language', 'اللغة')} className="flex rounded-full bg-page p-1">{(['en', 'ar'] as const).map(l => <button key={l} onClick={() => m.setLang(l)} aria-pressed={m.lang === l} className={`min-h-9 rounded-full px-4 text-[14px] font-semibold ${m.lang === l ? 'bg-primary text-white' : 'text-muted'}`}>{l === 'en' ? 'English' : 'عربي'}</button>)}</div></div>
        <div className={row}>{theme === 'dark' ? <Moon className="h-5 w-5 shrink-0 text-muted" /> : <Sun className="h-5 w-5 shrink-0 text-muted" />}<span className="flex-1 text-[16px] font-medium">{t('Night mode', 'الوضع الليلي')}</span>
          <button role="switch" aria-checked={theme === 'dark'} aria-label={t('Night mode', 'الوضع الليلي')} onClick={toggleTheme} className={`relative h-8 w-14 rounded-full transition-colors ${theme === 'dark' ? 'bg-primary' : 'bg-border'}`}><span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-[inset-inline-start] ${theme === 'dark' ? 'start-7' : 'start-1'}`} /></button></div>
        <div className={row}>{m.online ? <Wifi className="h-5 w-5 shrink-0 text-finance" /> : <WifiOff className="h-5 w-5 shrink-0 text-workshop" />}<div className="min-w-0 flex-1"><p className="text-[16px] font-medium">{m.online ? t('Online', 'متصل') : t('Offline', 'غير متصل')}</p><p className="text-[13px] text-muted">{waiting ? t(`${waiting} report(s) waiting to send`, `${waiting} بلاغ بانتظار الإرسال`) : t('Nothing waiting to send', 'لا شيء بانتظار الإرسال')}</p></div></div>
        {canInstall && <button onClick={install} className={`${row} w-full text-start`}><Download className="h-5 w-5 shrink-0 text-primary" /><span className="text-[16px] font-semibold text-primary">{t('Install app on this phone', 'ثبّت التطبيق على هذا الهاتف')}</span></button>}
      </MCard>

      <BigButton tone="white" className="mt-5 !text-alert" icon={<LogOut className="h-5 w-5" />} onClick={m.signOut}>{t('Sign out', 'تسجيل الخروج')}</BigButton>
      <p className="mt-4 text-center text-[12px] text-muted">AAFA Field App · prototype</p>
    </MobileShell>
  )
}
