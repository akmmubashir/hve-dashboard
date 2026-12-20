import React, { useId, useState } from 'react'
import { useScopeRel, scaleText } from './scopeData'
import { ChevronRight, CircleAlert, TrendingUp, Wrench } from 'lucide-react'

/** Smooth line through the points (Catmull-Rom turned into bezier curves). */
function smooth(pts: number[][]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`
  }
  return d
}

/** The big green card at the top of a dashboard: one number, one picture, one tap. */
export function HeroCard({ title, sub, value, note, labels, data, format = (v: number) => String(Math.round(v * 100) / 100), onOpen, className = '' }: {
  title: string; sub?: string; value: string; note?: string; labels: string[]; data: number[]; format?: (v: number) => string; onOpen?: () => void; className?: string
}) {
  const id = useId().replace(/:/g, '')
  const { rel } = useScopeRel()
  const whole = data.every(Number.isInteger)
  data = rel === 1 ? data : data.map(d => (whole ? Math.round(d * rel) : d * rel))
  value = scaleText(value, rel)
  const [hover, setHover] = useState(data.length - 1)
  const W = 520, H = 200, padX = 16, padT = 34, padB = 30
  const min = Math.min(...data), max = Math.max(...data)
  const x = (i: number) => padX + (i / (data.length - 1)) * (W - padX * 2)
  const y = (v: number) => padT + (1 - (v - min) / (max - min || 1)) * (H - padT - padB)
  const pts = data.map((v, i) => [Math.round(x(i) * 10) / 10, Math.round(y(v) * 10) / 10])
  const line = smooth(pts)
  const area = `${line} L${pts[pts.length - 1][0]} ${H - padB} L${pts[0][0]} ${H - padB} Z`
  const hx = pts[hover][0], hy = pts[hover][1]
  return (
    <div className={`relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#10B981] via-[#059669] to-[#065F46] p-6 text-white shadow-[0_18px_40px_-18px_rgba(4,120,87,.7)] ${className}`}>
      <div className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-24 start-1/3 h-56 w-56 rounded-full bg-white/5" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[18px] font-semibold leading-6">{title}</p>
          {sub && <p className="mt-0.5 text-[13px] text-white/80">{sub}</p>}
          <p className="tabular mt-3 whitespace-nowrap text-[26px] font-bold leading-10 tracking-tight sm:text-[28px] xl:text-[34px]">{value}</p>
          {note && <p className="mt-0.5 text-[13px] text-white/85">{note}</p>}
        </div>
        {onOpen && <button onClick={onOpen} aria-label={`Open ${title}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25"><ChevronRight className="h-5 w-5 rtl:rotate-180" /></button>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="relative mt-2 h-auto w-full" role="img" aria-label={`${title} trend`} onMouseLeave={() => setHover(data.length - 1)}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity=".34" /><stop offset="100%" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={area} fill={`url(#g${id})`} />
        <path d={line} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={hx} x2={hx} y1={hy} y2={H - padB} stroke="#fff" strokeOpacity=".4" strokeDasharray="3 4" />
        <circle cx={hx} cy={hy} r="6" fill="#059669" stroke="#fff" strokeWidth="2.5" />
        <g transform={`translate(${Math.min(Math.max(hx, 36 + format(data[hover]).length * 2), W - 36 - format(data[hover]).length * 2)} ${Math.max(hy - 34, 2)})`}>
          <rect x={-(Math.max(68, format(data[hover]).length * 8.5 + 20)) / 2} width={Math.max(68, format(data[hover]).length * 8.5 + 20)} height="24" rx="8" fill="#fff" />
          <text textAnchor="middle" x="0" y="16" fontSize="13" fontWeight="700" fill="#065F46">{format(data[hover])}</text>
        </g>
        {labels.map((l, i) => (
          <g key={l + i}>
            <rect x={x(i) - (W / data.length) / 2} y="0" width={W / data.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="12.5" fill="#fff" fillOpacity={i === hover ? 1 : 0.7} fontWeight={i === hover ? 700 : 400}>{l}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

const FIG_TONE = {
  primary: { chip: 'bg-primary-tint text-primary', num: 'text-ink', line: '#059669', Icon: TrendingUp },
  alert: { chip: 'bg-alert-tint text-alert', num: 'text-alert', line: '#DC2626', Icon: CircleAlert },
  workshop: { chip: 'bg-workshop-tint text-workshop', num: 'text-workshop', line: '#D97706', Icon: Wrench },
}
/** A repeatable little wave when a screen gives no real trend. */
function wave(seed: string) {
  let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 997
  return Array.from({ length: 10 }, (_, i) => 40 + ((h * (i + 3)) % 23) + i * 3)
}

/** The white companion card next to a hero: icon, label, one figure, a small trend and one action. */
export function FigureCard({ title, value, note, action, onAction, tone = 'primary', icon, trend, badge }: { title: string; value: string; note: string; action: string; onAction: () => void; tone?: 'primary' | 'alert' | 'workshop'; icon?: React.ReactNode; trend?: number[]; badge?: string }) {
  const t = FIG_TONE[tone]
  const id = useId().replace(/:/g, '')
  const { rel } = useScopeRel()
  value = scaleText(value, rel)
  const data = trend ?? wave(title)
  const W = 220, H = 64, min = Math.min(...data), max = Math.max(...data)
  const pts = data.map((v, i) => [Math.round((i / (data.length - 1)) * W * 10) / 10, Math.round((6 + (1 - (v - min) / (max - min || 1)) * (H - 14)) * 10) / 10])
  const line = smooth(pts)
  return (
    <div className="flex min-w-0 flex-col rounded-[26px] border border-line/70 bg-card p-5 text-start shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2.5">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${t.chip}`}>{icon ?? <t.Icon className="h-5 w-5" />}</span>
        <p className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink">{title}</p>
        {badge && <span className="shrink-0 rounded-full bg-page px-2 py-1 text-[11px] font-semibold text-muted">{badge}</span>}
      </div>
      <p className={`tabular mt-4 text-[26px] font-bold leading-9 tracking-tight ${t.num}`}>{value}</p>
      <p className="mt-1 text-[13px] leading-5 text-muted">{note}</p>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-3 h-14 w-full flex-1" aria-hidden>
        <defs><linearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={t.line} stopOpacity=".22" /><stop offset="100%" stopColor={t.line} stopOpacity="0" /></linearGradient></defs>
        <path d={`${line} L${W} ${H} L0 ${H} Z`} fill={`url(#f${id})`} />
        <path d={line} fill="none" stroke={t.line} strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <button onClick={onAction} className="group mt-3 flex h-11 items-center justify-between rounded-xl bg-primary-tint px-4 text-[14px] font-semibold text-primary-strong transition-colors hover:bg-primary hover:text-white">
        {action}<ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
      </button>
    </div>
  )
}
