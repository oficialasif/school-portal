# v2 Update Plan — Unified National Education Directory & Lifecycle Platform

> **Goal:** Evolve the existing multi-tenant school management system from a closed login portal into a **publicly searchable, privacy-first national school & college discovery and management platform** covering Levels 1–12 (Primary, Secondary, Higher Secondary), complete with verified institution profiles, aggregate performance analytics, and an end-to-end online admission workflow.

---

## 1. Current Baseline (v1)

Already built and active in this repository:
- Multi-tenant database schema (`School` with `code`, `slug`, `eiin`, `name`, `nameBn`, `location`, `address`, `phone`, `email`, `logoUrl`, `isActive`).
- Role-based access control for 6 roles: `ADMIN`, `PRINCIPAL`, `TEACHER`, `ACCOUNTANT`, `STUDENT`, `GUARDIAN`.
- Core academic lifecycle: `AcademicSession`, `SchoolClass`, `Section`, `Subject`, `TeacherAssignment`, `Enrollment`.
- Daily operations: `AttendanceSession` / `AttendanceRecord` (`DRAFT` → `SUBMITTED`), `TimetableEntry`, `Homework`, `HomeworkSubmission`, `LeaveRequest`.
- Assessment: `Exam` / `Mark` (`DRAFT` → `SUBMITTED` → `APPROVED` → `PUBLISHED`) with server-side grading.
- Finance: `FeeCategory`, `Invoice`, `Payment` (integer paisa, Cash / Bank / MFS, append-only reversals).
- Platform tools: `SiteConfig` (includes `enableOnlinePayments`), `Notice`, `Notification`, `AuditLog`.
- Bilingual UI (`en` / `bn`), Light/Dark theme, responsive landing page.

---

## 2. Privacy, Security & Architecture Guardrails

Every v2 feature must uphold these non-negotiable rules:

1. **Zero PII on Public Pages:** Public `/schools` and `/schools/[slug]` routes may ONLY expose institutional metadata and **aggregated** statistics (counts, pass rates, GPA summaries). Never expose individual student names, rolls, phone numbers, addresses, guardian details, or unpaid dues.
2. **Explicit Public Opt-In:** Institutions appear in the public directory only when `isActive = true` AND `isPublicListed = true`.
3. **Strict Tenant Isolation:** Every internal query and server action validates session identity, role, and `schoolId` server-side.
4. **Integer-Paisa Money Math:** Admission fees and payment intents strictly use integer paisa (`Int`), never floating-point numbers.
5. **Auditable State Transitions:** Admission approvals, rejections, enrollments, and payment confirmations write immutable entries to `AuditLog`.
6. **Backward Compatibility:** All new Prisma fields are nullable or have safe defaults so existing v1 schools and records keep working without breaking.
7. **Age-Appropriate Portal Access (Primary Level Rule):** For **Primary Level (Classes 1–5)**, young learners do **not** receive Student Portal accounts or credentials. Only **Principal, Teacher, and Guardian** portals are active (with Accountant available for institutional fee management). Student Portal logins are enabled starting from **Secondary Level (Classes 6–10)** and **Higher Secondary Level (Classes 11–12)**.

---

## 3. Phase-by-Phase Roadmap

### Phase 1 — Public Institution Directory & Verified Profiles *(Next Up)*
**Objective:** Give any visitor immediate live value by making verified institutions searchable and transparent without requiring login.

#### 1.1 Schema Changes (`prisma/schema.prisma`)
- Add enums:
  - `InstitutionType`: `SCHOOL`, `COLLEGE`, `SCHOOL_AND_COLLEGE`
  - `EducationLevel`: `PRIMARY`, `SECONDARY`, `HIGHER_SECONDARY`
- Extend `School`:
  - `institutionType` (`InstitutionType`, default `SCHOOL`)
  - `levels` (`EducationLevel[]`, default `[SECONDARY]`)
  - `division` (`String?`), `district` (`String?`), `upazila` (`String?`)
  - `establishedYear` (`Int?`)
  - `website` (`String?`)
  - `about` (`String?`), `aboutBn` (`String?`)
  - `principalName` (`String?`), `principalMessage` (`String?`)
  - `isPublicListed` (`Boolean`, default `false`)
  - `isVerified` (`Boolean`, default `false`)
  - `verifiedAt` (`DateTime?`)
  - Indexes on `[isActive, isPublicListed]`, `[district, upazila]`, `[institutionType]`
