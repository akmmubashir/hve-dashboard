import React, { useState } from 'react'
import { Camera, X } from 'lucide-react'
import { BigButton, useMobile } from './mobile'
import { useMJobs, updateJob } from './mechanicJob'
import { sendFieldEvent } from './fieldBridge'
import { useSettings } from './settings'
import { partsStore } from './parts'
import { nextNo } from './store'
import { Select } from '../../components/ui/select'
import { submitInspection, type MJob, type Removed, type PartReq, type InspectionResult } from './mechanicJob'
import { vehicleStore } from './registry'

/** Bottom sheets the mechanic uses on the phone: ask for a part, register an old one. Shared by the job card and the Parts screens. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-40 flex items-end bg-black/50" onClick={onClose}><div role="dialog" aria-label={title} className="mx-auto max-h-[85%] w-full max-w-[520px] overflow-y-auto rounded-t-[24px] bg-card p-[16px_16px_80px]" onClick={e => e.stopPropagation()}><div className="mb-3 flex items-center justify-between"><p className="text-[18px] font-bold">{title}</p><button onClick={onClose} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full bg-page"><X className="h-5 w-5" /></button></div>{children}</div></div>
}
const field = 'h-14 w-full rounded-[12px] border-2 border-line bg-card px-3 text-[16px] outline-none focus:border-primary'

export function PartSheet({ j, onClose, onSend }: { j: MJob; onClose: () => void; onSend: (p: PartReq) => void }) {
  const { partsApproval } = useSettings()
  const parts = partsStore.get()
  const [no, setNo] = useState(parts[0].no), [qty, setQty] = useState(1), [serial, setSerial] = useState('')
  const p = parts.find(x => x.no === no)!, free = p.qty - p.res, ok = free >= qty
  return (
    <Sheet title="Request a part" onClose={onClose}>
      <label className="block text-[15px] font-medium">Part<Select value={no} onChange={e => setNo(e.target.value)} className={`${field} mt-1`}>{parts.map(x => <option key={x.no} value={x.no}>{x.name} · {x.no}</option>)}</Select></label>
      <div className="mt-3 grid grid-cols-2 gap-3"><label className="block text-[15px] font-medium">Quantity<input type="number" min={1} value={qty} onChange={e => setQty(Math.max(1, Math.round(Number(e.target.value)) || 1))} className={`${field} mt-1`} /></label><label className="block text-[15px] font-medium">Serial on old part<input value={serial} onChange={e => setSerial(e.target.value)} className={`${field} mt-1`} /></label></div>
      <p className={`mt-3 rounded-[12px] p-3 text-[15px] ${ok ? 'bg-finance-tint text-finance-ink' : 'bg-workshop-tint text-workshop-ink'}`}>{ok ? `In stock · ${p.bin}` : 'Not enough in stock. Purchase will order it.'}</p>
      <BigButton className="mt-4" onClick={() => onSend({ id: nextNo('RQ', 143), part: p.name, partNo: p.no, model: j.model.split(' · ')[0], serial: serial.trim() || '—', qty, need: 'today', status: partsApproval === 'wm' ? 'withWm' : ok ? 'toStore' : 'ordered' })}>Send request</BigButton>
    </Sheet>
  )
}
export function RemovedSheet({ j, onClose, onSave }: { j: MJob; onClose: () => void; onSave: (r: Removed) => void }) {
  const [part, setPart] = useState(j.id === 'JOB-0092' && !j.removed.length ? 'Hydraulic pump (old)' : ''), [kg, setKg] = useState(j.id === 'JOB-0092' && !j.removed.length ? '38' : ''), [cond, setCond] = useState<Removed['cond'] | null>(null), [photo, setPhoto] = useState(false)
  const missing = [!part.trim() && 'the name', !(Number(kg) > 0) && 'the weight', !cond && 'its condition', !photo && 'a photo'].filter(Boolean)
  return (
    <Sheet title="Register old part" onClose={onClose}>
      <div className="grid grid-cols-[1fr_110px] gap-3"><label className="block text-[15px] font-medium">Part<input value={part} onChange={e => setPart(e.target.value)} className={`${field} mt-1`} /></label><label className="block text-[15px] font-medium">Weight, kg<input value={kg} inputMode="decimal" onChange={e => setKg(e.target.value)} className={`${field} mt-1`} /></label></div>
      <div className="mt-3 grid grid-cols-3 gap-2">{(['Reusable', 'Repairable', 'Scrap'] as const).map(c => <button key={c} onClick={() => setCond(c)} aria-pressed={cond === c} className={`min-h-12 rounded-[12px] border-2 text-[15px] font-semibold ${cond === c ? 'border-primary bg-primary-tint' : 'border-line'}`}>{c}</button>)}</div>
      <button onClick={() => setPhoto(true)} className={`mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-[12px] border-2 text-[15px] font-semibold ${photo ? 'border-finance bg-finance-tint text-finance-ink' : 'border-dashed border-border'}`}><Camera className="h-5 w-5" />{photo ? 'Photo added' : 'Take photo'}</button>
      {missing.length > 0 && <p className="mt-3 text-[14px] text-muted">Still needed: {missing.join(', ')}.</p>}
      <BigButton className="mt-3" disabled={missing.length > 0} onClick={() => onSave({ part: part.trim(), kg: Number(kg), cond: cond!, id: nextNo('SCP', 90, 5) })}>Save</BigButton>
    </Sheet>
  )
}

/**
 * The same two actions the job card has, started from the Parts screens: pick the job (skipped when only one is open), then fill the sheet.
 * `open()` starts it; render `node` once in the screen.
 */
