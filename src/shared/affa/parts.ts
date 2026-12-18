// Spare parts in stock (Sohar main store, with quantities at Muscat and Duqm). Shared by Stock, Stock count, search and approvals.
import { createStore, useStore } from './store'

export type Part = { no: string; name: string; bin: string; qty: number; res: number; cost: number; mct: number; dqm: number; on?: string; job?: string; /** This part’s own reorder level; empty = the company default. */ level?: number; isNew?: boolean }

import { MORE_PARTS } from './seedMore'
export const partsStore = createStore<Part[]>([
  { no: 'HSK-320-B', name: 'Pump seal kit', bin: 'A-12', qty: 0, res: 0, cost: 48, mct: 2, dqm: 0, on: 'PO-0217 · ETA 22 Jan', job: 'JOB-0092' },
  { no: 'RX-A10VO', name: 'Hydraulic pump Rexroth A10VO', bin: 'A-03', qty: 1, res: 1, cost: 1448, mct: 0, dqm: 0, job: 'JOB-0092' },
  { no: 'TTS-320', name: 'Track tensioner spring', bin: 'C-07', qty: 0, res: 0, cost: 310, mct: 0, dqm: 0, on: 'PO-0215 · overdue', job: 'JOB-0087' },
  { no: 'SBS-50T', name: 'Slew bearing seal', bin: 'C-11', qty: 0, res: 0, cost: 210, mct: 0, dqm: 0, job: 'JOB-0086' },
  { no: 'BAT-12-200', name: 'Battery 12V 200Ah', bin: 'E-01', qty: 6, res: 0, cost: 155, mct: 1, dqm: 0, on: 'PO-0211 · 2 to come' },
  { no: 'FLT-HYD-10', name: 'Hydraulic return filter', bin: 'B-04', qty: 2, res: 0, cost: 12, mct: 6, dqm: 1, on: 'PO-0216 · ETA 23 Jan' },
  { no: 'OIL-15W40-208', name: 'Engine oil 15W-40 (208 L)', bin: 'Oil bay', qty: 3, res: 1, cost: 147.5, mct: 2, dqm: 2 },
  { no: 'HOSE-BM-24', name: 'Boom hose 1"', bin: 'D-02', qty: 3, res: 1, cost: 80.25, mct: 0, dqm: 1, job: 'JOB-0093' },
  { no: 'BT-3CX-STD', name: 'Bucket tooth (JCB)', bin: 'C-02', qty: 4, res: 0, cost: 32, mct: 10, dqm: 0, on: 'PO-0207 · ETA 25 Jan' },
  { no: 'BRK-FL5', name: 'Brake pad set (forklift)', bin: 'B-09', qty: 7, res: 1, cost: 38, mct: 2, dqm: 0, job: 'JOB-0090' },
  { no: 'TYR-17.5-25', name: 'Tyre 17.5-25 L3', bin: 'Yard A', qty: 6, res: 0, cost: 380, mct: 2, dqm: 0 },
  { no: 'FLT-ENG-320', name: 'Engine oil filter (CAT)', bin: 'B-05', qty: 14, res: 2, cost: 19, mct: 8, dqm: 4 },
  { no: 'GRS-EP2', name: 'Grease EP2 (18 kg)', bin: 'Oil bay', qty: 22, res: 0, cost: 42.55, mct: 6, dqm: 3 },
  { no: 'VB-A42', name: 'V-belt A42', bin: 'D-08', qty: 9, res: 0, cost: 9, mct: 4, dqm: 0 },
  ...MORE_PARTS,
], 'parts-v2')
export const useParts = () => useStore(partsStore)
