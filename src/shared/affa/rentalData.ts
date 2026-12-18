import { MORE_ORDERS, MORE_CUSTOMERS, MORE_OPERATORS, MORE_OP_COLOR } from './seedMore'
// Rental module sample data, shared by the R-series list screens. Same customers, sites and assets as R01 / R19.

export type OrderRow = {
  id: string; kind: 'Formal' | 'Direct'; customer: string; site: string; assets: string[]; start: string; end: string
  basis: 'Monthly' | 'Daily' | 'Hourly'; status: 'onrent' | 'reserved' | 'pending' | 'draft' | 'overdue' | 'approved'; statusLabel?: string
  exec: string; unbilled: number | null; value: number; expiring?: boolean
}

export const ORDER_ROWS: OrderRow[] = [...baseOrders(), ...MORE_ORDERS]
function baseOrders(): OrderRow[] { return [
  { id: 'CT-2027-0142', kind: 'Formal', customer: 'Duqm Marine Works', site: 'Duqm SEZ Phase 3', assets: ['EX-024', 'RR-007'], start: '01 Jan', end: '31 Jan 2027', basis: 'Monthly', status: 'onrent', exec: 'Ahmed Al Balushi', unbilled: 1200, value: 4650, expiring: true },
  { id: 'CT-2027-0139', kind: 'Formal', customer: 'Muscat Roads & Bridges', site: 'Muscat Expressway Interchange 7', assets: ['JCB-031', 'TM-003', 'FL-008'], start: '05 Jan', end: '05 Apr 2027', basis: 'Monthly', status: 'onrent', exec: 'Aisha Al Farsi', unbilled: 2140, value: 18900 },
  { id: 'CT-2027-0144', kind: 'Formal', customer: 'Al Wusta Infra Co', site: 'Salalah Airport Apron', assets: ['CR-012', 'RR-007'], start: '01 Feb', end: '30 Apr 2027', basis: 'Monthly', status: 'pending', statusLabel: 'Awaiting approval', exec: 'Yousuf Al Mahrouqi', unbilled: null, value: 22500 },
  { id: 'CT-2027-0131', kind: 'Formal', customer: 'Sohar Industrial Builders', site: 'Sohar Freezone Block C', assets: ['FL-008'], start: '01 Dec 2026', end: '20 Jan 2027', basis: 'Monthly', status: 'overdue', statusLabel: 'Return due today', exec: 'Ahmed Al Balushi', unbilled: 640, value: 1900, expiring: true },
  { id: 'CT-2027-0136', kind: 'Formal', customer: 'Oman Gas Pipelines LLC', site: 'Fahud Station 4', assets: ['EX-031'], start: '10 Jan', end: '10 Mar 2027', basis: 'Monthly', status: 'onrent', exec: 'Aisha Al Farsi', unbilled: 980, value: 7200 },
  { id: 'CT-2027-0128', kind: 'Formal', customer: 'Batinah Coastal Road JV', site: 'Saham Bypass Km 14', assets: ['RR-007'], start: '15 Dec 2026', end: '24 Jan 2027', basis: 'Monthly', status: 'onrent', exec: 'Yousuf Al Mahrouqi', unbilled: 310, value: 1450, expiring: true },
  { id: 'DH-0381', kind: 'Direct', customer: 'Al Batinah Contracting LLC', site: 'Sohar Port Expansion', assets: ['TM-003'], start: '18 Jan', end: '20 Jan 2027', basis: 'Daily', status: 'onrent', exec: 'Ahmed Al Balushi', unbilled: 384, value: 384 },
  { id: 'DH-0390', kind: 'Direct', customer: 'Sohar Industrial Builders', site: 'Sohar Port Expansion', assets: ['EX-031'], start: '20 Jan', end: '23 Jan 2027', basis: 'Hourly', status: 'onrent', exec: 'Ahmed Al Balushi', unbilled: 150, value: 1140 },
  { id: 'DH-0386', kind: 'Direct', customer: 'Muscat Roads & Bridges', site: 'Muscat Expressway Interchange 7', assets: ['JCB-031'], start: '22 Jan', end: '22 Jan 2027', basis: 'Hourly', status: 'draft', exec: 'Aisha Al Farsi', unbilled: null, value: 180 },
  { id: 'DH-0388', kind: 'Direct', customer: 'Nizwa Builders Est.', site: 'Nizwa Souq Car Park', assets: ['FL-008'], start: '19 Jan', end: '21 Jan 2027', basis: 'Daily', status: 'onrent', exec: 'Yousuf Al Mahrouqi', unbilled: 96, value: 288 },
  { id: 'DH-0389', kind: 'Direct', customer: 'Al Batinah Contracting LLC', site: 'Sohar Port Expansion', assets: ['JCB-031'], start: '24 Jan', end: '26 Jan 2027', basis: 'Daily', status: 'reserved', statusLabel: 'Confirmed', exec: 'Ahmed Al Balushi', unbilled: null, value: 420 },
] }

