import React, { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useSettings, nonWorking } from './settings'

type Series = { name: string; color: string; data: number[]; dashed?: boolean }

function smooth(pts: [number, number][]) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d
}

export function AreaChart({ labels, series, height = 240, format = (v: number) => v.toLocaleString(), yTicks = 4, defaultIndex }: {
  labels: string[]; series: Series[]; height?: number; format?: (v: number) => string; yTicks?: number; defaultIndex?: number
}) {
  const [hover, setHover] = useState<number | null>(defaultIndex ?? null)
  const W = 720, H = height, padL = 44, padR = 12, padT = 16, padB = 28
  const all = series.flatMap(s => s.data)
  const max = Math.ceil((Math.max(...all) * 1.1) / 10) * 10
  const min = 0
  const x = (i: number) => padL + (i / (labels.length - 1)) * (W - padL - padR)
  const y = (v: number) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB)
  return (
    <div className="relative w-full" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height }} preserveAspectRatio="none" onMouseLeave={() => setHover(defaultIndex ?? null)}>
        <defs>
          {series.map((s, i) => (
            <linearGradient key={i} id={`ag-${s.name.replace(/\W/g, '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.16} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        {Array.from({ length: yTicks + 1 }).map((_, i) => {
          const v = min + ((max - min) / yTicks) * i
          return (
            <g key={i}>
              <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeDasharray={i === 0 ? '' : '3 4'} />
              <text x={padL - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-faint)">{format(v)}</text>
            </g>
          )
        })}
        {labels.map((l, i) => (
          <text key={l + i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-faint)">{l}</text>
        ))}
        {series.map(s => {
          const pts = s.data.map((v, i) => [x(i), y(v)] as [number, number])
          const line = smooth(pts)
          return (
            <g key={s.name}>
              {!s.dashed && <path d={`${line} L${x(s.data.length - 1)},${y(min)} L${x(0)},${y(min)} Z`} fill={`url(#ag-${s.name.replace(/\W/g, '')})`} />}
              <path d={line} fill="none" stroke={s.color} strokeWidth={2.2} strokeDasharray={s.dashed ? '5 5' : undefined} strokeLinecap="round" />
            </g>
          )
        })}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - padB} stroke="var(--color-primary-line)" strokeDasharray="3 3" />
            {series.map(s => <circle key={s.name} cx={x(hover)} cy={y(s.data[hover])} r={4.5} fill="#fff" stroke={s.color} strokeWidth={2.2} />)}
          </g>
        )}
        {labels.map((_, i) => (
          <rect key={i} x={x(i) - (W - padL - padR) / labels.length / 2} y={0} width={(W - padL - padR) / labels.length} height={H} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-[10px] bg-solid px-3 py-2 text-[12px] text-white shadow-lg"
          style={{ left: `${Math.min(78, Math.max(22, (x(hover) / W) * 100))}%`, top: 0 }}
        >
          <p className="mb-1 font-semibold">{labels[hover]}</p>
          {series.map(s => (
            <p key={s.name} className="tabular flex items-center gap-2 whitespace-nowrap">
              <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
              {s.name}: <span className="font-semibold">{format(s.data[hover])}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function Donut({ segments, size = 160, thickness = 22, center }: { segments: { label: string; value: number; color: string }[]; size?: number; thickness?: number; center?: React.ReactNode }) {
  const total = segments.reduce((a, s) => a + s.value, 0)
  const r = (size - thickness) / 2, c = 2 * Math.PI * r
  let acc = 0
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={thickness} />
        {segments.map(s => {
          const len = (s.value / total) * c
          const el = <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={thickness} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-acc} />
          acc += len
          return el
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{center}</div>
    </div>
  )
}

/** Week starts Sunday; Friday & Saturday weekend shaded (Oman). */
const DOT: Record<string, string> = { alert: 'bg-alert', finance: 'bg-finance', fleet: 'bg-fleet', rental: 'bg-rental' }
export function MiniCalendar({ marks = [], tones = {}, selected = 21, onSelect, today = 20 }: { marks?: number[]; tones?: Record<number, string[]>; selected?: number; onSelect?: (d: number) => void; today?: number }) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const st = useSettings()
  // Jan 2027 starts on a Friday → 5 leading cells
  const lead = [27, 28, 29, 30, 31]
  const cells = [...lead.map(d => ({ d, muted: true })), ...Array.from({ length: 31 }, (_, i) => ({ d: i + 1, muted: false }))]
  while (cells.length % 7) cells.push({ d: cells.length - 35, muted: true })
  return (
    <div dir="ltr">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[16px] font-semibold">January 2027</p>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {days.map((d, i) => <span key={d} className={`py-1 text-[11px] font-medium ${st.weekOff.includes(i) ? 'text-faint' : 'text-muted'}`}>{d}</span>)}
        {cells.map((c, i) => {
          const weekend = !c.muted && !!nonWorking(st, `2027-01-${String(c.d).padStart(2, '0')}`)
          const sel = !c.muted && c.d === selected
          const mark = !c.muted && marks.includes(c.d)
          const cls = `relative mx-auto grid h-8 w-8 place-items-center rounded-full text-[12px] ${sel ? 'bg-primary font-semibold text-white' : c.muted ? 'text-faint' : weekend ? 'bg-page text-muted' : 'text-ink'} ${!c.muted && c.d === today && !sel ? 'ring-1 ring-primary' : ''}`
          const tl = tones[c.d] ?? []
          const dot = mark && !c.muted && <span className="absolute -bottom-0.5 flex gap-0.5">{(tl.length ? tl.slice(0, 3) : ['rental']).map((t, k) => <span key={k} className={`h-1.5 w-1.5 rounded-full ring-1 ring-card ${sel ? 'bg-white' : DOT[t] ?? 'bg-primary'}`} />)}</span>
          return onSelect && !c.muted ? (
            <button key={i} onClick={() => onSelect(c.d)} aria-label={`${c.d} January 2027${mark ? `, ${tl.length || 1} events` : ''}`} aria-pressed={sel} className={`${cls} transition-colors hover:bg-primary-tint hover:text-primary-strong ${sel ? 'hover:!bg-primary hover:!text-white' : ''}`}>{c.d}{dot}</button>
          ) : (
            <div key={i} className={cls}>{c.d}{dot}</div>
          )
        })}
      </div>
      <p className="mt-2 text-[11px] text-muted">Days off and holidays shaded · GST +4{onSelect ? ' · tap a day to see what is on' : ''}</p>
    </div>
  )
}

export function StackBar({ parts, h = 10 }: { parts: { value: number; color: string; label: string }[]; h?: number }) {
  const total = parts.reduce((a, p) => a + p.value, 0)
  return (
    <div className="flex w-full gap-0.5 overflow-hidden rounded-full" style={{ height: h }}>
      {parts.map(p => <div key={p.label} title={`${p.label}: ${p.value}`} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />)}
    </div>
  )
}
