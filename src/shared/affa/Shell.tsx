import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Building2, Truck, FileText, Wallet, CheckSquare, ShieldAlert, BarChart3, Users, Inbox,
  CalendarRange, HardHat, Clock3, Undo2, Receipt, UserRound, PlusCircle, ClipboardList, Send, Gauge,
  Wrench, KanbanSquare, History, CalendarClock, Cog, Recycle, FileSearch, ShoppingCart, PackageCheck,
  Boxes, ArrowLeftRight, Banknote, BookOpen, Landmark, Percent, PiggyBank, LockKeyhole, Settings2,
  Database, PackagePlus, ScrollText, Search, Bell, ChevronDown, Menu, PanelLeftClose, Languages, Check, ArrowLeft,
  CalendarDays, CircleCheck, Info, TriangleAlert, LogOut, X, Repeat2,
  Activity, TrendingUp, HandCoins, ClipboardCheck, Contact, RotateCcw, Eye, Lock, Crosshair,
} from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { usePerms } from './permissions'
import { watchTables } from './stackTables'
import { useAffa, canOpen, ROLE_HOME, ROLE_LABEL, ROUTE_SCREENS, type Role, type ScreenKey } from './context'
import { Avatar } from './ui'
import { useBoard } from './jobBoard'
import { useSvcReqs } from './serviceFlow'
import { FocusDock, FocusRail, useFocusTotal, useFocus } from './focus'
import { useNotifications, markRead } from './notifications'
import { useSettings } from './settings'
import { resetDemo, useStore } from './store'
import { useApprovals, inboxCount, gmDoneStore } from './approvals'
import { useVehicles, useCustomers, useSuppliers } from './registry'
import { usePeople, ROLE_NAMES } from './people'
import { ORDER_ROWS } from './rentalData'
import { useParts } from './parts'
import { AssistantButton } from './assistant'
import { ThemeToggle } from './theme'
import { InstallButton } from './pwa'
import { ContactHost } from './actions'
import { COMPANY_TREE, accessFor, canUse, homeScope, loadScope, saveScope, scopeLabel, type Scope } from './scope'

type NavItem = { key: string; en: string; ar: string; Icon: React.ComponentType<{ className?: string }>; to?: ScreenKey; badge?: number; focus?: string }

