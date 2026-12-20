// Enquiries created outside the enquiry screen (by the assistant). The enquiry list shows them with its own.
import { createStore, useStore } from './store'

export type NewEnquiry = { id: string; customer: string; need: string; site: string; dates: string; stage: 'Enquiry'; follow: string; exec: string; value: null; clash?: string; log: [string, string][] }
export const enquiryStore = createStore<NewEnquiry[]>([], 'enquiries')
export const useEnquiries = () => useStore(enquiryStore)

/** Changes made to an enquiry before its contract: the new values, who changed what, and what it became. */
export type EnquiryEdit = { won?: string; merged?: boolean; customer?: string; need?: string; site?: string; dates?: string; follow?: string; log: [string, string][] }
export const enquiryEditStore = createStore<Record<string, EnquiryEdit>>({}, 'enquiryEdits')
/** The enquiry a person is turning into a hire or quote right now. */
export const activeEnquiry = createStore<string | null>(null, 'activeEnquiry')
/** Mark the enquiry as won once its direct hire exists. */
export function wonEnquiry(ref: string) {
  const id = activeEnquiry.get()
  if (!id) return
  enquiryEditStore.set(x => ({ ...x, [id]: { ...x[id], won: ref, log: [...(x[id]?.log ?? []), ['20 Jan', `Direct hire ${ref} created from this enquiry`] as [string, string]] } }))
  activeEnquiry.set(null)
}
