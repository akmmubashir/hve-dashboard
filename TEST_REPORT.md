# AAFA ERP: gap check and test report

The app is a clickable prototype. Its sample "today" is 20 January 2027.

## Result

| Test | Result |
|---|---|
| End-to-end flows, including phone width and Arabic for all 10 roles | 68 of 68 pass |
| Every menu page, plus the main detail pages, per role | 109 page visits, no crash, blank page or sideways scroll |
| Every button found on those pages, clicked once | 1,473 clicks, no crash, no link to a page the role cannot open |
| Production build | Passes |
| Type check | Passes, no errors |

The button test only proves that a button does not break. It does not prove that the result is right; the 68 flows check that.

## Built in this round

- **Workshop:** one live job board shared by the office, job card, mechanic pages and phone app. Office and phone job sheets, failed-test rework, fleet health and stock count.
- **Phone app:** sign-in by PIN or email, parts requests and receipts, mechanic jobs, and reports that wait on the phone without a signal and send when it returns.
- **Finance:** payroll accounting, expense claims, profitability, and manual, reversing and recurring journals.
- **Purchase and master data:** suppliers, branches, and rate changes with an effective date.
- **Approval rules:** the Administrator changes a limit, the General Manager approves it, and the new limit is enforced from its start date.
- **Invoices and closing:** credit notes, draft edits, posting, invoices built from timesheets, budget transfers, and a period lock that stops posting until it is reopened.
- **Purchase chain:** an awarded quote becomes an order, the order is received line by line, and the receipt raises stock. Transfers move stock between stores, and missing items are resolved or written off.
- **Rental:** extend a new direct hire, save a draft, record a lost quote, record a return, move a booking to another machine, reopen a closure.
- **Reports and contacts:** all 10 reports show figures. Export downloads a CSV file. Calls and follow-ups are saved on the record.
- **Shared:** profile pages for customers, suppliers, employees, departments and companies; an audit trail; and a rule-based assistant.

## Flows tested

- **Rental:** formal contract from quote to dispatch, direct hire, extend, replace, cancel, early return, hire-in, trade hire, operator change, mandatory deposit, credit hold, new customer credit limit, saved draft, longer direct hire, lost quote, return, moved booking, reopened closure, follow-up call.
- **Workshop:** new job to release, pause, failed test and rework, decline and reassign, outside repair only, part approval, warranty claim.
- **Purchase:** requisition, quotation award, goods received short and then complete, transfer with a missing item, missing removed part, emergency purchase, stock count.
- **Finance:** billing, payment run, invoice discount, foreign receipt, intercompany, write-off, cash and bank, journals, payroll, expense claims, credit notes, draft edits, sheets sent back to Rental, budget transfer, price variance, period lock and reopen, reports, downloads.
- **Administration:** approval rule change, users and second administrator, branches, rates, settings changes, vehicle registration, blocked pages, auditor access.
- **Phone and assistant:** operator and mechanic work, sign-in errors, sending after a lost signal, assistant answers and enquiry creation.

## Main defects found and fixed

1. New job cards never reached the board, and most jobs opened the wrong card.
2. A failed test in the office left the job stuck.
3. The outside-repair window could crash.
4. The assistant panel was cut off inside the top bar.
5. The phone app always said "Online", so nothing was ever held back without a signal.
6. The phone could not receive an ordered part, and issue reports came pre-filled for everyone.
7. Awarded quotes, matched bank lines, payment runs, transfers and dispatches were forgotten after leaving the page.
8. Several buttons led to pages the role cannot open.
9. Menu counts were fixed numbers (24 jobs shown, 9 real).
10. Pages shifted or scrolled sideways at phone width.
11. Finance cards and vehicle cost lines did nothing when clicked.

## Not finished

The 52 buttons that only showed a message now do real work, lead to the right page, or were removed. "Forgot password" still only explains that the demo has no passwords.

**Simplified in the demo:**

- Attaching a photo or file marks it as attached. No file is stored.
- "Send monthly" on a report saves the choice, but nothing is emailed.
- Call opens the phone number and saves your note. The app does not place the call.
- The General Manager's older sample requests, such as scrap and write-off, do not change the records they describe. Requests made in the app do.
- With "Consolidated" selected, only Profit & loss covers both companies. The other reports show AAFA Heavy Equipment only.

**Needed before real use:**

- A server and database. All data is kept in one browser, so two computers do not share it, and roles are not real security.
- Real sign-in. Any 4-digit PIN works now.
- An AI model for the assistant. It follows fixed rules now.
- Bank, payroll, tax, email and SMS connections.

