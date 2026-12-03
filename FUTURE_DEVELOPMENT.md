# Future development

## Recommended next phase

Design and approve the backend and access model before implementation. Define the API contract, ownership rules, data migration policy, and acceptance criteria with stakeholders.

## Backend and PostgreSQL

Model programmes, employees, assignments, shooting records, production events, payment transactions, activities, and notification recipients in PostgreSQL. Use stable IDs, foreign keys, unique employee codes, and versioned migrations. Enforce workflow and payment rules inside server transactions. Keep the frontend types aligned with a validated API contract.

For safely retried requests, define idempotency keys and concurrent-update behavior. Use a server-controlled audit timestamp and store separately reported event times as absolute instants. Preserve actor identity and transaction history when importing authorized data.

## Authentication and authorization

Choose an identity provider and session model. Define account provisioning and role assignment. Enforce programme access and action permissions server-side, including assigned-employee access, Admin read-only permissions, and authorized payment operations. Include audit, session revocation, and account recovery requirements.

## Synchronization and notifications

Use the API as the authoritative source for browser sessions. Establish state revision, conflict resolution, and reconnect behavior across devices. Define recipient delivery rules, event deduplication, and notification retry policies. Design any background delivery as a separate server responsibility.

## Deployment and operations

Plan separate development, staging, and production environments. Define TLS, configuration and secret handling, monitoring, audit access, migrations, release checks, and rollback procedures. Agree on retention, encrypted backups, restore intervals, and recovery objectives. Verify backup restoration with a timed recovery exercise before accepting real records.