const NAV: Record<Role, NavItem[]> = {
  gm: [
    { key: 'overview', en: 'Overview', ar: 'نظرة عامة', Icon: LayoutDashboard, to: 'G06' },
    { key: 'companies', en: 'Companies & branches', ar: 'الشركات والفروع', Icon: Building2, to: 'G02' },
    { key: 'fleet', en: 'Fleet', ar: 'الأسطول', Icon: Truck, to: 'G03' },
    { key: 'health', en: 'Fleet health', ar: 'صحة الأسطول', Icon: Activity, to: 'W09' },
    { key: 'contracts', en: 'Contracts', ar: 'العقود', Icon: FileText, to: 'R08' },
    { key: 'profit', en: 'Profitability', ar: 'الربحية', Icon: TrendingUp, to: 'G07' },
    { key: 'finance', en: 'Finance', ar: 'المالية', Icon: Wallet, to: 'F01' },
    { key: 'risks', en: 'Risks', ar: 'المخاطر', Icon: ShieldAlert, to: 'G05' },
    { key: 'reports', en: 'Reports', ar: 'التقارير', Icon: BarChart3, to: 'F12' },
    { key: 'policy', en: 'Policy settings', ar: 'إعدادات السياسات', Icon: Settings2, to: 'AD05' },
  ],
  rm: [
    { key: 'dashboard', en: 'Rental dashboard', ar: 'لوحة التأجير', Icon: LayoutDashboard, to: 'R01' },
    { key: 'team', en: 'Team', ar: 'الفريق', Icon: Users, to: 'R02' },
    { key: 'enquiries', en: 'Enquiries', ar: 'الاستفسارات', Icon: Inbox, to: 'R05' },
    { key: 'contracts', en: 'Formal contracts', ar: 'العقود الرسمية', Icon: FileText, to: 'R08', focus: 'formal' },
    { key: 'direct', en: 'Direct hiring', ar: 'التأجير المباشر', Icon: Truck, to: 'R08', focus: 'direct' },
    { key: 'calendar', en: 'Allocation calendar', ar: 'تقويم التخصيص', Icon: CalendarRange, to: 'R10' },
    { key: 'fleet', en: 'Fleet', ar: 'الأسطول', Icon: Truck, to: 'G03' },
    { key: 'customers', en: 'Customers', ar: 'العملاء', Icon: UserRound, to: 'R03' },
    { key: 'operators', en: 'Operators', ar: 'المشغلون', Icon: HardHat, to: 'R11' },
    { key: 'timesheets', en: 'Timesheets', ar: 'سجلات الدوام', Icon: Clock3, to: 'R12' },
    { key: 'returns', en: 'Returns', ar: 'المرتجعات', Icon: Undo2, to: 'R20' },
    { key: 'billing', en: 'Billing exceptions', ar: 'استثناءات الفوترة', Icon: Receipt, to: 'R22' },
  ],
  re: [
    { key: 'mywork', en: 'My work', ar: 'عملي', Icon: LayoutDashboard, to: 'R04' },
    { key: 'customers', en: 'Customers', ar: 'العملاء', Icon: UserRound, to: 'R03' },
    { key: 'enquiries', en: 'Enquiries & quotes', ar: 'الاستفسارات والعروض', Icon: Inbox, to: 'R05' },
    { key: 'contracts', en: 'Formal contracts', ar: 'العقود الرسمية', Icon: FileText, to: 'R08', focus: 'formal' },
    { key: 'direct', en: 'Direct hiring', ar: 'التأجير المباشر', Icon: Truck, to: 'R08', focus: 'direct' },
    { key: 'dispatch', en: 'Dispatch', ar: 'الإرسال', Icon: Send, to: 'R14' },
    { key: 'timesheets', en: 'Timesheets', ar: 'سجلات الدوام', Icon: Clock3, to: 'R12' },
    { key: 'meter', en: 'Meter readings', ar: 'قراءات العداد', Icon: Gauge, to: 'R15' },
    { key: 'returns', en: 'Returns', ar: 'المرتجعات', Icon: Undo2, to: 'R20' },
    { key: 'expenses', en: 'Expense claims', ar: 'مطالبات المصروفات', Icon: HandCoins, to: 'F15' },
  ],
  wm: [
    { key: 'dashboard', en: 'Workshop dashboard', ar: 'لوحة الورشة', Icon: LayoutDashboard, to: 'W01' },
    { key: 'board', en: 'Job board', ar: 'لوحة المهام', Icon: KanbanSquare, to: 'W03' },
    { key: 'mechanics', en: 'Mechanics', ar: 'الميكانيكيون', Icon: Users, to: 'W05' },
    { key: 'history', en: 'Vehicle history', ar: 'سجل المركبات', Icon: History, to: 'W08' },
    { key: 'health', en: 'Fleet health', ar: 'صحة الأسطول', Icon: Activity, to: 'W09' },
    { key: 'pm', en: 'Preventive maintenance', ar: 'الصيانة الوقائية', Icon: CalendarClock, to: 'W10', badge: 5 },
    { key: 'parts', en: 'Spare parts', ar: 'قطع الغيار', Icon: Cog, to: 'ST01' },
    { key: 'partreq', en: 'Part requests', ar: 'طلبات القطع', Icon: PackagePlus, to: 'P10' },
    { key: 'scrap', en: 'Scrap', ar: 'الخردة', Icon: Recycle, to: 'S02' },
    { key: 'expenses', en: 'Expense claims', ar: 'مطالبات المصروفات', Icon: HandCoins, to: 'F15' },
  ],
  ps: [
    { key: 'dashboard', en: 'Purchase & store', ar: 'المشتريات والمخزن', Icon: LayoutDashboard, to: 'P01' },
    { key: 'partreq', en: 'Part requests', ar: 'طلبات القطع', Icon: PackagePlus, to: 'P10' },
    { key: 'requisitions', en: 'Requisitions', ar: 'طلبات الشراء', Icon: FileSearch, to: 'P02' },
    { key: 'po', en: 'Purchase orders', ar: 'أوامر الشراء', Icon: ShoppingCart, to: 'P06' },
    { key: 'suppliers', en: 'Suppliers', ar: 'الموردون', Icon: Contact, to: 'P09' },
    { key: 'grn', en: 'Goods received', ar: 'البضائع المستلمة', Icon: PackageCheck, to: 'P08' },
    { key: 'stock', en: 'Stock', ar: 'المخزون', Icon: Boxes, to: 'ST01' },
    { key: 'count', en: 'Stock count', ar: 'جرد المخزون', Icon: ClipboardCheck, to: 'ST06' },
    { key: 'transfers', en: 'Transfers', ar: 'التحويلات', Icon: ArrowLeftRight, to: 'ST05' },
    { key: 'scrap', en: 'Scrap inventory', ar: 'مخزون الخردة', Icon: Recycle, to: 'S02' },
  ],
  fm: [
    { key: 'dashboard', en: 'Finance dashboard', ar: 'اللوحة المالية', Icon: LayoutDashboard, to: 'F01' },
    { key: 'billing', en: 'Billing queue', ar: 'قائمة الفوترة', Icon: Receipt, to: 'F02' },
    { key: 'paydue', en: 'Payments due', ar: 'المدفوعات المستحقة', Icon: Banknote, to: 'F16' },
    { key: 'invoices', en: 'Invoices', ar: 'الفواتير', Icon: FileText, to: 'F03' },
    { key: 'ar', en: 'Receivables', ar: 'الذمم المدينة', Icon: Banknote, to: 'F04' },
    { key: 'ap', en: 'Payables', ar: 'الذمم الدائنة', Icon: Wallet, to: 'F05' },
    { key: 'cash', en: 'Cash & bank', ar: 'النقد والبنك', Icon: Landmark, to: 'F06' },
    { key: 'ledger', en: 'Ledger', ar: 'دفتر الأستاذ', Icon: BookOpen, to: 'F07' },
    { key: 'assets', en: 'Fixed assets', ar: 'الأصول الثابتة', Icon: Truck, to: 'F08' },
    { key: 'tax', en: 'Tax (Oman VAT)', ar: 'الضريبة', Icon: Percent, to: 'F09' },
    { key: 'payroll', en: 'Payroll accounting', ar: 'محاسبة الرواتب', Icon: Users, to: 'F14' },
    { key: 'expenses', en: 'Expense claims', ar: 'مطالبات المصروفات', Icon: HandCoins, to: 'F15' },
    { key: 'budgets', en: 'Budgets', ar: 'الميزانيات', Icon: PiggyBank, to: 'F11' },
    { key: 'profit', en: 'Profitability', ar: 'الربحية', Icon: TrendingUp, to: 'G07' },
    { key: 'reports', en: 'Reports', ar: 'التقارير', Icon: BarChart3, to: 'F12' },
    { key: 'close', en: 'Period close', ar: 'إقفال الفترة', Icon: LockKeyhole, to: 'F13' },
  ],
  admin: [
    { key: 'companies', en: 'Companies & branches', ar: 'الشركات والفروع', Icon: Building2, to: 'G02' },
    { key: 'users', en: 'Users & roles', ar: 'المستخدمون والأدوار', Icon: Users, to: 'AD02' },
    { key: 'rules', en: 'Approval rules', ar: 'قواعد الموافقة', Icon: CheckSquare, to: 'AD03' },
    { key: 'fleet', en: 'Vehicles', ar: 'المركبات', Icon: Truck, to: 'G03' },
    { key: 'customers', en: 'Customers', ar: 'العملاء', Icon: UserRound, to: 'R03' },
    { key: 'suppliers', en: 'Suppliers', ar: 'الموردون', Icon: Contact, to: 'P09' },
    { key: 'master', en: 'Master data & rates', ar: 'البيانات والأسعار', Icon: Database, to: 'AD04' },
    { key: 'policy', en: 'Policy settings', ar: 'إعدادات السياسات', Icon: Settings2, to: 'AD05' },
    { key: 'audit', en: 'Audit', ar: 'التدقيق', Icon: ScrollText, to: 'AD06' },
    { key: 'migration', en: 'Migration status', ar: 'حالة الترحيل', Icon: Repeat2, to: 'AD07' },
  ],
  aud: [
    { key: 'reports', en: 'Reports', ar: 'التقارير', Icon: BarChart3, to: 'F12' },
    { key: 'ledger', en: 'Ledger', ar: 'دفتر الأستاذ', Icon: BookOpen, to: 'F07' },
    { key: 'invoices', en: 'Invoices', ar: 'الفواتير', Icon: FileText, to: 'F03' },
    { key: 'ar', en: 'Receivables', ar: 'الذمم المدينة', Icon: Banknote, to: 'F04' },
    { key: 'ap', en: 'Payables', ar: 'الذمم الدائنة', Icon: Wallet, to: 'F05' },
    { key: 'cash', en: 'Cash & bank', ar: 'النقد والبنك', Icon: Landmark, to: 'F06' },
    { key: 'assets', en: 'Fixed assets', ar: 'الأصول الثابتة', Icon: Truck, to: 'F08' },
    { key: 'tax', en: 'Tax (Oman VAT)', ar: 'الضريبة', Icon: Percent, to: 'F09' },
    { key: 'payroll', en: 'Payroll accounting', ar: 'محاسبة الرواتب', Icon: Users, to: 'F14' },
    { key: 'expenses', en: 'Expense claims', ar: 'مطالبات المصروفات', Icon: HandCoins, to: 'F15' },
    { key: 'close', en: 'Period close', ar: 'إقفال الفترة', Icon: LockKeyhole, to: 'F13' },
    { key: 'audit', en: 'Audit trail', ar: 'سجل التدقيق', Icon: ScrollText, to: 'AD06' },
  ],
  op: [
    { key: 'home', en: 'My work', ar: 'عملي', Icon: LayoutDashboard, to: 'OP01' },
    { key: 'timesheets', en: 'My timesheets', ar: 'سجلات دوامي', Icon: Clock3, to: 'OP02' },
    { key: 'issues', en: 'Issues I reported', ar: 'المشكلات المبلغ عنها', Icon: TriangleAlert, to: 'OP03' },
    { key: 'history', en: 'My history', ar: 'سجلي', Icon: History, to: 'HS01' },
  ],
  mech: [
    { key: 'home', en: 'My jobs', ar: 'مهامي', Icon: LayoutDashboard, to: 'MC01' },
    { key: 'parts', en: 'Parts requests', ar: 'طلبات القطع', Icon: Cog, to: 'MC03' },
    { key: 'hours', en: 'My hours', ar: 'ساعاتي', Icon: Clock3, to: 'MC04' },
    { key: 'history', en: 'My history', ar: 'سجلي', Icon: History, to: 'HS01' },
  ],
}

