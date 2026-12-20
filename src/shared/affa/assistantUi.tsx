// The assistant's face: a dark, glossy panel with an orb, a home screen, a chat, and a voice mode.
// Voice input and spoken answers use the browser's own speech features; nothing is sent to a server.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Mic, X, ArrowRight, Check, ChevronLeft, MoreVertical, Send, Volume2, VolumeX, Trash2, Repeat, Keyboard, Sparkles } from 'lucide-react'
import { useAffa, asker, type Role } from './context'
import { useSettings } from './settings'
import { customerStore } from './registry'
import { enquiryStore } from './enquiries'
import { nextNo } from './store'
import { logAudit } from './auditLog'
import { omr } from './data'
import { CLS, TODAY, DAY, fmtDay, brief } from './assistantKit'
import { loadPrefs, savePrefs, pickVoice, voicesFor, isMale, forSpeech, phrases, lead } from './assistantVoice'
import { think, draftReply, insights, STARTERS, TILES, type Reply, type Memory, type Draft, type Link, type Env } from './assistantBrain'

type Msg = { me?: boolean; text: string; reply?: Reply; done?: string }
type Rec = { start: () => void; stop: () => void; abort: () => void; lang: string; continuous: boolean; interimResults: boolean; onresult: (e: any) => void; onend: () => void; onerror: (e: any) => void }
const getRec = (): (new () => Rec) | null => { const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null }
const CLASSES = CLS.map(c => c[1])
const dayText = (t: number) => fmtDay(t).slice(0, 6).toLowerCase()
const DATE_CHIPS: [string, string][] = [['Tomorrow', `${dayText(TODAY + DAY)} to ${dayText(TODAY + DAY)}`], ['Next 3 days', `${dayText(TODAY + DAY)} to ${dayText(TODAY + 3 * DAY)}`], ['Next 7 days', `${dayText(TODAY + DAY)} to ${dayText(TODAY + 7 * DAY)}`], ['Next month', `${dayText(TODAY + 12 * DAY)} to ${dayText(TODAY + 42 * DAY)}`]]

export function AssistantButton({ role }: { role: Role }) {
  const st = useSettings()
  const [open, setOpen] = useState(false)
  if (st.assistant === 'off') return null
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Assistant" className="flex h-10 items-center gap-1.5 rounded-[12px] px-2.5 text-[13px] font-medium text-primary hover:bg-primary-tint"><Sparkles className="h-5 w-5" /><span className="hidden 2xl:inline">Ask</span></button>
      {open && <Panel role={role} onClose={() => setOpen(false)} />}
    </>
  )
}

/** The glossy orb. It spins slowly when idle, pulses rings while it listens and breathes while it speaks. */
function Orb({ size = 72, state = 'idle', onClick, label }: { size?: number; state?: 'idle' | 'listening' | 'thinking' | 'speaking'; onClick?: () => void; label?: string }) {
  const rings = state === 'listening' || state === 'speaking'
  return (
    <button type="button" onClick={onClick} aria-label={label ?? 'Assistant'} disabled={!onClick} className="relative grid shrink-0 place-items-center rounded-full disabled:cursor-default" style={{ width: size, height: size }}>
      {rings && [0, 1, 2].map(i => <span key={i} className="absolute inset-0 rounded-full border border-ink/25" style={{ animation: `aiRing ${state === 'listening' ? 1.8 : 2.6}s ease-out ${i * 0.55}s infinite` }} />)}
      <span className="absolute inset-[-6%] rounded-full opacity-70 blur-md" style={{ background: 'conic-gradient(from 0deg,#a7f3d0,#047857,#fff,#10b981,#a7f3d0)', animation: `aiSpin ${state === 'thinking' ? 1.4 : 9}s linear infinite` }} />
      <span className="relative block rounded-full ring-2 ring-white/70" style={{ width: '86%', height: '86%', background: 'radial-gradient(circle at 50% 45%,#fff 0,#fff 6%,#052e22 28%,#01110c 55%,#0b3d2c 100%)', animation: state === 'speaking' ? 'aiBreath 0.9s ease-in-out infinite' : state === 'idle' ? 'aiBreath 4s ease-in-out infinite' : undefined }}>
        <span className="absolute inset-[18%] rounded-full" style={{ background: 'conic-gradient(from 0deg,transparent,#fff,transparent 30%,#34d399,transparent 60%,#fff,transparent)', filter: 'blur(1.5px)', animation: `aiSpin ${state === 'listening' ? 2.4 : 7}s linear infinite reverse`, opacity: 0.9 }} />
      </span>
    </button>
  )
}
/** The assistant is always the dark emerald theme, in day mode too: it re-declares the dark colour tokens for its own subtree. */
const DARK = { colorScheme: 'dark', '--color-page': '#0A120E', '--color-card': '#111B16', '--color-line': '#1E2D25', '--color-ink': '#E8F1EC', '--color-muted': '#A3B5AB', '--color-primary': '#059669', '--color-primary-strong': '#6EE7B7' } as React.CSSProperties
const STYLE = `@keyframes aiSpin{to{transform:rotate(360deg)}}@keyframes aiRing{0%{transform:scale(1);opacity:.7}100%{transform:scale(2.1);opacity:0}}@keyframes aiBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}@keyframes aiDots{0%,80%,100%{opacity:.25}40%{opacity:1}}`

