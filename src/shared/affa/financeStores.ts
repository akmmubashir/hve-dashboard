// Small finance records that approvals and other screens read.
import { createStore } from './store'

/** Budget moved into (+) or out of (−) a line by an approved transfer. */
export const budgetStore = createStore<Record<string, number>>({}, 'budgetMoves')
/** Reports someone asked to get every month. */
export const scheduleStore = createStore<{ id: string; name: string; to: string }[]>([], 'reportSchedules')
/** Bank statement lines matched in Cash & bank. */
export const bankStore = createStore<string[]>([], 'bankMatched')
