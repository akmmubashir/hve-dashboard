// Enquiries created outside the enquiry screen (by the assistant). The enquiry list shows them with its own.
import { createStore, useStore } from './store'

export type NewEnquiry = { id: string; customer: string; need: string; site: string; dates: string; stage: 'Enquiry'; follow: string; exec: string; value: null; clash?: string; log: [string, string][] }
export const enquiryStore = createStore<NewEnquiry[]>([], 'enquiries')
export const useEnquiries = () => useStore(enquiryStore)
