# Broadcast Management System

**APLUS TV and CHANNEL ONE · V1.0 Frontend MVP**

![React 19](https://img.shields.io/badge/React-19-087ea4)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178c6)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0ea5e9)

A browser-based workspace for television programme production, employee assignments, shooting schedules, editing, approvals, distribution records, and payment tracking. Phase 01 is complete and verified for fictional-data demonstrations and internal acceptance testing. V1.0 describes the MVP milestone. The npm package version in `package.json` is `0.1.0`.

## Contents

| | | |
| --- | --- | --- |
| [A. Project overview](#a-project-overview) | [J. Editor guide](#j-editor-guide) | [S. Installation and setup](#s-installation-and-setup) |
| [B. Introduction](#b-introduction) | [K. Social media employee guide](#k-social-media-employee-guide) | [T. Available commands](#t-available-commands) |
| [C. Problems and solutions](#c-problems-and-solutions) | [L. Employee codes](#l-employee-codes) | [U. Application routes](#u-application-routes) |
| [D. Roles and permissions](#d-roles-and-permissions) | [M. Payment management](#m-payment-management) | [V. Testing and quality assurance](#v-testing-and-quality-assurance) |
| [E. Implemented features](#e-implemented-features) | [N. Notifications](#n-notifications) | [W. Troubleshooting](#w-troubleshooting) |
| [F. Production workflow](#f-production-workflow) | [O. Activity history](#o-activity-history) | [X. Current limitations](#x-current-limitations) |
| [G. Admin guide](#g-admin-guide) | [P. Technology stack](#p-technology-stack) | [Y. Future development](#y-future-development) |
| [H. Overall guide](#h-overall-guide) | [Q. System architecture](#q-system-architecture) | [Z. Additional documentation](#z-additional-documentation) |
| [I. Producer guide](#i-producer-guide) | [R. Project structure](#r-project-structure) | [Screenshots](#screenshots) |

## A. Project overview

Use **Show channel** to choose **Both Channels**, **APLUS TV**, or **CHANNEL ONE**. The choice stays active across workspaces and after refresh. It scopes lists, totals, calendars, employee workloads, and messages without changing stored records or permissions.

| | Current scope |
| --- | --- |
| Channels | APLUS TV and CHANNEL ONE |
| Release status | Phase 01 complete. Frontend demonstration and acceptance-testing MVP |
| Workspaces | Admin monitoring, Overall operations, and personal Employee workspaces |
| Data | Browser-local persistence with 15 fictional programmes on a fresh workspace |
| Access | Temporary role and active-profile selection for development |

## B. Introduction

Overall creates programmes, assigns production teams, and records shooting schedules and payments. Producers record shootings and review edited content. Editors manage editing and correction cycles. Social media employees record publication after handover. Admin monitors progression, activity, and payment alerts through a read-only production matrix. The same browser-local store drives all three workspaces.

## C. Problems and solutions

| Operational problem | Implemented solution |
| --- | --- |
| Manual or fragmented programme monitoring | A searchable cross-channel production matrix and workspace-wide totals |
| Unclear staff responsibilities | Stable employee assignments, permanent codes, and personal programme and task lists |
| Delayed production updates | Shared state updates and recipient-specific workflow notifications in the current workspace |
| Missing shooting records | Per-shoot scheduling, location, completion time, notes, and aggregate progress |
| Pending editing or approval | Stage gates, editing-ready and preview notifications, and a recorded correction loop |
| Outstanding payments | LKR balances, a transaction ledger, outstanding and overdue alerts, and settlement tracking |
| Incomplete action history | Activity events with actor, programme, timestamps, and captured transition details |

## D. Roles and permissions

Admin reviews operations. Overall maintains operational records. Employees choose one active profile and work within its assigned production programmes. These are frontend business rules under temporary development access.

| Capability | Admin | Overall | Producer | Editor | Social media employee |
| --- | --- | --- | --- | --- | --- |
| View all programme records, team details, and programme activity | Yes | Yes | — | — | — |
| View currently assigned programme details and personal activity | — | — | Yes | Yes | Yes |
| Create or edit programmes, teams, and eligible shooting schedules | — | Yes | — | — | — |
| Create, edit, activate, or deactivate employee profiles | — | Yes | — | — | — |
| View programme payment totals and ledger | Yes | Yes | — | — | — |
| Record payments | — | Yes | — | — | — |
| Complete individual shootings | — | — | Assigned | — | — |
| Start, complete, or resubmit editing | — | — | — | Assigned | — |
| Complete preview, request corrections, approve, or record handovers | — | — | Assigned | — | — |
| Confirm publication | — | — | — | — | Assigned |
| View and mark own notifications read | Yes | Yes | Yes | Yes | Yes |

Overall schedules shooting work. Actual production transitions belong to the corresponding assigned employees and depend on the current workflow stage.

## E. Implemented features

- **Monitoring** — compact, responsive Admin matrix with seven production indicators, red and white completion states, shooting counts, filters, search, programme details, and activity history.
- **Programme operations** — indoor and outdoor programmes for both channels, employee assignments, team reassignment where eligible, multiple shooting records, schedules, and rescheduling of eligible pending shootings.
- **Personnel** — employee management, permanent codes, channel and role eligibility, activation, and searchable profile selection with a task-first employee Home.
- **Production** — shooting completion, editing in progress and completion, producer preview, corrections and resubmission, approval, independent TV and social handovers, and manual publication records.
- **Finance** — paid and non-paid programmes, partial and full payments, transaction history, outstanding balances, and overdue warnings.
- **State and communication** — versioned LocalStorage, activity history, persistent role and employee notifications, read states, and stale-tab write protection.

## F. Production workflow

```mermaid
flowchart TD
    Create[Create programme] --> Assign[Assign production team]
    Assign --> Shoot[Complete all required shootings]
    Shoot --> Edit[Start and complete editing]
    Edit --> Preview[Producer completes preview]
    Preview --> Decision{Producer decision}
    Decision -->|Request corrections| Correct[Record correction reason]
    Correct --> Edit
    Decision -->|Approve| Approved[Producer approval]
    Approved --> TV[Telecast handover]
    Approved --> Social[Social media handover]
    Social --> Publish[Confirm social media publication]
    TV --> Complete[Production complete when all seven stages are complete]
    Publish --> Complete
```

Both handovers become available after approval. Publication can follow social handover while TV handover is still pending. Before approval, a correction request reopens Editing and Preview and preserves prior history. Production status and payment status are calculated separately.

## G. Admin guide

1. Choose **Admin** on the landing page.
2. Read the matrix from Shooting through Social Media Upload. A red indicator with a white check means complete. A white bordered indicator means incomplete. Shooting shows completed/planned records, for example `1/4`.
3. Search by programme name or ID. Filter by channel, indoor/outdoor type, or production status. Summary counts cover the full workspace.
4. Open a row for **Overview**, **Shooting Records**, **Production Workflow**, **Payments**, and **Activity History**. The separate matrix warning icon identifies an outstanding or overdue balance. Amounts and transaction details appear in the drawer.
5. Open the notification bell to read an alert or open its related programme. Use the arrow keys to move between drawer tabs and Escape to close the drawer.

Admin can mark its notifications read. Programme, production, employee, and payment records are read-only in this workspace.

## H. Overall guide

The Overall workspace opens on Home. Employees, Programmes, and Payments start in **Cards**. Switch to **List** or **Table** for a compact view. **Shooting Calendar** has Month, Week, Day, and List views. **Messages** includes unread, payment, shooting, and production filters.

1. Choose **Overall**. The dashboard lists programme totals, active employees, upcoming shootings, balances, and recent activity and notifications.
2. Open **Employees → Add Employee**. Provide identity and designation, role, at least one channel, and optional avatar or contact details. Saving a new profile allocates its permanent code. Use **Edit** to update a profile or change its active checkbox. Open the employee name to see assignments.
3. Open **Programmes → Add Programme**. Choose the channel and type. Search by employee name or code for an eligible active producer, editor, and social media employee. Open the sections in order to enter details, choose the team, plan the shoots, and add payment terms. Save when the form is ready.
4. Use **Edit** to change programme information and reassign eligible team members. Assignments and channel lock after approval or distribution. Removing a channel or changing a role on an employee profile requires resolving incompatible assignments first.
5. Open **Shooting Calendar**. Choose a date to see all matching shoots or book one on an empty date. Open an event to see its details or reschedule an eligible incomplete record. Completed records are preserved.
6. Open **Payments** to record a transaction and check amounts received, outstanding balances, deadlines, and payment history. The dashboard provides quick actions for all four creation workflows.
7. Open **Messages** to review alerts, mark one message or all messages as read, or open the related programme, shoot, or payment history. Follow each available link to programme details or payment history.

## I. Producer guide

1. Choose **Employee** and open an active producer profile, such as `PRD-001` in the sample workspace.
2. Start in **My Work** on Home. Open a **To Do** programme, search **My Programmes**, or follow a message.
3. Complete each assigned shooting and confirm its actual time and optional notes. Completing all required shootings notifies the editor.
4. After editing completes, complete **Watch and Check Video**. Choose **Request Changes** with a reason or **Approve Video**. A corrected edit requires a fresh preview.
5. After approval, record **Telecast Handover** and **Social Media Handover** independently.

## J. Editor guide

1. Choose an active editor profile, such as `EDT-001`.
2. Open **My Programmes** or follow an editing-ready notification after all shootings complete.
3. Start editing, then complete editing. Record optional notes or a file reference. The producer receives a preview notification.
4. Open a correction notification to review its reason. Resubmit the corrected edit to request another preview.

## K. Social media employee guide

1. Choose an active social media employee profile, such as `SMD-001`, and view the assigned programme.
2. Wait for social media handover, then open its notification or the programme and choose **Confirm Video Uploaded**.
3. Record the publication time and optional notes, platform, and one HTTP or HTTPS URL per line. Available platform labels are Facebook, YouTube, Instagram, TikTok, and Other.

This action records a manual confirmation. External social media publishing and video storage are outside the MVP.

## L. Employee codes

Codes such as `PRD-001`, `EDT-001`, and `SMD-001` are allocated from persisted per-role counters. An existing profile retains its code through edits and deactivation. The employee route resolves a code to an active profile, and assignments use the employee's stable internal ID. Deactivating a profile preserves its code, history, and existing assignments. It removes the profile from selection and new assignment options. Reassignment changes current programme visibility while preserving prior activity and notifications.

## M. Payment management

**To Collect** is the default in Overall Payments. It includes every programme with a balance still due, with overdue items first. Use **Overdue**, **Fully Paid**, **Non-paid**, or **All Payments** to switch views. The collection overview compares channel totals when both channels are selected. **Add Payment** previews the remaining balance, and **Pay Full Remaining Amount** fills the exact balance for you to review before saving.

Non-paid programmes carry no amount due. Paid programmes have an agreed LKR amount and a Sri Lanka calendar due date. Overall records positive transactions, which are summed to calculate total received and outstanding. The system rejects invalid amounts, zero or negative payments, overpayments, transactions on non-paid programmes, and dates in the future. Existing payments are retained when editing terms, and agreed amounts cannot fall below the sum already received.

| Fictional example | Amount |
| --- | ---: |
| Agreed amount | LKR 100,000.00 |
| Initial payment | LKR 30,000.00 |
| Outstanding balance | LKR 70,000.00 |

Calculations use integer minor units, with 100 units per rupee. A positive balance becomes overdue after the due date in `Asia/Colombo`. Admin and Overall evaluate reminders while open. Settlement clears active warnings, retains the ledger, and leaves production status unchanged.

## N. Notifications

- New assignments notify the selected employees. Reassignment sends an update to the incoming employee and a removal notice to the previous assignee.
- Shooting completion, editing readiness, preview, corrections, approval, social handover, publication, and production completion produce alerts for their relevant recipients.
- Admin and Overall receive payment and production completion alerts. Payment reminders are deduplicated by programme, recipient, status, and due date. Resolved payment alerts leave the active Admin inbox and remain in Overall history.
- Inboxes persist read and unread states. Employee inboxes also support marking all items read. A removed assignee cannot reopen a restricted programme from an old alert.

Notifications stay in the current browser profile and origin. They are neither device-to-device messages nor background delivery when the app is closed.

## O. Activity history

Programme, personnel, schedule, payment, and production actions create activity records. Employee production events capture the actor ID, code, name, and role, along with the programme, stage or shooting, transition, optional notes, and action time. Actual shooting and publication times are distinct from the action timestamp. Timestamps represent absolute instants and are presented in `Asia/Colombo`. Review programme activity in its drawer or personal activity in the Employee workspace.

## P. Technology stack

Versions below are locked by [package-lock.json](package-lock.json). Dependency ranges are declared in [package.json](package.json).

| Technology | Version | Purpose |
| --- | --- | --- |
| React and React DOM | 19.3.1 | UI rendering |
| TypeScript | 6.0.3 | Strict typing and static checks |
| Vite | 8.4.1 | Development server, bundle, and local preview |
| Tailwind CSS and Vite integration | 4.3.5 | Shared styling and responsive layout |
| Zustand | 5.1.0 | Shared state and persistence commit boundary |
| React Router DOM | 7.18.7 | Workspace and profile routes |
| Lucide React | 1.87.0 | Interface icons |
| Vitest | 5.1.2 | Domain, rendering, and persistence tests |
| ESLint | 10.16.0 | Static code checks |
| LocalStorage | Browser API | Versioned workspace snapshot |

Tooling also includes `@vitejs/plugin-react` 6.3.1, `@eslint/js` 10.0.1, `typescript-eslint` 8.74.0, `eslint-plugin-react-hooks` 7.1.1, and the Node, React, and React DOM type packages at 26.6.11, 19.3.3, and 19.3.0 respectively.

## Q. System architecture

```mermaid
flowchart LR
    Admin[Admin interface] --> UI[Shared React UI]
    Overall[Overall interface] --> UI
    Employee[Employee interface] --> UI
    UI -->|Read state| Store[Zustand store]
    UI -->|Submit changes| Domain[Domain commands and validation]
    Domain -->|Validated snapshot| Store
    Store --> Adapter[Versioned storage adapter]
    Adapter --> Browser[(Browser LocalStorage)]
```

A command builds the next snapshot. Zustand publishes it after the storage write succeeds. The adapter validates saved data on load, preserves unreadable or unsupported snapshots, and refuses stale writes after detecting a newer save. Read [Architecture](ARCHITECTURE.md) for boundaries and [Future development](FUTURE_DEVELOPMENT.md) for the proposed API and server-owned database.

## R. Project structure

```text
.
├── docs/
│   └── screenshots/           # Fictional-data views captured from the app
├── src/
│   ├── app/                   # Route definitions
│   ├── domain/                # Workspace record types
│   ├── features/
│   │   ├── activity/          # Entity history helpers
│   │   ├── admin/             # Matrix, details, and read-only monitoring
│   │   ├── employees/         # Profiles, employee workspaces, and codes
│   │   ├── notifications/     # Recipient filtering
│   │   ├── overall/           # Forms, dashboards, and operational commands
│   │   ├── payments/          # Amount formatting, balances, and validation
│   │   ├── production/        # Stage transitions, labels, and progress
│   │   ├── programmes/        # Assignment helpers
│   │   └── foundation.test.ts
│   ├── layouts/               # Sidebar, topbar, and shared workspace shell
│   ├── pages/                 # Role picker, Admin page, and fallback
│   ├── shared/                # Common UI, validation, and time formatting
│   ├── state/                 # Zustand and store persistence tests
│   ├── storage/               # LocalStorage adapter, validation, sample data
│   ├── main.tsx
│   ├── styles.css
│   └── vite-env.d.ts
├── index.html
├── package.json
├── package-lock.json
├── eslint.config.js
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── README.md and supporting project documents
```

## S. Installation and setup

Use **Node.js 24.x** with its bundled **npm 11.x** and a current Git installation. Verification used Node.js 24.21.0 and npm 11.19.0. A modern browser is required. Visual Studio Code is optional.

```bash
git clone https://github.com/SHANAL2525/brodcast-management-.git
cd brodcast-management-
npm ci
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`. On Windows PowerShell, use `npm.cmd ci` and `npm.cmd run dev` if `npm.ps1` is blocked. A fresh origin and browser profile receive fictional sample data. An existing saved workspace, including an empty one, takes precedence.

## T. Available commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install exact locked dependencies |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run TypeScript with `--noEmit` |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run build` | Run type checking and create the production bundle |
| `npm run preview` | Serve the completed build locally |

Run `npm run build` before preview. Windows PowerShell accepts the same commands with `npm.cmd`.

## U. Application routes

| URL | Workspace | Functionality |
| --- | --- | --- |
| `/` | Landing | Choose Admin, Overall, or Employee |
| `/admin` | Admin | Matrix, filters, programme detail drawer, and notification panel |
| `/overall` | Overall | Operations dashboard and quick actions |
| `/overall/programmes` | Overall | Programme search, create/edit forms, team assignments, details |
| `/overall/employees` | Overall | Employee search and filters, profiles, creation and editing |
| `/overall/shooting` | Overall | Month, Week, Day, and List calendar, shooting details, booking, and eligible rescheduling |
| `/overall/payments` | Overall | Balances, payment entry, and transaction history |
| `/overall/notifications` | Overall | Messages grouped by date, filters, individual and bulk read actions, and related records |
| `/employee` | Employee | Search and choose an active development profile |
| `/employee/:employeeCode` | Employee | Home with To Do, Waiting, and Finished work, plus My Programmes, Messages, My Profile, and role-specific actions |
| `*` | Fallback | Page unavailable and a link to return to role selection |

Temporary access is available through the role selector and direct URLs. There is no login or server-side session.

## V. Testing and quality assurance

| Check | Verified result |
| --- | --- |
| TypeScript | Passed |
| ESLint | Passed |
| Vitest | 50 tests passed across 7 files, including channel scope and payment collection regressions |
| Vite production build | Passed |
| Phase 1E browser acceptance | Full production workflow, Admin and Overall regressions, and storage failure scenarios passed in headless Chrome |
| Phase 1E responsive checks | 1920, 1440, 1280, 768, and 390 px |

The [Phase 1E test report](TEST_REPORT.md) documents browser verification and these single-run, local synthetic observations. Times include browser automation and UI waits, and are specific to that test environment.

| Programmes | Admin load | Search | Filter | Drawer | Saved snapshot |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 15 | 1,108 ms | 25 ms | 15 ms | 62 ms | 110,945 bytes |
| 50 | 576 ms | 25 ms | 34 ms | 61 ms | 356,379 bytes |
| 100 | 660 ms | 43 ms | 54 ms | 69 ms | 723,809 bytes |
| 500 | 998 ms | 92 ms | 174 ms | 228 ms | 3,643,269 bytes |

## W. Troubleshooting

| Symptom | What to check |
| --- | --- |
| `npm ci` fails | Confirm Node and npm versions, registry access, and that the manifest and lockfile come from the same checkout. Read the first npm error before retrying. |
| PowerShell blocks `npm.ps1` | Use `npm.cmd` with the same arguments. |
| Vite port is busy | Open the URL Vite prints or request another port with `npm run dev -- --port 5174`. Each port is a separate storage origin. |
| Blank page | Use the Vite server or build preview. Check the browser console and the first terminal error. |
| Employee route is unavailable | Check the code and active status in Overall. Reopen the profile through `/employee`. |
| Sample rows are missing | An existing snapshot, including an empty one, prevents automatic seeding. Use a fresh browser profile or a separate origin for fictional sample data. |
| Another tab saved changes | Close any form, then choose **Reload workspace**. Keep a single editing tab. |
| The app reports a storage failure | Check browser storage access and available space. The last successful saved state is kept and the failed form stays open for retry. |
| Saved data cannot be opened | Preserve the original browser profile and snapshot. Try a compatible checkout or known-good backup. The app leaves the unreadable snapshot in place. |
| A check fails | Run type checking, linting, tests, and build separately and address the first reported error. |

Clearing site data or deleting the LocalStorage entry removes that origin's saved workspace. Preserve a copy before considering either action.

## X. Current limitations

The application has no real authentication, registration, server-side authorization, backend API, PostgreSQL, or multi-device synchronization. Storage and notifications are browser-local. Social media publication is manually confirmed, and video storage is outside the MVP. LocalStorage cannot make simultaneous tab writes atomic. Chrome was used for browser verification. Cross-browser, physical-device, assistive-technology, and simultaneous-write stress coverage remain future work. See [Known limitations](KNOWN_LIMITATIONS.md).

## Y. Future development

1. Specify the backend API, PostgreSQL schema, migration plan, and transactional workflow rules.
2. Agree on secure login and registration, server-side role authorization, and server-controlled audit events.
3. Design multi-device synchronization, real-time notifications, and retry and conflict handling.
4. Define backups, tested recovery, security testing, monitoring, and an approved VPS deployment process.

These items are proposals. Phase 02 requires separate approval. See [Future development](FUTURE_DEVELOPMENT.md).

## Z. Additional documentation

| Document | Contents |
| --- | --- |
| [Project requirements](PROJECT_REQUIREMENTS.md) | Scope and acceptance requirements |
| [Architecture](ARCHITECTURE.md) | Application boundaries and data handling |
| [Development checklist](DEVELOPMENT_CHECKLIST.md) | Phase milestones and verification |
| [User guide](USER_GUIDE.md) | Workspace instructions by role |
| [Test report](TEST_REPORT.md) | Verification, issues fixed, and measured performance |
| [Known limitations](KNOWN_LIMITATIONS.md) | Browser-local and testing boundaries |
| [Future development](FUTURE_DEVELOPMENT.md) | Proposed backend and operational roadmap |

For proposed changes, describe the user-facing behavior, use fictional fixtures, preserve existing workflow and saved-data semantics, and run all four project checks before review. Include reproduction steps for defects and note any verification you could not perform. The project repository is [SHANAL2525/brodcast-management-](https://github.com/SHANAL2525/brodcast-management-).

## Screenshots

Captured locally in a fresh browser context using fictional records. Employee navigation uses a sidebar on desktop and a bottom bar on phones.

| Workspace | Screenshot |
| --- | --- |
| Role selection | ![Temporary role selection](docs/screenshots/role-selection.png) |
| Admin | ![Admin production monitoring matrix](docs/screenshots/admin-dashboard.png) |
| Programme detail | ![Read-only programme overview drawer](docs/screenshots/programme-detail.png) |
| Overall | ![Overall operations dashboard](docs/screenshots/overall-dashboard.png) |
| Programme cards | ![Overall programme cards](docs/screenshots/overall-programmes.png) |
| Shooting calendar | ![Month calendar](docs/screenshots/overall-calendar-month.png) |
| Calendar week | ![Week calendar and selected day agenda](docs/screenshots/overall-calendar-week.png) |
| Shooting details | ![Selected shooting details](docs/screenshots/overall-shooting-details.png) |
| Employee profile | ![Overall employee profile drawer](docs/screenshots/overall-employee-profile.png) |
| Payment cards | ![Overall payments and financial summaries](docs/screenshots/overall-payments.png) |
| Messages | ![Overall message inbox](docs/screenshots/overall-messages.png) |
| Overall on a phone | ![Mobile shooting calendar](docs/screenshots/overall-mobile.png) |
| Both channels | ![Dashboard for both channels](docs/screenshots/channel-overall-both.png) |
| APLUS TV | ![Dashboard scoped to APLUS TV](docs/screenshots/channel-overall-aplus.png) |
| CHANNEL ONE | ![Dashboard scoped to CHANNEL ONE](docs/screenshots/channel-overall-channel-one.png) |
| Admin channel view | ![Admin matrix scoped to APLUS TV](docs/screenshots/channel-admin-aplus.png) |
| Calendar channel view | ![Calendar scoped to CHANNEL ONE](docs/screenshots/channel-calendar-one.png) |
| Payment collection | ![Payment dashboard and channel comparison](docs/screenshots/channel-payment-dashboard.png) |
| Overdue payments | ![Overdue payment cards](docs/screenshots/channel-payment-overdue.png) |
| Payment detail | ![Payment history and balance](docs/screenshots/channel-payment-detail.png) |
| Add payment | ![Payment amount and remaining balance preview](docs/screenshots/channel-payment-add.png) |
| Channel selector on a phone | ![Mobile channel selector](docs/screenshots/channel-mobile-selector.png) |
| Employee management | ![Employee management and search](docs/screenshots/employee-management.png) |
| Programme creation | ![Create programme form](docs/screenshots/programme-creation.png) |
| Producer | ![Personal producer dashboard](docs/screenshots/producer-dashboard.png) |
| Editor | ![Personal editor dashboard](docs/screenshots/editor-dashboard.png) |
| Social media employee | ![Personal social media employee dashboard](docs/screenshots/social-media-dashboard.png) |
| Employee on a phone | ![Employee home with bottom navigation](docs/screenshots/employee-mobile.png) |
| Next job on a phone | ![Next job and shooting checklist](docs/screenshots/employee-next-job-mobile.png) |