for (const r of Object.keys(NAV) as Role[]) NAV[r].splice(1, 0, { key: 'mycal', en: 'Calendar', ar: 'التقويم', Icon: CalendarDays, to: 'CAL' })
for (const r of Object.keys(NAV) as Role[]) NAV[r].splice(1, 0, { key: 'focus', en: 'Focus Point', ar: 'نقطة التركيز', Icon: Crosshair, to: 'FP01' })

const addAfter = (r: Role, key: string, item: NavItem) => { const i = NAV[r].findIndex(x => x.key === key); NAV[r].splice(i < 0 ? NAV[r].length : i + 1, 0, item) }
const SUPPLIERS: NavItem = { key: 'suppliers', en: 'Suppliers', ar: 'الموردون', Icon: Contact, to: 'P09' }
addAfter('rm', 'customers', SUPPLIERS)
addAfter('re', 'customers', SUPPLIERS)
addAfter('wm', 'parts', SUPPLIERS)
addAfter('re', 'dispatch', NAV.rm.find(x => x.key === 'operators')!)

type Hit = { id: string; sub: string; to: ScreenKey; focus?: string; tab?: string }
/** Records that live only on their own screen. */
const FIXED: { group: string; items: Hit[] }[] = [
  { group: 'Invoices', items: [{ id: 'INV-2027-0298', sub: 'Duqm Marine Works · Draft amendment', to: 'F10' }, { id: 'INV-2026-1201', sub: 'Duqm Marine Works · 21 days late', to: 'F03' }] },
  { group: 'Jobs', items: [{ id: 'JOB-0092', sub: 'EX-024 hydraulic leak · on-site', to: 'W14', focus: 'JOB-0092' }, { id: 'JOB-0086', sub: 'CR-012 boom slew bearing · workshop', to: 'W14', focus: 'JOB-0086' }] },
  { group: 'Purchase orders', items: [{ id: 'PO-0217', sub: 'Gulf Hydraulics LLC · partially received', to: 'P06', focus: 'PO-0217' }, { id: 'PO-0215', sub: 'Track tensioner spring · overdue', to: 'P06', focus: 'PO-0215' }] },
]
function useSearch(role: Role, q: string) {
  const vehicles = useVehicles(), customers = useCustomers(), suppliers = useSuppliers(), people = usePeople(), parts = useParts()
  const groups: { group: string; items: Hit[] }[] = [
    { group: 'Screens', items: q ? NAV[role].filter(n => n.to).map(n => ({ id: n.en, sub: 'Open page', to: n.to!, focus: n.focus })) : [] },
    { group: 'Vehicles', items: vehicles.map(v => ({ id: v.id, sub: `${v.name} · ${v.where}`, to: 'V01' as ScreenKey, focus: v.id })) },
    { group: 'Contracts & hires', items: ORDER_ROWS.map(o => ({ id: o.id, sub: `${o.customer} · ${o.site}`, to: 'R08' as ScreenKey })).map(h => (h.id === 'CT-2027-0142' ? { ...h, to: 'R19' as ScreenKey } : h)) },
    { group: 'Customers', items: customers.map(c => ({ id: c.name, sub: `${c.id} · ${c.cr} · ${c.city}`, to: 'CU01' as ScreenKey, focus: `customer:${c.id}` })) },
    { group: 'Suppliers', items: suppliers.map(x => ({ id: x.name, sub: `${x.id} · ${x.kind}`, to: 'CU01' as ScreenKey, focus: `supplier:${x.id}` })) },
    ...FIXED,
    { group: 'Parts', items: parts.map(x => ({ id: x.no, sub: `${x.name} · ${x.qty} on hand`, to: 'ST01' as ScreenKey, focus: x.no })) },
    { group: 'People', items: people.map(x => ({ id: x.name, sub: `${ROLE_NAMES[x.role]} · ${x.branch}`, to: 'CU01' as ScreenKey, focus: `employee:${x.id}` })) },
  ]
  const t = q.trim().toLowerCase()
  return groups.map(g => ({ ...g, items: g.items.filter(i => canOpen(role, i.to) && (!t || (i.id + ' ' + i.sub).toLowerCase().includes(t))).slice(0, t ? 5 : 2) })).filter(g => g.items.length)
}

