# Project requirements

## Phase 1A

Initialize the strict TypeScript React project at the workspace root. Configure Vite, Tailwind CSS, React Router, Zustand, ESLint, and Vitest. Define domain models, feature boundaries, versioned LocalStorage, and foundational verification.

The development route contract includes `/`, `/admin`, `/overall`, `/overall/programmes`, `/overall/employees`, `/overall/notifications`, `/employee`, and `/employee/:employeeCode`. The landing page offers Admin, Overall, and Employee. Actual authentication, registration, passwords, APIs, cloud storage, and deployment are out of Phase 01 scope.

## Phase 1B

Deliver the shared application shell, a compact Admin production matrix, five-tab read-only programme details, and an Admin inbox using existing notification records. Seed new browser workspaces with internally consistent fictional records. Summaries are workspace-wide. Search and filters control the matrix rows. Admin can update the read state of personal notifications.

## Phase 1C

Deliver the Overall dashboard, employee directory and profile forms, programme and assignment forms, shooting schedules, payment ledger, and notifications inbox. Dashboard quick actions open their operational forms. Employee edits and deactivation preserve permanent codes and historical assignments. Programme, shooting, and payment changes are validated and recorded in the existing snapshot and history.

## Phase 1D

Deliver active employee profile selection and a responsive personal workspace with programmes, tasks, notifications, activity, and profile. Enforce current assignment and role checks in domain commands. Support independent production stages, pre-approval corrections, and manual social publication confirmation. Preserve actor and event timestamps, individual notification history, and Admin read-only monitoring. Evaluate outstanding and overdue payments from the shared management layout and retire alerts when balances clear.

## Phase 1E

Stabilize the existing frontend MVP for fictional-data demonstrations. Verify all development roles, the end-to-end production workflow, notification and ledger integrity, storage conflicts, responsive layouts, and synthetic data at 15, 50, 100, and 500 programmes. Preserve user-created snapshots and the approved read-only Admin matrix. Document remaining frontend limitations and future backend requirements.

## Product requirements across Phase 01

- **Admin monitoring** is the highest-priority interface. Provide a dense, searchable production matrix, channel and type filters, production counts, an inbox, and read-only programme details. Use a red rectangle and white check for completed stages, a white bordered rectangle for incomplete stages, and the actual completed/planned count for Shooting. Admin has no business-data editing permissions.
- **Overall operations** cover programme details, employee profiles and activation, assignment search, shooting schedules, payments, and monitoring.
- **Employee dashboards** show programmes by stable employee ID, relevant tasks, notifications, and activity. Permanent role-prefixed employee codes identify development profiles. Creating or changing an assignment saves the actor and timestamp and sends an individual persistent notification.
- **Production** tracks shootings, editing, preview, approval, TV handover, social handover, and social upload. Each shooting is a separate record. Corrections before final approval reopen editing and review while preserving history. Changes that would invalidate approval or distribution produce a validation message. Post-approval reopening requires a future workflow.
- **Payments** use LKR and support non-paid, unpaid, partial, paid, and overdue states. Production completion is independent of payment. Keep the amounts and transaction history in programme details and Overall management. Show a separate warning icon and persistent outstanding and overdue notifications.
- **Notifications and history** record programme and recipient identities and read status. Important mutations record the responsible actor and actual timestamp. Display date and time in Asia/Colombo.
- **Sample data and acceptance** require at least ten internally consistent fictional programmes across both channels. Verify programme creation through production and payment completion, read-only Admin access, responsive layouts, and reload persistence.