- Add `HistoricalResultSummary`:
  - `id`, `schoolId`, `year` (`Int`), `examLabel` (`String`, e.g., `"SSC"`, `"HSC"`, `"Annual"`), `className` (`String?`)
  - `appearedCount` (`Int`), `passedCount` (`Int`), `topGradeCount` (`Int?`), `averageGpa` (`Float?`)
  - `isPublic` (`Boolean`, default `true`), `createdAt`, `updatedAt`
  - Unique on `[schoolId, year, examLabel, className]`

#### 1.2 Server Modules (`modules/directory/`)
- `queries.ts` (public read-only, strictly projected to non-PII fields):
  - `searchPublicSchools({ q, district, upazila, type, level, admissionOpen, page, pageSize })`
  - `getPublicSchoolBySlug(slug)` returning school metadata, active counts (`students`, `teachers`, `classes`), `HistoricalResultSummary[]`, and live published exam aggregate pass rate
  - `getPublicDirectoryFilters()` returning distinct districts, upazilas, types, and levels
- `actions.ts` (authenticated, role-gated):
  - `updateSchoolPublicProfile(input)` — `PRINCIPAL` (own school only)
  - `upsertHistoricalResultSummary(input)` / `deleteHistoricalResultSummary(id)` — `PRINCIPAL` (own school only)
  - `setSchoolVerification(schoolId, isVerified, isPublicListed)` — `ADMIN` only (audited)

#### 1.3 Routes & UI
- `app/(public)/schools/page.tsx` — Searchable & filterable institution directory (search by name/EIIN, filter by district/upazila, type, level, verified badge, admission status).
- `app/(public)/schools/[slug]/page.tsx` — Rich public institution profile:
  - Header with logo, verified badge, EIIN, type, levels, contact & address
  - Current Principal & institutional overview
  - Key aggregate metrics (Active Students, Teachers, Classes, Latest Pass Rate)
  - Year-wise / class-wise historical results table & visual bar chart
  - Admission readiness block (prepares slot for Phase 2 live cycles)
- `components/principal/public-profile-form.tsx` — Principal manages public bio, contact, Principal message, and `HistoricalResultSummary` entries.
- Admin Schools table updated with **Verified** and **Public Listed** toggles.
- Add **"Schools" / "প্রতিষ্ঠানসমূহ"** link to landing page header & footer (bilingual `en` / `bn`).

#### 1.4 Acceptance Criteria
- Unauthenticated visitors can browse `/schools` and open `/schools/[slug]`.
- Unlisted (`isPublicListed = false`) or inactive schools return `404` on `/schools/[slug]` and never appear in search results.
- Zero student/guardian/staff PII appears in the RSC payload or DOM.
- Both English and Bengali labels render cleanly in Light & Dark modes.

---

### Phase 2 — Online Admission System
**Objective:** Let prospective students & guardians apply online to any participating school, track status, and allow Principals to enroll approved applicants in one click.

#### 2.1 Schema Changes
- Add enums:
  - `AdmissionStatus`: `SUBMITTED`, `UNDER_REVIEW`, `SHORTLISTED`, `APPROVED`, `REJECTED`, `ENROLLED`
- Add `AdmissionCycle`:
  - `id`, `schoolId`, `sessionId`, `classId`, `title`
  - `seatLimit` (`Int`), `feePaisa` (`Int`, default `0`)
  - `opensAt` (`DateTime`), `closesAt` (`DateTime`)
  - `requirements` (`String?`), `isPublished` (`Boolean`, default `false`)
- Add `AdmissionApplication`:
  - `id`, `schoolId`, `cycleId`, `trackingCode` (`String`, unique)
  - Applicant fields: `studentName`, `studentNameBn`, `dateOfBirth`, `gender`, `previousSchool`, `previousResult`
  - Guardian fields: `guardianName`, `guardianPhone`, `guardianEmail`
  - Documents: `photoUrl`, `documentUrl`
  - Workflow: `status` (`AdmissionStatus`), `reviewNote`, `reviewedById`, `reviewedAt`, `feePaid` (`Boolean`), `enrolledStudentId` (`String?`)

