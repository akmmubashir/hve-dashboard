// Purchase orders, goods received and transfers. One chain: awarded quote → order → receipt → stock.
import React, { useState } from 'react'
import { Button, Field, inputCls, Modal } from './ui'
import { createStore, useStore, nextNo, loadSaved } from './store'
import { useAffa, asker } from './context'
import { omr } from './data'
import { settingsStore } from './settings'
import { partsStore, type Part } from './parts'
import { raise, useApprovals, gmDoneStore } from './approvals'
import { logAudit } from './auditLog'

/** lines: name, ordered, received, value ex VAT. */
export type Po = { id: string; sup: string; what: string; job?: string; value: number; eta: string; s: 'sent' | 'partial' | 'overdue' | 'approval' | 'received' | 'cancelled'; note: string; lines: [string, number, number, number][]; grn?: string; req?: string }
export type Grn = { id: string; po: string; sup: string; rec: string; value: number | null; date: string; s: 'received' | 'partial' | 'overdue' | 'due' }

const POS: Po[] = [
  { id: 'PO-0217', sup: 'Gulf Hydraulics LLC', what: 'Pump + seal kits', job: 'JOB-0092', value: 1640, eta: '22 Jan', s: 'partial', note: 'Pump received 19 Jan · seal kits 0/2', grn: 'GRN-0334', lines: [['Hydraulic pump Rexroth A10VO', 1, 1, 1448], ['Pump seal kit HSK-320-B', 2, 0, 96], ['Boom hose 1"', 1, 0, 96]] },
  { id: 'PO-0215', sup: 'Muscat Machinery Parts', what: 'Track tensioner spring', job: 'JOB-0087', value: 310, eta: '18 Jan', s: 'overdue', note: 'Promised 18 Jan · supplier to confirm', lines: [['Track tensioner spring TTS-320', 1, 0, 310]] },
  { id: 'PO-0209', sup: 'Oman Tyre Co.', what: 'Tyres 17.5-25 ×6', value: 2280, eta: '24 Jan', s: 'partial', note: '3 tyres received 16 Jan', grn: 'GRN-0332', lines: [['Tyre 17.5-25 L3', 6, 3, 2280]] },
  { id: 'PO-0211', sup: 'Al Mazroui Batteries', what: 'Batteries 12V 200Ah', value: 620, eta: '23 Jan', s: 'partial', note: '2 of 4 received · warranty swap pending', grn: 'GRN-0333', lines: [['Battery 12V 200Ah', 4, 2, 620]] },
  { id: 'PO-0219', sup: 'Al Ghaith Hydraulics', what: 'Hydraulic pump for EX-019', value: 1840, eta: '—', s: 'approval', note: 'Emergency purchase above the limit · with the GM', lines: [['Hydraulic pump Rexroth A10VO', 1, 0, 1840]] },
  { id: 'PO-0214', sup: 'Oman Lubricants', what: 'Grease EP2 ×10', value: 425.5, eta: '24 Jan', s: 'sent', note: 'RQ-0136 · monthly PM', lines: [['Grease EP2 18 kg', 10, 0, 425.5]] },
  { id: 'PO-0216', sup: 'Sohar Spare Parts', what: 'Filters assorted', value: 186, eta: '23 Jan', s: 'sent', note: 'Restock', lines: [['Hydraulic return filter FLT-HYD-10', 6, 0, 72], ['Engine oil filter FLT-ENG-320', 6, 0, 114]] },
  { id: 'PO-0218', sup: 'Al Batinah Industrial Supplies', what: 'V-belts and hoses', value: 214.5, eta: '25 Jan', s: 'sent', note: 'Restock', lines: [['V-belt A42', 6, 0, 54], ['Boom hose 1"', 2, 0, 160.5]] },
  { id: 'PO-0213', sup: 'National Safety Equipment', what: 'PPE kits', value: 342, eta: '26 Jan', s: 'sent', note: 'Annual PPE', lines: [['PPE kit', 20, 0, 342]] },
  { id: 'PO-0210', sup: 'Bahwan Engineering', what: 'Welding consumables', value: 268, eta: '27 Jan', s: 'sent', note: 'Workshop consumables', lines: [['Welding rods E7018', 5, 0, 268]] },
  { id: 'PO-0208', sup: 'Khimji Heavy Parts', what: 'Undercarriage rollers', value: 1590, eta: '02 Feb', s: 'sent', note: 'EX-024 PM 2000 h', lines: [['Track roller CAT 320', 4, 0, 1590]] },
  { id: 'PO-0207', sup: 'Sohar Spare Parts', what: 'Bucket teeth (JCB)', value: 384, eta: '25 Jan', s: 'sent', note: 'Low stock: 4 left', lines: [['Bucket tooth BT-3CX-STD', 12, 0, 384]] },
  { id: 'PO-0206', sup: 'Gulf Electricals', what: 'Alternator 24V', value: 176, eta: '24 Jan', s: 'sent', note: 'Replaces EX-031 missing part', lines: [['Alternator 24V 80A', 1, 0, 176]] },
  { id: 'PO-0205', sup: 'Al Hashar Tools', what: 'Workshop tools', value: 224, eta: '28 Jan', s: 'sent', note: 'Torque wrench set + jacks', lines: [['Tool set', 6, 0, 224]] },
  { id: 'PO-0212', sup: 'Oman Lubricants', what: 'Oil & filters', value: 512.25, eta: 'Received 15 Jan', s: 'received', note: 'Closed · GRN-0331', grn: 'GRN-0331', lines: [['Hydraulic oil 46 208 L', 2, 2, 380], ['Fuel filter', 4, 4, 132.25]] },
]
const GRNS: Grn[] = [
  { id: 'GRN-0334', po: 'PO-0217', sup: 'Gulf Hydraulics LLC', rec: 'Pump 1/1 · seal kits 0/2 · hose 0/1', value: 1448, date: '19 Jan', s: 'partial' },
  { id: 'GRN-0333', po: 'PO-0211', sup: 'Al Mazroui Batteries', rec: '2 of 4 batteries', value: 310, date: '17 Jan', s: 'partial' },
  { id: 'GRN-0332', po: 'PO-0209', sup: 'Oman Tyre Co.', rec: '3 of 6 tyres', value: 1140, date: '16 Jan', s: 'partial' },
  { id: 'GRN-0331', po: 'PO-0212', sup: 'Oman Lubricants', rec: '6 of 6 lines', value: 512.25, date: '15 Jan', s: 'received' },
  { id: 'GRN-0329', po: 'PO-0204', sup: 'Sohar Spare Parts', rec: '12 of 12', value: 298, date: '11 Jan', s: 'received' },
  { id: 'GRN-0327', po: 'PO-0203', sup: 'Gulf Hydraulics LLC', rec: '3 of 3', value: 744.5, date: '08 Jan', s: 'received' },
]

