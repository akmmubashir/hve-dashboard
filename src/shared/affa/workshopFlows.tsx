// Workshop flows: new job card intake, work by an outside mechanic, warranty claims, repairable parts.
import React, { useState } from 'react'
import { CircleCheck, Info, Upload } from 'lucide-react'
import { Button, Field, inputCls, Modal, Segmented } from './ui'
import { useAffa, ROLE_LABEL } from './context'
import { useSettings } from './settings'
import { omr } from './data'

export const VENDORS = ['Sohar Auto Works', 'Al Duqm Mech. Services', 'Gulf Hydraulics', 'Batinah Crane Services']
const ASSETS = ['EX-024 · Excavator CAT 320', 'JCB-031 · Backhoe JCB 3CX', 'RR-007 · Road roller', 'CR-012 · Mobile crane 50T', 'FL-008 · Forklift 5T', 'TM-003 · Tar machine']

/** W12 intake: open a job card from a call, a return inspection or a service due. */
export function NewJobCardModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [asset, setAsset] = useState(ASSETS[3])
  const { ownWorkshop } = useSettings()
  const [who, setWho] = useState(ownWorkshop ? 'joseph' : 'Sohar Auto Works')
  const [where, setWhere] = useState<'shop' | 'site'>('shop')
  const [prio, setPrio] = useState<'P1' | 'P2' | 'P3'>('P2')
  const [problem, setProblem] = useState('')
  const [err, setErr] = useState(false)
  const onRent = asset.startsWith('EX-024') || asset.startsWith('RR-007') || asset.startsWith('JCB-031')
  const submit = () => {
    if (!problem.trim()) { setErr(true); return }
    const id = asset.split(' ')[0]
    onDone(`JOB-0095 opened for ${id} · ${prio} · ${where === 'site' ? 'on-site' : 'workshop'} · ${!ownWorkshop ? `sent to ${who}` : who === 'external' ? 'outside mechanic' : `assigned ${who[0].toUpperCase() + who.slice(1)}`}.${onRent ? ' Downtime on the contract starts once you confirm the breakdown.' : ''} ${id} can’t be booked until the job closes.`)
  }
  return (
    <Modal open onClose={onClose} title="New job card" sub="A machine with an open job card can’t be assigned to a rental" width={620}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Open job card</Button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Machine" required><select value={asset} onChange={e => setAsset(e.target.value)} className={inputCls}>{ASSETS.map(a => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Came from"><select className={inputCls}>{['Call from site', 'Return inspection', 'Service due', 'Workshop check'].map(o => <option key={o}>{o}</option>)}</select></Field>
        </div>
        <Field label="Problem" required error={err && !problem.trim() ? 'Describe what is wrong.' : undefined}>
          <textarea value={problem} onChange={e => setProblem(e.target.value)} rows={3} placeholder="e.g. slew brake slipping under load" className={`${inputCls} h-auto py-2`} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><p className="mb-1.5 text-[12px] font-medium text-muted">Priority</p><Segmented size="sm" value={prio} onChange={setPrio} options={[{ value: 'P1', label: 'P1 · today' }, { value: 'P2', label: 'P2' }, { value: 'P3', label: 'P3' }]} /></div>
          <div><p className="mb-1.5 text-[12px] font-medium text-muted">Where</p><Segmented size="sm" value={where} onChange={setWhere} options={[{ value: 'shop', label: 'Workshop' }, { value: 'site', label: 'On site' }]} /></div>
        </div>
        <Field label={ownWorkshop ? 'Assign to' : 'Send to outside workshop'} hint={ownWorkshop ? undefined : 'Outside repair only (Policy settings) — you record their status, they do the work'}><select value={who} onChange={e => setWho(e.target.value)} className={inputCls}>{(ownWorkshop ? [['anil', 'Anil · 2 jobs'], ['faisal', 'Faisal · 3 jobs'], ['joseph', 'Joseph · 1 job'], ['external', 'Outside mechanic']] : VENDORS.map(v => [v, v])).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        {onRent && <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-[#1D4ED8]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{asset.split(' ')[0]} is on rent. The Rental Manager is told; repair priority and any replacement machine are their call, not the system’s.</p>}
      </div>
    </Modal>
  )
}

/** Work at an outside workshop or by an outside mechanic. AFFA does not run the repair — the Workshop Manager (or whoever holds that role) only records its status, quote and invoice. Every entry keeps who added it. */
export const OUT_STEPS = ['Sent to workshop', 'Diagnosing', 'Quote received', 'Repairing', 'Finished'] as const
export function ExternalRepairModal({ job, asset, vendor, onClose, onDone }: { job: string; asset: string; vendor: string; onClose: () => void; onDone: (msg: string) => void }) {
  const ctx = useAffa()
  const me = ctx.role ? ROLE_LABEL[ctx.role].person : 'Rajesh Kumar'
  const [step, setStep] = useState(job === 'JOB-0091' ? 4 : 1)
  const [quote, setQuote] = useState('38.500')
  const [approved, setApproved] = useState(false)
  const [inv, setInv] = useState(false)
  const [err, setErr] = useState('')
  const q = Number(quote) || 0
  const overLimit = q > 200
  const submit = () => {
    if (step >= 2 && step < 4 && step === 2 && !quote) return setErr('Enter the quote.')
    if (step === 4 && !inv) return setErr('Attach the invoice — it is the cost evidence.')
    const s = OUT_STEPS[step]
    onDone(step === 4
      ? `${job}: ${vendor} finished — ${omr(q)} to ${asset} repair cost, logged by ${me}. ${asset} waits for operator QC before release.`
      : step === 2
        ? `${job}: ${vendor} quoted ${omr(q)}${overLimit ? ' — above your OMR 200.000 limit, sent to the Branch GM' : approved ? ', approved by you' : ''}. Logged by ${me}.`
        : `${job}: status “${s}” logged by ${me}. Downtime keeps running on the contract.`)
  }
  return (
    <Modal open onClose={onClose} title={`${job} · outside repair`} sub={`${asset} · ${vendor} · you record the status; the repair happens outside AFFA`} width={640}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Save status</Button></>}>
      <div className="space-y-4">
        <div className="flex gap-1 overflow-x-auto">
          {OUT_STEPS.map((x, i) => (
            <button key={x} onClick={() => { setStep(i); setErr('') }} className={`min-w-[104px] flex-1 rounded-[10px] px-2.5 py-2 text-[12px] font-medium ${i < step ? 'bg-finance-tint text-finance-ink' : i === step ? 'bg-primary text-white' : 'bg-page text-muted hover:bg-line'}`}>{x}</button>
          ))}
        </div>
        <Field label="Update / what they found"><textarea rows={2} defaultValue={step === 4 ? 'Replaced O-ring on hydraulic return line, topped up 4 L oil, tested 30 min — no leak.' : 'Machine dropped at their yard 09:30; diagnosis by tomorrow noon.'} className={`${inputCls} h-auto py-2`} /></Field>
        {step >= 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={step === 4 ? 'Final charge (OMR)' : 'Quote (OMR)'} error={err && !quote ? err : undefined}><input value={quote} onChange={e => setQuote(e.target.value)} className={inputCls} /></Field>
            {step === 2 && <div className="flex items-end">{overLimit ? <Pill tone="amber">Above your OMR 200.000 limit → Branch GM</Pill> : <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} />Approve quote (within your limit)</label>}</div>}
          </div>
        )}
        {step === 4 && (
          <Field label="Invoice or receipt" required error={err && !inv ? err : undefined}>
            <button onClick={() => { setInv(true); setErr('') }} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${inv ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{inv ? <><CircleCheck className="h-4 w-4" />Invoice photo attached</> : <><Upload className="h-4 w-4" />Photo of invoice</>}</button>
          </Field>
        )}
        <p className="text-[12px] text-muted">Logged as <b className="text-ink">{me}</b> · the bill goes to Payables, the cost to {asset}’s repair history.</p>
      </div>
    </Modal>
  )
}