function Panel({ role, onClose }: { role: Role; onClose: () => void }) {
  const ctx = useAffa()
  const st = useSettings()
  const me = asker(role)
  const name = me.by
  const env: Env = useMemo(() => ({ role, name, flags: ctx.flags, mode: st.assistant === 'off' ? 'answers' : st.assistant }), [role, name, ctx.flags, st.assistant])
  const envRef = useRef(env); envRef.current = env
  const mem = useRef<Memory>({}).current
  const [view, setView] = useState<'home' | 'chat' | 'voice'>('home')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [thinking, setThinking] = useState(false)
  const [menu, setMenu] = useState(false)
  const [plus, setPlus] = useState(false)
  const [speakOn, setSpeakOn] = useState(() => sessionStorage.getItem('affa:ai-speak') !== '0')
  const [hands, setHands] = useState(true)
  const [voice, setVoice] = useState<{ state: 'idle' | 'listening' | 'thinking' | 'speaking'; heard: string; said: string }>({ state: 'idle', heard: '', said: '' })
  const [dictating, setDictating] = useState(false)
  const rec = useRef<Rec | null>(null)
  const leadN = useRef(0)
  const end = useRef<HTMLDivElement>(null)
  const canVoice = !!getRec() && st.assistantVoice
  const lang = ctx.lang === 'ar' ? 'ar-OM' : 'en-US'
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs, thinking, view])
  useEffect(() => () => { rec.current?.abort(); window.speechSynthesis?.cancel() }, [])
  useEffect(() => { sessionStorage.setItem('affa:ai-speak', speakOn ? '1' : '0') }, [speakOn])

  const go = (l: Link) => { onClose(); ctx.navigate(l.to, l.opts) }
  const [prefs, setPrefs] = useState(loadPrefs)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => voicesFor(lang))
  useEffect(() => { const s = window.speechSynthesis; if (!s) return; const f = () => setVoices(voicesFor(lang)); f(); s.addEventListener?.('voiceschanged', f); return () => s.removeEventListener?.('voiceschanged', f) }, [lang])
  const setPref = (p: Partial<typeof prefs>) => setPrefs(x => { const y = { ...x, ...p }; savePrefs(y); return y })
  const speak = useCallback((t: string, then?: () => void) => {
    const s = window.speechSynthesis
    if (!speakOn || !s) { then?.(); return }
    s.cancel()
    const parts = phrases(forSpeech(t, ctx.lang === 'ar')), v = pickVoice(lang, prefs.voice, prefs.gender)
    let k = 0
    const next = () => {
      if (k >= parts.length) { then?.(); return }
      const part = parts[k++], u = new SpeechSynthesisUtterance(part.text)
      u.lang = v?.lang ?? lang; u.rate = Math.min(2, Math.max(0.5, prefs.rate + part.rate)); u.pitch = Math.min(2, Math.max(0, (prefs.gender === 'male' ? 0.95 : 1.06) + part.pitch))
      if (v) u.voice = v
      u.onend = () => window.setTimeout(next, part.pause); u.onerror = () => then?.()
      s.speak(u)
    }
    next()
  }, [speakOn, lang, prefs, ctx.lang])

  /** Ask the brain, show the answer, and speak it when asked to. Returns the reply. */
  const ask = useCallback((raw: string, fromVoice = false): Reply | null => {
    const q = raw.trim(); if (!q) return null
    setText(''); setPlus(false)
    setMsgs(m => [...m, { me: true, text: q }])
    setThinking(true)
    const reply = think(q, envRef.current, mem)
    window.setTimeout(() => {
      setMsgs(m => [...m, { text: reply.text, reply }])
      setThinking(false)
      if (fromVoice) {
        setVoice(v => ({ ...v, state: 'speaking', said: reply.text }))
        speak(`${lead(leadN.current++)}${reply.say ?? reply.text}`, () => { setVoice(v => ({ ...v, state: 'idle' })); if (hands) window.setTimeout(() => listenRef.current?.(true), 250) })
      } else if (speakOn) speak(`${lead(leadN.current++)}${reply.say ?? reply.text}`)
    }, 380)
    return reply
  }, [mem, speak, hands, speakOn])

  const listenRef = useRef<((voiceMode: boolean) => void) | null>(null)
  listenRef.current = (voiceMode: boolean) => {
    const R = getRec()
    if (!R) { ctx.toast('This browser has no voice input. Type instead.', 'warn'); return }
    rec.current?.abort(); window.speechSynthesis?.cancel()
    const r = new R(); r.lang = lang; r.interimResults = true; r.continuous = false
    let final = ''
    r.onresult = (e: any) => {
      const t = Array.from(e.results as ArrayLike<any>).map(x => x[0].transcript).join(' ')
      if (voiceMode) setVoice(v => ({ ...v, heard: t })); else setText(t)
      if (e.results[e.results.length - 1].isFinal) final = t
    }
    r.onerror = (e: any) => { if (e.error !== 'aborted') ctx.toast(e.error === 'not-allowed' ? 'Allow the microphone to speak to me.' : 'Nothing was heard. Try again or type.', 'warn'); setDictating(false); setVoice(v => ({ ...v, state: 'idle' })) }
    r.onend = () => {
      setDictating(false)
      if (final) { if (voiceMode) { setVoice(v => ({ ...v, state: 'thinking', heard: final })); ask(final, true) } else { ask(final) ; setView('chat') } }
      else setVoice(v => (v.state === 'listening' ? { ...v, state: 'idle' } : v))
    }
    rec.current = r
    if (voiceMode) setVoice(v => ({ ...v, state: 'listening', heard: '' })); else setDictating(true)
    r.start()
  }
  const startVoice = () => { setView('voice'); setMenu(false); if (canVoice) window.setTimeout(() => listenRef.current?.(true), 200) }
  const stopVoice = () => { rec.current?.abort(); window.speechSynthesis?.cancel(); setVoice({ state: 'idle', heard: '', said: '' }); setView(msgs.length ? 'chat' : 'home') }

  const send = (q: string) => { if (!q.trim()) return; if (view === 'home') setView('chat'); ask(q) }
  const clear = () => { setMsgs([]); mem.flow = null; mem.vehicle = undefined; mem.customer = undefined; mem.topic = undefined; setMenu(false); setView('home') }

  const save = (i: number, d: Draft) => {
    const id = nextNo('Q', 180), exec = role === 're' ? me.by : d.customer.exec
    enquiryStore.set(x => [{ id, customer: d.customer.name, need: `${d.cls}${d.free.length ? ` · ${d.free[0]} is free` : ' · none free, hire in'}`, site: 'Not given yet', dates: `${fmtDay(d.from)} – ${fmtDay(d.to)}`, stage: 'Enquiry', follow: 'Today', exec, value: null, log: [['20 Jan 2027', `Created by ${me.by} with the assistant`]] }, ...x])
    logAudit({ who: me.byKey, name: me.by, kind: 'change', action: 'Created enquiry with the assistant', rec: id, diff: `${d.cls} for ${d.customer.name}` })
    const said = `${id} is saved and assigned to ${exec}.`
    setMsgs(m => [...m.map((x, k) => (k === i ? { ...x, reply: x.reply && { ...x.reply, draft: undefined }, done: `Saved as ${id}` } : x)), { text: said, reply: { text: said, links: [{ label: 'Open enquiries', to: 'R05' }] } }])
    if (speakOn) speak(said)
  }

  const first = name.split(' ')[0]
  const ins = useMemo(() => insights(env).slice(0, 3), [env, view])
  const tiles = TILES.all.filter(t => !t.need || t.need(role)).filter(t => st.assistant === 'actions' || t.title !== 'New enquiry').slice(0, 6)
  const lastIdx = msgs.length - 1
  const starters = (STARTERS[role] ?? []).filter(a => st.assistant === 'actions' || !/enquiry/i.test(a))

  // Guided question card, like the design's suggestion card: pick a chip, then Next; Previous goes back a step.
  const FlowCard = ({ r }: { r: Reply }) => {
    const f = mem.flow ?? r.flow
    const [pick, setPick] = useState<string | null>(null)
    if (!f || !mem.flow) return null
    const step = !f.cls ? 0 : !f.customer ? 1 : 2
    const q = ['Which machine do you need?', 'Which customer is it for?', 'For which dates?'][step]
    const chips: [string, string][] = step === 0 ? CLASSES.map(c => [c, c] as [string, string]) : step === 1 ? [...customerStore.get()].sort((a, b) => b.active - a.active).slice(0, 8).map(c => [c.name, c.name] as [string, string]) : DATE_CHIPS
    const back = () => { const g = { ...f }; if (step === 2) g.customer = undefined; else if (step === 1) g.cls = undefined; mem.flow = g; setMsgs(m => [...m]) }
    return (
      <div className="mt-3 overflow-hidden rounded-[22px] border border-white/10 bg-gradient-to-b from-[#047857] to-[#064e3b] p-4 text-white">
        <p className="text-[12px] text-white/60">Step {step + 1} of 3 · new enquiry</p>
        <p className="mt-1 font-serif text-[20px] leading-snug">{q}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {chips.map(([l, v]) => <button key={l} onClick={() => setPick(v)} className={`rounded-full px-3 py-1.5 text-[13px] transition-colors ${pick === v ? 'bg-white text-black' : 'bg-black/35 text-white hover:bg-black/50'}`}>{l}</button>)}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button onClick={back} disabled={step === 0} className="h-11 rounded-[14px] bg-white/10 text-[14px] disabled:opacity-30">Previous</button>
          <button onClick={() => { if (pick) { const v = pick; setPick(null); send(v) } }} disabled={!pick} className="h-11 rounded-[14px] bg-white text-[14px] font-medium text-black disabled:opacity-40">{step === 2 ? 'Check it' : 'Next'}</button>
        </div>
        <p className="mt-2 text-center text-[11px] text-white/45">Or just type or say it.</p>
      </div>
    )
  }

  const Bubble = ({ m, i }: { m: Msg; i: number }) => {
    const r = m.reply
    if (m.me) return <div className="flex justify-end"><p className="max-w-[85%] rounded-[18px] rounded-ee-[6px] bg-ink px-4 py-2.5 text-[14px] text-page">{m.text}</p></div>
    return (
      <div className="max-w-[94%]">
        <div className="rounded-[18px] rounded-es-[6px] border border-ink/10 bg-ink/[0.07] px-4 py-3 text-[14px] text-ink/95">
          <p>{m.text}</p>
          {r?.rows && <dl className="mt-3 divide-y divide-ink/10 rounded-[12px] bg-page/25 text-[13px]">{r.rows.map(x => <div key={x[0]} className="flex justify-between gap-3 px-3 py-2"><dt className="text-ink/55">{x[0]}</dt><dd className="text-end font-medium">{x[1]}</dd></div>)}</dl>}
          {r?.table && <div className="mt-3 overflow-x-auto rounded-[12px] bg-page/25"><table className="w-full text-[12.5px]"><thead><tr className="text-ink/50">{r.table.head.map((h, k) => <th key={h} className={`px-3 py-2 font-medium ${k ? 'text-end' : 'text-start'}`}>{h}</th>)}</tr></thead><tbody>{r.table.rows.map((row, k) => <tr key={k} className="border-t border-ink/10">{row.map((c, j) => <td key={j} className={`px-3 py-2 ${j ? 'text-end tabular-nums' : ''}`}>{c}</td>)}</tr>)}</tbody></table></div>}
          {r?.draft && (
            <div className="mt-3 rounded-[14px] border border-ink/15 bg-page/30 p-3">
              <dl className="space-y-1 text-[13px]">{([['Customer', r.draft.customer.name], ['Machine', r.draft.cls], ['From', fmtDay(r.draft.from)], ['To', fmtDay(r.draft.to)], ['Free now', r.draft.free.length ? brief(r.draft.free, 3) : 'None: hire in']] as const).map(x => <div key={x[0]} className="flex justify-between gap-3"><dt className="text-ink/55">{x[0]}</dt><dd className="text-end font-medium">{x[1]}</dd></div>)}</dl>
              <div className="mt-3 flex gap-2"><button onClick={() => save(i, r.draft!)} className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-ink px-4 text-[13px] font-medium text-page"><Check className="h-4 w-4" />Create enquiry</button><button onClick={() => setMsgs(x => x.map((y, k) => (k === i ? { ...y, reply: y.reply && { ...y.reply, draft: undefined }, done: 'Not saved' } : y)))} className="h-10 rounded-[12px] bg-ink/10 px-4 text-[13px]">Cancel</button></div>
            </div>
          )}
          {m.done && <p className="mt-2 text-[12px] font-medium text-ink/55">{m.done}</p>}
          {r && <button onClick={() => speak(r.say ?? r.text)} aria-label="Play this answer" className="mt-2 inline-flex items-center gap-1 text-[12px] text-ink/55 hover:text-ink"><Volume2 className="h-3.5 w-3.5" />Play</button>}
          {r?.links?.map(l => <button key={l.label} onClick={() => go(l)} className="mt-2 flex items-center gap-1 text-[13px] font-medium text-primary-strong hover:underline">{l.label}<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" /></button>)}
        </div>
        {r?.flow && i === lastIdx && <FlowCard r={r} />}
        {r?.chips && i === lastIdx && <div className="mt-2 flex flex-wrap gap-2">{r.chips.map(c => <button key={c} onClick={() => send(c)} className="rounded-full border border-ink/15 bg-ink/5 px-3 py-1.5 text-[12.5px] text-ink/85 hover:bg-ink/10">{c}</button>)}</div>}
      </div>
    )
  }

  const input = (
    <form onSubmit={e => { e.preventDefault(); send(text) }} className="relative flex items-center gap-2 px-4 pb-5 pt-2">
      {plus && (
        <div className="absolute bottom-[72px] start-4 z-10 w-64 overflow-hidden rounded-[18px] border border-ink/10 bg-card p-1.5 shadow-2xl">
          {starters.concat(['What can you do?']).slice(0, 6).map(a => <button key={a} type="button" onClick={() => { setPlus(false); send(a) }} className="block w-full rounded-[12px] px-3 py-2.5 text-start text-[13px] text-ink/90 hover:bg-ink/10">{a}</button>)}
        </div>
      )}
      <div className="flex h-14 min-w-0 flex-1 items-center gap-2 rounded-full border border-ink/10 bg-gradient-to-r from-ink/15 to-ink/5 ps-4 pe-2">
        <button type="button" onClick={() => setPlus(p => !p)} aria-label="Quick questions" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-ink/80 hover:bg-ink/10"><Plus className={`h-5 w-5 transition-transform ${plus ? 'rotate-45' : ''}`} /></button>
        <input value={text} onChange={e => setText(e.target.value)} placeholder={dictating ? 'Listening…' : 'Ask machines, customers, jobs…'} aria-label="Message to assistant" className="min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink/45 focus:outline-none" />
        {text.trim() ? <button type="submit" aria-label="Send" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink text-page"><Send className="h-4 w-4 rtl:-scale-x-100" /></button>
          : canVoice ? <button type="button" onClick={() => (dictating ? rec.current?.stop() : listenRef.current?.(false))} aria-label="Dictate" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${dictating ? 'bg-red-500 text-ink' : 'text-ink/85 hover:bg-ink/10'}`}><Mic className="h-5 w-5" /></button> : null}
      </div>
      <Orb size={56} onClick={startVoice} label="Talk to the assistant" state={dictating ? 'listening' : 'idle'} />
    </form>
  )

  return createPortal(
    <div dir={ctx.lang === 'ar' ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex justify-end text-ink" style={DARK} role="dialog" aria-modal aria-label="Assistant">
      <style>{STYLE}</style>
      <div className="absolute inset-0 bg-page/55 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-[460px] flex-col overflow-hidden bg-page shadow-2xl sm:rounded-s-[32px]" style={{ backgroundImage: 'radial-gradient(120% 60% at 50% 0%,color-mix(in srgb,var(--color-primary) 38%,var(--color-card)) 0,var(--color-card) 45%,var(--color-page) 100%)' }}>
        {/* header */}
        <div className="flex items-center gap-3 px-4 pt-4">
          {view === 'home' ? <button onClick={onClose} aria-label="Close assistant" className="grid h-11 w-11 place-items-center rounded-full bg-ink/10 hover:bg-ink/15"><X className="h-5 w-5" /></button>
            : <button onClick={() => (view === 'voice' ? stopVoice() : setView('home'))} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full bg-ink/10 hover:bg-ink/15"><ChevronLeft className="h-5 w-5 rtl:rotate-180" /></button>}
          <p className="flex-1 text-center font-serif text-[18px]">{view === 'home' ? <>AAFA <i>Assistant</i></> : view === 'voice' ? <>Voice <i>mode</i></> : <>AI <i>Chat</i></>}</p>
          <div className="relative">
            <button onClick={() => setMenu(m => !m)} aria-label="Options" className="grid h-11 w-11 place-items-center rounded-full bg-ink/10 hover:bg-ink/15"><MoreVertical className="h-5 w-5" /></button>
            {menu && (
              <div className="absolute end-0 top-12 z-20 w-60 rounded-[18px] border border-ink/10 bg-card p-1.5 shadow-2xl">
                <button onClick={() => setSpeakOn(s => !s)} className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-start text-[13px] hover:bg-ink/10">{speakOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}Spoken answers: {speakOn ? 'on' : 'off'}</button>
                <button onClick={() => setHands(h => !h)} className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-start text-[13px] hover:bg-ink/10"><Repeat className="h-4 w-4" />Keep listening after answers: {hands ? 'on' : 'off'}</button>
                <div className="flex items-center gap-2 px-3 py-2 text-[12px] text-ink/60">Voice{(['male', 'female'] as const).map(g => <button key={g} onClick={() => { setPref({ gender: g, voice: '' }); window.setTimeout(() => speak('Hello, this is how I sound.'), 50) }} className={`rounded-full px-3 py-1 text-[12px] ${prefs.gender === g ? 'bg-primary text-white' : 'bg-ink/10 text-ink'}`}>{g === 'male' ? 'Male' : 'Female'}</button>)}</div>
                {voices.length > 0 && <label className="block px-3 py-2 text-[12px] text-ink/60">Choose<select value={(pickVoice(lang, prefs.voice, prefs.gender) ?? voices[0]).name} onChange={e => { setPref({ voice: e.target.value }); speak('Hello, this is how I sound.') }} className="mt-1 block w-full rounded-lg border border-ink/15 bg-page px-2 py-1.5 text-[13px] text-ink">{[...voices].sort((a, b) => Number(isMale(b) === (prefs.gender === 'male')) - Number(isMale(a) === (prefs.gender === 'male'))).slice(0, 12).map(v => <option key={v.name} value={v.name}>{v.name.replace(/^(Microsoft|Google)\s+/, '').slice(0, 34)}</option>)}</select></label>}
                <label className="block px-3 py-2 text-[12px] text-ink/60">Speed: {prefs.rate.toFixed(2)}×<input type="range" min={0.7} max={1.2} step={0.05} value={prefs.rate} onChange={e => setPref({ rate: Number(e.target.value) })} className="mt-1 block w-full accent-[#059669]" /></label>
                <button onClick={clear} className="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-start text-[13px] hover:bg-ink/10"><Trash2 className="h-4 w-4" />Clear chat</button>
              </div>
            )}
          </div>
        </div>

        {view === 'home' && (
          <>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-2">
              <div className="mt-6 flex flex-col items-center text-center">
                <Orb size={84} onClick={startVoice} label="Talk to the assistant" />
                <p className="mt-6 font-serif text-[18px] italic text-ink/80">👋 Hey {first}</p>
                <h2 className="mt-1 text-[26px] leading-tight">How can I <span className="font-serif italic">help you</span>?</h2>
                <p className="mt-2 max-w-[300px] text-[12px] text-ink/50">I read only what your role can open. I never save anything without your OK.</p>
              </div>
              {ins.length > 0 && (
                <div className="mt-6 rounded-[20px] border border-ink/10 bg-ink/[0.06] p-3">
                  <div className="flex items-center justify-between px-1 pb-1"><p className="text-[12px] text-ink/60">Needs your attention</p><button onClick={() => send('Brief me')} className="text-[12px] font-medium text-primary-strong hover:underline">Brief me</button></div>
                  {ins.map(i => <button key={i.text} onClick={() => send(i.ask)} className="flex w-full items-center gap-2 rounded-[12px] px-2 py-2 text-start text-[13px] hover:bg-ink/10"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-strong" /><span className="min-w-0 flex-1">{i.text}</span><ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink/40 rtl:rotate-180" /></button>)}
                </div>
              )}
              <p className="mb-2 mt-7 text-[12px] text-ink/60">Things you can do!</p>
              <div className="grid grid-cols-2 gap-3">
                {tiles.map(t => (
                  <button key={t.title} onClick={() => send(t.ask)} className="rounded-[22px] border border-ink/10 bg-gradient-to-br from-ink/20 to-ink/[0.04] p-4 text-start transition-colors hover:from-ink/25">
                    <span className="text-[26px]">{t.emoji}</span>
                    <p className="mt-5 text-[15px] leading-tight">{t.title}</p>
                    <p className="mt-0.5 font-serif text-[13px] italic text-ink/60">{t.sub}</p>
                  </button>
                ))}
              </div>
              {!canVoice && <p className="mt-4 flex items-center gap-2 text-[12px] text-ink/45"><Keyboard className="h-3.5 w-3.5" />{st.assistantVoice ? 'This browser has no voice input, so type your question.' : 'Voice is off in Policy settings.'}</p>}
            </div>
            {input}
          </>
        )}

        {view === 'chat' && (
          <>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5">
              {msgs.map((m, i) => <Bubble key={i} m={m} i={i} />)}
              {thinking && <div className="flex gap-1.5 px-2">{[0, 1, 2].map(i => <span key={i} className="h-2 w-2 rounded-full bg-ink/70" style={{ animation: `aiDots 1s ${i * 0.18}s infinite` }} />)}</div>}
              <div ref={end} />
            </div>
            {input}
          </>
        )}

        {view === 'voice' && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-7 text-center">
              {voice.state === 'speaking' || (voice.said && voice.state !== 'listening')
                ? <><p className="font-serif text-[15px] italic text-ink/55">{voice.heard}</p><p className="mt-4 text-[22px] leading-snug">{voice.said}</p></>
                : <p className="text-[30px] leading-tight">{voice.heard ? <>{voice.heard.split(' ').slice(0, -3).join(' ')} <span className="font-serif italic text-ink/55">{voice.heard.split(' ').slice(-3).join(' ')}</span></> : <span className="text-ink/45">{canVoice ? (voice.state === 'listening' ? 'Listening…' : 'Tap the orb and ask') : 'Voice input is not available in this browser.'}</span>}</p>}
              {thinking && <p className="mt-4 text-[13px] text-ink/50">Thinking…</p>}
              {msgs.length > 0 && voice.state !== 'listening' && <button onClick={() => setView('chat')} className="mx-auto mt-5 text-[13px] text-primary-strong hover:underline">See the full answer</button>}
            </div>
            <div className="flex flex-col items-center pb-4">
              <Orb size={150} state={voice.state} onClick={canVoice ? () => (voice.state === 'listening' ? rec.current?.stop() : listenRef.current?.(true)) : undefined} label="Orb" />
              <p className="mt-3 text-[12px] text-ink/50">{voice.state === 'listening' ? 'Tap to stop' : voice.state === 'speaking' ? 'Speaking' : canVoice ? 'Tap to talk' : ''}</p>
            </div>
            <form onSubmit={e => { e.preventDefault(); if (text.trim()) { setVoice(v => ({ ...v, heard: text, state: 'thinking' })); ask(text, true) } }} className="px-5 pb-5">
              <div className="flex h-12 items-center gap-2 rounded-full border border-ink/10 bg-ink/10 px-4"><Keyboard className="h-4 w-4 text-ink/50" /><input value={text} onChange={e => setText(e.target.value)} placeholder="Or type here" aria-label="Type to the assistant" className="min-w-0 flex-1 bg-transparent text-[14px] placeholder:text-ink/40 focus:outline-none" /></div>
            </form>
          </div>
        )}
      </aside>
    </div>,
    document.body,
  )
}
void omr; void draftReply
