import React, { useState } from 'react'
import { useConfirm } from '../../../shared/affa/confirm'
import { ChevronLeft, ChevronRight, Plus, X, Check, CalendarDays } from 'lucide-react'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, CardHeader, Button, Segmented, inputCls } from '../../../shared/affa/ui'
import { useSettings, nonWorking, DAY_NAMES } from '../../../shared/affa/settings'
import { useAffa } from '../../../shared/affa/context'
import type { Role } from '../../../shared/affa/context'
import { TODAY, TONE_LABEL, iso, eventsOf, useCalMine, useCalTodos, todosOf, setTodos, addMine, removeMine, type Tone, type Ev } from '../../../shared/affa/calendarData'

const BG: Record<Tone, string> = { rental: 'bg-rental', finance: 'bg-finance', fleet: 'bg-fleet', alert: 'bg-alert', workshop: 'bg-workshop' }
const PILL: Record<Tone, string> = { rental: 'bg-rental-tint text-rental-ink', finance: 'bg-finance-tint text-finance-ink', fleet: 'bg-fleet-tint text-fleet-ink', alert: 'bg-alert-tint text-alert-ink', workshop: 'bg-workshop-tint text-workshop-ink' }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const longDay = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const short = (d: string) => `${Number(d.slice(8))} ${MONTHS[Number(d.slice(5, 7)) - 1].slice(0, 3)}`