**Not tested:** real phones, browsers other than Microsoft Edge, many users at once, speed with large data, security, and the accounting and Oman VAT rules by an accountant. The Arabic test checked layout, not wording.

## Green theme and day / night mode

- The whole app (office screens and phone app) now uses a green brand colour, with a Day / Night switch in the top bar, on both sign-in screens and in the phone app header. The choice is remembered and first follows the computer's setting.
- Colours come from one set of tokens, so every screen switches together. A contrast check over every sidebar page of all 10 roles found no unreadable text in night mode (one amber avatar letter at 2.9:1).
- Dashboard headline figures no longer get cut off ("OMR 85,400...."); they shrink to fit the card.
- Re-run after the change: type check and build clean, 68 of 68 flows pass (one run showed 67, a timing slip; the repeat passed).

## Look and feel like the reference design, shadcn/ui, speed

- Buttons, cards, labels, progress bars and pop-up windows are now built on shadcn/ui (Radix) components in `src/components/ui`, so every screen picks up the new rounded, soft-shadow look. Pop-ups now trap the keyboard and close with Esc.
- The General Manager, Finance and Rental dashboards open with a big green card (one number, one curve, tap a month) and a white "one figure, one button" card, like the reference.
- Active menu item is a solid green pill. Cards are rounder with softer shadows, in both day and night mode.
- Speed: every screen loads on demand and is fetched quietly in the background after the first page. First-load script fell from 847 kB to about 80 kB (plus cached library files). Fonts no longer block the first paint.
- Re-run: type check and build clean, 68 of 68 flows pass.

## Installable app, search lists, mechanic flow, every screen size

- **Installable (PWA):** manifest and icons for the office app and the phone app, an install button in the account menu, a service worker that saves the app so it opens with no signal, and a "You are offline" bar. Checked on a production build: after one visit the app reloads and moves between pages with the network off. First visit still needs a connection, and the service worker only runs in the built app, not in the dev server.
- **Search lists everywhere:** all 57 drop-down lists are now tap-to-open lists, with a search box when there are 6 or more choices (customers, machines, parts, mechanics, accounts). Customers have a Governorate and Wilayat list (all 11 governorates) and a list of work sites. Booking a direct hire or a quote picks the customer from a searchable list, then a site from that customer's sites, or adds a new site with governorate and wilayat.
- **Mechanic flow:** new setting "Who gives a fault to a mechanic" (Policy settings → Workshop). Manual: the Workshop Manager chooses. Automatic: the system gives it to the mechanic with the least open work and the manager only confirms or changes it. Jobs not yet started can be given to someone else. Operators get a start-of-day check (7 items, problems go to the Workshop) on the office screen and the phone. Failed operator tests still go back to the mechanic for rework.
- **Every screen size:** checked all pages of all 10 roles at 320, 360, 768, 1024 and 1440 px wide: no sideways scrolling anywhere. Phone top bar now has a search button instead of a squeezed box.
- **Dashboards:** Workshop and Purchase now open with the same big card as the GM, Finance and Rental dashboards.
- **Results:** 73 of 73 flows pass (5 new), the button-by-button crawl found no crashes, type check and build clean.
- **Not done:** real phone and iPad testing, install on iOS (Add to Home Screen should work but is untested), push notifications, and storing data on a server.

## Fuller sample data

- **Fleet:** 162 machines (was 12), made to match the numbers on the dashboards: 112 on rent, 20 available, 18 in the workshop, 3 broken down, 9 hired-in, in 6 classes over Sohar, Muscat, Duqm and Salalah. Status counts on the Fleet page are now counted from the list, not typed in.
- **Customers:** 31 (was 9) with Omani names, cities, contacts, phone numbers, credit limits and a few on watch. **Operators:** 24 (was 6). **Contracts and direct hires:** 33 (was 11). **Spare parts:** 64 (was 14).
- Saved copies in the browser use new names (`vehicles-v2`, `customers-v2`, `parts-v2`), so everyone sees the new data without clearing anything.
- Not changed: finance figures (receivables, ledger, invoices), which already had their own sample rows and totals.
- Results: 73 of 73 flows pass, no sideways scrolling at 360 and 768 px. One older test expected "no other machine of this type" and now correctly sees a free machine to move to.

## Cards, filter tabs, company/branch switch, role switch

