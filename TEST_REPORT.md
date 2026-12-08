# Phase 1E test report

Verified on 2026-12-04 using the local Vite production build, Windows, Node.js 24.21.0, npm 11.19.0, and headless Chrome 158.0.8127.107. Browser runs used isolated contexts and fictional records.

## Automated checks

| Check | Result |
| --- | --- |
| TypeScript | Passed |
| ESLint | Passed |
| Vitest | 38 passed across 5 files, including all 32 prior tests |
| Vite production build | Passed. JavaScript 424.01 kB, 126.55 kB gzip. CSS 28.37 kB, 5.76 kB gzip |

Added regressions for malformed nested snapshots, storage conflict detection before or during a save, approved assignment locking, invalid operational inputs, and repeated correction cycles. Verified minor-unit display at the JavaScript safe-integer limit and confirmed that settling payments leaves production unchanged.

## Browser verification

- **Core production.** Created Workflow Integration Test through Overall with four shootings on the same date, three assignees, LKR 100,000 agreed, and LKR 30,000 received. Verified all assignment recipients. Completed shooting, started editing, completed editing, previewed, requested corrections, and verified that Editing and Preview turned white. Resubmitted, previewed again, approved, completed social handover, and confirmed publication before TV handover. Verified incomplete production until TV handover, seven red indicators after completion, 14 employee events with actor and timestamp metadata, history from both previews, correct workflow recipients, and completion notifications for Admin and Overall.
- **Read-only and financial separation.** Verified the Admin drawer had no edit controls and still showed LKR 70,000 outstanding after production completion. Verified a different producer could not open the assigned programme and an employee drawer had no payment fields. Checked the overdue transition by opening Admin after advancing the isolated browser clock. Paid the remaining balance and checked that active warnings disappeared while the ledger persisted.
- **Overall and employee regression.** Verified employee creation, profile details, activation, generated codes, programme creation and team reassignment, scheduling and rescheduling, overpayment rejection, partial and full payments, transaction history, and notification state after reload. The removed assignee retained the removal notice without a link to the restricted programme. The new assignee could open the programme from the reassignment notice.
- **Persistence and failure cases.** Verified cancellation, rejected zero shooting count, two immediate submissions producing one programme or transaction, stale-tab save refusal and reload recovery, and a simulated quota failure that kept the form open and the ledger unchanged. A successful retry persisted. Existing valid, empty, unreadable JSON, and malformed nested snapshots were preserved. Browser refresh retained programmes, shooting progress, corrections, notifications, and payments.
- **Admin controls.** Verified red and white stage indicators, search, filters, channel selection, empty results, notification-to-programme links, tab keyboard controls, Escape, focus restoration, and persisted read state.

## Responsive checks

Checked document width at **1920, 1440, 1280, 768, and 390 px** on Admin, the six Overall screens, the employee selector, the three personal dashboards and inboxes, and the Overall employee form. The Admin matrix scrolled inside its own region at 768 and 390 px. Checked employee programme drawers at 1440, 1280, 768, and 390 px. Completed the shooting, editing, corrections, handovers, and publication walkthrough using the mobile-width employee forms.

## Synthetic performance

Single observed runs using the local production build and one browser context per fixture. Times are elapsed browser automation measurements in milliseconds, including navigation or input and waiting for the resulting interface. Startup measurements include differing browser and cache overhead. These are observations, rather than latency guarantees. Each fixture reused six fictional employee profiles and included four shootings per programme, payments, notifications, and activity.

| Programmes | Admin load | Search | Filter | Drawer | Employee load | Persist read state | Reload | Snapshot |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 15 | 1,108 | 25 | 15 | 62 | 138 | 69 | 55 | 110,945 bytes |
| 50 | 576 | 25 | 34 | 61 | 104 | 71 | 60 | 356,379 bytes |
| 100 | 660 | 43 | 54 | 69 | 150 | 77 | 89 | 723,809 bytes |
| 500 | 998 | 92 | 174 | 228 | 322 | 174 | 183 | 3,643,269 bytes |

All fixtures saved and reloaded successfully. The 500-programme fixture contained 2,000 shootings, 300 transactions, 2,764 notifications, and 5,843 activity entries. The tested interaction times did not justify virtualization for Phase 01. Snapshot growth is a practical browser-storage constraint.

## Failed checks investigated

- ESLint flagged a caught error rethrow that lost the original cause. The store now preserves it. The final lint run passed.
- The responsive browser sweep found page overflow at 768 px in Payments. Absolutely positioned assistive labels in the table escaped the scroll container. The Overall tables now contain overflow and provide keyboard-focusable scroll regions. The final sweep passed at all five widths.
- The browser console check found a missing default tab-icon request. The document now declares an inline icon resource. The final sweep passed with no console errors on the monitored routes.