#### 2.2 Server Modules & Routes
- `modules/admissions/actions.ts`:
  - Public: `submitAdmissionApplication(input)` (rate-limited, generates tracking code), `trackAdmissionApplication(trackingCode, guardianPhone)`.
  - Principal: `createAdmissionCycle`, `updateAdmissionCycle`, `reviewAdmissionApplication`, `enrollApprovedApplicant` (atomic transaction creating `Student`, `Enrollment`, `Guardian`, `GuardianStudent`, optional first `Invoice`, and `AuditLog`).
- Routes:
  - `/schools/[slug]/apply` — Public admission application form.
  - `/admissions/track` — Public application status tracker (by Tracking Code + Guardian Phone).
  - `/principal/admissions` — Manage admission cycles, review queue, shortlist/approve/reject, and 1-click enroll.

#### 2.3 Acceptance Criteria
- Applications are blocked after `closesAt` or when cycle is unpublished.
- Tracking lookup requires both `trackingCode` and matching `guardianPhone` (prevents enumeration).
- 1-click enroll is atomic and idempotent (cannot enroll the same application twice).

---

### Phase 3 — Academic Levels, Departments & Bulk Operations
**Objective:** Fully support Primary (1–5), Secondary (6–10), and Higher Secondary (11–12) structures plus large-school onboarding tools.

#### 3.1 Schema Changes
- Add `level` (`EducationLevel`) to `SchoolClass`.
- Enforce **Primary Level (Classes 1–5) Portal Policy**:
  - When a student's active enrollment is in a `PRIMARY` level class, block automatic Student Portal credential generation (UI hides "Issue Student Login" and server action rejects it with a clear message).
  - Primary classes operate strictly through **Principal, Teacher, and Guardian** portals (with **Accountant** optional for fee ledgers).
  - Guardian Portal displays attendance, teacher remarks, homework notes, published results, dues, and leave requests for primary students.
- Add `AcademicGroup` model (`id`, `schoolId`, `code`, `name`, `nameBn`, e.g., Science, Humanities, Business Studies) for Secondary (9–10) and Higher Secondary (11–12).
- Optional `groupId` on `Enrollment` and `Subject`; add `isOptional` (`Boolean`) on `Subject` for elective / 4th subject handling.

#### 3.2 Features & Routes
- **CSV / Excel Bulk Import:** Import students, guardians, and staff in bulk with dry-run validation preview and row-level error report.
- **Session Promotion Wizard:** Bulk-promote students from Session A → Session B with target class/section selection and automatic roll assignment.
- **Export Reports:** Download tabulation sheets, attendance registers, and financial reconciliation ledgers as CSV/Excel and print-ready PDF.

---

### Phase 4 — Online Payments, Alerts & QR-Verified Documents
**Objective:** Automate fee collection, guardian notifications, and anti-forgery verification for official documents.

#### 4.1 Online Payment Gateway
- Abstract `PaymentGateway` adapter supporting **SSLCommerz / bKash / Nagad** (gated by `SiteConfig.enableOnlinePayments`).
- Add `PaymentIntent` model with `gatewayRef`, `status`, `verifiedAt`, and idempotent webhook handler that creates append-only `Payment` rows only after server-to-server verification.

#### 4.2 External Notification Dispatch
- Provider-agnostic SMS / Email dispatcher hooked into:
  - Daily absence alerts to verified guardians
  - Fee due reminders & receipt confirmations
  - Result publication & admission status updates

#### 4.3 Official Documents & QR Verification
- Auto-generated printable **Admit Cards**, **Student ID Cards**, **Transfer Certificates (TC)**, and **Testimonials**.
- Public `/verify/[code]` endpoint for QR verification of receipts, transcripts, and certificates (non-PII confirmation of authenticity).

---

## 4. Implementation Status Tracker

| Phase | Scope | Status |
|---|---|---|
| **Phase 1** | Public Institution Directory (`/schools`, `/schools/[slug]`), `HistoricalResultSummary`, Principal/Admin controls | Implemented (run `prisma db push` + `prisma generate`) |
| **Phase 2** | Online Admission System (`AdmissionCycle`, `AdmissionApplication`, apply form, tracker, 1-click enroll) | Implemented (run `prisma db push` + `prisma generate`) |
| **Phase 3** | Academic Levels, Primary 1–5 Portal Policy, Departments/Groups, Elective Subjects, Bulk CSV Import, Promotion Wizard | Implemented (run `prisma db push` + `prisma generate`) |
| **Phase 4** | Payment Gateway interface, SMS/Email dispatch interface, QR-Verified Documents (`/verify/[code]`) | Implemented (run `prisma db push` + `prisma generate`) |
