# Architecture

## Application boundaries

- `src/app` defines React Router paths. `src/layouts` and `src/pages` own the current route shell.
- `src/domain` defines records for programmes, employees, assignments, shootings, stages, payments, activity, and notifications.
- `src/features` contains feature-specific pure functions for assignment eligibility and visibility, employee code formatting, progress, balances, recipients, and history. Admin feature components render the matrix, programme drawer, activity timeline, and notifications. Overall feature commands validate employee profiles, programme changes, shooting schedules, and payment transactions. Routed forms call these commands through the existing Zustand commit boundary.
- `src/state` contains a vanilla Zustand store and its browser instance. The store accepts a snapshot transformation and publishes the result after persistence succeeds. Feature commands validate development-role business rules and build the complete next snapshot before committing. Zustand consumers share the same state in the running app.
- `src/storage` defines the storage interface and LocalStorage adapter. `src/shared` contains cross-feature Colombo time formatting.

## Admin monitoring

The Admin dashboard derives counts, stage status, filtered results, and payment warnings from Zustand data. Summary counts cover the full workspace. The matrix can scroll independently of the page. The drawer uses a native modal dialog and exposes five keyboard-operable tabs. The shared role layout coordinates the programme drawer and notification panel.

The read-only detail views use the existing domain records. The Admin inbox reads persisted notifications for the Admin recipient. Marking one as read updates only that recipient's notification record. The sample generator demonstrates payment and production alerts. Overall creates recipient-specific assignment and payment notifications, with payment alerts deduplicated by programme, recipient, status, and due date. Shared management layout evaluates payment reminders on entry, on store changes, and periodically while open. Obsolete alerts retain their history with a resolution date.

## Overall operations

Overall uses dedicated routes for programmes, employees, shooting schedules, payments, and notifications. Its dashboard derives metrics and recent records from the central snapshot. Employee mutations keep stable IDs and permanent codes and preserve existing assignments on deactivation. Changing an assigned role or dropping a required channel requires reassignment first. Programme mutations persist assignment changes, notifications, and activity together. Shooting revisions preserve completed records and are blocked when they would invalidate downstream production. Payment mutations append to the transaction ledger, and the balance guard prevents overpayment. Inputs for shooting and payment times use Sri Lanka local time.

The Overall calendar projects shooting records onto civil date keys in Asia/Colombo. Calendar navigation uses date-only arithmetic and event status comes from the scheduled and completed timestamps. Directory, programme, and payment views derive filters and summaries from the same snapshot. The messages inbox updates read state only for the Overall recipient. The layout and calendar use the existing React and Tailwind stack.

## Global channel scope and payment collection

A Zustand preference stores the selected channel under a separate LocalStorage key. UI selectors project the existing snapshot by programme channel and employee channel membership. Transactions, programme activity, and notices follow the related programme. Notices with no programme reference remain global; notices with unknown programme IDs remain visible in Both Channels only. Views apply role and assignment rules after projection. Commands still validate and write against the full snapshot.

Payment collection summaries and categories use the existing integer minor-unit ledger. Recording a transaction and reconciling payment warnings run together through the existing persistence commit. Bulk read actions check recipient and the displayed message IDs.

## Employee production workflow

The profile selector resolves active employee codes to stable internal IDs. A personal workspace selects current programmes and notifications by those internal IDs and filters historical activity by actor ID. The employee page renders production data and leaves management and payment records out of its detail view.

The production command validates the current actor, assignment, and independent stage dependencies against the latest store snapshot. The state update, activity event, and recipient notifications are committed together. Prior editing and preview events survive correction requests. Production actions capture employee identity at the time of the action. User-entered actual shooting and publication times are stored separately from automatic action timestamps. Both handovers depend on approval, and publication depends on social handover. Admin and Overall read the same resulting snapshot.

Employee navigation has four destinations. A single responsive navigation component is a sidebar on desktop and a bottom bar on phones. Home groups programmes using existing production command eligibility. Employee message text is presented in plain English without rewriting stored notifications. Overall programme forms group fields into expandable sections.

## Data and persistence

Schema version 1 stores one JSON envelope under `broadcast-management`. An absent key initializes an empty state in the generic adapter. The browser supplies a one-time fictional seed factory and persists its result on first load. An existing valid snapshot takes precedence, including a Phase 1A snapshot with no programmes. The adapter validates the envelope, nested record shapes, timestamps, and code counters. Optional fields remain compatible with existing version 1 records. An unsupported or unreadable snapshot stays in storage and disables writes until it can be opened. A failed write preserves the last published state and surfaces an error. Future schema versions need explicit migration logic. Version 1 is the first schema.

Relationships use stable internal IDs. Employee codes are display identifiers backed by role counters. Assignment records hold the latest actor and timestamp. Reassignment and correction commands append historical changes to the activity log. Timestamps represent absolute instants. Colombo calendar dates are used for inclusive payment deadlines, while payment amounts use integer minor units.

Production progress derives from the shooting records and stage statuses, independently of the payment ledger. The two distribution handovers have separate stage records. Payment warning notifications have space for a persistent deduplication key.

A future backend can reuse domain models and validation concepts while replacing the synchronous browser storage integration with asynchronous requests and server-owned transactions and authorization. LocalStorage provides browser-local persistence. The adapter compares the saved snapshot against the loaded baseline before writing. Storage and focus events surface external edits and require a reload. Use one active editing tab because LocalStorage provides no atomic compare-and-write transaction.
