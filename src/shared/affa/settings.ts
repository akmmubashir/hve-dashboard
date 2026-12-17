// Company-level decisions that change how the ERP behaves. Edited in Admin → Policy settings; read everywhere.
import { createStore, useStore } from './store'

export type Settings = {
  /** Own workshop with mechanics (mechanic role, job timers, parts requests) — or outside repair only, where the Workshop Manager just logs the vendor's status. */
  ownWorkshop: boolean
  /** Mechanic part requests go straight to the store, or the Workshop Manager approves first. */
  partsApproval: 'store' | 'wm'
  /** Extra work found during a repair needs Workshop Manager approval above this OMR amount. */
  extraWorkLimit: number
  /** Who may add and edit users: Admin only, or Admin plus managers for their own team (Rental Manager → operators, Workshop Manager → mechanics). */
  userCreators: 'admin' | 'managers'
  /** A new user stays a draft until a second administrator confirms. */
  secondAdmin: boolean
  /** How operators and mechanics sign in to the app. */
  fieldSignIn: 'pin' | 'email'
}

export const DEFAULT_SETTINGS: Settings = {
  ownWorkshop: true,
  partsApproval: 'store',
  extraWorkLimit: 50,
  userCreators: 'managers',
  secondAdmin: false,
  fieldSignIn: 'pin',
}

export const settingsStore = createStore<Settings>(DEFAULT_SETTINGS)
export const useSettings = () => useStore(settingsStore)
export const setSettings = (patch: Partial<Settings>) => settingsStore.set(s => ({ ...s, ...patch }))
