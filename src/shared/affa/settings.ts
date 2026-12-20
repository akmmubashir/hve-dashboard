// Company-level decisions that change how the ERP behaves. Edited in Admin → Policy settings; read everywhere.
import { createStore, useStore } from './store'
import type { Role } from './context'

export type Settings = {
  // Rental modes
  typeAffa: boolean; typeHired: boolean; typeCustomer: boolean; typeEquipment: boolean
  meterInterval: '2' | '3' | '7' | 'custom'
  meterPhoto: boolean
  custodian: 'op' | 're'
  dhMaxDays: number
  earlyReturn: 'credit' | 'fixed'
  hireIn: boolean
  /** % — below it the Rental Manager approves a hire-in. */
  marginFloor: number
  trade: boolean
  tradeDiscount: number
  // Operators
  reassignApprover: 'rm' | 're' | 'wm'
  certMatch: 'block' | 'warn' | 'off'
  notifyCustomer: boolean
  multiMachine: 'off' | 'split'
  absence: 'deduct' | 'substitute' | 'none'
  timesheetApprover: 'rm' | 're'
  customerSignoff: boolean
  // Deposit and damage
  deposit: 'off' | 'optional' | 'mandatory'
  depositAmount: number
  beyondDeposit: boolean
  depositRefund: 'return' | 'invoice'
  damage: Record<string, 'AFFA' | 'Customer' | 'Insurance' | 'Case by case'>
  extraCharges: 'fm' | 'fmrm'
  // Contracts and billing
  cancelRule: 'none' | 'fixed' | 'terms'
  cancelAfter: 'bill' | 'advance'
  downtime: boolean
  fuelOut: boolean
  confirmBreakdown: boolean
  invoiceLayout: 'one' | 'split'
  fuel: 'affa' | 'billable'
  // Finance
  multiCurrency: boolean
  vat: boolean
  vatRate: number
  writeOff: boolean
  writeOffLimit: number
  creditBreach: 'block' | 'warn' | 'off'
  payroll: 'accounting' | 'full'
  expenseLimit: number
  /** Approval rules (AD03): the most each first approver may decide alone. */
  discountLimit: number
  rateLimit: number
  poLimit: number
  hireInLimit: number
  gmLimit: number
  creditNoteLimit: number
  creditRaiseLimit: number
  stockAdjLimit: number
  penaltyWaiverLimit: number
  depositWaiverPct: number
  salvageLimit: number
  // Workshop and stock
  /** Own workshop with mechanics (mechanic role, job timers, parts requests) — or outside repair only, where the Workshop Manager just logs the vendor's status. */
  ownWorkshop: boolean
  /** Mechanic part requests go straight to the store, or the Workshop Manager approves first. */
  partsApproval: 'store' | 'wm'
  /** A reported fault is given to a mechanic by the Workshop Manager, or automatically to the mechanic with the least open work (the Workshop Manager then only confirms). */
  jobAssign: 'manual' | 'auto'
  /** Extra work found during a repair needs Workshop Manager approval above this OMR amount. */
  extraWorkLimit: number
  opQc: boolean
  /** A machine counts as “near service” when its next service is this many engine hours away… */
  serviceNearHours: number
  /** …or this many days away. Reminders go out, and a hire that touches it is flagged. */
  serviceNearDays: number
  /** What assigning a near-service machine to a hire does: warn the user, or block it. An overdue machine is always blocked. */
  serviceNearAction: 'warn' | 'block'
  lowStock: number
  emergencyLimit: number
  /** Replace-or-keep review: flagged when a machine passes one of these. */
  reviewRepairs: number
  reviewDownDays: number
  reviewLoss: boolean
  // Users and access
  /** Who may add and edit users: Admin only, or Admin plus managers for their own team (Rental Manager → operators, Workshop Manager → mechanics). */
  userCreators: 'admin' | 'managers'
  /** A new user stays a draft until a second administrator confirms. */
  secondAdmin: boolean
  /** How operators and mechanics sign in to the app. */
  fieldSignIn: 'pin' | 'email'
  auditorRole: boolean
  // AI assistant
  assistant: 'off' | 'answers' | 'actions'
  assistantVoice: boolean
  // Working days: weekly days off (0 = Sunday … 6 = Saturday) and marked holidays
  weekOff: number[]
  holidays: Holiday[]
}

export type Holiday = { date: string; name: string }
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Why a date is not a working day, or null for a normal working day. */
export function nonWorking(s: Pick<Settings, 'weekOff' | 'holidays'>, date: string): string | null {
  const h = s.holidays.find(x => x.date === date)
  if (h) return h.name
  const dow = new Date(date + 'T00:00:00').getDay()
  return s.weekOff.includes(dow) ? 'Weekly day off' : null
}

