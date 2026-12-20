// Scrap decisions are shared, so the Workshop Manager, the store and Part requests all see the same thing.
import { createStore } from './store'

export type ScrapClass = 'Scrap' | 'Reusable' | 'Repairable'
/** What the Workshop Manager or Purchase/Store Manager decided for each removed part, by scrap id. */
export const scrapDecidedStore = createStore<Record<string, ScrapClass>>({}, 'scrapDecided')
export const scrapSoldStore = createStore<Record<string, { buyer: string; amt: number }>>({}, 'scrapSold')
/** Who decided, and what the part is, kept for parts that need a next step (repair). */
export type ScrapMeta = { id: string; part: string; kg: number; asset: string; job: string; by: string; desc: string }
export const scrapMetaStore = createStore<Record<string, ScrapMeta>>({}, 'scrapMeta')
