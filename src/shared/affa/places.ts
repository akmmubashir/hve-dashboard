/** Oman's 11 governorates and their wilayats — used wherever a place is chosen, so names are always spelled the same way. */
export const PLACES: Record<string, string[]> = {
  Muscat: ['Muscat', 'Muttrah', 'Bawshar', 'Seeb', 'Al Amerat', 'Qurayyat'],
  Dhofar: ['Salalah', 'Taqah', 'Mirbat', 'Thumrait', 'Sadah', 'Rakhyut', 'Dhalkut', 'Muqshin', 'Shalim and the Hallaniyat Islands', 'Al Mazyunah'],
  Musandam: ['Khasab', 'Bukha', 'Dibba', 'Madha'],
  'Al Buraimi': ['Al Buraimi', 'Mahdah', 'As Sunaynah'],
  'Ad Dakhiliyah': ['Nizwa', 'Samail', 'Bahla', 'Adam', 'Al Hamra', 'Manah', 'Izki', 'Bidbid', 'Jabal Akhdar'],
  'Al Batinah North': ['Sohar', 'Shinas', 'Liwa', 'Saham', 'Al Khaburah', 'As Suwaiq'],
  'Al Batinah South': ['Rustaq', 'Al Awabi', 'Nakhal', 'Wadi Al Maawil', 'Barka', 'Al Musannah'],
  'Ash Sharqiyah North': ['Ibra', 'Al Mudhaibi', 'Bidiyah', 'Al Qabil', 'Wadi Bani Khalid', 'Dima Wa Al Taieen'],
  'Ash Sharqiyah South': ['Sur', 'Al Kamil Wal Wafi', 'Jalan Bani Bu Hassan', 'Jalan Bani Bu Ali', 'Masirah'],
  'Adh Dhahirah': ['Ibri', 'Yanqul', 'Dhank'],
  'Al Wusta': ['Haima', 'Duqm', 'Mahout', 'Al Jazir'],
}
export const GOVERNORATES = Object.keys(PLACES)
export const govOf = (wilayat: string) => GOVERNORATES.find(g => PLACES[g].includes(wilayat)) ?? ''

export type Site = { name: string; gov: string; wilayat: string }

/** Sites we already know, so a new customer's first booking can pick one instead of typing it. */
export const SEED_SITES: Site[] = [
  { name: 'Sohar Port Expansion', gov: 'Al Batinah North', wilayat: 'Sohar' },
  { name: 'Duqm SEZ Phase 3', gov: 'Al Wusta', wilayat: 'Duqm' },
  { name: 'Muscat Expressway Interchange 7', gov: 'Muscat', wilayat: 'Seeb' },
  { name: 'Salalah Airport Apron', gov: 'Dhofar', wilayat: 'Salalah' },
  { name: 'Nizwa Industrial Estate', gov: 'Ad Dakhiliyah', wilayat: 'Nizwa' },
  { name: 'Liwa Plastics Industrial Park', gov: 'Al Batinah North', wilayat: 'Liwa' },
  { name: 'Al Amerat Quarry', gov: 'Muscat', wilayat: 'Al Amerat' },
]