/** Shown instead of a screen the role may not open (typed address, old link). */
export function Denied({ role }: { role: Role }) {
  const ctx = useAffa()
  return (
    <Shell role={role} active="">
      <div className="mx-auto mt-16 max-w-md rounded-[20px] border border-line bg-card p-8 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-page text-muted"><Lock className="h-6 w-6" /></span>
        <h1 className="mt-4 text-[20px] font-semibold">You don’t have access to this page</h1>
        <p className="mt-2 text-[14px] text-muted">Your role is {ROLE_LABEL[role].en}. An administrator can change your role in Users & roles.</p>
        <button onClick={() => ctx.navigate(ROLE_HOME[role])} className="mt-5 h-10 rounded-[10px] bg-primary px-4 text-[14px] font-medium text-white">Go to my home page</button>
      </div>
    </Shell>
  )
}

export function Shell({ role: roleProp, active, context, children, title }: { role: Role; active: string; context?: string; children: React.ReactNode; title?: string }) {
  const ctx = useAffa()
  const role = ctx.role ?? roleProp
  const ar = ctx.lang === 'ar'
  const [collapsed, setCollapsed] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const me = ROLE_LABEL[role]
  useEffect(() => { const m = document.querySelector('main'); return m ? watchTables(m as HTMLElement) : undefined }, [])

  // Highlight the item for this page and focus; items sharing a page (Contracts / Direct hires) are told apart by focus.
  const here = ROUTE_SCREENS[useLocation().pathname]
  const st = useSettings()
  // Outside-repair companies have no mechanics: hide their page and the Mechanic role.
  const reqs = useApprovals()
  const gmDone = useStore(gmDoneStore)
  const waiting = inboxCount(role, reqs, gmDone, ctx.flags)
  const jobs = useBoard().all.length
  const focusTotal = useFocusTotal(role)
  usePerms()
  const items = NAV[role].filter(i => (st.ownWorkshop || i.key !== 'mechanics') && (!i.to || canOpen(role, i.to))).map(i => (i.key === 'focus' ? { ...i, badge: focusTotal || undefined } : i.key === 'approvals' ? { ...i, badge: waiting || undefined } : i.key === 'board' ? { ...i, badge: jobs || undefined } : i.key === 'timesheets' && role === 'rm' ? { ...i, badge: ctx.flags.timesheetApproved ? 27 : 28 } : i))
  // Auditors read everything in their scope and change nothing: stop any button that would save.
  const readOnly = role === 'aud' ? (e: React.MouseEvent) => {
    const b = (e.target as HTMLElement).closest('button')
    if (!b || b.disabled) return
    const t = (b.textContent ?? '').trim(), v = b.dataset.variant
    const reads = /^(open|view|see|export|print|download|cancel|close|back|clear|next|previous|all|run|trace)/i.test(t)
    const writes = (v === 'primary' || v === 'danger' || v === 'success') || /^(new|add|edit|approve|reject|post|record|match|reconcile|send|lock|reopen|request|create|import|write|change|amend|replace|extend|cancel line|early return|return|dispose|log|run depreciation|upload|call)/i.test(t)
    if (writes && !(reads && !/^(run dep|cancel (line|draft))/i.test(t))) { e.preventDefault(); e.stopPropagation(); ctx.toast('Auditors have read-only access. Ask the Finance Manager to make this change.', 'warn') }
  } : undefined
  const activeKey = items.find(i => i.to === here && i.focus && i.focus === ctx.focus)?.key
    ?? (items.some(i => i.key === active && (!i.focus || i.to !== here || !ctx.focus)) ? active : items.find(i => i.to === here && !i.focus)?.key ?? active)

  const go = (it: NavItem) => {
    setMobileNav(false)
    if (it.to) ctx.navigate(it.to, it.focus ? { focus: it.focus } : undefined)
    else ctx.toast(`${it.en} opens its list view — outside this prototype’s screens.`, 'info')
  }

  const sidebar = (
    <aside className={`flex h-full flex-col border-e border-line bg-card transition-[width] duration-200 ease-out ${collapsed ? 'w-[76px]' : 'w-[248px]'}`}>
      <div className="flex h-16 shrink-0 items-center gap-2.5 px-5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br from-[#10B981] to-[#047857] text-[13px] font-bold tracking-tight text-white shadow-sm">AF</span>
        {!collapsed && <span className="text-[17px] font-semibold tracking-tight">AAFA SMART</span>}
      </div>
      <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {items.map(it => {
          const on = it.key === activeKey
          return (
            <button
              key={it.key}
              onClick={() => go(it)}
              title={collapsed ? it.en : undefined}
              aria-current={on ? 'page' : undefined}
              className={`relative flex h-11 w-full items-center gap-3 rounded-[14px] px-3 text-[14px] font-medium transition-colors ${on ? 'bg-primary font-semibold text-white shadow-md shadow-primary/30' : 'text-muted hover:bg-page hover:text-ink'}`}
            >
              <it.Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{ar ? it.ar : it.en}</span>}
              {!collapsed && it.badge !== undefined && (
                <span className={`ms-auto rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${on ? 'bg-white text-[#047857]' : 'bg-page text-ink'}`}>{it.badge}</span>
              )}
            </button>
          )
        })}
      </nav>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2.5 rounded-[12px] bg-page p-2.5">
          <Avatar who={me.personKey} size={36} />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">{me.person}</p>
              <p className="truncate text-[11px] text-muted">{ar ? me.ar : me.en} · {me.company}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  )

  return (
    <div dir={ar ? 'rtl' : 'ltr'} className="flex h-dvh w-full overflow-hidden bg-page text-ink">
      <div className="hidden h-full shrink-0 lg:block">{sidebar}</div>
      <AnimatePresence>
        {mobileNav && (
          <motion.div className="fixed inset-0 z-40 flex lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobileNav(false)} />
            <motion.div className="relative h-full" initial={{ x: ar ? 40 : -40 }} animate={{ x: 0 }} exit={{ x: ar ? 40 : -40 }} transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}>{sidebar}</motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar role={role} context={ctx.scope ? scopeLabel(ctx.scope) : context ?? me.company} onMenu={() => setMobileNav(true)} onCollapse={() => setCollapsed(c => !c)} />
        {role === 'aud' && <p className="flex shrink-0 items-center gap-2 border-b border-line bg-fleet-tint px-4 py-2 text-[13px] text-fleet sm:px-6 lg:px-8"><Eye className="h-4 w-4" />Read-only access for audit. You can open, trace and export; nothing can be changed.</p>}
        <div className="flex min-h-0 flex-1">
        <main className="relative min-h-0 min-w-0 flex-1 overflow-y-auto" onClickCapture={readOnly}>
          <div className="mx-auto w-full max-w-[1560px] px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-6">{children}</div>
        </main>
        <FocusRail role={role} hide={here === 'FP01' || role === 'aud'} />
        </div>
      </div>
      <FocusDock role={role} hide={here === 'FP01' || role === 'aud'} />
      <Toast />
      <ContactHost />
    </div>
  )
}

