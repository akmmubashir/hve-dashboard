// Generated sample fleet: 150 more machines so the register matches the 162 units the dashboards talk about.
// Deterministic (no random), so every reload and every screen sees the same machines.
type Row = [string, string, string, 'Owned' | 'Hired-in', string, string, string, number, number | null, string, boolean, number, number, number, number, number, number, number, number, number, string, string, string]

const MODELS: Record<string, { n: string; p: string; v: number; hr: number }[]> = {
  Excavator: [{ n: 'Excavator CAT 320', p: 'CAT0320', v: 30000, hr: 14 }, { n: 'Excavator Komatsu PC200', p: 'KMTPC200', v: 28500, hr: 13 }, { n: 'Excavator Hitachi ZX210', p: 'HZX210', v: 27000, hr: 13 }, { n: 'Excavator Volvo EC220', p: 'VEC220', v: 31000, hr: 14 }],
  'Mobile crane': [{ n: 'Mobile Crane 25T', p: 'TDN-GR250', v: 52000, hr: 22 }, { n: 'Mobile Crane 50T', p: 'LTM1050', v: 85000, hr: 34 }, { n: 'Mobile Crane 80T', p: 'LTM1080', v: 120000, hr: 48 }],
  'Backhoe loader': [{ n: 'Backhoe JCB 3CX', p: 'JCB3CX', v: 26000, hr: 10 }, { n: 'Backhoe CAT 432', p: 'CAT432', v: 29000, hr: 11 }],
  'Road roller': [{ n: 'Road Roller', p: 'BW120AD', v: 21000, hr: 9 }, { n: 'Road Roller Dynapac CA250', p: 'DYN250', v: 24000, hr: 10 }],
  Forklift: [{ n: 'Forklift 3T', p: 'TY8FD30', v: 14500, hr: 6 }, { n: 'Forklift 5T', p: 'TY8FD50', v: 18000, hr: 7 }, { n: 'Forklift 10T', p: 'TY8FD100', v: 36000, hr: 12 }],
  'Tar machine': [{ n: 'Tar machine', p: 'TAR-OM', v: 30000, hr: 11 }],
}
const PREFIX: Record<string, string> = { Excavator: 'EX', 'Mobile crane': 'CR', 'Backhoe loader': 'JCB', 'Road roller': 'RR', Forklift: 'FL', 'Tar machine': 'TM' }
const START: Record<string, number> = { Excavator: 100, 'Mobile crane': 30, 'Backhoe loader': 50, 'Road roller': 20, Forklift: 20, 'Tar machine': 10 }
// how many of each class (adds up to 150)
const MIX: [string, number][] = [['Excavator', 44], ['Mobile crane', 22], ['Backhoe loader', 28], ['Road roller', 20], ['Forklift', 26], ['Tar machine', 10]]

const BRANCHES = ['Sohar', 'Muscat', 'Duqm', 'Salalah']
const YARD: Record<string, string> = { Sohar: 'Yard Sohar', Muscat: 'Yard Muscat (Rusayl)', Duqm: 'Yard Duqm', Salalah: 'Yard Salalah' }
const JOBS: Record<string, [string, string][]> = {
  Sohar: [['Al Batinah Contracting LLC', 'Sohar Port Expansion'], ['Sohar Industrial Builders', 'Sohar Freezone Block C'], ['Batinah Coastal Road JV', 'Saham Bypass Km 14'], ['Majan Steel LLC', 'Liwa Plastics Plant'], ['Sohar Port Authority', 'Berth 4'], ['Shinas Infrastructure', 'Shinas Link Road']],
  Muscat: [['Muscat Roads & Bridges', 'Muscat Expressway Interchange 7'], ['Al Amerat Quarries', 'Al Amerat quarry'], ['Oman Gas Pipelines LLC', 'Fahud Station 4'], ['Seeb Airport Works', 'Muscat Airport Apron 3'], ['Barka Water Co.', 'Barka Desalination Phase 2']],
  Duqm: [['Duqm Marine Works', 'Duqm SEZ Phase 3'], ['Oman Roads Co.', 'Duqm–Haima road'], ['Duqm Refinery JV', 'Refinery Block D'], ['Al Wusta Infra Co', 'Haima Substation']],
  Salalah: [['Salalah Port Services', 'Raysut Container Yard'], ['Al Wusta Infra Co', 'Salalah Airport Apron'], ['Dhofar Builders', 'Taqah Housing Scheme'], ['Mirbat Contracting', 'Mirbat Coastal Road']],
}
const OWNERS = ['Gulf Plant Rentals', 'Al Hail Equipment Hire', 'Sur Heavy Machinery']
const DAYS = ['21 Jan 2027', '25 Jan 2027', '29 Jan 2027', '02 Feb 2027', '06 Feb 2027', '11 Feb 2027', '16 Feb 2027', '22 Feb 2027', '28 Feb 2027', '05 Mar 2027']
const SVC_H = [18, 25, 40, 55, 70, 85, 110, 140, 160]

