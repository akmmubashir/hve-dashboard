// January 2027 performance by department and contract. Totals match the company dashboard: revenue 85,400, cost 62,150.

export type Dept = { name: string; head: string; headKey: string; people: number; rev: number; cost: number; budget: number; kpi: string; costs: [string, number][]; to: 'R01' | 'W01' | 'P01' | 'F01' | 'R14' }
export const DEPTS: Dept[] = [
  { name: 'Rental', head: 'Salim Al Harthy', headKey: 'salim', people: 41, rev: 79400, cost: 24300, budget: 25000, kpi: '79% utilization', to: 'R01', costs: [['Operators', 11200], ['Hired-in machines', 7400], ['Fuel', 3900], ['Rental team', 1800]] },
  { name: 'Transport', head: 'Yousuf Al Wahaibi', headKey: '', people: 9, rev: 5400, cost: 5150, budget: 4800, kpi: '62 trips', to: 'R14', costs: [['Drivers', 2300], ['Fuel', 2300], ['Tolls and permits', 550]] },
  { name: 'Workshop', head: 'Rajesh Kumar', headKey: 'rajesh', people: 16, rev: 0, cost: 18900, budget: 16000, kpi: '24 open jobs', to: 'W01', costs: [['Spare parts', 8420], ['Mechanics', 6100], ['Outside repairs', 2880], ['Consumables', 1500]] },
  { name: 'Purchase & store', head: 'Maryam Al Zadjali', headKey: 'maryam', people: 7, rev: 600, cost: 3500, budget: 3600, kpi: '92% orders on time', to: 'P01', costs: [['Store team', 2600], ['Handling and yard', 900]] },
  { name: 'Finance & administration', head: 'Fatma Al Lawati', headKey: 'fatma', people: 12, rev: 0, cost: 10300, budget: 10500, kpi: 'DSO 41 days', to: 'F01', costs: [['Salaries', 6300], ['Rent and utilities', 2400], ['Software and services', 1600]] },
]

export type ContractProfit = { id: string; customer: string; type: 'Formal' | 'Direct'; rev: number; operator: number; machine: number; repair: number; transport: number; est: number; note?: string }
/** To date. `machine` is depreciation, or the supplier's rate for hired-in machines. `est` is the margin % expected at quote. */
export const CONTRACTS: ContractProfit[] = [
  { id: 'CT-2027-0142', customer: 'Duqm Marine Works', type: 'Formal', rev: 20000, operator: 8600, machine: 2000, repair: 3100, transport: 1300, est: 31, note: '26 h breakdown deducted; pump repair OMR 742.400' },
  { id: 'CT-2027-0139', customer: 'Muscat Roads & Bridges', type: 'Formal', rev: 11400, operator: 3900, machine: 1650, repair: 620, transport: 480, est: 38 },
  { id: 'CT-2027-0136', customer: 'Oman Gas Pipelines LLC', type: 'Formal', rev: 7200, operator: 0, machine: 6100, repair: 0, transport: 360, est: 15, note: 'Hired-in EX-031; supplier rate rose in January' },
  { id: 'CT-2027-0131', customer: 'Sohar Industrial Builders', type: 'Formal', rev: 4800, operator: 0, machine: 720, repair: 190, transport: 160, est: 72 },
  { id: 'CT-2027-0128', customer: 'Batinah Coastal Road JV', type: 'Formal', rev: 2900, operator: 0, machine: 610, repair: 340, transport: 220, est: 60 },
  { id: 'DH-0381', customer: 'Al Batinah Contracting LLC', type: 'Direct', rev: 384, operator: 96, machine: 88, repair: 260, transport: 60, est: 40, note: 'Burner repair on site cost more than the hire' },
  { id: 'DH-0390', customer: 'Sohar Industrial Builders', type: 'Direct', rev: 1140, operator: 240, machine: 560, repair: 0, transport: 60, est: 26 },
  { id: 'DH-0388', customer: 'Nizwa Builders Est.', type: 'Direct', rev: 288, operator: 0, machine: 42, repair: 0, transport: 70, est: 62 },
]
export const costOf = (c: ContractProfit) => c.operator + c.machine + c.repair + c.transport