export const poStore = createStore<Po[]>(POS, 'purchaseOrders')
export const grnStore = createStore<Grn[]>(GRNS, 'goodsReceived')
/** Which supplier won each request for quotation, and the order it became. */
export const awardStore = createStore<Record<string, { sup: string; po: string; why: string; req: string }>>({}, 'awards')

export const ordered = (p: Po) => p.lines.reduce((a, l) => a + l[1], 0)
export const got = (p: Po) => p.lines.reduce((a, l) => a + l[2], 0)
export const canReceive = (p: Po) => p.s === 'sent' || p.s === 'partial' || p.s === 'overdue'

/** Orders with the GM’s answer applied. */
export function usePos(): Po[] {
  const reqs = useApprovals(), gm = useStore(gmDoneStore)
  return useStore(poStore).map(p => {
    if (p.s !== 'approval') return p
    const st = p.id === 'PO-0219' ? gm['PO-0219'] : reqs.find(r => r.id === p.req)?.status
    if (st === 'approve' || st === 'approved') return { ...p, s: 'sent', eta: p.eta === '—' ? 'To confirm' : p.eta, note: 'Approved by the GM · sent to supplier' }
    if (st === 'reject' || st === 'rejected') return { ...p, s: 'cancelled', note: 'Rejected by the GM' }
    return p
  })
}

/** Turn the winning quote into an order. Above the limit it waits for the GM before it goes out. */
export function awardQuote(q: { rfq: string; req: string; part: string; qty: number; unit: number; sup: string; lead: string; job: string; why: string }, role: Parameters<typeof asker>[0]): string {
  const value = Math.round(q.unit * q.qty * 1000) / 1000
  const lim = settingsStore.get().poLimit, over = value > lim
  const id = nextNo('PO', 220)
  const job = q.job.startsWith('JOB-') ? q.job.slice(0, 8) : undefined
  const r = over ? raise({ ...asker(role), type: 'Purchase order', title: `${id} to ${q.sup}: ${q.part}`, approver: 'gm', amount: value, amountLabel: omr(value), route: `Purchase orders above ${omr(lim)} need the GM (Approval rules).`, reason: q.why, evidence: q.rfq, to: 'P06', focus: id, link: `po:${id}`, approved: `Approved. ${id} goes to ${q.sup}.`, rejected: `Rejected. ${id} is cancelled and nothing is ordered.` }) : undefined
  poStore.set(x => [{ id, sup: q.sup, what: q.part, job, value, eta: q.lead, s: over ? 'approval' : 'sent', note: `${q.rfq} · ${q.req} · ${q.why}`, lines: [[q.part, q.qty, 0, value]], req: r?.id }, ...x])
  awardStore.set(x => ({ ...x, [q.rfq]: { sup: q.sup, po: id, why: q.why, req: q.req } }))
  logAudit({ who: 'maryam', name: 'Maryam Al Zadjali', kind: 'change', action: 'Awarded quote', rec: id, diff: `${q.sup} · ${omr(value)}` })
  return r ? `${id} is ${omr(value)}, above the ${omr(lim)} limit. ${r.id} went to Nasser Al Said; the order goes out once he approves.` : `${id} sent to ${q.sup} for ${omr(value)}. Receive it in Goods received when it arrives.`
}