## File inventory

- Added `src/storage/snapshotValidation.ts` and `src/shared/validation.ts`.
- Updated `src/storage/broadcastStorage.ts`, `src/state/broadcastStore.ts`, `src/layouts/AppLayout.tsx`, `src/shared/ui/SlideOver.tsx`, `src/pages/WorkspaceEntry.tsx`, and `index.html`.
- Updated `src/features/admin/ProgrammeMatrix.tsx` and `ProgrammeDetailDrawer.tsx`.
- Updated `src/features/overall/OverallUI.tsx`, `ProgrammesPage.tsx`, `EmployeesPage.tsx`, `ShootingPage.tsx`, `PaymentsPage.tsx`, `operations.ts`, and `format.ts`.
- Updated `src/features/payments/balance.ts` and `src/features/production/workflow.ts`.
- Extended `src/state/broadcastStore.test.ts`, `src/features/overall/operations.test.ts`, and `src/features/production/workflow.test.tsx`.
- Created `USER_GUIDE.md`, `TEST_REPORT.md`, `KNOWN_LIMITATIONS.md`, and `FUTURE_DEVELOPMENT.md`. Updated `README.md`, `PROJECT_REQUIREMENTS.md`, `DEVELOPMENT_CHECKLIST.md`, and `ARCHITECTURE.md`.

## Task-first redesign verification

Verified on 2026-12-08. TypeScript, ESLint, the production build, and all 39 Vitest tests passed. The new regression test covers programme movement between Waiting, To Do, and Finished.

In headless Chrome, an isolated fictional programme went through the grouped Overall creation form, shooting, editing, corrections, resubmission, fresh approval, independent handovers, and publication. The run checked employee messages, the Admin indicators, payment independence, reload persistence, and access restrictions. Employee programme details were checked at 1440, 1280, 768, and 390 px. Desktop and phone screenshots were captured with fictional data. Stakeholder review and usability testing with first-time users remain pending.

## Overall workspace redesign verification

Verified on 2026-12-08. TypeScript, ESLint, all 43 Vitest tests, and the production build passed. No new dependencies were added.

- Headless Chrome loaded all six Overall pages at 1920, 1440, 1280, 768, and 390 px with no horizontal page overflow. The Overall walkthrough recorded no Vite or browser console errors.
- Verified Month, Week, Day, and List, period navigation, Today, date selection, multiple shoots, additional-event counts, calendar filters, event details, keyboard booking, rescheduling, reload persistence, and the phone agenda.
- Verified employee role filters, list and card actions, profile editing, assignments, programme filters and drawers, keyboard tabs, payment filters, transaction recording and history, message links, and persistent read state.
- Reran the employee workflow on Vite through all seven production stages and checked the read-only Admin indicators, independent handovers, payment balance, and persisted messages. Overall shooting and production messages opened the related records.
- Captured the six Overall pages and five additional views using isolated fictional data. Manual stakeholder review, first-time user testing, and physical-device verification remain pending.

## Global channel and payment verification

Verified on 2026-12-08. TypeScript, ESLint, all 50 Vitest tests across seven files, and the production build passed.

- In isolated Chrome storage, switched through Both Channels, APLUS TV, and CHANNEL ONE across Admin, the six Overall pages, the employee selector, and employee work and messages. Verified programme totals, employee counts, the date agenda, payment totals, and unread counts. Navigation and reload preserved the selected scope. Changing scope preserved the workspace records.
- Verified programme creation defaults, employee assignment restrictions on direct links, and that scoped bulk read actions leave other channels unread.
- Rejected an overpayment, filled the exact remaining amount, and checked the live remaining balance. The successful full payment closed the form, saved one new transaction, resolved old alerts, and cleared the Admin warning. Production records stayed intact.
- Reran the full employee workflow with corrections, independent handovers, notification links, and final settlement. Admin retained the red-and-white production indicators.
- Checked core routes and the switcher at 1440, 768, and 390 px. The isolated scope and payment walkthrough recorded zero browser console or Vite errors and captured ten fictional-data screenshots.

## Coverage limits

Cross-browser rendering, physical devices, screen-reader testing, production deployment, long-running datasets beyond 500 programmes, and exactly simultaneous cross-tab writes were unverified. The browser walkthroughs covered the priority flows, rather than every possible optional field combination or every assistive technology. The application remains browser-local and suitable for fictional-data demonstrations.