export const DEFAULT_SETTINGS: Settings = {
  typeAffa: true, typeHired: true, typeCustomer: true, typeEquipment: true,
  meterInterval: '3', meterPhoto: true, custodian: 're', dhMaxDays: 30, earlyReturn: 'credit',
  hireIn: true, marginFloor: 15, trade: true, tradeDiscount: 15,
  reassignApprover: 'rm', certMatch: 'block', notifyCustomer: true, multiMachine: 'split', absence: 'substitute', timesheetApprover: 'rm', customerSignoff: true,
  deposit: 'optional', depositAmount: 500, beyondDeposit: false, depositRefund: 'invoice',
  damage: { 'Normal wear': 'AFFA', 'Routine repair': 'AFFA', 'External damage': 'Case by case', 'Lost parts': 'Customer', Misuse: 'Case by case', 'Engine failure': 'Case by case' },
  extraCharges: 'fm',
  cancelRule: 'terms', cancelAfter: 'advance', downtime: true, fuelOut: false, confirmBreakdown: false, invoiceLayout: 'one', fuel: 'affa',
  multiCurrency: false, vat: true, vatRate: 5, writeOff: true, writeOffLimit: 500, creditBreach: 'block', payroll: 'accounting', expenseLimit: 50,
  discountLimit: 250, rateLimit: 10, poLimit: 1000, hireInLimit: 1000, gmLimit: 50000,
  creditNoteLimit: 150, creditRaiseLimit: 2000, stockAdjLimit: 100, penaltyWaiverLimit: 300, depositWaiverPct: 50, salvageLimit: 500,
  ownWorkshop: true, partsApproval: 'store', jobAssign: 'manual', extraWorkLimit: 50, opQc: true, serviceNearHours: 50, serviceNearDays: 14, serviceNearAction: 'warn', lowStock: 5, emergencyLimit: 200,
  reviewRepairs: 8, reviewDownDays: 30, reviewLoss: true,
  userCreators: 'managers', secondAdmin: false, fieldSignIn: 'pin', auditorRole: true,
  assistant: 'actions', assistantVoice: false,
  weekOff: [5, 6],
  holidays: [{ date: '2027-01-06', name: 'Al Isra wal Miraj' }, { date: '2027-03-10', name: 'Eid al-Fitr' }, { date: '2027-03-11', name: 'Eid al-Fitr' }, { date: '2027-03-12', name: 'Eid al-Fitr' }, { date: '2027-05-17', name: 'Eid al-Adha' }, { date: '2027-05-18', name: 'Eid al-Adha' }, { date: '2027-05-19', name: 'Eid al-Adha' }, { date: '2027-06-07', name: 'Islamic New Year' }, { date: '2027-07-23', name: 'Renaissance Day' }, { date: '2027-08-15', name: 'Prophet’s Birthday' }, { date: '2027-11-18', name: 'National Day' }],
}

export const settingsStore = createStore<Settings>(DEFAULT_SETTINGS, 'settings')
export const useSettings = () => useStore(settingsStore)
export const setSettings = (patch: Partial<Settings>) => settingsStore.set(s => ({ ...s, ...patch }))

/** Every saved change, newest first: which settings changed, from when, why and who approved. */
export type SettingVersion = { v: number; date: string; what: string; by: string; reason: string }
export const versionStore = createStore<SettingVersion[]>([
  { v: 6, date: '05 Jan 2027', what: 'Meter interval Weekly → 3 days', by: 'Huda Al Kindi · approved Salim Al Harthy', reason: 'Two meter disputes in December.' },
  { v: 5, date: '17 Dec 2026', what: 'Fuel Billable → AFFA cost (D6)', by: 'Huda Al Kindi · approved Fatma Al Lawati', reason: 'Review meeting 2.' },
  { v: 4, date: '17 Dec 2026', what: 'Job card operator QC → On (D3)', by: 'Huda Al Kindi · approved Nasser Al Said', reason: 'Review meeting 1.' },
], 'settingVersions')

/** Roles a policy names, as written on screen. */
export const APPROVER: Partial<Record<Role, string>> = { rm: 'Rental Manager', re: 'Rental Executive', wm: 'Workshop Manager' }
export const intervalText = (i: Settings['meterInterval']) => (i === 'custom' ? 'custom dates' : i === '7' ? 'weekly' : `every ${i} days`)
