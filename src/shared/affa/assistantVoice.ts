// Speech for the assistant: picks the most natural voice the browser has, and rewrites text so it is read the way a person would say it.
export type VoicePrefs = { voice: string; rate: number; gender: 'male' | 'female' }
const KEY = 'affa:ai-voice'
export const loadPrefs = (): VoicePrefs => { try { return { voice: '', rate: 0.95, gender: 'male', ...JSON.parse(localStorage.getItem(KEY + '4') ?? '{}') } } catch { return { voice: '', rate: 0.95, gender: 'male' } } }
export const savePrefs = (p: VoicePrefs) => localStorage.setItem(KEY + '4', JSON.stringify(p))

/** Neural and cloud voices sound far better than the old robotic ones, so they rank first. */
const score = (v: SpeechSynthesisVoice) => {
  const n = v.name.toLowerCase()
  return (/natural|neural|online/.test(n) ? 40 : 0) + (/google|siri|enhanced|premium/.test(n) ? 20 : 0) + (/aria|jenny|guy|samantha|zira|libby|sonia|hamed|zariyah|salma|shakir/.test(n) ? 8 : 0) + (v.localService ? 0 : 6) - (/espeak|compact/.test(n) ? 30 : 0)
}
export const voicesFor = (lang: string) => {
  const base = lang.slice(0, 2).toLowerCase()
  return (window.speechSynthesis?.getVoices() ?? []).filter(v => v.lang.toLowerCase().startsWith(base)).sort((a, b) => score(b) - score(a))
}
const MALE = /\b(david|mark|george|ryan|guy|christopher|eric|davis|brian|andrew|roger|steffan|alex|daniel|fred|rishi|ravi|james|thomas|hamed|shakir|naayf|male|oliver|arthur|aaron|rocko|reed|eddy|sandy|grandpa|tom)\b/i
const FEMALE = /\b(zira|hazel|susan|heera|aria|jenny|sonia|libby|samantha|salma|zariyah|female|karen|moira|tessa|fiona|victoria|allison|ava|emma|michelle|natasha|clara|catherine|linda|sara)\b/i
export const isMale = (v: SpeechSynthesisVoice) => MALE.test(v.name) && !FEMALE.test(v.name)
/** The chosen voice if it still exists, otherwise the most natural voice of the preferred gender, otherwise the best voice. */
export const pickVoice = (lang: string, chosen: string, gender: 'male' | 'female' = 'male') => {
  const all = voicesFor(lang)
  return all.find(v => v.name === chosen) ?? all.find(v => (gender === 'male' ? isMale(v) : FEMALE.test(v.name))) ?? all[0] ?? null
}

const DIGIT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
/** “EX-024” → “E X zero two four”, “OMR 5,000.000” → “5,000 rials”, and symbols that are not words are dropped. */
export function forSpeech(t: string, ar = false): string {
  if (ar) return t.replace(/[·•—–|]/g, '،')
  return t
    .replace(/OMR\s*([\d,]+)(?:\.(\d+))?/g, (_m, a: string, b?: string) => { const frac = b && Number(b) ? `, ${Number(b)} baisa` : ''; return `${a} rials${frac}` })
    .replace(/\b([A-Z]{2,3})-(\d{3,4})\b/g, (_m, l: string, d: string) => `${l.split('').join(' ')} ${d.split('').map(x => DIGIT[Number(x)]).join(' ')}`)
    .replace(/\b(JOB|ENQ|CT|DH|SCP|PO|INV)-(\d{2,4}-?\d*)\b/g, (_m, l: string, d: string) => `${l.split('').join(' ')} ${d.replace(/-/g, ' ').split('').map(x => (/\d/.test(x) ? DIGIT[Number(x)] : x)).join(' ')}`)
    .replace(/\b(\d+)\s?h\b/g, '$1 hours').replace(/(\d+)%/g, '$1 percent').replace(/\s*[·•|]\s*/g, ', ').replace(/\s[—–]\s/g, ', ').replace(/[“”]/g, '').replace(/&/g, ' and ')
}
/** Whole sentences, so a long answer is read in pieces with natural pauses and never cut off. */
export const sentences = (t: string) => (t.match(/[^.!?؟]+[.!?؟]*/g) ?? [t]).map(s => s.trim()).filter(Boolean)
/** One spoken piece with how it should sound: pause after it, pitch and speed offsets. */
export type Phrase = { text: string; pause: number; pitch: number; rate: number }
/**
 * Browser voices have no “style” control, so the warm, upbeat delivery is built from small changes per phrase:
 * a bright base pitch, a lift on questions and exclamations, a lift and slight slow-down on numbers so they land,
 * a gentle fall at the end of each sentence, short pauses after commas and a clear one between sentences.
 */
export const phrases = (t: string): Phrase[] =>
  sentences(t).flatMap(s => {
    const bits = s.split(/(?<=[,;:])\s+/).map(x => x.trim()).filter(Boolean)
    return bits.map((x, i) => {
      const last = i === bits.length - 1, q = /\?$/.test(x), bang = /!$/.test(x), num = /\d/.test(x)
      return { text: x, pause: last ? 340 : 140, pitch: (q ? 0.1 : 0) + (bang ? 0.08 : 0) + (num ? 0.04 : 0) + (last && !q ? -0.05 : 0) + (i === 0 ? 0.03 : 0), rate: num ? -0.04 : last ? -0.02 : 0 }
    })
  })
const OPEN = ['Sure. ', 'Got it. ', 'Okay, ', 'Alright, ', 'Here you go. ']
/** A short, friendly lead-in so a spoken answer sounds like a person answering, not a screen being read out. */
export const lead = (n: number) => OPEN[n % OPEN.length]