export const NEW_DH_ROW: OrderRow = { id: 'DH-0391', kind: 'Direct', customer: 'Al Batinah Contracting LLC', site: 'Sohar Port Expansion', assets: ['EX-024'], start: '21 Jan', end: '23 Jan 2027', basis: 'Hourly', status: 'reserved', statusLabel: 'Confirmed', exec: 'Ahmed Al Balushi', unbilled: null, value: 864 }

export type Customer = {
  id: string; name: string; cr: string; city: string; contact: string; phone: string; active: number; credit: 'ok' | 'watch' | 'hold'
  limit: number; used: number; overdue: number; since: string; exec: string
  /** Another rental firm that re-hires AFFA machines to its own end users. */
  trade?: boolean
  /** Where the customer works: governorate, wilayat, and the sites machines have gone to. */
  gov?: string; wilayat?: string; sites?: { name: string; gov: string; wilayat: string }[]
}

export const CUSTOMERS: Customer[] = [...baseCustomers(), ...MORE_CUSTOMERS]
function baseCustomers(): Customer[] { return [
  { id: 'C-1021', name: 'Al Batinah Contracting LLC', cr: 'CR 1084552', city: 'Sohar', contact: 'Eng. Hamed Al Saadi', phone: '+968 9234 1180', active: 6, credit: 'ok', limit: 25000, used: 9840, overdue: 0, since: '2019', exec: 'Ahmed Al Balushi' },
  { id: 'C-1007', name: 'Duqm Marine Works', cr: 'CR 1160231', city: 'Duqm', contact: 'Mr. Sami Al Wahaibi', phone: '+968 9911 4402', active: 2, credit: 'watch', limit: 30000, used: 26450, overdue: 5000, since: '2021', exec: 'Ahmed Al Balushi' },
  { id: 'C-1033', name: 'Muscat Roads & Bridges', cr: 'CR 1039870', city: 'Muscat', contact: 'Eng. Laila Al Rawahi', phone: '+968 9550 7719', active: 4, credit: 'ok', limit: 40000, used: 21180, overdue: 0, since: '2018', exec: 'Aisha Al Farsi' },
  { id: 'C-1045', name: 'Sohar Industrial Builders', cr: 'CR 1201114', city: 'Sohar', contact: 'Mr. Rakesh Menon', phone: '+968 9128 6630', active: 2, credit: 'hold', limit: 8000, used: 8920, overdue: 2310, since: '2023', exec: 'Ahmed Al Balushi' },
  { id: 'C-1052', name: 'Al Wusta Infra Co', cr: 'CR 1255003', city: 'Salalah', contact: 'Eng. Saif Al Amri', phone: '+968 9677 2045', active: 1, credit: 'ok', limit: 35000, used: 0, overdue: 0, since: '2026', exec: 'Yousuf Al Mahrouqi' },
  { id: 'C-1018', name: 'Oman Gas Pipelines LLC', cr: 'CR 1011876', city: 'Fahud', contact: 'Mr. Tariq Al Busaidi', phone: '+968 9402 3351', active: 1, credit: 'ok', limit: 50000, used: 7200, overdue: 0, since: '2017', exec: 'Aisha Al Farsi' },
  { id: 'C-1060', name: 'Nizwa Builders Est.', cr: 'CR 1270418', city: 'Nizwa', contact: 'Mr. Badar Al Kalbani', phone: '+968 9833 0912', active: 1, credit: 'watch', limit: 5000, used: 3880, overdue: 410, since: '2025', exec: 'Yousuf Al Mahrouqi' },
  { id: 'C-1070', name: 'Sharqiya Plant Hire LLC', cr: 'CR 1190642', city: 'Sohar', contact: 'Mr. Khalfan Al Hinai', phone: '+968 9216 8840', active: 0, credit: 'ok', limit: 15000, used: 0, overdue: 0, since: '2026', exec: 'Ahmed Al Balushi', trade: true },
  { id: 'C-1064', name: 'Batinah Coastal Road JV', cr: 'CR 1281207', city: 'Saham', contact: 'Eng. Nabil Haddad', phone: '+968 9744 5068', active: 1, credit: 'ok', limit: 20000, used: 1450, overdue: 0, since: '2026', exec: 'Yousuf Al Mahrouqi' },
] }

