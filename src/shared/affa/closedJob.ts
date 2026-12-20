// The old job cards in a vehicle's register: number, work, where and when, status. Used to open a closed job card.
export type RegisterJob = { id: string; asset: string; work: string; when: string; closed: boolean }
const rows: RegisterJob[] = []
export const registerJobs = rows
/** Called by Vehicle 360 once, so the job board can open the same closed jobs. */
export function fillRegister(map: Record<string, [string, string, string, string][]>) {
  for (const [asset, list] of Object.entries(map)) for (const r of list) if (!rows.some(x => x.id === r[0])) rows.push({ id: r[0], asset, work: r[1], when: r[2], closed: r[3] === 'approved' })
}

/** Real figures for jobs whose cost is known (from the vehicle history). Others get an estimate. */
export const knownCosts: Record<string, { parts: number; labour: number; down: number }> = {}
