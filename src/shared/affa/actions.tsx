// Things a button can really do without a server: download a CSV, and place a call and keep a note of it.
import React, { useState } from 'react'
import { Phone } from 'lucide-react'
import { Button, Field, inputCls, Modal, Segmented } from './ui'
import { createStore, useStore } from './store'
import { useAffa, asker } from './context'

/** Save rows as a CSV file that Excel opens with Arabic and OMR decimals intact. */
export function downloadCsv(name: string, rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    // A leading = + - @ would run as a formula in Excel, so text like that is quoted with an apostrophe.
    const s = v === null || v === undefined ? '' : typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url; a.download = `${name.replace(/[^\w-]+/g, '-')}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export type Contact = { id: string; name: string; how: 'Call' | 'Email' | 'Message'; note: string; by: string; when: string }
export const contactStore = createStore<Contact[]>([], 'contacts')
export const useContacts = () => useStore(contactStore)
export const logContact = (c: Omit<Contact, 'when'>) => {
  const t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  contactStore.set(x => [{ ...c, when: `20 Jan ${t}` }, ...x].slice(0, 200))
}

/** `id` is the record the note belongs to; `name` is who is contacted. */
export type ContactAsk = { id: string; name: string; phone?: string; about?: string }
const askStore = createStore<ContactAsk | null>(null)
/** Open the contact form from any screen: number, earlier notes, and a new note. */
export const askContact = (a: ContactAsk) => askStore.set(a)

/** Lives once in the Shell. */
export function ContactHost() {
  const ask = useStore(askStore)
  return ask ? <ContactModal key={ask.id + ask.name} ask={ask} onClose={() => askStore.set(null)} /> : null
}

function ContactModal({ ask, onClose }: { ask: ContactAsk; onClose: () => void }) {
  const ctx = useAffa()
  const past = useContacts().filter(c => c.id === ask.id || c.name === ask.name).slice(0, 4)
  const [how, setHow] = useState<Contact['how']>('Call')
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const save = () => {
    setTried(true)
    if (!note.trim()) return
    logContact({ id: ask.id, name: ask.name, how, note: note.trim(), by: asker(ctx.role).by })
    onClose(); ctx.toast(`Saved on ${ask.id}.`)
  }
  return (
    <Modal open onClose={onClose} title={`Contact ${ask.name}`} sub={ask.about ?? ask.id}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save note</Button></>}>
      <div className="space-y-4">
        {ask.phone
          ? <a href={`tel:${ask.phone.replace(/[^+\d]/g, '')}`} className="tabular flex items-center gap-2 rounded-[12px] bg-page px-4 py-3 text-[16px] font-semibold text-primary hover:underline"><Phone className="h-4 w-4" />{ask.phone}</a>
          : <p className="rounded-[12px] bg-page px-4 py-3 text-[13px] text-muted">No phone number on record. Add one in their profile.</p>}
        <Field label="How did you reach them"><Segmented size="sm" value={how} onChange={setHow} options={(['Call', 'Email', 'Message'] as const).map(v => ({ value: v, label: v }))} /></Field>
        <Field label="What was said" required error={tried && !note.trim() ? 'Write a short note so the next person knows.' : undefined}><textarea value={note} onChange={e => setNote(e.target.value)} className={`${inputCls} h-20 py-2`} /></Field>
        {past.length > 0 && <div><p className="mb-1.5 text-[12px] font-medium text-muted">Earlier</p>
          <ul className="space-y-1.5 text-[13px]">{past.map((c, i) => <li key={i}><b>{c.how}</b> · {c.when} · {c.by}: {c.note}</li>)}</ul></div>}
      </div>
    </Modal>
  )
}
