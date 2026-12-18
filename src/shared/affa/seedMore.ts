// Extra sample records (customers, operators, orders, spare parts) in the same shape as the hand-written ones.
// Deterministic: no random numbers, so every reload shows the same data.
import type { Customer, Operator, OrderRow } from './rentalData'
import type { Part } from './parts'
import { ASSETS } from './data'

const EXEC = ['Ahmed Al Balushi', 'Aisha Al Farsi', 'Yousuf Al Mahrouqi']

// name, city, contact, since, limit, credit, usedShare
const C: [string, string, string, string, number, Customer['credit'], number][] = [
  ['Salalah Port Services', 'Salalah', 'Mr. Ibrahim Al Mashani', '2018', 60000, 'ok', 0.35],
  ['Majan Steel LLC', 'Sohar', 'Eng. Ravi Pillai', '2020', 45000, 'ok', 0.4],
  ['Shinas Infrastructure', 'Shinas', 'Mr. Hamdan Al Zaabi', '2022', 18000, 'ok', 0.2],
  ['Al Amerat Quarries', 'Muscat', 'Mr. Yaqoob Al Siyabi', '2019', 22000, 'ok', 0.55],
  ['Seeb Airport Works', 'Seeb', 'Eng. Maitha Al Habsi', '2021', 70000, 'ok', 0.3],
  ['Barka Water Co.', 'Barka', 'Mr. Said Al Mamari', '2020', 28000, 'ok', 0.25],
  ['Duqm Refinery JV', 'Duqm', 'Eng. Arjun Nair', '2022', 90000, 'ok', 0.45],
  ['Oman Roads Co.', 'Duqm', 'Mr. Salim Al Kharusi', '2017', 55000, 'ok', 0.5],
  ['Dhofar Builders', 'Salalah', 'Mr. Ahmed Al Shanfari', '2019', 32000, 'watch', 0.85],
  ['Mirbat Contracting', 'Mirbat', 'Mr. Qais Al Gheilani', '2023', 12000, 'ok', 0.3],
  ['Sur Marine Construction', 'Sur', 'Eng. Khalid Al Harrasi', '2021', 26000, 'ok', 0.4],
  ['Ibri Gravel & Aggregates', 'Ibri', 'Mr. Nasser Al Rawas', '2020', 15000, 'ok', 0.6],
  ['Sohar Aluminium Services', 'Sohar', 'Mr. Vikram Shah', '2018', 48000, 'ok', 0.3],
  ['Rustaq Development Co.', 'Rustaq', 'Mr. Zayed Al Hatmi', '2024', 9000, 'watch', 0.9],
  ['Buraimi Civil Works', 'Buraimi', 'Mr. Sultan Al Dhahli', '2022', 14000, 'ok', 0.35],
  ['Salalah Free Zone Dev.', 'Salalah', 'Eng. Noor Al Maashani', '2021', 65000, 'ok', 0.25],
  ['Nizwa Heritage Contractors', 'Nizwa', 'Mr. Hilal Al Abri', '2023', 7000, 'ok', 0.4],
  ['Masirah Island Works', 'Masirah', 'Mr. Rashid Al Hajri', '2025', 6000, 'ok', 0.2],
  ['Khasab Port Contracting', 'Khasab', 'Mr. Faisal Al Shehhi', '2024', 10000, 'ok', 0.3],
  ['Bahla Stone & Concrete', 'Bahla', 'Mr. Mansoor Al Rawahi', '2022', 8000, 'ok', 0.5],
  ['Sharqiya Sands Resort Dev.', 'Bidiyah', 'Eng. Fahad Al Wahaibi', '2025', 20000, 'ok', 0.15],
  ['Al Kamil Road Maintenance', 'Al Kamil', 'Mr. Jaber Al Kindi', '2023', 11000, 'ok', 0.45],
  ['Muscat Gate Developers', 'Muscat', 'Eng. Reema Al Balushi', '2019', 80000, 'ok', 0.5],
]
const mob = (i: number) => `+968 9${[2, 3, 4, 5, 6, 7, 8, 9][i % 8]}${String(100 + ((i * 37) % 899)).padStart(3, '0')} ${String(1000 + ((i * 731) % 8999))}`

