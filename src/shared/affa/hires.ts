// Direct hires created from the form. Each one is kept in localStorage, so it survives a reload and shows in Orders, Dispatch and Finance.
import { createStore, useStore } from './store'

export type Hire = {
  ref: string; enquiry?: string; custId: string; customer: string; site: string; asset: string; cls: string; days: number
  basis: 'daily' | 'hourly'; terms: 'return' | 'upfront'; operator: string; estimate: number; by: string; at: string
}
export const hireStore = createStore<Hire[]>([], 'hires')
export const useHires = () => useStore(hireStore)
/** DH-0391 stays the first one, so the worked example keeps its links. */
export const nextHireRef = () => `DH-${String(391 + hireStore.get().length).padStart(4, "0")}`
