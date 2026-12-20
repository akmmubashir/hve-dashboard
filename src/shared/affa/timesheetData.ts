// The timesheets Rental checks and approves. Shared by the Timesheets page and Focus Point.
export type Ts = { id: string; who: string; op: string; asset: string; customer: string; order: string; date: string; hours: number | null; meter: string; evidence: string; status: 'pending' | 'conflict' | 'overdue' | 'approved'; label?: string }

export const TS: Ts[] = [
  { id: 'TS-0084', who: 'sunil', op: 'Sunil Thomas', asset: 'JCB-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0381', date: '19 Jan 2027', hours: 9.5, meter: '2,318.0 → 2,327.5', evidence: '2 meter photos', status: 'pending', label: 'Awaiting you' },
  { id: 'TS-0091', who: 'khalid', op: 'Khalid Al Hinai', asset: 'EX-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0390', date: '18 Jan 2027', hours: 10, meter: '4,212.0 → 4,220.5', evidence: 'Meter shows 8.5 h', status: 'conflict', label: 'Operator 10 h · customer 8 h' },
  { id: 'TS-0087', who: 'rashdi', op: 'Mohammed Al Rashdi', asset: 'EX-024', customer: 'Duqm Marine Works', order: 'CT-2027-0142', date: '19 Jan 2027', hours: 8, meter: '6,104.0 → 6,112.0', evidence: '2 meter photos', status: 'pending', label: 'Awaiting you' },
  { id: 'TS-0089', who: 'jmathew', op: 'Joseph Mathew', asset: 'FL-008', customer: 'Muscat Roads & Bridges', order: 'CT-2027-0139', date: '19 Jan 2027', hours: 7, meter: '1,880.0 → 1,887.0', evidence: '1 meter photo', status: 'pending', label: 'Awaiting you' },
  { id: '—', who: 'rashdi', op: 'Mohammed Al Rashdi', asset: 'EX-024', customer: 'Duqm Marine Works', order: 'CT-2027-0142', date: '20 Jan 2027', hours: null, meter: '—', evidence: 'Not submitted', status: 'overdue', label: 'Missing' },
  { id: '— ', who: 'khalid', op: 'Khalid Al Hinai', asset: 'EX-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0390', date: '19–20 Jan 2027', hours: null, meter: '—', evidence: 'Not submitted', status: 'overdue', label: '2 missing' },
  { id: 'TS-0080', who: 'sunil', op: 'Sunil Thomas', asset: 'JCB-031', customer: 'Al Batinah Contracting LLC', order: 'DH-0381', date: '18 Jan 2027', hours: 8, meter: '2,310.0 → 2,318.0', evidence: '2 meter photos', status: 'approved' },
]