/** The stock part an order line is for: matched on the part number in its name, or a known description. */
const ALIAS: [RegExp, string][] = [[/rexroth a10vo/i, 'RX-A10VO'], [/^battery 12v/i, 'BAT-12-200'], [/engine oil 15w-40/i, 'OIL-15W40-208'], [/^boom hose/i, 'HOSE-BM-24'], [/^tyre 17\.5/i, 'TYR-17.5-25'], [/^grease ep2/i, 'GRS-EP2'], [/^v-belt a42/i, 'VB-A42']]
export const partFor = (name: string): Part | undefined => partsStore.get().find(p => name.includes(p.no)) ?? partsStore.get().find(p => p.no === ALIAS.find(a => a[0].test(name))?.[1])
/** The next receipt number, without using it. */
export const nextGrn = () => `GRN-${String(loadSaved<Record<string, number>>('numbers', {}).GRN ?? 335).padStart(4, '0')}`

/** Count a delivery in: makes the receipt, updates the order and raises stock. `counts` follows the order’s lines. */
export function receiveGoods(po: Po, counts: number[]): string {
  const id = nextNo('GRN', 335)
  const lines = po.lines.map((l, i) => [l[0], l[1], l[2] + (counts[i] ?? 0), l[3]] as Po['lines'][number])
  const full = lines.every(l => l[2] >= l[1])
  const value = Math.round(po.lines.reduce((a, l, i) => a + (l[3] * (counts[i] ?? 0)) / l[1], 0) * 1000) / 1000
  const into: string[] = []
  partsStore.set(x => x.map(p => {
    const n = po.lines.reduce((a, l, i) => a + (partFor(l[0])?.no === p.no ? counts[i] ?? 0 : 0), 0)
    if (!n) return p
    into.push(`${n} × ${p.no} to bin ${p.bin}`)
    // Parts bought for a job are kept for it.
    return { ...p, qty: p.qty + n, res: po.job ? p.res + n : p.res, on: full && p.on?.startsWith(po.id) ? undefined : p.on }
  }))
  const left = lines.filter(l => l[2] < l[1]).map(l => `${l[0]} ${l[2]}/${l[1]}`)
  poStore.set(x => x.map(p => (p.id === po.id ? { ...p, lines, s: full ? 'received' : 'partial', grn: id, eta: full ? 'Received 20 Jan' : p.eta, note: full ? `Closed · ${id}` : `${id} · still to come: ${left.join(', ')}` } : p)))
  grnStore.set(x => [{ id, po: po.id, sup: po.sup, rec: lines.filter((_, i) => counts[i] > 0).map(l => `${l[0]} ${l[2]}/${l[1]}`).join(' · '), value, date: '20 Jan', s: full ? 'received' : 'partial' }, ...x])
  logAudit({ who: 'maryam', name: 'Maryam Al Zadjali', kind: 'change', action: 'Received goods', rec: id, diff: `${po.id} · ${omr(value)}` })
  return `${id} posted.${into.length ? ` Stock up: ${into.join(', ')}${po.job ? `, kept for ${po.job}` : ''}.` : ' Not a stock part, so no stock changed.'}${left.length ? ` Still to come: ${left.join(', ')}.` : ` ${po.id} is complete.`}`
}