export type Operator = {
  who: string; name: string; licence: string; licenceExpiry: string; skills: string[]; status: 'onsite' | 'available' | 'leave' | 'standby'
  site: string; machine: string; hoursMonth: number; missing: number; phone: string; expiring?: boolean
}

export const OPERATORS: Operator[] = [...baseOperators(), ...MORE_OPERATORS]
function baseOperators(): Operator[] { return [
  { who: 'sunil', name: 'Sunil Thomas', licence: 'ROP HE-44120', licenceExpiry: '14 Aug 2027', skills: ['Backhoe', 'Excavator'], status: 'onsite', site: 'Sohar Port Expansion', machine: 'JCB-031', hoursMonth: 152, missing: 0, phone: '+968 9201 4471' },
  { who: 'rashdi', name: 'Mohammed Al Rashdi', licence: 'ROP HE-38812', licenceExpiry: '02 Mar 2027', skills: ['Excavator', 'Crane 50T'], status: 'onsite', site: 'Duqm SEZ Phase 3', machine: 'EX-024', hoursMonth: 146, missing: 1, phone: '+968 9312 0088', expiring: true },
  { who: 'khalid', name: 'Khalid Al Hinai', licence: 'ROP HE-41097', licenceExpiry: '30 Nov 2027', skills: ['Excavator'], status: 'onsite', site: 'Sohar Port Expansion', machine: 'EX-031', hoursMonth: 138, missing: 2, phone: '+968 9455 7123' },
  { name: 'Ravi Shankar', who: 'ravi', licence: 'ROP HE-40011', licenceExpiry: '19 Jun 2027', skills: ['Road roller', 'Tar machine'], status: 'available', site: 'Sohar yard', machine: '—', hoursMonth: 96, missing: 0, phone: '+968 9188 2290' },
  { name: 'Hilal Al Shukaili', who: 'hilal', licence: 'ROP HE-36650', licenceExpiry: '08 Feb 2027', skills: ['Crane 50T', 'Forklift'], status: 'leave', site: 'Annual leave to 27 Jan', machine: '—', hoursMonth: 40, missing: 0, phone: '+968 9620 5514', expiring: true },
  { name: 'Joseph Mathew', who: 'jmathew', licence: 'ROP HE-42377', licenceExpiry: '21 Oct 2027', skills: ['Forklift', 'Backhoe'], status: 'standby', site: 'Muscat Expressway Interchange 7', machine: 'FL-008', hoursMonth: 118, missing: 0, phone: '+968 9077 3648' },
] }

export const OP_COLOR: Record<string, string> = { ...MORE_OP_COLOR, sunil: '#0369A1', rashdi: '#0F766E', khalid: '#4338CA', ravi: '#0E7490', hilal: '#7C2D12', jmathew: '#1D4ED8' }

export const EXECS = [
  { key: 'ahmed', name: 'Ahmed Al Balushi', color: '#0891B2' },
  { key: 'aisha', name: 'Aisha Al Farsi', color: '#9333EA' },
  { key: 'yousuf', name: 'Yousuf Al Mahrouqi', color: '#059669' },
]

export const EXEC_COLOR: Record<string, string> = Object.fromEntries(EXECS.map(e => [e.name, e.color]))
