// Shared sample data and formatters for AFFA ERP. Fictional Omani data, used consistently on every screen.

export const IMG = {
  excavator: 'https://cdn.magicpatterns.com/patterns/generated-images/473b4ecd-7b57-4094-be2f-d52175e85b9a.jpg',
  crane: 'https://cdn.magicpatterns.com/patterns/generated-images/16199832-b520-4252-a2f5-7ef2c1522b4c.jpg',
  backhoe: 'https://cdn.magicpatterns.com/patterns/generated-images/b9a4aa3d-2c45-4341-9ce4-94240040b2cc.jpg',
  roller: 'https://cdn.magicpatterns.com/patterns/generated-images/439259c6-4cc0-49d9-a7d2-c0a2f4f8f311.jpg',
  forklift: 'https://cdn.magicpatterns.com/patterns/generated-images/57dbbbdf-8d3a-4ea5-bd8a-950b7d5c89f5.jpg',
  tar: 'https://cdn.magicpatterns.com/patterns/generated-images/e85cb307-d98b-42f4-b70c-f26603d46efc.jpg',
  leak: 'https://cdn.magicpatterns.com/patterns/generated-images/69e05c9a-9217-4f45-a721-a9412b21982b.jpg',
  meter: 'https://cdn.magicpatterns.com/patterns/generated-images/831d4473-71a2-496b-b1db-bf254be94b8d.jpg',
  pump: 'https://cdn.magicpatterns.com/patterns/generated-images/e925770d-c34e-4bd4-90ec-054d80c66a35.jpg',
  bucket: 'https://cdn.magicpatterns.com/patterns/generated-images/bde7a943-6b2e-43e5-a56e-e12620d751cd.jpg',
}

export const ASSETS = {
  'EX-024': { id: 'EX-024', name: 'Excavator CAT 320', year: 2022, own: 'Owned', img: IMG.excavator },
  'EX-031': { id: 'EX-031', name: 'Excavator CAT 320 (hired-in)', year: 2021, own: 'Hired-in', img: IMG.excavator },
  'CR-012': { id: 'CR-012', name: 'Mobile Crane 50T', year: 2016, own: 'Owned', img: IMG.crane },
  'JCB-031': { id: 'JCB-031', name: 'Backhoe JCB 3CX', year: 2023, own: 'Owned', img: IMG.backhoe },
  'RR-007': { id: 'RR-007', name: 'Road Roller', year: 2020, own: 'Owned', img: IMG.roller },
  'FL-008': { id: 'FL-008', name: 'Forklift 5T', year: 2024, own: 'Owned', img: IMG.forklift },
  'TM-003': { id: 'TM-003', name: 'Tar machine', year: 2019, own: 'Owned', img: IMG.tar },
} as const

export type AssetId = keyof typeof ASSETS

export const PEOPLE: Record<string, { name: string; role: string; color: string }> = {
  nasser: { name: 'Nasser Al Said', role: 'General Manager', color: '#7C3AED' },
  salim: { name: 'Salim Al Harthy', role: 'Rental Manager', color: '#2563EB' },
  ahmed: { name: 'Ahmed Al Balushi', role: 'Rental Executive', color: '#0891B2' },
  rajesh: { name: 'Rajesh Kumar', role: 'Workshop Manager', color: '#D97706' },
  anil: { name: 'Anil', role: 'Mechanic', color: '#EA580C' },
  faisal: { name: 'Faisal', role: 'Mechanic', color: '#CA8A04' },
  joseph: { name: 'Joseph', role: 'Mechanic', color: '#B45309' },
  rashdi: { name: 'Mohammed Al Rashdi', role: 'Operator', color: '#0F766E' },
  sunil: { name: 'Sunil Thomas', role: 'Operator', color: '#0369A1' },
  khalid: { name: 'Khalid Al Hinai', role: 'Operator', color: '#4338CA' },
  fatma: { name: 'Fatma Al Lawati', role: 'Finance Manager', color: '#16A34A' },
  huda: { name: 'Huda Al Kindi', role: 'Administrator', color: '#DB2777' },
  khamis: { name: 'Khamis Al Farsi', role: 'External auditor', color: '#475569' },
  maryam: { name: 'Maryam Al Zadjali', role: 'Purchase & Store', color: '#9333EA' },
}

/** OMR with 3 decimals: "OMR 2,450.500". */
export function omr(v: number, opts: { sign?: boolean; bare?: boolean } = {}) {
  const abs = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  const sign = v < 0 ? '−' : opts.sign && v > 0 ? '+' : ''
  return opts.bare ? `${sign}${abs}` : `${sign}OMR ${abs}`
}

/** Compact OMR for large values: "OMR 48.0K". */
export function omrK(v: number) {
  const sign = v < 0 ? '−' : ''
  return `${sign}OMR ${(Math.abs(v) / 1000).toFixed(1)}K`
}

export function initials(name: string) {
  return name.split(' ').filter(w => !['Al', 'al'].includes(w)).slice(0, 2).map(w => w[0]).join('')
}
