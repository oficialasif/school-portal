# System Architecture

**Product:** School Management System  
**Version:** 1.0  
**Architecture style:** Modular Monolith, tenant-aware  
**Initial deployment:** One school; future multi-tenant SaaS

## 1. Architecture goals

- Keep the first version understandable and maintainable for a small development team.
- Avoid premature microservices.
- Separate domain logic, data access, and presentation.
- Enforce school/tenant boundaries consistently.
- Preserve academic and financial history.
- Allow future replacement of hosting, database provider, notification provider, and payment gateway without rewriting domain logic.

## 2. Recommended high-level architecture

```text
Browser / Installed PWA
        |
        v
Next.js App Router
  - Server Components
  - Client Components
  - Server Actions / Route Handlers
        |
        v
Application Layer
  - Authentication
  - Authorization / RBAC
  - Validation
  - Use cases
        |
        v
Domain Modules
  - School & Academics
  - People & Admission
  - Attendance
  - Timetable & Homework
  - Examination & Results
  - Finance
  - Guardian / Student Portal
  - Notices & Notifications
  - Reporting & Audit
        |
        v
Infrastructure Layer
  - Prisma repositories / queries
  - PostgreSQL
  - Object storage adapter (later)
  - Email / Push adapter
  - Payment gateway adapter (later)
```

## 3. Technology baseline

| Layer | Initial choice | Notes |
|---|---|---|
| Language | TypeScript | Strict mode |
| Web framework | Next.js App Router | Modular monolith |
| UI | Tailwind CSS + shadcn/ui | Accessible reusable components |
| Forms | React Hook Form + Zod | Client and server validation |
| Database | PostgreSQL | Local for development; managed provider later |
| ORM | Prisma | Use a pinned compatible major version |
| Authentication | Auth.js or another maintained auth solution | Decide and validate before implementation |
| Tables | TanStack Table | For data-heavy admin tables |
| Charts | Recharts | Reports/dashboard |
| PWA | Web App Manifest + a maintained service-worker solution | Add after core workflows |
| Offline data | IndexedDB via Dexie | Drafts only; server remains authoritative |
| Push | Firebase Cloud Messaging | Optional; do not block MVP |
| Tests | Vitest + Playwright | Unit/integration + browser E2E |
| Version control | Git + GitHub | Private repository during development |

## 4. Repository structure

Use a structure that supports feature ownership without excessive abstraction:

```text
school-management/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   ├── (dashboard)/
│   │   ├── admin/
│   │   ├── principal/
│   │   ├── teacher/
│   │   ├── accountant/
│   │   ├── student/
│   │   └── guardian/
│   ├── api/
│   ├── actions/
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   ├── layout/
│   ├── forms/
│   └── data-table/
├── modules/
│   ├── school/
│   ├── users/
│   ├── students/
│   ├── guardians/
│   ├── staff/
│   ├── academics/
│   ├── attendance/
│   ├── timetable/
│   ├── homework/
│   ├── examinations/
│   ├── finance/
│   ├── notices/
│   ├── notifications/
│   ├── reports/
│   └── audit/
├── lib/
│   ├── auth/
│   ├── db/
│   ├── permissions/
│   ├── validation/
│   ├── i18n/
│   └── utils/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── generated/
├── public/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
├── .env.example
├── .gitignore
└── package.json
```

Each module may contain `schemas.ts`, `service.ts`, `queries.ts`, `actions.ts`, `types.ts`, and UI components as needed. Do not create empty files for every module in advance.

## 5. Module boundaries

### School and academic structure
Owns school profile, academic sessions, classes, sections, subjects, calendar, and teacher assignments.

### People and admission
Owns student, guardian, staff profiles, guardian-student relationships, and admission workflow.

### Attendance
Owns attendance sessions, records, submission, correction, and notification triggers.

### Timetable and homework
Owns schedule entries and published homework.

### Examination and results
Owns exams, assessment components, marks, grading rules, approval, publication, versioning, and report cards.

### Finance
Owns fee categories, fee structures, invoices, invoice lines, payments, allocations, receipts, reversals, refunds, and reconciliation.

### Portals
Read-focused experiences for student and guardian users. These modules must call the same authorization-aware application services as admin screens.

### Notifications
Owns notification preferences, templates, delivery attempts, and provider adapters. A failed external notification must not roll back a committed attendance or payment transaction.

### Audit and reporting
Audit records are append-only. Reports use authorized, scoped queries and should not become a bypass around module permissions.

## 6. Multi-tenancy strategy

Even though the first installation serves one school, design for multiple schools.

- Every school-owned table should have a `schoolId`, or a provably school-scoped parent relation.
- Derive the active school from the authenticated user's membership/session, not from an untrusted browser parameter.
- Include `schoolId` in unique constraints where uniqueness is school-specific.
- Every query and mutation must include school scope.
- Validate both sides of relationships belong to the same school.
- Consider PostgreSQL Row-Level Security (RLS) as defense in depth after application-level scoping is tested.
- Add automated tests attempting cross-school reads and writes.

