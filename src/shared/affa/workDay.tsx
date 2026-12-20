// The operator's working day, the same in the ERP (OP01) and on the phone (M01):
// 1. the start-of-day check, 2. the meter reading (number and photo), 3. start work,
// 4. at the end of the day: meter reading (number and photo) and the working hours, which are sent as the timesheet.
import React, { useRef, useState } from 'react'
import { Camera, Gauge, Play, Square, TriangleAlert, CircleCheck, CloudOff, Minus, Plus, ClipboardCheck, RotateCcw, Send } from 'lucide-react'
import { createStore, useStore } from './store'
import { CheckRows, markAllOk, CHECKS, TODAY, checkStore } from './dailyCheck'
import { submitReport } from './outbox'
import { logAct } from './activity'
import { Button } from './ui'
import { BigButton } from './mobile'

export type MeterRead = { meter: number; photo: string; at: string }
export type WorkDay = { day: string; operator: string; asset: string; start?: MeterRead; end?: MeterRead; normal?: number; ot?: number; sent?: boolean; offline?: boolean }

/** The machine each operator has today, the timesheet it is sent on and where the meter stood at the end of the last shift. */
export const DAY_INFO: Record<string, { asset: string; ts: string; last: number; site: string }> = {
  'Sunil Thomas': { asset: 'JCB-031', ts: 'TS-0084', last: 2327.5, site: 'Sohar Port Expansion' },
  'Mohammed Al Rashdi': { asset: 'EX-024', ts: 'TS-0085', last: 4790.5, site: 'Duqm SEZ Phase 3' },
}

export const workDayStore = createStore<Record<string, WorkDay>>({}, 'workDays')
const keyOf = (operator: string, asset: string) => `${operator}|${asset}`
export function useWorkDay(operator: string, asset: string): WorkDay {
  const all = useStore(workDayStore)
  const w = all[keyOf(operator, asset)]
  return w && w.day === TODAY ? w : { day: TODAY, operator, asset }
}
const put = (w: WorkDay) => workDayStore.set(x => ({ ...x, [keyOf(w.operator, w.asset)]: w }))
const clock = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Reads a photo from the camera or the gallery and shrinks it so it stays small enough to keep on the phone. */
export function readPhoto(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onerror = () => rej(new Error('read'))
    r.onload = () => {
      const img = new Image()
      img.onerror = () => rej(new Error('image'))
      img.onload = () => {
        const k = Math.min(1, 640 / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k))
        c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
        res(c.toDataURL('image/jpeg', 0.6))
      }
      img.src = String(r.result)
    }
    r.readAsDataURL(file)
  })
}

function PhotoField({ label, value, onChange, mobile }: { label: string; value: string; onChange: (v: string) => void; mobile: boolean }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const pick = async (f?: File) => { if (!f) return; setBusy(true); try { onChange(await readPhoto(f)) } finally { setBusy(false) } }
  return (
    <div>
      <p className={`mb-1.5 font-medium ${mobile ? 'text-[15px]' : 'text-[13px]'}`}>{label}</p>
      <input ref={ref} type="file" accept="image/*" capture="environment" className="sr-only" aria-label={label} onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} />
      {value ? (
        <div className="flex items-center gap-3">
          <img src={value} alt={label} className={`rounded-[12px] border border-line object-cover ${mobile ? 'h-24 w-32' : 'h-20 w-28'}`} />
          <button type="button" onClick={() => ref.current?.click()} className={`inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 font-medium ${mobile ? 'min-h-12 text-[15px]' : 'min-h-9 text-[13px]'}`}><RotateCcw className="h-4 w-4" />Retake</button>
        </div>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} className={`flex w-full items-center justify-center gap-2 rounded-[14px] border-2 border-dashed border-line bg-page font-medium text-muted hover:border-primary hover:text-primary ${mobile ? 'min-h-16 text-[16px]' : 'min-h-14 text-[14px]'}`}><Camera className="h-5 w-5" />{busy ? 'Reading photo…' : 'Take a photo of the meter'}</button>
      )}
    </div>
  )
}