export const MORE_CUSTOMERS: Customer[] = C.map((c, i) => ({
  id: `C-${1071 + i + (i > 0 ? 0 : 0)}`, name: c[0], cr: `CR 1${String(100000 + i * 7919).slice(0, 6)}`.slice(0, 10), city: c[1], contact: c[2], phone: mob(i),
  active: c[5] === 'watch' ? 1 : i % 4 === 0 ? 0 : 1 + (i % 3), credit: c[5], limit: c[4], used: Math.round(c[4] * c[6] / 10) * 10,
  overdue: c[5] === 'watch' ? Math.round(c[4] * 0.05 / 10) * 10 : 0, since: c[3], exec: EXEC[i % 3],
}))

export const MORE_OPERATORS: Operator[] = [
  ['Sultan Al Kalbani', 'sultan', 'HE-43120', '2027-09', ['Excavator'], 'onsite', 'Muscat Expressway Interchange 7', 'EX-100', 149],
  ['Imran Khan', 'imran', 'HE-39004', '2027-04', ['Road roller', 'Excavator'], 'onsite', 'Saham Bypass Km 14', 'RR-020', 144],
  ['Said Al Maamari', 'saidm', 'HE-40871', '2028-01', ['Mobile crane'], 'onsite', 'Raysut Container Yard', 'CR-031', 140],
  ['Prakash Nair', 'prakash', 'HE-44712', '2027-12', ['Backhoe', 'Forklift'], 'onsite', 'Liwa Plastics Plant', 'JCB-050', 151],
  ['Ali Al Habsi', 'alih', 'HE-41230', '2027-06', ['Excavator', 'Backhoe'], 'onsite', 'Al Amerat quarry', 'EX-103', 136],
  ['Abdullah Al Siyabi', 'abdsi', 'HE-37855', '2027-02', ['Forklift'], 'onsite', 'Berth 4, Sohar Port', 'FL-021', 128],
  ['Ranjit Singh', 'ranjit', 'HE-42003', '2027-11', ['Tar machine', 'Road roller'], 'onsite', 'Duqm–Haima road', 'TM-011', 142],
  ['Younis Al Rashdi', 'younis', 'HE-38190', '2027-08', ['Mobile crane'], 'onsite', 'Muscat Airport Apron 3', 'CR-032', 133],
  ['Mohammed Rafi', 'rafi', 'HE-43999', '2028-03', ['Excavator'], 'onsite', 'Refinery Block D', 'EX-105', 147],
  ['Zahir Al Hinai', 'zahir', 'HE-40115', '2027-05', ['Backhoe'], 'onsite', 'Taqah Housing Scheme', 'JCB-052', 120],
  ['Suresh Babu', 'suresh', 'HE-41778', '2027-10', ['Forklift', 'Excavator'], 'available', 'Sohar yard', '—', 88],
  ['Hamed Al Wahaibi', 'hamedw', 'HE-39620', '2027-07', ['Road roller'], 'available', 'Duqm yard', '—', 74],
  ['Majid Al Zadjali', 'majidz', 'HE-42888', '2028-02', ['Excavator', 'Mobile crane'], 'standby', 'Salalah yard', 'EX-108', 110],
  ['Binu Varghese', 'binu', 'HE-40502', '2027-03', ['Backhoe', 'Forklift'], 'leave', 'Annual leave to 02 Feb', '—', 52],
  ['Talal Al Maashani', 'talal', 'HE-43344', '2027-12', ['Mobile crane'], 'onsite', 'Raysut Container Yard', 'CR-033', 138],
  ['Anwar Hussain', 'anwar', 'HE-38761', '2027-01', ['Excavator'], 'onsite', 'Mirbat Coastal Road', 'EX-110', 131],
  ['Jamal Al Ghafri', 'jamal', 'HE-44201', '2028-04', ['Tar machine'], 'standby', 'Muscat yard', 'TM-012', 105],
  ['Rakesh Kumar', 'rakeshk', 'HE-41456', '2027-09', ['Road roller', 'Backhoe'], 'onsite', 'Shinas Link Road', 'RR-022', 139],
].map(r => {
  const [name, who, lic, exp, skills, status, site, machine, hrs] = r as [string, string, string, string, string[], Operator['status'], string, string, number]
  const [y, m] = exp.split('-')
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]
  return { who, name, licence: `ROP ${lic}`, licenceExpiry: `${String(10 + (hrs % 18))} ${mon} ${y}`, skills, status, site, machine, hoursMonth: hrs, missing: hrs % 7 === 0 ? 1 : 0, phone: mob(hrs), expiring: Number(y) === 2027 && Number(m) <= 3 }
})

