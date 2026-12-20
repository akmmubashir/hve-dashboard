// Small rental records that more than one screen reads.
import { createStore } from './store'

/** Extra days added to direct hire DH-0391. */
export const dhExtStore = createStore<{ days: number }>({ days: 0 }, 'dhExtension')
/** Booking → machine it was moved to in the allocation calendar. */
export const reassignStore = createStore<Record<string, string>>({}, 'reassigned')
/** Machine → what was recorded when it was collected. */
export type ReturnCheck = { meter: number; photos: string[]; damage: string }
export const returnStore = createStore<Record<string, ReturnCheck>>({}, 'returnChecks')
/** Why the customer said no to Q-0181. */
export const lostStore = createStore<{ reason: string; note: string }>({ reason: '', note: '' }, 'lostQuote')
/** An unfinished direct hire. */
export type DhDraft = { custId: string; type: string; asset: string; basis: string; operator: string; email: string; days: string; transport: boolean; depositOn: boolean; dep: string }
export const draftStore = createStore<DhDraft | null>(null, 'dhDraft')

/** What Rental decided on each timesheet (approved, sent back, ...). The phone and the operator's own page read it too. */
export type TsDone = 'approved' | 'rejected' | 'correction' | 'checked'
export const tsStore = createStore<Record<string, TsDone>>({}, 'timesheets')