export function seedFleet(): Row[] {
  const out: Row[] = []
  // plan of statuses for the 150 (106 on rent, 8 reserved, 18 available, 16 workshop, 2 breakdown); 8 of the on-rent ones are hired-in
  const plan: string[] = [...Array(106).fill('onrent'), ...Array(8).fill('reserved'), ...Array(18).fill('available'), ...Array(16).fill('workshop'), ...Array(2).fill('breakdown')]
  // spread the statuses evenly instead of in blocks (stride 37 is coprime with 150)
  const spread = plan.map((_, i) => plan[(i * 37) % plan.length])
  const hiredAt = new Set(spread.map((st, i) => (st === 'onrent' ? i : -1)).filter(i => i >= 0).filter((_, j) => j % 13 === 4).slice(0, 8))
  let k = 0
  for (const [cls, count] of MIX) {
    for (let i = 0; i < count; i++, k++) {
      const m = MODELS[cls][(i + k) % MODELS[cls].length]
      const branch = BRANCHES[(k * 3 + i) % 4]
      const status = spread[k]
      const own: 'Owned' | 'Hired-in' = hiredAt.has(k) ? 'Hired-in' : 'Owned'
      const num = START[cls] + i
      const id = `${PREFIX[cls]}-${String(num).padStart(3, '0')}`
      const year = 2017 + ((k * 7) % 9)
      const age = 2027 - year
      const value = own === 'Hired-in' ? 0 : Math.round(m.v * (1 - age * 0.06) / 100) * 100
      const jobs = JOBS[branch]; const [cust, site] = jobs[(k + i) % jobs.length]
      const where = status === 'onrent' ? `${cust} · ${site}` : status === 'reserved' ? `Reserved · ${cust} from ${DAYS[k % 4].slice(0, 6)}` : status === 'available' ? YARD[branch] : status === 'workshop' ? `Workshop ${branch} · ${['hydraulic leak', 'engine service', 'brake overhaul', 'track repair', 'electrical fault', 'tyre change', 'drum bearing', 'cooling system'][k % 8]}` : `${site} · on-site job JOB-${String(101 + (k % 40)).padStart(4, '0')}`
      const util = status === 'onrent' ? 68 + (k * 11) % 31 : status === 'reserved' ? 55 + (k * 7) % 25 : status === 'available' ? 22 + (k * 13) % 35 : status === 'workshop' ? 28 + (k * 5) % 30 : 48 + (k * 3) % 20
      const months = Math.max(6, age * 12 + 4)
      const rev = Math.round(m.hr * 8 * 22 * months * (util / 100) * 0.55 / 100) * 100
      const cost = Math.round(rev * (0.45 + ((k * 17) % 40) / 100) / 100) * 100
      const profit = own === 'Hired-in' ? null : rev - cost - (own === 'Owned' ? Math.round(value * 0.08 * age / 100) * 100 : 0)
      const meter = Math.round(age * 900 + 250 + (k * 137) % 700)
      const interval = cls === 'Forklift' || cls === 'Tar machine' ? 200 : 250
      const into = (k * 29) % interval
      const hrsLeft = interval - into
      const overdue = status === 'breakdown' || (status === 'available' && k % 9 === 0)
      const service = status === 'workshop' ? 'In workshop' : status === 'breakdown' ? `Breakdown since ${17 + (k % 3)} Jan` : own === 'Hired-in' ? 'Owner maintains' : overdue ? `Overdue ${1 + (k % 5)} days` : hrsLeft < 90 ? `${interval} h service in ${hrsLeft} h` : DAYS[(k * 3) % DAYS.length].slice(0, 11)
      out.push([
        id, m.n, cls, own, branch, status, where, util, profit, service, overdue, year, value, rev, cost,
        age * 3 + (k % 7), Math.min(8, 1 + (k % 6)), age * 6 + (k % 11), 2 + (k % 9), meter,
        `${m.p}${String(40000 + k * 137)}`, own === 'Hired-in' ? 'Owner’s policy' : DAYS[(k * 5) % DAYS.length].replace(/^\d+/, d => String((Number(d) % 27) + 1).padStart(2, '0')), cls === 'Road roller' || cls === 'Tar machine' || cls === 'Forklift' ? '—' : DAYS[(k * 7) % DAYS.length],
      ])
    }
  }
  return out
}
export const HIRED_OWNERS = OWNERS