function NumberField({ label, value, onChange, mobile, hint, error }: { label: string; value: string; onChange: (v: string) => void; mobile: boolean; hint?: string; error?: string }) {
  return (
    <label className="block">
      <span className={`mb-1.5 block font-medium ${mobile ? 'text-[15px]' : 'text-[13px]'}`}>{label}</span>
      <input inputMode="decimal" value={value} onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g. 2331.5" aria-invalid={!!error}
        className={`tabular w-full rounded-xl border bg-card px-3 text-ink ${error ? 'border-alert' : 'border-border'} ${mobile ? 'h-14 text-[20px]' : 'h-11 text-[16px]'}`} />
      {(error || hint) && <span className={`mt-1 block ${error ? 'text-alert-ink' : 'text-muted'} ${mobile ? 'text-[14px]' : 'text-[12px]'}`}>{error || hint}</span>}
    </label>
  )
}

function Hours({ label, value, onChange, mobile }: { label: string; value: number; onChange: (v: number) => void; mobile: boolean }) {
  const b = `grid place-items-center rounded-[12px] border-2 border-line bg-card ${mobile ? 'h-12 w-12' : 'h-9 w-9'}`
  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className={`min-w-0 flex-1 font-medium ${mobile ? 'text-[16px]' : 'text-[14px]'}`}>{label}</span>
      <button type="button" aria-label={`Less ${label}`} className={b} onClick={() => onChange(Math.max(0, value - 0.5))}><Minus className="h-4 w-4" /></button>
      <span className={`tabular w-14 text-center font-bold ${mobile ? 'text-[20px]' : 'text-[16px]'}`}>{value.toFixed(1)}</span>
      <button type="button" aria-label={`More ${label}`} className={b} onClick={() => onChange(value + 0.5)}><Plus className="h-4 w-4" /></button>
    </div>
  )
}

function Act({ mobile, onClick, disabled, icon, children, tone = 'primary' }: { mobile: boolean; onClick: () => void; disabled?: boolean; icon: React.ReactNode; children: React.ReactNode; tone?: 'primary' | 'white' | 'danger' }) {
  return mobile
    ? <BigButton onClick={onClick} disabled={disabled} icon={icon} tone={tone === 'primary' ? undefined : tone}>{children}</BigButton>
    : <Button variant={tone === 'white' ? undefined : tone === 'danger' ? 'danger' : 'primary'} disabled={disabled} icon={icon} onClick={onClick}>{children}</Button>
}