const OP_COLORS = ['#0369A1', '#0F766E', '#4338CA', '#0E7490', '#7C2D12', '#1D4ED8', '#9333EA', '#B45309', '#BE185D', '#047857']
export const MORE_OP_COLOR: Record<string, string> = Object.fromEntries(MORE_OPERATORS.map((o, i) => [o.who, OP_COLORS[i % OP_COLORS.length]]))

// contracts and direct hires across the four branches
const O: [string, string, string, string[], string, string, OrderRow['basis'], OrderRow['status'], number][] = [
  ['Salalah Port Services', 'Raysut Container Yard', 'F', ['CR-020'], '01 Jan', '31 Mar 2027', 'Monthly', 'onrent', 24500],
  ['Majan Steel LLC', 'Liwa Plastics Plant', 'F', ['JCB-044', 'FL-008'], '10 Jan', '10 Jul 2027', 'Monthly', 'onrent', 31800],
  ['Duqm Refinery JV', 'Refinery Block D', 'F', ['EX-024', 'CR-012'], '15 Dec 2026', '15 Jun 2027', 'Monthly', 'onrent', 86500],
  ['Seeb Airport Works', 'Muscat Airport Apron 3', 'F', ['CR-012'], '02 Jan', '02 Apr 2027', 'Monthly', 'onrent', 38400],
  ['Oman Roads Co.', 'Duqm–Haima road', 'F', ['TM-003', 'RR-007'], '01 Nov 2026', '28 Feb 2027', 'Monthly', 'onrent', 19600],
  ['Barka Water Co.', 'Barka Desalination Phase 2', 'F', ['EX-019'], '12 Jan', '12 May 2027', 'Monthly', 'pending', 15200],
  ['Muscat Gate Developers', 'Muscat Gate Tower B', 'F', ['CR-012'], '01 Feb', '31 Jul 2027', 'Monthly', 'approved', 64800],
  ['Sur Marine Construction', 'Sur Fishing Harbour', 'F', ['EX-031'], '20 Jan', '20 Apr 2027', 'Monthly', 'draft', 9800],
  ['Dhofar Builders', 'Taqah Housing Scheme', 'F', ['JCB-031'], '05 Dec 2026', '05 Feb 2027', 'Monthly', 'overdue', 6400],
  ['Sohar Aluminium Services', 'Smelter Yard 2', 'F', ['FL-014'], '01 Jan', '30 Jun 2027', 'Monthly', 'onrent', 8200],
  ['Salalah Free Zone Dev.', 'Free Zone Plot 14', 'F', ['EX-024'], '10 Jan', '10 Apr 2027', 'Monthly', 'onrent', 17900],
  ['Ibri Gravel & Aggregates', 'Ibri Crusher Site', 'D', ['EX-031'], '18 Jan', '22 Jan 2027', 'Daily', 'onrent', 520],
  ['Buraimi Civil Works', 'Buraimi Ring Road', 'D', ['JCB-031'], '19 Jan', '21 Jan 2027', 'Daily', 'onrent', 360],
  ['Rustaq Development Co.', 'Rustaq Fort Road', 'D', ['RR-007'], '20 Jan', '24 Jan 2027', 'Daily', 'onrent', 450],
  ['Mirbat Contracting', 'Mirbat Coastal Road', 'D', ['EX-024'], '21 Jan', '23 Jan 2027', 'Hourly', 'reserved', 700],
  ['Al Kamil Road Maintenance', 'Al Kamil Junction', 'D', ['TM-003'], '22 Jan', '25 Jan 2027', 'Daily', 'reserved', 540],
  ['Khasab Port Contracting', 'Khasab Port Yard', 'D', ['FL-008'], '17 Jan', '20 Jan 2027', 'Daily', 'overdue', 240],
  ['Bahla Stone & Concrete', 'Bahla Quarry', 'D', ['JCB-044'], '23 Jan', '27 Jan 2027', 'Daily', 'draft', 600],
  ['Sharqiya Sands Resort Dev.', 'Bidiyah Dunes Camp', 'D', ['EX-031'], '25 Jan', '29 Jan 2027', 'Daily', 'reserved', 680],
  ['Shinas Infrastructure', 'Shinas Link Road', 'D', ['RR-007'], '14 Jan', '21 Jan 2027', 'Daily', 'onrent', 630],
  ['Al Amerat Quarries', 'Al Amerat quarry', 'D', ['EX-019'], '16 Jan', '23 Jan 2027', 'Daily', 'onrent', 770],
  ['Nizwa Heritage Contractors', 'Nizwa Fort Square', 'D', ['FL-014'], '20 Jan', '22 Jan 2027', 'Hourly', 'onrent', 190],
]
export const MORE_ORDERS: OrderRow[] = O.map((o, i) => {
  const formal = o[2] === 'F'
  const label = o[7] === 'pending' ? 'Awaiting approval' : o[7] === 'approved' ? 'Approved · starts soon' : o[7] === 'overdue' ? 'Return due today' : o[7] === 'reserved' ? 'Confirmed' : undefined
  return {
    id: formal ? `CT-2027-${String(145 + i).padStart(4, '0')}` : `DH-${String(392 + i).padStart(4, '0')}`,
    kind: formal ? 'Formal' : 'Direct', customer: o[0], site: o[1], assets: o[3].filter(a => a in ASSETS), start: o[4], end: o[5].includes('2027') ? o[5] : `${o[5]} 2027`,
    basis: o[6], status: o[7], statusLabel: label, exec: EXEC[i % 3],
    unbilled: o[7] === 'onrent' || o[7] === 'overdue' ? Math.round(o[8] * 0.09) : null, value: o[8], expiring: o[7] === 'overdue' ? true : undefined,
  }
})