function TopBar({ role, context, onMenu, onCollapse }: { role: Role; context: string; onMenu: () => void; onCollapse: () => void }) {
  const st = useSettings()
  const ctx = useAffa()
  const ar = ctx.lang === 'ar'
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<null | 'search' | 'ctx' | 'me' | 'bell'>(null)
  const [mSearch, setMSearch] = useState(false)
  const sref = useRef<HTMLInputElement>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  const results = useSearch(role, q)
  const reqs = useApprovals()
  const gmDone = useStore(gmDoneStore)
  const waiting = inboxCount(role, reqs, gmDone, ctx.flags)
  const me = ROLE_LABEL[role].person
  const field = role === 'op' || role === 'mech'
  const approves = !field && role !== 'admin' && role !== 'aud'
  const { total: focusTotal, counts: focusCounts } = useFocus(role)
  const focusEmergency = focusCounts.emergency > 0
  const { notes, unread, read } = useNotifications(role)
  const latest = [...notes.filter(n => !read.includes(n.id)), ...notes.filter(n => read.includes(n.id))].slice(0, 6)

  return (
    <header ref={ref} className="relative z-30 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-card/90 px-4 backdrop-blur sm:gap-3 sm:px-6 lg:px-8">
      <button onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 text-muted hover:bg-page lg:hidden"><Menu className="h-5 w-5" /></button>
      <button onClick={onCollapse} aria-label="Collapse sidebar" className="hidden rounded-lg p-2 text-muted hover:bg-page lg:block"><PanelLeftClose className="h-5 w-5 rtl:rotate-180" /></button>

      {!field && <button onClick={() => { setMSearch(true); setTimeout(() => sref.current?.focus(), 30) }} aria-label="Search" className="grid h-10 w-10 place-items-center rounded-[12px] text-muted hover:bg-page md:hidden"><Search className="h-5 w-5" /></button>}
      <div className={`min-w-0 flex-1 md:max-w-[440px] md:shrink lg:max-w-[240px] 2xl:max-w-[440px] ${mSearch ? 'absolute inset-x-3 top-3 z-20 flex items-center gap-2 rounded-[14px] bg-card md:static' : 'hidden md:block'} ${field ? 'invisible' : ''} relative`}>
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          ref={sref}
          value={q}
          onChange={e => setQ(e.target.value)}
          onFocus={() => setOpen('search')}
          onBlur={() => setTimeout(() => setMSearch(false), 200)}
          placeholder={ar ? 'ابحث عن مركبة، عقد، عميل، فاتورة، مهمة…' : 'Search vehicle, contract, customer, invoice, job…'}
          className="h-10 w-full rounded-[12px] border border-border bg-page ps-9 pe-3 text-[14px] outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-primary focus:bg-card focus:ring-4 focus:ring-primary/10"
        />
        <Dropdown open={open === 'search'} className="start-0 max-h-[70vh] w-[min(440px,90vw)] overflow-y-auto">
          {results.length === 0 ? (
            <p className="p-4 text-[13px] text-muted">No records match “{q}” in your scope.</p>
          ) : results.map(g => (
            <div key={g.group} className="border-b border-line p-2 last:border-b-0">
              <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-faint">{g.group}</p>
              {g.items.map(i => (
                <button key={i.id} onClick={() => { setOpen(null); setQ(''); ctx.navigate(i.to, { focus: i.focus }) }} className="flex w-full flex-col items-start rounded-lg px-2 py-1.5 text-start hover:bg-page">
                  <span className="text-[13px] font-semibold">{i.id}</span>
                  <span className="text-[12px] text-muted">{i.sub}</span>
                </button>
              ))}
            </div>
          ))}
          <p className="bg-page px-4 py-2 text-[11px] text-muted">Results limited to records your role may see.</p>
        </Dropdown>
      </div>

      <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="relative hidden md:block">
          <button onClick={() => setOpen(open === 'ctx' ? null : 'ctx')} className="flex h-10 items-center gap-2 rounded-[12px] border border-border bg-card px-3 text-[13px] font-medium hover:bg-page">
            <Building2 className="h-4 w-4 text-primary" />
            <span className="max-w-[120px] truncate lg:max-w-[150px] xl:max-w-[220px]">{context}</span>
            <ChevronDown className="h-4 w-4 text-muted" />
          </button>
          <Dropdown open={open === 'ctx'} className="end-0 w-80 p-2">
            <CompanyPicker role={role} onDone={() => setOpen(null)} />
          </Dropdown>
        </div>
        <button className="hidden h-10 items-center gap-2 rounded-[12px] border border-border bg-card px-3 text-[13px] font-medium hover:bg-page xl:flex">
          <CalendarDays className="h-4 w-4 text-muted" />1–31 Jan 2027
        </button>
        <button onClick={() => ctx.navigate('FP01')} aria-label="Focus Point" title="Focus Point" className="relative hidden h-10 items-center gap-1.5 rounded-[12px] border border-border bg-card px-3 text-[13px] font-medium hover:bg-page md:flex">
          <Crosshair className="h-4 w-4 text-primary" /><span className="hidden lg:inline">Focus</span>{focusTotal > 0 && <span className={`rounded-full px-1.5 text-[11px] font-semibold text-white ${focusEmergency ? 'bg-alert' : 'bg-primary'}`}>{focusTotal > 99 ? '99+' : focusTotal}</span>}
        </button>
        <div className="relative">
          <button onClick={() => setOpen(open === 'bell' ? null : 'bell')} aria-label="Notifications" className="relative grid h-10 w-10 place-items-center rounded-[12px] text-muted hover:bg-page">
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute end-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-alert px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-card">{unread > 99 ? '99+' : unread}</span>}
          </button>
          <Dropdown open={open === 'bell'} className="end-0 w-[min(380px,calc(100vw-1.5rem))] p-0">
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <p className="me-auto text-[14px] font-semibold">Notifications {unread > 0 && <span className="ms-1 rounded-full bg-alert-tint px-2 py-0.5 text-[11px] font-semibold text-alert-ink">{unread} new</span>}</p>
              {unread > 0 && <button onClick={() => markRead(notes.map(n => n.id))} className="text-[12px] font-medium text-primary hover:underline">Mark all read</button>}
            </div>
            <div className="max-h-[min(420px,60vh)] overflow-y-auto p-1.5">
              {latest.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">Nothing new.</p>}
              {latest.map(n => {
                const isRead = read.includes(n.id)
                return (
                  <button key={n.id} onClick={() => { markRead([n.id]); setOpen(null); ctx.navigate(n.to, n.opts) }} className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-start hover:bg-page">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isRead ? 'bg-transparent' : 'bg-primary'}`} />
                    <span className="min-w-0 flex-1"><span className={`block text-[13px] leading-5 ${isRead ? 'text-muted' : 'font-medium'}`}>{n.title}</span><span className="block text-[11px] text-faint">{n.when}</span></span>
                  </button>
                )
              })}
            </div>
            <button onClick={() => { setOpen(null); ctx.navigate('NT01') }} className="flex w-full items-center justify-center gap-1.5 border-t border-line px-4 py-3 text-[13px] font-semibold text-primary hover:bg-page">View all notifications ({notes.length})</button>
          </Dropdown>
        </div>
        {!field && role !== 'aud' && <AssistantButton role={role} />}
        <ThemeToggle label={false} />
        <button onClick={() => ctx.setLang(ar ? 'en' : 'ar')} className="flex h-10 items-center gap-1 rounded-[12px] border border-border px-2.5 text-[12px] font-semibold" aria-label="Switch language">
          <Languages className="h-4 w-4 text-muted" />
          <span className={!ar ? 'text-primary' : 'text-faint'}>EN</span><span className="text-faint">|</span><span className={ar ? 'text-primary' : 'text-faint'}>عربي</span>
        </button>
        <div className="relative">
          <button onClick={() => setOpen(open === 'me' ? null : 'me')} aria-label="Account and role switcher" className="flex items-center gap-1 rounded-full p-0.5 hover:bg-page">
            <Avatar who={ROLE_LABEL[role].personKey} size={36} />
            <ChevronDown className="hidden h-4 w-4 text-muted sm:block" />
          </button>
          <Dropdown open={open === 'me'} className="end-0 max-h-[80vh] w-72 overflow-y-auto p-2">
            <button onClick={() => { setOpen(null); ctx.navigate('PROFILE') }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start hover:bg-page">
              <UserRound className="h-4 w-4 text-muted" />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium">My profile</span>
                <span className="block truncate text-[11px] text-muted">{ROLE_LABEL[role].person}</span>
              </span>
            </button>
            <div className="my-1 border-t border-line" />
            <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-faint">Preview as role</p>
            {(Object.keys(ROLE_LABEL) as Role[]).filter(r => (st.ownWorkshop || r !== 'mech') && (st.auditorRole || r !== 'aud')).map(r => (
              <button key={r} onClick={() => { setOpen(null); ctx.setScope?.(loadScope(r) ?? homeScope(r)); if (ctx.signIn) ctx.signIn(r); else { ctx.setRole(r); ctx.navigate(ROLE_HOME[r]) } }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start hover:bg-page">
                <Avatar who={ROLE_LABEL[r].personKey} size={28} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium">{ROLE_LABEL[r].en}</span>
                  <span className="block truncate text-[11px] text-muted">{ROLE_LABEL[r].person}</span>
                </span>
                {r === role && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))}
            <p className="mt-1 border-t border-line px-2.5 pt-2 text-[11px] leading-4 text-muted">Previewing a role never grants its approval limits to you.</p>
            <InstallButton className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium text-primary hover:bg-page" />
            <button onClick={() => { if (window.confirm('Reset all sample data? Everything you added or changed in this browser is removed.')) resetDemo() }} className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-muted hover:bg-page hover:text-ink"><RotateCcw className="h-4 w-4" />Reset demo data</button>
            <button onClick={() => { setOpen(null); ctx.signOut?.() }} className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-muted hover:bg-page hover:text-ink"><LogOut className="h-4 w-4" />Sign out</button>
          </Dropdown>
        </div>
      </div>
    </header>
  )
}

function CompanyPicker({ role, onDone }: { role: Role; onDone: () => void }) {
  const ctx = useAffa()
  const access = accessFor(role)
  const current = ctx.scope ?? homeScope(role)
  const same = (s: Scope) => s.company === current.company && s.branch === current.branch
  const pick = (s: Scope) => {
    if (!canUse(role, s)) { ctx.toast('You don’t have access to that company or branch. Ask an administrator to extend your scope.', 'warn'); return }
    ctx.setScope?.(s)
    saveScope(role, s)
    onDone()
    ctx.toast(`Now working in ${scopeLabel(s)}. Approval limits stay with your user, not the company.`, 'info')
  }
  const Row = ({ s, label, indent }: { s: Scope; label: string; indent?: boolean }) => {
    const ok = canUse(role, s)
    return (
      <button
        onClick={() => pick(s)}
        disabled={!ok}
        className={`flex w-full items-center justify-between gap-2 rounded-lg py-2 text-start text-[13px] ${indent ? 'ps-7 pe-2.5' : 'px-2.5 font-medium'} ${ok ? 'hover:bg-page' : 'cursor-not-allowed text-faint'}`}
      >
        <span className="truncate">{label}</span>
        {same(s) ? <Check className="h-4 w-4 shrink-0 text-primary" /> : !ok ? <LockKeyhole className="h-3.5 w-3.5 shrink-0" /> : null}
      </button>
    )
  }
  return (
    <div>
      {access.all && <Row s={{ company: null, branch: null }} label="All companies (consolidated)" />}
      {COMPANY_TREE.map(c => (
        <div key={c.company} className="border-t border-line pt-1 first:border-t-0">
          <Row s={{ company: c.company, branch: null }} label={`${c.company} · All branches`} />
          {c.branches.map(b => <Row key={b} s={{ company: c.company, branch: b }} label={b} indent />)}
        </div>
      ))}
      <p className="mt-1 border-t border-line px-2.5 pt-2 text-[11px] leading-4 text-muted">
        {access.mustPickCompany ? 'Finance works one company at a time — a company is always selected. ' : ''}Switching company never changes your approval limits.
      </p>
    </div>
  )
}

function Dropdown({ open, children, className = '' }: { open: boolean; children: React.ReactNode; className?: string }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
          className={`absolute top-[calc(100%+8px)] z-50 overflow-hidden rounded-[14px] border border-line bg-card shadow-[0_12px_40px_rgba(16,24,40,0.14)] ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Toast() {
  const { toastMsg } = useAffa()
  const [shown, setShown] = useState(toastMsg)
  useEffect(() => {
    setShown(toastMsg)
    if (!toastMsg) return
    const t = setTimeout(() => setShown(null), 4200)
    return () => clearTimeout(t)
  }, [toastMsg])
  const Icon = shown?.tone === 'success' ? CircleCheck : shown?.tone === 'warn' ? TriangleAlert : Info
  const tone = shown?.tone === 'success' ? 'text-finance' : shown?.tone === 'warn' ? 'text-workshop' : 'text-primary'
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4">
      <AnimatePresence>
        {shown && (
          <motion.div
            key={shown.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-auto flex max-w-lg items-start gap-3 rounded-[14px] bg-solid px-4 py-3 text-[14px] text-white shadow-2xl"
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`} />
            <span>{shown.msg}</span>
            <button onClick={() => setShown(null)} aria-label="Dismiss" className="ms-2 text-white/60 hover:text-white"><X className="h-4 w-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function PageHeader({ title, sub, actions, crumbs }: { title: React.ReactNode; sub?: React.ReactNode; actions?: React.ReactNode; crumbs?: React.ReactNode }) {
  const ctx = useAffa()
  const here = ROUTE_SCREENS[useLocation().pathname]
  // The first tab of the side bar is the top of the app: nothing to go back to.
  const first = ctx.role ? NAV[ctx.role as Role]?.[0] : undefined
  const atTop = !!first && first.to === here && !ctx.focus
  const showBack = ctx.canGoBack && !atTop
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {(showBack || crumbs) && (
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {showBack && (
              <button onClick={ctx.back} className="inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-[12px] font-medium text-muted hover:bg-card hover:text-ink">
                <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />Back
              </button>
            )}
            {crumbs}
          </div>
        )}
        {title && <h1 className="text-[24px] font-semibold leading-8 tracking-tight">{title}</h1>}
        {sub && <div className="mt-1 text-[14px] text-muted">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function ContextBar({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {scoped(items, useAffa().scope).map(i => (
        <span key={i.label} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[12px]">
          <span className="text-muted">{i.label}</span><span className="font-semibold">{i.value}</span>
        </span>
      ))}
      <span className="text-[11px] text-faint">Last refreshed 08:42 GST</span>
    </div>
  )
}

/** Swap a screen's own company/branch chips for the scope the user picked in the top bar. */
function scoped(items: { label: string; value: string }[], s?: Scope) {
  if (!s) return items
  const out = items.map(i => {
    if (i.label === 'Scope') return { ...i, value: scopeLabel(s) }
    if (i.label === 'Company') return { ...i, value: s.company ?? 'All companies' }
    if (i.label === 'Branch' || i.label === 'Branches') return { ...i, label: 'Branch', value: s.branch ?? (s.company ? 'All branches' : 'All') }
    return i
  })
  if (!out.some(i => ['Scope', 'Company'].includes(i.label))) out.unshift({ label: 'Scope', value: scopeLabel(s) })
  return out
}