/** Claim a failed part under warranty: photo to supplier, supplier decides, replacement comes into stock. */
export function WarrantyClaimModal({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [photos, setPhotos] = useState(false)
  const [err, setErr] = useState(false)
  return (
    <Modal open onClose={onClose} title="Warranty claim · battery 12V 180Ah" sub="Varta · SN VB-77120 · fitted to EX-024" width={600}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => (photos ? onDone('WC-0019 sent to Al Maha Batteries with 2 photos. The old battery is held in Stores until they decide.') : setErr(true))}>Send to supplier</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-[12px]">
          {[['Bought', '14 Sep 2026 · PO-0188'], ['Warranty', '12 months · to 14 Sep 2027'], ['Used', '4 months · in warranty']].map(([k, v]) => <div key={k} className="rounded-[12px] bg-page p-2.5"><p className="text-muted">{k}</p><p className="font-medium">{v}</p></div>)}
        </div>
        <Field label="Fault"><input defaultValue="Won’t hold charge — 9.8 V after overnight rest" className={inputCls} /></Field>
        <Field label="Photos for the supplier" required error={err && !photos ? 'The supplier decides from photos — attach at least one.' : undefined}>
          <button onClick={() => { setPhotos(true); setErr(false) }} className={`flex w-full items-center gap-2 rounded-[10px] border border-dashed px-3 py-2.5 text-[13px] ${photos ? 'border-finance bg-finance-tint text-finance-ink' : 'border-border text-muted hover:bg-page'}`}>{photos ? <><CircleCheck className="h-4 w-4" />2 photos · label and voltmeter</> : <><Upload className="h-4 w-4" />Add photos</>}</button>
        </Field>
        <p className="flex gap-2 rounded-[12px] bg-rental-tint px-3 py-2.5 text-[12px] text-[#1D4ED8]"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />Warranty runs from the purchase date and is tracked for tyres, batteries and major parts. If the job can’t wait, a stock battery is issued now and the warranty replacement goes back into stock.</p>
      </div>
    </Modal>
  )
}

/** A removed part that can be fixed: give it its own job card, or send it out for machining. */
export function RepairablePartModal({ part, onClose, onDone }: { part: string; onClose: () => void; onDone: (route: 'job' | 'lathe', msg: string) => void }) {
  const [route, setRoute] = useState<'job' | 'lathe'>('job')
  return (
    <Modal open onClose={onClose} title={`Repair ${part}`} sub="Repaired parts go back into stock for another machine" width={560}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={() => onDone(route, route === 'job' ? `JOB-0096 opened to repair the ${part.toLowerCase()} — assigned Joseph. It returns to stock as “Repaired” when done.` : `${part} sent to Sohar Lathe Works for machining (quote OMR 25.000). Custody: outside vendor until it comes back.`)}>Confirm</Button></>}>
      <div className="space-y-4">
        <Segmented size="sm" value={route} onChange={setRoute} options={[{ value: 'job', label: 'Job card for a mechanic' }, { value: 'lathe', label: 'Send for machining (lathe)' }]} />
        <p className="text-[13px] text-muted">{route === 'job' ? 'Bench repair in our workshop. Labour and parts are costed to the part, not to the machine it came from.' : 'Outside machining. The vendor quote and invoice are attached to the part’s record.'}</p>
      </div>
    </Modal>
  )
}