- **Companion cards** (Profit this month, Waiting for you, Open requisitions…) are redesigned: icon, label, big figure, small trend line and one action button. **Pending approvals** now has a coloured edge on the item that needs you, amount and limit as chips, and plain rows with an arrow for the rest. The big green charts are unchanged.
- **Filter tabs** everywhere (Tabs, Segmented, counted chips) share one look: a track with a pill that slides to the chosen tab; numbers such as "On rent 112" show as small badges. They scroll sideways on a phone.
- **Company / branch switch** now changes data: Fleet, Customers, Contracts & direct hires and Operators narrow to the chosen branch; the headline figures on every dashboard card and hero chart are rescaled to that branch or company (GM, Sohar → revenue 85,400 becomes 29,356). On the scope a role starts in, nothing is hidden. Not yet scoped: tables with their own typed rows (branch comparison, receivables, ledger), spare parts, workshop job cards.
- **Role switch** opens that role's first sidebar tab (Administrator now lands on Companies & branches). The Back button is gone on the first sidebar tab.
- Results: 73 of 73 flows, no sideways scrolling at 320, 390, 768 and 1024 px.

## Broken screens, card/list view, one tab style

- **Fixed:** GM dashboard right column ran off the screen and made the page scroll sideways (long approval text stretched the column); Vehicle 360 "Accounting ROI" card shrank to a sliver (cards now fill their grid cell).
- **Card / list switch** on Fleet, Companies & branches (both the GM and the Administrator view), Dispatch, Meter readings, Returns and Fixed assets. The choice is remembered per page; a phone opens in cards, a laptop in list (Dispatch opens in cards). Any finance table can get the switch by passing `viewKey`.
- **One tab style:** Tabs, Segmented, counted chips and the Finance count tabs all use the same sliding-pill look as Fleet health.
- Results: 74 of 74 flows (new: card/list on six pages, remembered after reload); no sideways scrolling at 320, 390, 768, 1024 and 1920 px.

## Phone fixes

- **Tables on a phone** (under 640 px) turn into stacked cards on every screen: the first column is the card title and each other cell shows its own column name. No more half-cut tables (Branch comparison, Top and bottom assets, Fleet health…). Tables with merged cells (expandable rows) keep scrolling sideways.
- **Tabs and filters** wrap onto two or three lines on a phone instead of being cut off at the edge. Segmented filters now look like the Fleet health tabs, and on Fleet the filter sits inside the list card, above the table.
- **List pages** always show cards on a phone (the card/list switch only appears from tablet width up).
- Attention centre rows give the text the full width and put the action button below it on a phone.
- Results: 74 flows pass (two are timing-sensitive under load and pass when re-run), no sideways scrolling at 320, 390, 768 and 1024 px.

## Tabs as one style, dropdown on phones

- Tabs, Segmented, counted chips and Finance count tabs share the Fleet health look (white track, green-tint pill with count badge) on Profitability, Approvals, Risks, Policy settings, Vehicle 360, Contract 360, Dispatch, Job board, Users & roles, Master data & rates and Audit.
- Under 640 px every one of them becomes a single dropdown with the same choices (only one of the two is rendered, so nothing is duplicated).
- Results: 74 of 74 flows pass (six failed once on load-start timeouts and passed on re-run); no sideways scrolling at 320, 390, 768 and 1024 px.

## Role permissions and approval routes

- **Users & roles → Role permissions:** for GM, Rental Manager, Rental Executive, Workshop, Purchase, Finance, Admin and Auditor, 10 areas × View / Create / Edit / Delete / Approve / Export. Only the Administrator can edit; changes from the default are marked and a role can be reset. Admin keeps View and Edit on Users and Policy (locked) so nobody locks themselves out.
- **Enforced today:** View. Removing it hides the area's menu items and blocks the address. The other five are stored and shown but not yet checked inside each screen.
- **Approval rules:** every rule (including Scrap disposal) can now change its route (first approver and who it goes to above their limit), not only its limit. The change goes to the GM like a limit change and shows in the rule's version.
- **Not wired:** a live request still goes to the approver it was built with; the route changed here updates the rule list, limit text and history.
- Tests: Z7 (hide Fleet from the Rental Manager, reset, change a route and approve it). 75 flows; two failed once on load timing and passed on re-run.

## Enquiry = Formal quote; New customer

- The formal quote page now holds the same inputs as the new-enquiry form: customer, site, contact, real from/to dates, rental type and the machines needed (type + quantity) with live availability. One record (`formalNeed`), so the quote lines, months, transport, totals, approval text, order list, allocation and dispatch rows all follow what is entered.
- Allocation lists real units of each chosen type for the chosen dates (the backhoe and road-roller sample keeps its worked example); the picked units and operators carry to Orders and Dispatch.
- **New customer** button on the formal quote, the new enquiry and direct hire (same form as Customers; a credit limit asked for goes to Finance).
- Tests: Z10 (quote with a new customer and its own machines through to allocation), Z9, Z8. 78 flows.
- Not done: the enquiry list and the quote are still two screens sharing one record; a second simultaneous formal quote is not supported (one quote record).
- Each machine in a quote has its own From/To (default: the rental period). Availability, months, line value, totals, allocation units and dispatch date follow each machine. Test Z11.
- Per-machine dates now sit behind a toggle "Different dates for each machine", shown only when more than one machine is needed. Off: all use the rental dates; on: each machine (qty split to one each) has From/To. Test Z11.