/** Where the operator is in the day: check and meter, working, finish and send. */
function DaySteps({ at }: { at: 0 | 1 | 2 | 3 }) {
  const steps = ['Check & meter', 'Working', 'Finish & send']
  return (
    <ol className="mb-4 flex items-start" aria-label="Progress of the day">
      {steps.map((l, i) => {
        const done = i < at, on = i === at
        return (
          <li key={l} className="relative flex flex-1 flex-col items-center gap-1 text-center" aria-current={on ? 'step' : undefined}>
            {i > 0 && <span aria-hidden className={`absolute end-1/2 top-3.5 h-0.5 w-full ${i <= at ? 'bg-primary' : 'bg-line'}`} />}
            <span className={`relative z-10 grid h-7 w-7 place-items-center rounded-full text-[13px] font-bold ${done ? 'bg-primary text-white' : on ? 'bg-primary text-white ring-4 ring-primary-tint' : 'bg-page text-muted ring-1 ring-line'}`}>{done ? <CircleCheck className="h-4 w-4" /> : i + 1}</span>
            <span className={`text-[12px] font-semibold leading-4 ${on || done ? 'text-ink' : 'text-muted'}`}>{l}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Today's work for one operator and machine. */
export function WorkDayCard({ operator, asset, mobile = false, online = true, toast, onReport }: { operator: string; asset: string; mobile?: boolean; online?: boolean; toast?: (m: string) => void; onReport: () => void }) {
  const info = DAY_INFO[operator]
  const w = useWorkDay(operator, asset)
  const chk = useStore(checkStore)
  const mine = chk.day === TODAY && chk.asset === asset ? chk : null
  const checkDone = !!mine?.sent
  const bad = mine ? CHECKS.filter(c => mine.marks[c] === 'bad').length : 0
  const last = info?.last ?? 0

  const [m0, setM0] = useState('')
  const [p0, setP0] = useState('')
  const [m1, setM1] = useState('')
  const [p1, setP1] = useState('')
  const [normal, setNormal] = useState<number | null>(null)
  const [ot, setOt] = useState<number | null>(null)
  const [finishing, setFinishing] = useState(false)

  const t = mobile ? { h: 'text-[18px]', p: 'text-[15px]', s: 'text-[14px]' } : { h: 'text-[16px]', p: 'text-[14px]', s: 'text-[12px]' }
  const wrap = `rounded-[22px] border border-line/70 bg-card shadow-[var(--shadow-soft)] ${mobile ? 'p-4' : 'p-5'}`
  const n0 = parseFloat(m0)
  const e0 = m0 && (isNaN(n0) || n0 < last) ? `The meter was ${fmt(last)} at the end of the last shift. It cannot be lower.` : ''
  const canStart = CHECKS.every(c => mine?.marks[c]) && !isNaN(n0) && !e0 && !!p0

  const start = () => {
    put({ ...w, start: { meter: n0, photo: p0, at: clock() } })
    logAct({ kind: 'work', tone: 'blue', asset, ref: info?.ts, text: `Started work on ${asset} at ${clock()}. Meter ${fmt(n0)} h${bad ? `, ${bad} problem(s) found in the check` : ', check all fine'}.`, people: [operator], actor: operator })
    toast?.(`Work started on ${asset}. Meter ${fmt(n0)} h.`)
  }

  // Working hours suggested from the meter: what the machine ran, up to 8 h normal, the rest overtime.
  const s = w.start
  const n1 = parseFloat(m1)
  const ran = s && !isNaN(n1) ? Math.max(0, Math.round((n1 - s.meter) * 2) / 2) : 0
  const e1 = m1 && s && (isNaN(n1) || n1 < s.meter) ? `Cannot be lower than the start reading, ${fmt(s.meter)} h.` : ''
  const hn = normal ?? Math.min(ran, 8)
  const ho = ot ?? Math.max(0, ran - 8)
  const total = hn + ho
  const canEnd = !!s && !isNaN(n1) && !e1 && !!p1 && total > 0

  const finish = () => {
    if (!s) return
    const sent = submitReport({ kind: 'timesheet', id: info?.ts ?? 'TS-0000', asset, hours: total, operator, startMeter: s.meter, endMeter: n1, normal: hn, ot: ho }, online)
    put({ ...w, end: { meter: n1, photo: p1, at: clock() }, normal: hn, ot: ho, sent: sent !== undefined, offline: sent === undefined })
    logAct({ kind: 'work', tone: 'green', asset, ref: info?.ts, text: `Finished the day on ${asset}: ${total.toFixed(1)} h (${hn.toFixed(1)} normal, ${ho.toFixed(1)} overtime). Meter ${fmt(s.meter)} to ${fmt(n1)} h. Timesheet ${info?.ts} ${sent === undefined ? 'saved on the phone, it sends when the signal is back' : 'sent to Rental'}.`, people: [operator], actor: operator })
    toast?.(sent === undefined ? 'Saved on this phone. It sends by itself when the signal is back.' : `Hours and meter sent. ${info?.ts} is with Rental.`)
    setFinishing(false)
  }

  if (!info) return null

  // Day finished
  if (w.end && s) {
    return (
      <section className={wrap}>
        {mobile && <DaySteps at={3} />}
        <p className={`flex items-center gap-2 font-semibold ${t.h}`}>{w.offline ? <CloudOff className="h-5 w-5 text-workshop" /> : <CircleCheck className="h-5 w-5 text-finance" />}{w.offline ? 'Day finished · saved on this phone' : 'Day finished · sent to Rental'}</p>
        <p className={`mt-0.5 text-muted ${t.s}`}>{asset} · {info.ts} · {s.at} to {w.end.at}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[['Normal', `${(w.normal ?? 0).toFixed(1)} h`], ['Overtime', `${(w.ot ?? 0).toFixed(1)} h`], ['Total', `${((w.normal ?? 0) + (w.ot ?? 0)).toFixed(1)} h`]].map(([k, v]) => <div key={k} className="rounded-[12px] bg-page p-2.5"><p className="text-[12px] text-muted">{k}</p><p className={`tabular font-bold ${t.h}`}>{v}</p></div>)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[['Start meter', s], ['End meter', w.end]].map(([k, r]) => (
            <div key={String(k)} className="rounded-[12px] bg-page p-2.5"><p className="text-[12px] text-muted">{String(k)}</p><p className={`tabular font-bold ${t.p}`}>{fmt((r as MeterRead).meter)} h</p><img src={(r as MeterRead).photo} alt={`${k} photo`} className="mt-1.5 h-20 w-full rounded-[10px] object-cover" /></div>
          ))}
        </div>
        <p className={`mt-3 text-muted ${t.s}`}>Rental approves the timesheet. You can follow it in My timesheets.</p>
      </section>
    )
  }

  // Working
  if (s) {
    return (
      <section className={wrap}>
        {mobile && <DaySteps at={finishing ? 2 : 1} />}
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-finance-tint text-finance"><Play className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1"><p className={`font-semibold ${t.h}`}>Working · started {s.at}</p><p className={`text-muted ${t.s}`}>{asset} · start meter <b className="tabular text-ink">{fmt(s.meter)} h</b>{bad ? ` · ${bad} problem(s) in the check` : ' · check all fine'}</p></div>
          <img src={s.photo} alt="Start meter" className="h-14 w-16 shrink-0 rounded-[10px] object-cover" />
        </div>
        {!finishing ? (
          <div className={`mt-4 grid gap-2.5 ${mobile ? '' : 'sm:grid-cols-2'}`}>
            {!mobile && <Act mobile={mobile} tone="white" icon={<TriangleAlert className="h-5 w-5" />} onClick={onReport}>Report an issue</Act>}
            <Act mobile={mobile} icon={<Square className="h-5 w-5" />} onClick={() => setFinishing(true)}>Finish work for today</Act>
            {mobile && <Act mobile tone="danger" icon={<TriangleAlert className="h-5 w-5" />} onClick={onReport}>Report an issue</Act>}
          </div>
        ) : (
          <div className="mt-4 space-y-4 border-t border-line pt-4">
            <p className={`font-semibold ${t.h}`}>Finish the day</p>
            <NumberField mobile={mobile} label="End meter reading (hours)" value={m1} onChange={v => { setM1(v); setNormal(null); setOt(null) }} error={e1} hint={s && !isNaN(n1) && !e1 ? `The machine ran ${fmt(n1 - s.meter)} h today.` : `Start reading was ${fmt(s.meter)} h.`} />
            <PhotoField mobile={mobile} label="Photo of the end meter" value={p1} onChange={setP1} />
            <div className="rounded-[14px] bg-page p-3">
              <p className={`font-medium ${t.p}`}>Working hours</p>
              <Hours mobile={mobile} label="Normal" value={hn} onChange={setNormal} />
              <Hours mobile={mobile} label="Overtime" value={ho} onChange={setOt} />
              <div className="mt-1 flex justify-between border-t border-line pt-2 font-bold"><span>Total</span><span className="tabular">{total.toFixed(1)} h</span></div>
              {total > 10 && <p className={`mt-1 text-alert-ink ${t.s}`}>More than 10 h needs your manager’s OK.</p>}
            </div>
            <div className="grid grid-cols-[1fr_2fr] gap-3">
              <Act mobile={mobile} tone="white" icon={<RotateCcw className="h-5 w-5" />} onClick={() => setFinishing(false)}>Back</Act>
              <Act mobile={mobile} disabled={!canEnd} icon={<Send className="h-5 w-5" />} onClick={finish}>Submit hours and meter</Act>
            </div>
          </div>
        )}
      </section>
    )
  }

  // Not started: the check and the meter are one form, with one button.
  const marked = mine ? CHECKS.filter(c => mine.marks[c]).length : 0
  const checkOk = marked === CHECKS.length
  const missing = [!checkOk && `the check (${marked} of ${CHECKS.length})`, (isNaN(n0) || !!e0) && 'the meter number', !p0 && 'the meter photo'].filter(Boolean).join(', ')
  const begin = () => {
    checkStore.set({ day: TODAY, asset, marks: mine?.marks ?? {}, sent: true })
    start()
  }
  const numDot = (n: number, ok: boolean) => <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[13px] font-bold ${ok ? 'bg-finance text-white' : 'bg-primary-tint text-primary'}`}>{ok ? <CircleCheck className="h-4 w-4" /> : n}</span>
  const meterOk = !isNaN(n0) && !e0 && !!p0
  return (
    <section className={wrap} aria-label="Start of day">
      {mobile && <DaySteps at={0} />}
      <div className="flex items-center gap-2">
        {numDot(1, checkOk)}
        <p className={`min-w-0 flex-1 font-semibold ${t.h}`}>Check the machine</p>
        <span className="tabular text-[13px] font-semibold text-muted">{marked}/{CHECKS.length}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-page" aria-hidden><div className="h-full rounded-full bg-finance transition-all" style={{ width: `${(marked / CHECKS.length) * 100}%` }} /></div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className={`text-muted ${t.s}`}>Walk round {asset}. Tap Problem if something is wrong.</p>
        <button type="button" onClick={() => markAllOk(asset)} className={`shrink-0 rounded-full border border-primary-line bg-primary-tint px-3 font-semibold text-primary ${mobile ? 'min-h-10 text-[14px]' : 'py-1 text-[12px]'}`}>All OK</button>
      </div>
      <CheckRows asset={asset} mobile={mobile} />
      {bad > 0 && <p className={`mt-2 flex items-center gap-2 rounded-[10px] bg-workshop-tint p-2.5 text-workshop-ink ${t.s}`}><TriangleAlert className="h-4 w-4 shrink-0" />{bad} problem(s) marked. Report the issue so the Workshop can look. <button type="button" onClick={onReport} className="ms-auto shrink-0 rounded-lg bg-alert px-2.5 py-1 font-semibold text-white">Report it</button></p>}

      <div className="mt-5 border-t border-line pt-4">
        <div className="mb-3 flex items-center gap-2">{numDot(2, meterOk)}<p className={`font-semibold ${t.h}`}>Meter reading</p></div>
        <div className="space-y-3">
          <NumberField mobile={mobile} label="Meter reading (hours)" value={m0} onChange={setM0} error={e0} hint={`Last shift ended at ${fmt(last)} h.`} />
          <PhotoField mobile={mobile} label="Photo of the meter" value={p0} onChange={setP0} />
        </div>
      </div>
      <div className="mt-5"><Act mobile={mobile} disabled={!canStart} icon={<Play className="h-5 w-5" />} onClick={begin}>Start work</Act></div>
      {!canStart && <p className={`mt-2 text-center text-muted ${t.s}`}>Still needed: {missing}.</p>}
    </section>
  )
}

/** Earlier shifts, as Rental has decided on them. The phone's Timesheet screen lists them under today's. */
export type PastSheet = { id: string; date: string; machine: string; h: number; st: 'approved' | 'locked' | 'pending' | 'disputed'; /** In the current week (Sun 17 – Thu 21 Jan). */ wk?: boolean }
export const PAST_SHEETS: Record<string, PastSheet[]> = {
  'Sunil Thomas': [
    { id: 'TS-0080', date: 'Tue 19 Jan', machine: 'JCB-031', h: 10, st: 'disputed', wk: true },
    { id: 'TS-0076', date: 'Mon 18 Jan', machine: 'JCB-031', h: 9.5, st: 'approved', wk: true },
    { id: 'TS-0071', date: 'Sun 17 Jan', machine: 'JCB-031', h: 9, st: 'approved', wk: true },
    { id: 'TS-0066', date: 'Thu 14 Jan', machine: 'JCB-027', h: 8, st: 'locked' },
  ],
  'Mohammed Al Rashdi': [
    { id: 'TS-0082', date: 'Tue 19 Jan', machine: 'EX-024', h: 9, st: 'approved', wk: true },
    { id: 'TS-0074', date: 'Mon 18 Jan', machine: 'EX-024', h: 9.5, st: 'approved', wk: true },
  ],
}

