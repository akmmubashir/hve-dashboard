import React, { useState } from 'react'
import { History, Save, Unlock, Lock, Info, ArrowRight, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shell, PageHeader } from '../../../shared/affa/Shell'
import { Card, Button, Pill, Segmented, Toggle, Modal, Field, inputCls, StateGate, Avatar } from '../../../shared/affa/ui'
import { useAffa } from '../../../shared/affa/context'
import { useSettings, setSettings, type Settings } from '../../../shared/affa/settings'

type Props = Partial<typeof args>

const SECTIONS = [
  { id: 'rental', label: 'Rental modes' },
  { id: 'operators', label: 'Operators' },
  { id: 'deposit', label: 'Deposit & damage' },
  { id: 'billing', label: 'Contracts & billing' },
  { id: 'finance', label: 'Finance' },
  { id: 'workshop', label: 'Workshop & stock' },
  { id: 'access', label: 'Users & access' },
  { id: 'matrix', label: 'Approval matrix' },
]

export default function AD05Policy(props: Props) {
  const { state, section: sectionArg } = { ...args, ...props }
  const ctx = useAffa()
  const [section, setSection] = useState(ctx.tab || ctx.focus || sectionArg)
  const live = useSettings()
  const [pend, setPend] = useState<Partial<Settings>>({})
  const cur = { ...live, ...pend }
  const put = (patch: Partial<Settings>) => { setPend(x => ({ ...x, ...patch })); setDirty(true) }
  const changes = (Object.keys(pend) as (keyof Settings)[]).filter(k => pend[k] !== live[k])
  const [deposit, setDeposit] = useState<'off' | 'optional' | 'mandatory'>(ctx.flags.depositMandatory ? 'mandatory' : 'optional')
  const [types, setTypes] = useState([true, true, true, true])
  const [dirty, setDirty] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const [history, setHistory] = useState(false)
  const [savedDeposit, setSavedDeposit] = useState(false)
  const touch = () => setDirty(true)

  return (
    <Shell role="admin" active="policy" context="AFFA Heavy Equipment LLC">
      <PageHeader
        title="Policy settings"
        sub="Huda Al Kindi · policies live here, not in code. Most specific level wins where override is allowed."
        actions={<>
          <Button icon={<History className="h-4 w-4" />} onClick={() => setHistory(true)}>Change history</Button>
          <Button variant="primary" disabled={!dirty} icon={<Save className="h-4 w-4" />} onClick={() => setSaveOpen(true)}>Save changes</Button>
        </>}
      />

      {savedDeposit && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-[#C7D2FE] bg-primary-tint px-4 py-3 text-[14px]">
          <Info className="h-5 w-5 text-primary" /><span>Deposit is now <b>Mandatory</b> from 21 Jan 2027 — the deposit field appears on every new direct hire.</span>
          <Button size="sm" className="ms-auto" icon={<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />} onClick={() => { ctx.setRole('re'); ctx.navigate('R16') }}>See it in Direct hire</Button>
        </div>
      )}

      <StateGate state={state}>
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
            {SECTIONS.map(s => (
              <button key={s.id} onClick={() => setSection(s.id)} className={`shrink-0 whitespace-nowrap rounded-[10px] px-3 py-2 text-start text-[14px] font-medium ${section === s.id ? 'bg-primary-tint text-primary' : 'text-muted hover:bg-white hover:text-ink'}`}>{s.label}</button>
            ))}
          </nav>

          <Card pad={false}>
            {section === 'rental' && <>
              <Row name="Rental types enabled" desc="Only enabled types appear in New rental and Direct hire." def="All on" levels={['Company']} override={false}
                control={<div className="grid gap-2 sm:grid-cols-2">{['With AFFA operator', 'Hired operator', 'Customer operator', 'Equipment only'].map((t, i) => <label key={t} className="flex items-center justify-between gap-3 rounded-[10px] border border-line px-3 py-2 text-[13px]">{t}<Toggle on={types[i]} onChange={v => { setTypes(x => x.map((y, j) => (j === i ? v : y))); touch() }} /></label>)}</div>} />
              <Row name="Meter reading interval" desc="Equipment-only hires. Overdue readings raise an alert to the Rental Executive." def="3 days (AFFA to confirm · Q4)" levels={['Company', 'Contract']} override
                control={<Seg options={['2 days', '3 days', 'Weekly', 'Custom']} value="3 days" onChange={touch} />} />
              <Row name="Early return" desc="Return day is billed in full. What happens to the rest of the period." def="Credit from next day (AFFA to confirm)" levels={['Company', 'Customer', 'Contract']} override
                control={<Seg options={['Credit from next day', 'Fixed period · no credit']} value="Credit from next day" onChange={touch} />} />
              <Row name="Hire-in from suppliers" desc="Rent from another supplier when the fleet has nothing suitable. Below the margin floor the Rental Manager approves." def="On · 15% minimum margin" levels={['Company']} override={false}
                control={<div className="flex flex-wrap items-center gap-3"><Toggle on onChange={touch} /><input defaultValue="15%" className={`${inputCls} w-24`} onChange={touch} /></div>} />
              <Row name="Trade customers (re-hire)" desc="Other rental firms re-hiring AFFA machines. End user and site must be declared." def="On · 15% trade discount" levels={['Company', 'Customer']} override
                control={<div className="flex flex-wrap items-center gap-3"><Toggle on onChange={touch} /><input defaultValue="15%" className={`${inputCls} w-24`} onChange={touch} /></div>} />
            </>}
            {section === 'operators' && <>
              <Row name="Operator reassignment approver" desc="Who approves a dated handover when an operator is sick or on leave." def="Rental Manager (Q10)" levels={['Company']} override={false}
                control={<select className={`${inputCls} max-w-xs`} onChange={touch}><option>Rental Manager</option><option>Rental Executive</option><option>Workshop Manager</option></select>} />
              <Row name="Skill / certificate match" desc="Replacement must hold the equipment certificate." def="Block" levels={['Company']} override={false} control={<Seg options={['Block', 'Warn', 'Off']} value="Block" onChange={touch} />} />
              <Row name="One operator on several machines" desc="Hour-based split allows e.g. 4 h roller + 5 h tar machine on one site." def="Off (Q11)" levels={['Company']} override={false} control={<Seg options={['Off', 'Hour-based split']} value="Off" onChange={touch} />} />
            </>}
            {section === 'deposit' && <>
              <Row name="Deposit" desc="Separate from an advance; not the vehicle’s full value. Mandatory shows a required field on every new rental." def="Optional" levels={['Company', 'Branch', 'Customer']} override
                control={<Segmented value={deposit} onChange={v => { setDeposit(v); touch() }} options={[{ value: 'off', label: 'Off' }, { value: 'optional', label: 'Optional' }, { value: 'mandatory', label: 'Mandatory' }]} />} changed={deposit !== (ctx.flags.depositMandatory ? 'mandatory' : 'optional')} />
              <Row name="Deposit amount type" desc="How the amount is set." def="Fixed OMR (Q3)" levels={['Company', 'Contract']} override control={<div className="flex flex-wrap items-center gap-2"><Seg options={['Fixed OMR', '% of contract', 'Per equipment class']} value="Fixed OMR" onChange={touch} /><input defaultValue="500.000" className={`${inputCls} w-28`} aria-label="Fixed amount OMR" /></div>} />
              <Row name="Charges beyond deposit" desc="Whether AFFA may bill damage above the deposit." def="AFFA to confirm (Q3)" levels={['Company']} override={false} control={<Seg options={['Allowed', 'Not allowed']} value="Not allowed" onChange={touch} />} />
              <div className="border-b border-line p-6">
                <p className="text-[14px] font-semibold">Damage responsibility matrix</p>
                <p className="text-[12px] text-muted">Records evidence and who pays — the system never prices damage automatically.</p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-[13px]">
                    <thead><tr className="text-[12px] text-muted"><th className="py-2 text-start font-medium">Category</th>{['AFFA', 'Customer', 'Insurance', 'Case by case'].map(h => <th key={h} className="py-2 text-center font-medium">{h}</th>)}</tr></thead>
                    <tbody>
                      {DAMAGE.map(([c, d]) => (
                        <tr key={c} className="border-t border-line">
                          <td className="py-2.5 font-medium">{c}</td>
                          {[0, 1, 2, 3].map(i => <td key={i} className="text-center"><input type="radio" name={c} defaultChecked={d === i} onChange={touch} className="h-4 w-4 accent-[#4F46E5]" aria-label={`${c} — option ${i}`} /></td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>}
            {section === 'billing' && <>
              <Row name="Invoice layout" desc="Customer sees one amount per equipment line; operator charge calculated internally." def="One amount per line (D2)" levels={['Company', 'Customer']} override control={<Seg options={['One amount per line', 'Operator shown separately']} value="One amount per line" onChange={touch} />} />
              <Row name="Fuel" desc="Who bears fuel cost." def="AFFA cost (D6)" levels={['Company', 'Contract']} override={false} control={<Seg options={['AFFA cost', 'Billable']} value="AFFA cost" onChange={touch} />} />
            </>}
            {section === 'finance' && <>
              <Row name="Multi-currency" desc="Base currency OMR. Other currencies only when switched on." def="Off (Q18)" levels={['Company']} override={false} control={<div className="flex flex-wrap items-center gap-3"><Toggle on={false} onChange={touch} /><span className="text-[12px] text-muted">Allowed: — · Rate source: manual</span></div>} />
              <Row name="VAT" desc="Oman VAT on rental invoices; rate configurable, to be confirmed by AFFA’s accountant." def="On · 5% Oman rules (Q21)" levels={['Company']} override={false} control={<div className="flex items-center gap-3"><Toggle on onChange={touch} /><input defaultValue="5%" className={`${inputCls} w-20`} aria-label="VAT rate" /></div>} />
              <Row name="Write-off" desc="Approver and limit before GM approval is needed." def="On · FM + GM above OMR 500.000" levels={['Company']} override={false} control={<div className="flex flex-wrap items-center gap-2"><Toggle on onChange={touch} /><select className={`${inputCls} w-44`}><option>Finance Manager</option></select><input defaultValue="500.000" className={`${inputCls} w-28`} aria-label="Limit OMR" /></div>} />
            </>}
            {section === 'workshop' && <>
              <Row name="Workshop mode" desc="Own workshop: mechanics are users, get job cards, time their work and request parts. Outside repair only: no Mechanic role — the Workshop Manager sends machines to outside workshops and only updates the status." def="Own workshop & mechanics" levels={['Company', 'Branch']} override changed={pend.ownWorkshop !== undefined && pend.ownWorkshop !== live.ownWorkshop}
                control={<Segmented value={cur.ownWorkshop ? 'own' : 'outside'} onChange={v => put({ ownWorkshop: v === 'own' })} options={[{ value: 'own', label: 'Own workshop & mechanics' }, { value: 'outside', label: 'Outside repair only' }]} />} />
              {cur.ownWorkshop ? <>
                <Row name="Mechanic parts requests" desc="Where a mechanic's part request goes first." def="Straight to store" levels={['Company']} override={false} changed={pend.partsApproval !== undefined && pend.partsApproval !== live.partsApproval}
                  control={<Segmented size="sm" value={cur.partsApproval} onChange={v => put({ partsApproval: v })} options={[{ value: 'store', label: 'Straight to store' }, { value: 'wm', label: 'Workshop Manager approves first' }]} />} />
                <Row name="Extra work found during repair" desc="A mechanic can add a task they find; above this estimate the Workshop Manager approves before work starts." def="OMR 50.000" levels={['Company']} override={false} changed={pend.extraWorkLimit !== undefined && pend.extraWorkLimit !== live.extraWorkLimit}
                  control={<div className="flex items-center gap-2"><span className="text-[13px] text-muted">OMR</span><input type="number" value={cur.extraWorkLimit} onChange={e => put({ extraWorkLimit: Number(e.target.value) || 0 })} className={`${inputCls} w-28`} aria-label="Extra work limit OMR" /></div>} />
              </> : <p className="flex gap-2 border-b border-line bg-workshop-tint/60 px-6 py-3 text-[13px] text-workshop-ink"><Info className="mt-0.5 h-4 w-4 shrink-0" />Outside repair only: the Mechanic role, Mechanics page and job timers are hidden. Job cards record the outside workshop, its quote and invoice, and the status the Workshop Manager enters.</p>}
              <Row name="Job card requires operator QC" desc="Job closes only after mechanic completion and operator approval." def="On (D3)" levels={['Company']} override={false} control={<Toggle on onChange={touch} />} />
              <Row name="Low-stock alert" desc="Quantity per part." def="5" levels={['Part']} override control={<input defaultValue="5" className={`${inputCls} w-20`} aria-label="Threshold" />} />
            </>}
            {section === 'access' && <>
              <Row name="Who can add users" desc="Admin only, or Admin plus managers for their own team: Rental Manager adds operators, Workshop Manager adds mechanics." def="Admin + managers for their team" levels={['Company']} override={false} changed={pend.userCreators !== undefined && pend.userCreators !== live.userCreators}
                control={<Segmented size="sm" value={cur.userCreators} onChange={v => put({ userCreators: v })} options={[{ value: 'admin', label: 'Admin only' }, { value: 'managers', label: 'Admin + managers for their team' }]} />} />
              <Row name="Second administrator confirms new users" desc="New users stay a draft until another admin confirms." def="Off" levels={['Company']} override={false} changed={pend.secondAdmin !== undefined && pend.secondAdmin !== live.secondAdmin}
                control={<Toggle on={cur.secondAdmin} onChange={v => put({ secondAdmin: v })} />} />
              <Row name="Field staff sign-in" desc="How operators and mechanics sign in to the Field App." def="Phone number + PIN" levels={['Company']} override={false} changed={pend.fieldSignIn !== undefined && pend.fieldSignIn !== live.fieldSignIn}
                control={<Segmented size="sm" value={cur.fieldSignIn} onChange={v => put({ fieldSignIn: v })} options={[{ value: 'pin', label: 'Phone number + PIN' }, { value: 'email', label: 'Email + password' }]} />} />
              <Row name="Removing a user" desc="Users are deactivated, never deleted; open work must be handed over first." def="Deactivate only" levels={['Company']} override={false} control={<Pill tone="grey" icon={<Lock className="h-3 w-3" />}>Fixed — required for the audit log</Pill>} />
            </>}
            {section === 'matrix' && (
              <div className="overflow-x-auto p-6">
                <table className="w-full min-w-[560px] text-[13px]">
                  <thead><tr className="text-[12px] text-muted">{['Transaction', 'Up to', 'Approver', 'Then'].map(h => <th key={h} className="py-2 text-start font-medium">{h}</th>)}</tr></thead>
                  <tbody>{[['Invoice discount', 'OMR 250.000', 'Finance Manager', 'GM'], ['Direct hire below minimum rate', '10%', 'Rental Manager', 'GM'], ['Emergency purchase', 'OMR 200.000', 'Workshop Manager', 'Branch GM'], ['Scrap disposal', 'Any', 'Store Manager', 'GM']].map(r => <tr key={r[0]} className="border-t border-line"><td className="py-2.5 font-medium">{r[0]}</td><td className="tabular">{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </StateGate>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title="Save policy change" sub="Changes need an effective date, a reason and an approver."
        footer={<>
          <Button onClick={() => setSaveOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={() => { setSaveOpen(false); setDirty(false); setSettings(pend); setPend({}); ctx.setFlag('depositMandatory', deposit === 'mandatory'); if (deposit === 'mandatory') setSavedDeposit(true); ctx.toast('Policy saved as version 7 — effective 21 Jan 2027.') }}>Save version</Button>
        </>}>
        <div className="space-y-4">
          <div className="rounded-[12px] bg-page p-3 text-[13px]"><p className="text-muted">Change</p>{deposit !== (ctx.flags.depositMandatory ? 'mandatory' : 'optional') && <p className="font-medium">Deposit → <b>{deposit[0].toUpperCase() + deposit.slice(1)}</b></p>}
            {changes.map(k => <p key={k} className="font-medium">{LABEL[k]} → <b>{show(k, cur[k])}</b></p>)}
            {changes.length === 0 && deposit === (ctx.flags.depositMandatory ? 'mandatory' : 'optional') && <p className="font-medium">Other settings on this page</p>}
            <p className="text-[12px] text-muted">AFFA Heavy Equipment LLC</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Effective date" required><input defaultValue="21 Jan 2027" className={inputCls} /></Field>
            <Field label="Approver" required><select className={inputCls}><option>Fatma Al Lawati (Finance)</option><option>Nasser Al Said (GM)</option></select></Field>
          </div>
          <Field label="Reason" required><textarea defaultValue={changes.includes('ownWorkshop') ? 'Sohar workshop closed; repairs go to outside workshops from 01 Feb.' : 'Two damage cases in Q4 with no recovery; GM decision 19 Jan.'} className={`${inputCls} h-20 py-2`} /></Field>
          <p className="flex gap-2 rounded-[12px] bg-primary-tint px-3 py-2.5 text-[13px] text-primary-strong"><Info className="mt-0.5 h-4 w-4 shrink-0" />Past contracts and invoices keep the setting version they used.</p>
        </div>
      </Modal>

      <AnimatePresence>
        {history && (
          <motion.div className="fixed inset-0 z-50 flex justify-end bg-ink/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setHistory(false)}>
            <motion.aside onClick={e => e.stopPropagation()} initial={{ x: 40 }} animate={{ x: 0 }} exit={{ x: 40 }} transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }} className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl">
              <div className="mb-5 flex items-center justify-between"><h2 className="text-[18px] font-semibold">Change history</h2><button onClick={() => setHistory(false)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-page"><X className="h-5 w-5" /></button></div>
              <ol className="space-y-4">
                {[['v6', '05 Jan 2027', 'Meter interval Weekly → 3 days', 'Huda Al Kindi · approved Salim Al Harthy'], ['v5', '17 Dec 2026', 'Fuel Billable → AFFA cost (D6)', 'Huda Al Kindi · approved Fatma Al Lawati'], ['v4', '17 Dec 2026', 'Job card operator QC → On (D3)', 'Huda Al Kindi · approved Nasser Al Said']].map(h => (
                  <li key={h[0]} className="flex gap-3"><Avatar who="huda" size={30} /><div className="text-[13px]"><p className="font-semibold">{h[0]} · {h[2]}</p><p className="text-muted">{h[1]} · {h[3]}</p></div></li>
                ))}
              </ol>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Shell>
  )
}

function Row({ name, desc, control, def, levels, override, changed }: { name: string; desc: string; control: React.ReactNode; def: string; levels: string[]; override: boolean; changed?: boolean }) {
  return (
    <div className={`grid gap-4 border-b border-line p-6 last:border-b-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] ${changed ? 'bg-primary-tint/40' : ''}`}>
      <div>
        <p className="flex items-center gap-2 text-[14px] font-semibold">{name}{changed && <Pill tone="indigo">Unsaved</Pill>}</p>
        <p className="mt-0.5 text-[13px] text-muted">{desc}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {['Company', 'Branch', 'Customer', 'Contract', 'Part'].filter(l => levels.includes(l)).map(l => <Pill key={l} tone="slate">{l}</Pill>)}
          {override ? <Pill tone="green" icon={<Unlock className="h-3 w-3" />}>Override allowed</Pill> : <Pill tone="grey" icon={<Lock className="h-3 w-3" />}>No override</Pill>}
        </div>
      </div>
      <div>
        {control}
        <p className="mt-2 text-[12px] text-muted">Default: {def}</p>
      </div>
    </div>
  )
}

function Seg({ options, value, onChange }: { options: string[]; value: string; onChange: () => void }) {
  const [v, setV] = useState(value)
  return <Segmented size="sm" value={v} onChange={x => { setV(x); onChange() }} options={options.map(o => ({ value: o, label: o }))} />
}

export const args = {
  state: 'ready',
  section: 'deposit',
}

export const argTypes = {
  state: { control: 'select', options: ['ready', 'loading', 'error', 'denied'] },
  section: { control: 'select', options: ['rental', 'operators', 'deposit', 'billing', 'finance', 'workshop', 'access', 'matrix'] },
}

const DAMAGE: [string, number][] = [['Normal wear', 0], ['Routine repair', 0], ['External damage', 3], ['Lost parts', 1], ['Misuse', 3], ['Engine failure', 3]]

const LABEL: Record<keyof Settings, string> = {
  ownWorkshop: 'Workshop mode', partsApproval: 'Mechanic parts requests', extraWorkLimit: 'Extra work approval above',
  userCreators: 'Who can add users', secondAdmin: 'Second admin confirms new users', fieldSignIn: 'Field staff sign-in',
}
function show(k: keyof Settings, v: Settings[keyof Settings]) {
  if (k === 'ownWorkshop') return v ? 'Own workshop & mechanics' : 'Outside repair only'
  if (k === 'partsApproval') return v === 'wm' ? 'Workshop Manager approves first' : 'Straight to store'
  if (k === 'extraWorkLimit') return `OMR ${Number(v).toFixed(3)}`
  if (k === 'userCreators') return v === 'admin' ? 'Admin only' : 'Admin + managers'
  if (k === 'fieldSignIn') return v === 'pin' ? 'Phone + PIN' : 'Email + password'
  return v ? 'On' : 'Off'
}