export function ReceiveModal({ po, onClose }: { po: Po; onClose: () => void }) {
  const ctx = useAffa()
  const [n, setN] = useState(po.lines.map(l => String(l[1] - l[2])))
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const c = n.map(v => (v === '' ? 0 : Number(v)))
  const bad = (i: number) => (!Number.isInteger(c[i]) || c[i] < 0 ? 'Enter a whole number.' : c[i] > po.lines[i][1] - po.lines[i][2] ? `Only ${po.lines[i][1] - po.lines[i][2]} still to come. Send the extra back or change the order.` : undefined)
  const save = () => {
    setTried(true)
    if (!note.trim() || c.every(v => !v) || c.some((_, i) => bad(i))) return
    const m = receiveGoods(po, c)
    onClose(); ctx.toast(m)
  }
  return (
    <Modal open onClose={onClose} title={`Receive ${po.id}`} sub={`${po.sup} · count what arrived, not what the delivery note says`} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Post {nextGrn()}</Button></>}>
      <div className="space-y-4">
        {po.lines.map((l, i) => (
          <div key={l[0]} className="grid items-start gap-3 sm:grid-cols-[1fr_150px]">
            <div className="text-[14px]"><p className="font-medium">{l[0]}</p><p className="text-[12px] text-muted">{l[1]} ordered · {l[2]} received before</p></div>
            {l[2] >= l[1] ? <p className="text-[13px] text-finance-ink sm:text-end">Complete</p> : <Field label="Counted now" error={tried ? bad(i) : undefined}><input aria-label={`Counted ${l[0]}`} value={n[i]} onChange={e => setN(x => x.map((v, k) => (k === i ? e.target.value : v)))} inputMode="numeric" className={inputCls} /></Field>}
          </div>
        ))}
        <Field label="Delivery note number" required error={tried && !note.trim() ? 'Enter the number on the supplier’s delivery note.' : undefined}><input value={note} onChange={e => setNote(e.target.value)} className={inputCls} /></Field>
        {tried && c.every(v => !v) && <p role="alert" className="text-[13px] font-medium text-alert">Nothing is counted yet.</p>}
      </div>
    </Modal>
  )
}

/* ---------- Transfers ---------- */
export const STORES = { 'Sohar main': 'qty', Muscat: 'mct', 'Duqm site': 'dqm' } as const
export type StoreName = keyof typeof STORES
export type Transfer = { id: string; part: string; no: string; from: string; to: string; n: number; got?: number; reason: string; job?: string; eta: string; s: 'requested' | 'transit' | 'discrepancy' | 'received'; note?: string; req?: string }
export const transferStore = createStore<Transfer[]>([
  { id: 'TR-0046', part: 'Pump seal kit HSK-320-B', no: 'HSK-320-B', from: 'Muscat', to: 'Sohar main', n: 2, reason: 'JOB-0092 · out of stock', job: 'JOB-0092', eta: 'Requested today', s: 'requested' },
  { id: 'TR-0047', part: 'Bucket tooth BT-3CX-STD', no: 'BT-3CX-STD', from: 'Muscat', to: 'Sohar main', n: 6, reason: 'Low stock (4 left)', eta: 'Requested today', s: 'requested' },
  { id: 'TR-0045', part: 'Hydraulic oil 46 (208 L)', no: '', from: 'Sohar main', to: 'Duqm site', n: 2, reason: 'CT-2027-0142 on-site fleet', eta: 'Arrives 21 Jan', s: 'transit' },
  { id: 'TR-0043', part: 'Engine oil filter (CAT)', no: 'FLT-ENG-320', from: 'Sohar main', to: 'Duqm site', n: 6, got: 4, reason: 'PM 500 h at site', eta: '17 Jan', s: 'discrepancy' },
  { id: 'TR-0044', part: 'Tyres 17.5-25 (SCP-00072)', no: 'TYR-17.5-25', from: 'Yard B', to: 'Sohar main', n: 2, got: 2, reason: 'Reusable from scrap', eta: '15 Jan', s: 'received' },
  { id: 'TR-0041', part: 'Hydraulic return filter', no: 'FLT-HYD-10', from: 'Muscat', to: 'Sohar main', n: 4, got: 4, reason: 'Restock', eta: '10 Jan', s: 'received' },
], 'transfers')
export const patchTransfer = (id: string, p: Partial<Transfer>) => transferStore.set(x => x.map(t => (t.id === id ? { ...t, ...p } : t)))
/** What a store can send: at Sohar, parts kept for jobs stay. */
export const freeAt = (p: Part, store: string) => (store === 'Sohar main' ? Math.max(0, p.qty - p.res) : p[STORES[store as StoreName]] ?? 0)
export function moveStock(no: string, store: string, by: number) {
  const k = STORES[store as StoreName]
  if (k) partsStore.set(x => x.map(p => (p.no === no ? { ...p, [k]: Math.max(0, p[k] + by) } : p)))
}
/** The GM or Finance accepted that the missing pieces are lost. */
export const closeLoss = (id: string) => { const t = transferStore.get().find(x => x.id === id); if (t) patchTransfer(id, { s: 'received', note: `${t.n - (t.got ?? 0)} lost · written off`, eta: '20 Jan' }) }