export default function CalendarScreen() {
  const ctx = useAffa()
  const { ask, node: confirmNode } = useConfirm()
  const role = (ctx.role ?? 'gm') as Role
  const st = useSettings()
  const mine = useCalMine(), allTodos = useCalTodos()
  const events = eventsOf(role, mine), todos = todosOf(allTodos, role)
  const [ym, setYm] = useState({ y: 2027, m: 0 })
  const [sel, setSel] = useState(TODAY)
  const [tone, setTone] = useState<'all' | Tone>('all')
  const [time, setTime] = useState('09:00'), [label, setLabel] = useState(''), [kind, setKind] = useState<Tone>('rental')
  const [todoText, setTodoText] = useState('')

  const shownEvents = events.filter(x => tone === 'all' || x.tone === tone)
  const byDate = (d: string) => shownEvents.filter(x => x.date === d).sort((a, b) => a.time.localeCompare(b.time))
  const todosOn = (d: string) => todos.filter(x => x.due === d)
  const first = new Date(ym.y, ym.m, 1).getDay(), count = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)
  const step = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const dayEvents = byDate(sel), dayTodos = todosOn(sel)
  const open = todos.filter(x => !x.done), overdue = open.filter(x => x.due && x.due < TODAY).length
  const monthPrefix = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`
  const inMonth = shownEvents.filter(x => x.date.startsWith(monthPrefix)).length
  const used = (Object.keys(TONE_LABEL) as Tone[]).filter(t => events.some(x => x.tone === t))
  const go = (x: { to?: Ev['to']; opts?: Ev['opts'] }) => { if (x.to) ctx.navigate(x.to, x.opts) }

  return (
    <Shell role={role} active="mycal" context="AAFA Heavy Equipment LLC · Sohar">
      <PageHeader title="Calendar" sub={`What is happening and what you need to do · today is ${longDay(TODAY)}`}
        actions={<Button icon={<CalendarDays className="h-4 w-4" />} onClick={() => { setYm({ y: 2027, m: 0 }); setSel(TODAY) }}>Today</Button>} />
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_380px] [&>*]:min-w-0">
        <Card pad={false}>
          <div className="flex flex-wrap items-center gap-3 p-4 sm:p-6 sm:pb-3">
            <div className="flex items-center gap-1">
              <button aria-label="Previous month" onClick={() => step(-1)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-page"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></button>
              <h2 className="min-w-[150px] text-center text-[18px] font-semibold">{MONTHS[ym.m]} {ym.y}</h2>
              <button aria-label="Next month" onClick={() => step(1)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-page"><ChevronRight className="h-4 w-4 rtl:rotate-180" /></button>
            </div>
            <span className="text-[13px] text-muted">{inMonth} event{inMonth === 1 ? '' : 's'} this month</span>
            <Segmented size="sm" value={tone} onChange={setTone} options={[{ value: 'all' as const, label: 'All' }, ...used.map(t => ({ value: t as 'all' | Tone, label: TONE_LABEL[t] }))]} />
          </div>
          <div dir="ltr" className="px-2 pb-4 sm:px-6 sm:pb-6">
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {DAYS.map((d, i) => <span key={d} className={`py-1.5 text-center text-[11px] font-semibold uppercase tracking-wide ${st.weekOff.includes(i) ? 'text-faint' : 'text-muted'}`}>{d}</span>)}
              {cells.map((d, i) => {
                if (!d) return <div key={i} />
                const date = iso(ym.y, ym.m, d), ev = byDate(date), td = todosOn(date).filter(x => !x.done)
                const isSel = date === sel, isToday = date === TODAY, off = nonWorking(st, date), weekend = !!off, past = date < TODAY
                return (
                  <button key={i} onClick={() => setSel(date)} aria-label={`${d} ${MONTHS[ym.m]} ${ym.y}, ${ev.length} events${td.length ? `, ${td.length} to-do` : ''}`} aria-pressed={isSel}
                    className={`flex min-h-[52px] flex-col items-stretch gap-1 rounded-[12px] border p-1 text-start transition-all sm:min-h-[104px] sm:rounded-[16px] sm:p-2 ${isSel ? 'border-primary bg-primary-tint shadow-[0_0_0_3px_var(--color-primary-tint)]' : 'border-line hover:border-primary/50 hover:shadow-sm'} ${!isSel && weekend ? 'bg-page/70' : !isSel ? 'bg-card' : ''} ${past && !isSel ? 'opacity-70' : ''}`}>
                    <span className="flex items-center justify-between">
                      <span className={`grid h-6 w-6 place-items-center rounded-full text-[12px] font-semibold ${isToday ? 'bg-primary text-white' : weekend ? 'text-muted' : 'text-ink'}`}>{d}</span>
                      {off && st.holidays.some(h => h.date === date) && <span className="hidden min-w-0 flex-1 truncate px-1 text-[10px] font-semibold text-alert-ink sm:block">{off}</span>}
                      {ev.length > 0 && <span className="hidden rounded-full bg-page px-1.5 text-[10px] font-semibold text-muted sm:inline">{ev.length}</span>}
                    </span>
                    <span className="hidden min-w-0 flex-col gap-1 sm:flex">
                      {ev.slice(0, 2).map(x => <span key={x.id} className={`truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium ${PILL[x.tone]}`}>{x.time} {x.label}</span>)}
                      {ev.length > 2 && <span className="px-1 text-[11px] font-medium text-muted">+{ev.length - 2} more</span>}
                      {td.length > 0 && <span className="flex items-center gap-1 px-1 text-[11px] font-medium text-primary"><span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-primary" />{td.length} to-do</span>}
                    </span>
                    <span className="flex flex-wrap justify-center gap-0.5 sm:hidden">
                      {[...new Set(ev.map(x => x.tone))].slice(0, 3).map(t => <span key={t} className={`h-1.5 w-1.5 rounded-full ${BG[t]}`} />)}
                      {td.length > 0 && <span className="h-1.5 w-1.5 rounded-full ring-1 ring-primary" />}
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
              {used.map(t => <span key={t} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${BG[t]}`} />{TONE_LABEL[t]}</span>)}
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-primary" />To-do due</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[4px] bg-page ring-1 ring-line" />Day off ({st.weekOff.length ? [...st.weekOff].sort().map(i => DAY_NAMES[i].slice(0, 3)).join(', ') : 'none'}) or holiday — set in Policy settings</span><span className="sm:ms-auto">GST +4</span>
            </div>
          </div>
        </Card>

        <aside className="grid content-start gap-6 md:max-xl:grid-cols-2 [&>*]:min-w-0">
          <Card>
            <CardHeader title={sel === TODAY ? 'Today' : 'Day'} sub={longDay(sel)} />
            {nonWorking(st, sel) && <p className="mb-3 rounded-[10px] bg-alert-tint px-3 py-2 text-[13px] font-medium text-alert-ink">Non-working day · {nonWorking(st, sel)}</p>}
            {dayEvents.length + dayTodos.length === 0 && <p className="text-[13px] text-muted">Nothing on this day.</p>}
            <ol className="space-y-3">
              {dayEvents.map(x => (
                <li key={x.id} className="flex items-start gap-3">
                  <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${BG[x.tone]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="tabular text-[12px] text-muted">{x.time} · {TONE_LABEL[x.tone]}{x.mine && ' · yours'}</p>
                    {x.to ? <button onClick={() => go(x)} className="text-start text-[14px] font-medium hover:text-primary hover:underline">{x.label}</button> : <p className="text-[14px] font-medium">{x.label}</p>}
                  </div>
                  {x.mine && <button aria-label="Remove event" onClick={() => ask({ title: 'Remove this event?', text: <><b className="text-ink">{x.label}</b><br />This can’t be undone.</>, confirmLabel: 'Remove', tone: 'danger', onConfirm: () => removeMine(role, x.id) })} className="rounded p-1 text-faint hover:bg-page hover:text-alert"><X className="h-3.5 w-3.5" /></button>}
                </li>
              ))}
              {dayTodos.map(x => (
                <li key={x.id} className="flex items-start gap-3">
                  <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full ring-2 ring-primary" />
                  <div className="min-w-0 flex-1"><p className="text-[12px] text-muted">To-do</p><p className={`text-[14px] font-medium ${x.done ? 'text-faint line-through' : ''}`}>{x.text}</p></div>
                </li>
              ))}
            </ol>
            <form className="mt-4 space-y-2 border-t border-line pt-3" onSubmit={e => { e.preventDefault(); if (!label.trim()) return; addMine(role, { date: sel, time, label: label.trim(), tone: kind }); setLabel(''); ctx.toast(`Added to ${short(sel)}.`) }}>
              <p className="text-[12px] font-medium text-muted">Add an event or reminder on this day</p>
              <div className="flex flex-wrap items-center gap-2">
                <input type="time" value={time} onChange={e => setTime(e.target.value)} aria-label="Event time" className={`${inputCls} !h-9 w-[110px]`} />
                <input value={label} onChange={e => setLabel(e.target.value)} placeholder="What is happening" aria-label="Event" className={`${inputCls} !h-9 min-w-0 flex-1`} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Segmented size="sm" value={kind} onChange={setKind} options={(Object.keys(TONE_LABEL) as Tone[]).filter(t => t !== 'alert').map(t => ({ value: t, label: TONE_LABEL[t] }))} />
                <Button size="sm" variant="primary" type="submit" className="ms-auto" icon={<Plus className="h-3.5 w-3.5" />}>Add</Button>
              </div>
            </form>
          </Card>

          <Card>
            <CardHeader title="To-do" sub={`${open.length} open${overdue ? ` · ${overdue} overdue` : ''}`} />
            <ul className="space-y-1.5">
              {[...todos].sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? '9').localeCompare(b.due ?? '9')).map(x => (
                <li key={x.id} className="flex items-start gap-2.5 rounded-[12px] px-1.5 py-1.5 hover:bg-page/70">
                  <button role="checkbox" aria-checked={x.done} aria-label={`${x.done ? 'Reopen' : 'Done'}: ${x.text}`} onClick={() => ask({ title: x.done ? 'Reopen this to-do?' : 'Mark this to-do as done?', text: <><b className="text-ink">{x.text}</b><br />{x.done ? 'It goes back to your open list.' : 'It moves to the done list. You can reopen it later.'}</>, confirmLabel: x.done ? 'Reopen' : 'Mark as done', onConfirm: () => setTodos(role, l => l.map(y => y.id === x.id ? { ...y, done: !y.done } : y)) })} className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border ${x.done ? 'border-primary bg-primary text-white' : 'border-border'}`}>{x.done && <Check className="h-3 w-3" />}</button>
                  <div className="min-w-0 flex-1">
                    {x.to && !x.done ? <button onClick={() => go(x)} className="text-start text-[13px] font-medium hover:text-primary hover:underline">{x.text}</button> : <p className={`text-[13px] font-medium ${x.done ? 'text-faint line-through' : ''}`}>{x.text}</p>}
                    {x.due && <p className={`tabular text-[12px] ${!x.done && x.due < TODAY ? 'font-medium text-alert' : 'text-muted'}`}>{x.due === TODAY ? 'Due today' : `Due ${short(x.due)}`}</p>}
                  </div>
                  <button aria-label="Remove to-do" onClick={() => ask({ title: 'Delete this to-do?', text: <><b className="text-ink">{x.text}</b><br />This can’t be undone.</>, confirmLabel: 'Delete', tone: 'danger', onConfirm: () => setTodos(role, l => l.filter(y => y.id !== x.id)) })} className="rounded p-1 text-faint hover:bg-page hover:text-alert"><X className="h-3.5 w-3.5" /></button>
                </li>
              ))}
              {!todos.length && <li className="text-[13px] text-muted">Nothing to do. Add one below.</li>}
            </ul>
            <form className="mt-3 flex items-center gap-2 border-t border-line pt-3" onSubmit={e => { e.preventDefault(); if (!todoText.trim()) return; setTodos(role, l => [...l, { id: `t${Date.now()}`, text: todoText.trim(), due: sel, done: false }]); setTodoText(''); ctx.toast('To-do added for the selected day.') }}>
              <input value={todoText} onChange={e => setTodoText(e.target.value)} placeholder="Add a to-do for the selected day" aria-label="To-do" className={`${inputCls} !h-9 min-w-0 flex-1`} />
              <Button size="sm" variant="primary" type="submit" icon={<Plus className="h-3.5 w-3.5" />}>Add</Button>
            </form>
          </Card>
        </aside>
      </div>
    {confirmNode}
    </Shell>
  )
}