Example school-scoped uniqueness:
- `@@unique([schoolId, studentCode])`
- `@@unique([schoolId, employeeCode])`
- `@@unique([schoolId, invoiceNumber])`

For relational integrity, use compound foreign keys or explicit service validation where appropriate. Do not assume adding a `schoolId` column alone guarantees tenant isolation.

## 7. Data model principles

- Use UUID primary keys.
- Prisma field names use camelCase; database tables/columns use `@@map` / `@map` snake_case.
- Use `DateTime` with date-only database semantics for school calendar dates where supported; do not convert attendance dates through browser timezone.
- Use timezone-aware timestamps for events such as created/updated/approved times.
- Store money as integer minor units (paisa for BDT), preferably `BigInt` or a carefully bounded integer; never use floating point for money.
- Preserve academic history through `Enrollment` per academic session.
- Model Guardian–Student as an explicit many-to-many relation with relationship type, verification, primary contact, and timestamps.
- Keep `Invoice` separate from `Payment`; use `PaymentAllocation` for partial/multi-invoice settlement.
- Do not mutate finalized financial events; use reversal/refund records.
- Store published results as versioned snapshots or immutable publication records.
- Add indexes based on actual query patterns and `schoolId`.

## 8. Transaction boundaries and consistency

Use database transactions for operations that must succeed or fail together, including:
- Creating an invoice and its lines.
- Recording a payment and its allocations and receipt.
- Approving/publishing a result and creating its version snapshot.
- Submitting attendance records for a session.
- Creating a student and initial enrollment where policy requires atomicity.

Use unique constraints and idempotency keys to prevent duplicate operations. Never rely only on a disabled button to prevent double submissions.

## 9. Offline/PWA architecture

- PWA is an enhancement over the responsive web app, not a separate business logic system.
- Cache only static assets and explicitly approved non-sensitive content.
- Do not cache private student/financial pages in a shared or uncontrolled cache.
- Attendance offline mode stores local drafts in IndexedDB.
- Each draft includes a client-generated idempotency key, school/session/date context, and local modification metadata.
- On reconnect, send draft to server; server rechecks user, school, assignment, enrollment, date, and duplicate constraints.
- Conflicts must be shown to the user for resolution; never silently overwrite a newer server record.
- Offline records are not official/final until server acceptance.

## 10. Integration architecture

Use adapters/interfaces for external providers:
- Payment gateway adapter: create payment session, verify webhook/signature, query transaction status, handle idempotency.
- Push provider adapter: send notification and record delivery outcome.
- Email provider adapter: send transactional messages.
- Object storage adapter: upload/download with access control and signed URLs.

The domain modules must not depend directly on a specific vendor's SDK wherever practical.

## 11. Background jobs

Initially, simple scheduled or queued tasks may be handled through a lightweight provider-supported mechanism. Do not rely on a long-running in-process timer in serverless hosting.

Potential jobs:
- Attendance alert after grace period.
- Scheduled notice delivery.
- Payment status reconciliation.
- Report generation.
- Notification retry.

Every job should be idempotent and have retry limits, failure logging, and monitoring.

## 12. Observability

Production should provide:
- Structured application logs with request/correlation IDs.
- Error monitoring.
- Database health and connection monitoring.
- Job failure monitoring.
- Audit logs separate from diagnostic logs.
- Alerts for backup failures, repeated authentication failures, payment webhook failures, and high error rates.

Do not log passwords, tokens, full personal data, or payment secrets.

## 13. Testing strategy

- Unit tests for grading calculations, invoice balance, permission rules, and date handling.
- Integration tests against PostgreSQL for constraints and transactions.
- Authorization tests for each role and resource boundary.
- Cross-tenant isolation tests.
- E2E tests for admission, attendance, result publishing, fee collection, and guardian multi-child access.
- Offline sync tests for duplicate submissions and conflicts.
- Migration tests before each release.

## 14. Deployment evolution

### Local development
Next.js on local machine + local PostgreSQL. Seed only synthetic demo data.

### Free demo
A free managed Postgres and suitable hosting may be used for a non-critical demo after reviewing current limits and commercial terms. Keep backups and do not upload real student data.

### Production
Use hosting and database plans that permit school/commercial use and provide adequate uptime, backups, security controls, and support. Configure custom domain, TLS, monitoring, backup retention, restore testing, and incident response.

## 15. Architecture decisions to record

Maintain an Architecture Decision Record (ADR) for major choices:
- Authentication provider and session model.
- Tenant isolation and RLS strategy.
- Date-only storage strategy.
- Money precision and currency handling.
- File storage provider.
- Payment gateway and webhook verification.
- PWA caching/offline scope.
- Background job provider.
- Backup and recovery targets.