const P: [string, string, string, number, number, number][] = [
  ['FLT-AIR-320', 'Air filter outer (CAT 320)', 'B-06', 11, 4, 21], ['FLT-FUEL-320', 'Fuel filter (CAT 320)', 'B-07', 18, 5, 17],
  ['FLT-HYD-PC200', 'Hydraulic filter (Komatsu)', 'B-08', 9, 3, 26], ['FLT-AIR-3CX', 'Air filter (JCB 3CX)', 'B-10', 8, 2, 23],
  ['OIL-HYD-46-208', 'Hydraulic oil ISO 46 (208 L)', 'Oil bay', 5, 1, 162], ['OIL-GEAR-80W90', 'Gear oil 80W-90 (20 L)', 'Oil bay', 12, 2, 29],
  ['CLT-LL-20', 'Coolant long-life (20 L)', 'Oil bay', 10, 3, 24], ['TRK-PAD-320', 'Track shoe pad set (CAT 320)', 'Yard B', 3, 0, 1850],
  ['TRK-CHN-320', 'Track chain link (CAT 320)', 'Yard B', 2, 0, 2400], ['TRK-ROL-320', 'Track roller (CAT 320)', 'C-03', 8, 1, 145],
  ['IDL-FRT-320', 'Front idler (CAT 320)', 'C-04', 2, 0, 520], ['SPR-DRV-320', 'Drive sprocket (CAT 320)', 'C-05', 3, 1, 410],
  ['BKT-PIN-45', 'Bucket pin 45 mm', 'C-08', 16, 3, 18], ['BKT-BSH-45', 'Bucket bush 45 mm', 'C-09', 24, 6, 7.5],
  ['BKT-TOOTH-320', 'Bucket tooth (CAT 320)', 'C-01', 40, 8, 14], ['CUT-EDGE-3CX', 'Cutting edge (JCB 3CX)', 'C-10', 6, 0, 96],
  ['CYL-SEAL-BM', 'Boom cylinder seal kit', 'A-14', 5, 1, 64], ['CYL-SEAL-ARM', 'Arm cylinder seal kit', 'A-15', 4, 1, 58],
  ['SW-MOTOR-320', 'Swing motor (CAT 320)', 'A-01', 1, 0, 3100], ['CTRL-VLV-320', 'Main control valve (CAT 320)', 'A-02', 1, 0, 4850],
  ['HOSE-HP-3/4', 'High-pressure hose 3/4"', 'D-03', 14, 2, 46], ['HOSE-HP-1/2', 'High-pressure hose 1/2"', 'D-04', 20, 4, 31],
  ['FIT-JIC-12', 'Hydraulic fitting JIC 12', 'D-06', 60, 10, 3.2], ['OR-KIT-382', 'O-ring assortment kit (382 pcs)', 'D-07', 7, 1, 28],
  ['ALT-24V-70', 'Alternator 24V 70A', 'E-02', 4, 1, 185], ['STR-24V-CAT', 'Starter motor 24V (CAT)', 'E-03', 2, 0, 410],
  ['BAT-12-120', 'Battery 12V 120Ah', 'E-04', 8, 2, 98], ['LGT-LED-WORK', 'LED work light 40 W', 'E-06', 15, 3, 22],
  ['SEN-OIL-PRS', 'Oil pressure sensor', 'E-08', 9, 2, 35], ['FUSE-KIT-AUTO', 'Fuse and relay kit', 'E-09', 12, 2, 15],
  ['TYR-23.5-25', 'Tyre 23.5-25 L3', 'Yard A', 4, 0, 1150], ['TYR-12.00-20', 'Tyre 12.00-20 (crane)', 'Yard A', 6, 1, 310],
  ['TYR-SOL-28', 'Solid tyre 28x9-15 (forklift)', 'Yard A', 10, 2, 120], ['FRK-TINE-5T', 'Fork tine 5T (pair)', 'C-12', 3, 0, 340],
  ['MST-CHN-5T', 'Mast lift chain (5T forklift)', 'C-13', 4, 1, 175], ['FL-CYL-TILT', 'Tilt cylinder (forklift)', 'A-09', 2, 0, 460],
  ['BRK-DRM-RR', 'Brake drum (road roller)', 'B-11', 3, 0, 280], ['DRM-BRG-RR', 'Drum bearing (road roller)', 'B-12', 4, 1, 135],
  ['SCR-BLD-RR', 'Scraper blade (road roller)', 'C-14', 6, 1, 55], ['VIB-MTR-RR', 'Vibration motor (road roller)', 'A-10', 2, 0, 780],
  ['TAR-BRN-TM', 'Burner nozzle (tar machine)', 'B-13', 6, 2, 64], ['TAR-PMP-TM', 'Bitumen pump (tar machine)', 'A-11', 1, 0, 1200],
  ['TAR-HOSE-TM', 'Heated bitumen hose', 'D-09', 5, 1, 88], ['CRN-WRP-16', 'Crane wire rope 16 mm (m)', 'Yard C', 240, 60, 4.8],
  ['CRN-HOOK-50', 'Crane hook block 50T', 'Yard C', 1, 0, 2150], ['CRN-SLG-8', 'Sling set 8 t (4 legs)', 'Yard C', 6, 1, 95],
  ['CRN-LMI-SNS', 'Load moment sensor', 'E-10', 2, 0, 640], ['GRS-EP2-400', 'Grease cartridge EP2 (400 g)', 'Oil bay', 120, 24, 1.9],
  ['WSH-KIT-SRV', 'Service kit 250 h (CAT 320)', 'B-14', 5, 1, 88], ['WSH-KIT-3CX', 'Service kit 250 h (JCB 3CX)', 'B-15', 4, 1, 74],
  ['PTN-PAINT-Y', 'Safety yellow paint (20 L)', 'Oil bay', 6, 1, 52], ['WLD-ROD-3.2', 'Welding rods 3.2 mm (5 kg)', 'D-12', 18, 4, 11],
  ['AC-COMP-CAB', 'Cab A/C compressor', 'E-11', 3, 1, 240], ['AC-GAS-R134', 'A/C gas R134a (13 kg)', 'E-12', 4, 1, 85],
  ['WIP-BLD-24', 'Wiper blade 24"', 'E-13', 22, 5, 3.4], ['MIR-REAR-UNI', 'Rear-view mirror (universal)', 'E-14', 10, 2, 9],
  ['SEAT-OP-STD', 'Operator seat (standard)', 'C-15', 2, 0, 190], ['PIN-LOCK-12', 'Lock pin set 12 mm', 'D-13', 30, 6, 2.5],
]
export const MORE_PARTS: Part[] = P.map((p, i) => ({
  no: p[0], name: p[1], bin: p[2], qty: p[3], res: i % 6 === 0 ? Math.min(1, p[3]) : 0, cost: p[5], mct: Math.round(p[3] * 0.3), dqm: Math.round(p[3] * 0.15),
  ...(i % 11 === 0 ? { on: `PO-02${20 + (i % 9)} · ETA ${24 + (i % 5)} Jan` } : {}),
}))