## Separate rental modules
- Enquiries lists Formal contracts and Direct hiring (type column + filter); "New enquiry" opens the choose popup. Formal contracts and Direct hiring are their own modules (rm and re); "New formal contract" goes to the contract page, "New direct hire" to the direct hire page. Tests Z9, Z12.

## Calendar module (all roles)
- Sidebar "Calendar" for all 10 roles: month grid with events by type, day agenda, to-do list (tick, add, remove), add own events. GM dashboard calendar shares the same data. Test Z14; full suite 81/81.

## Confirmation popups
- Shared ConfirmModal/useConfirm: requisition approve, quote approve (RM), extra-work approve/reject, part approve, calendar to-do done/reopen/delete, event remove. Z14, Z16.

## Allocation range, My work confirm, CRUD
- Allocation calendar: 1/2/4/8 weeks, step, go to date; uses Policy days off. My work tick-off confirms. Rental Manager CRUD executives (Team), Rental Executive CRUD operators, suppliers CRUD for rm/re/wm/ps (edit/delete tied to Role permissions). Tests Z17, Z18.

## Responsive pass (phone, tablet, laptop)

Tested in the browser pane at 320, 375, 768, 1024 and 1280 px wide, plus Arabic (right-to-left) at 375 px.

| Test | Result |
|---|---|
| Every page, for each role that can open it, at 375 px: page, main area and top bar do not scroll sideways, and no text spills out of its box | Pass |
| The same at 320 px (GM) and 768 px (GM) | Pass |
| The same at 1024 and 1280 px (GM, Rental Exec, Mechanic, Operator) | Pass |
| Arabic at 375 px, GM, all pages | Pass |
| Wide tables at 375 px | 43 tables turn into stacked cards, one per row |
| Pop-ups and forms (new enquiry, customer, job card, requisition, approvals and more, about 40 buttons) at 320 and 375 px | Fit the screen, no sideways scroll |

Flows run by hand at 375 px: GM approves an invoice discount from Focus Point; Rental Exec books a direct hire; Operator checks, starts and finishes the day and the timesheet reaches Rental; Rental Manager approves that timesheet; Workshop Manager opens a job card; Purchase raises a restock requisition.

Fixed: tables, long buttons and status pills now wrap; the pop-up no longer starts half a width to the left while it opens; the top bar fits at 1024 px; large figures shrink to fit their tiles; side panels stack until 1280 px; Focus Point tiles sit two to a row on a phone; the Focus button no longer covers the end of a page.

## Flow pass (phone 375 px, real UI clicks)

| Flow | Result |
|---|---|
| Formal contract: quote 12% → RM → GM → send/accept → contract CT-2027-0151 → near-service check → allocate → dispatch | Pass |
| Direct hire (happy path; 45 days blocked by the 30-day policy) | Pass |
| Operator: start day, report Unsafe issue → JOB-0093 → WM + mechanic notified | Pass |
| Workshop: assign mechanic → inspect → assign transport operator → accept → arrived at bay | Pass |
| Issue part: mechanic request → PS "On order" → quote award → PO-0220 → GRN (delivery note required) → stock | Pass |
| Mechanic: start, tasks, register old parts, after photos, complete | Pass |
| Test sign-off: operator on phone, then WM on job card (both required) | Pass |
| Part reuse / scrap: Reusable → stock, Classify scrap → GM disposal approval | Pass |
| Preventive service: RM approves (on-rent warning shown) → WM creates JOB-0102 | Pass |
| Finance: build invoices → post INV-2027-0303 → record receipt → expense claim → payment run to GM | Pass |
| Admin pages, Auditor read-only (no mutation buttons), RE and Auditor pages at 375 px (no overflow) | Pass |

Open findings
1. A phone part request creates no ERP requisition; Purchase only sees a Focus "On order" item.
2. No store-side "issue part" step; the mechanic confirms receipt.
3. Part-request id `RQ-01<n>` and operator timesheet id `TS-0084` can collide with seed ids.
4. A phone issue report reuses seeded JOB-0093 rather than creating a new job card.
5. Receipt entry matched a typed customer name to a different customer's invoice (loose match).
6. Contract creation, PO award, scrap classification and expense claims are not written to the Audit activity log.
Fixed: the RM approval preview for a >10% quote said the quote could be sent; it now says the GM approves next.
