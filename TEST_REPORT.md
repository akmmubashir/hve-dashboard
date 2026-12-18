# AFFA ERP: gap check and test report

The app is a clickable prototype. Its sample "today" is 20 January 2027.

## Result

| Test | Result |
|---|---|
| End-to-end flows, including phone width and Arabic for all 10 roles | 51 of 51 pass |
| Every menu page, plus the main detail pages, per role | 109 page visits, no crash, blank page or sideways scroll |
| Every button found on those pages, clicked once | 1,445 clicks, no crash, no link to a page the role cannot open |
| Production build | Passes |
| Type check | 2 known typing errors in `profile-360`; they do not stop the build or the page |

The button test only proves that a button does not break. It does not prove that the result is right; the 51 flows check that.

## Built in this round

- **Workshop:** one live job board shared by the office, job card, mechanic pages and phone app. Office and phone job sheets, failed-test rework, fleet health and stock count.
- **Phone app:** sign-in by PIN or email, parts requests and receipts, mechanic jobs, and reports that wait on the phone without a signal and send when it returns.
- **Finance:** payroll accounting, expense claims, profitability, and manual, reversing and recurring journals.
- **Purchase and master data:** suppliers, branches, and rate changes with an effective date.
- **Shared:** profile pages for customers, suppliers, employees, departments and companies; an audit trail; and a rule-based assistant.

## Flows tested

- **Rental:** formal contract from quote to dispatch, direct hire, extend, replace, cancel, early return, hire-in, trade hire, operator change, mandatory deposit, credit hold, new customer credit limit.
- **Workshop:** new job to release, pause, failed test and rework, decline and reassign, outside repair only, part approval, warranty claim.
- **Purchase:** requisition, quotation award, goods received, transfer, emergency purchase, stock count.
- **Finance:** billing, payment run, invoice discount, foreign receipt, intercompany, write-off, cash and bank, journals, payroll, expense claims, period close steps.
- **Administration:** users and second administrator, branches, rates, settings changes, vehicle registration, blocked pages, auditor access.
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

**52 buttons only show a message and change nothing.** The important ones:

| Where | Button |
|---|---|
| Approval rules | Edit. Routes and limits on this page cannot be changed. Policy settings do work. |
| Invoices, invoice amendment | Create credit note, Edit draft. Post invoice on the amendment page. |
| Period close | Request lock. No approval is created and January is not locked. |
| Finance dashboard | Create draft invoices, match receipt |
| Contract page | Extend, on a new contract. Extending a running rental works. |
| Transfers, goods received | Resolve discrepancy, record exception |
| Dual closure | Request reopen |
| Many pages | Export, call, send statement, schedule report |

**Some results are saved but do not update other pages.** Awarding a quote does not add the order to Purchase orders, and posting the sample goods receipt does not raise stock.

**Needed before real use:**

- A server and database. All data is kept in one browser, so two computers do not share it, and roles are not real security.
- Real sign-in. Any 4-digit PIN works now.
- An AI model for the assistant. It follows fixed rules now.
- Bank, payroll, tax, email and SMS connections.

**Not tested:** real phones, browsers other than Microsoft Edge, many users at once, speed with large data, security, and the accounting and Oman VAT rules by an accountant. The Arabic test checked layout, not wording.