export function useJobSheet(kind: 'part' | 'removed') {
  const m = useMobile()
  const jobs = useMJobs().filter(j => !['declined', 'closed'].includes(j.stage))
  const [st, setSt] = useState<null | { id?: string }>(null)
  const open = () => {
    if (jobs.length === 0) { m.toast(m.lang === 'ar' ? 'لا توجد مهمة مفتوحة.' : 'You have no open job.'); return }
    setSt(jobs.length === 1 ? { id: jobs[0].id } : {})
  }
  const j = jobs.find(x => x.id === st?.id)
  const close = () => setSt(null)
  const node = !st ? null : !j ? (
    <Sheet title={kind === 'part' ? 'Which job is the part for?' : 'Which job is it from?'} onClose={close}>
      <div className="space-y-2">{jobs.map(x => <BigButton key={x.id} tone="white" onClick={() => setSt({ id: x.id })}>{x.id} · {x.asset}</BigButton>)}</div>
    </Sheet>
  ) : kind === 'part' ? (
    <PartSheet j={j} onClose={close} onSend={p => {
      updateJob(j.id, x => ({ ...x, parts: [...x.parts, p] })); sendFieldEvent({ kind: 'mechanic', id: j.id, action: 'part', detail: `${p.partNo} × ${p.qty}` }); close()
      m.toast(p.status === 'withWm' ? `${p.id} sent to Rajesh.` : p.status === 'toStore' ? `${p.id} sent. The store has it.` : `${p.id} sent. Not in stock, so Purchase orders it.`)
    }} />
  ) : (
    <RemovedSheet j={j} onClose={close} onSave={r => {
      updateJob(j.id, x => ({ ...x, removed: [...x.removed, r] })); sendFieldEvent({ kind: 'mechanic', id: j.id, action: 'removed', detail: `${r.part} · ${r.cond}` }); close()
      m.toast(`${r.id} saved. Hand it to the yard.`)
    }} />
  )
  return { open, node }
}

/** The inspection result on the phone: what was found, and repair on site or move to the workshop. */
export function InspectSheet({ j, onClose, onDone }: { j: MJob; onClose: () => void; onDone: (stage: string, r: InspectionResult) => void }) {
  const onRent = vehicleStore.get().find(v => v.id === j.asset)?.status === 'onrent'
  const [where, setWhere] = useState<'onsite' | 'workshop'>('onsite')
  const [findings, setFindings] = useState(''), [est, setEst] = useState('4'), [replacement, setReplacement] = useState(false)
  const missing = [!findings.trim() && 'what you found', !(Number(est) > 0) && 'the hours'].filter(Boolean)
  return (
    <Sheet title="Inspection result" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">{([['onsite', 'Work on site'], ['workshop', 'Move to workshop']] as const).map(([k, label]) => <button key={k} onClick={() => setWhere(k)} aria-pressed={where === k} className={`min-h-14 rounded-[12px] border-2 text-[15px] font-semibold ${where === k ? 'border-primary bg-primary-tint text-primary' : 'border-line'}`}>{label}</button>)}</div>
      {where === 'workshop' && <p className="mt-2 text-[14px] text-muted">Rajesh sends an operator to take it in. You start the repair when the machine arrives.</p>}
      <label className="mt-3 block text-[15px] font-medium">What you found<textarea value={findings} onChange={e => setFindings(e.target.value)} className={`${field} mt-1 h-24 py-2`} /></label>
      <label className="mt-3 block text-[15px] font-medium">Estimate, hours<input value={est} inputMode="decimal" onChange={e => setEst(e.target.value)} className={`${field} mt-1`} /></label>
      {onRent && <label className="mt-3 flex items-start gap-3 rounded-[12px] bg-page p-3 text-[15px]"><input type="checkbox" checked={replacement} onChange={e => setReplacement(e.target.checked)} className="mt-1 h-5 w-5 accent-[#047857]" /><span><b>Customer needs a replacement machine.</b> Only Rental is told.</span></label>}
      {missing.length > 0 && <p className="mt-3 text-[14px] text-muted">Still needed: {missing.join(', ')}.</p>}
      <BigButton className="mt-3" disabled={missing.length > 0} onClick={() => { const r: InspectionResult = { where, findings: findings.trim(), estH: Number(est), replacement: onRent && replacement }; onDone(submitInspection(j.id, r), r) }}>Send result</BigButton>
    </Sheet>
  )
}
