# School Management System — Project Board (Trello Style)

> **Rule:** Every completed feature gets `[x]` only when it is wired to **real Neon Postgres**, verified with `tsc --noEmit` + `next build`. This board is updated after every milestone.

**Last updated:** 2026-12-20  
**Current build:** 27 routes · Prisma 7 + Neon Postgres · Better Auth · Next.js 16 · Vitest 4/4 passed

---

## Columns

### ✅ Done (Complete & Verified)

#### Foundation, Security & Design
- [x] Next.js 16 App Router + TypeScript + Tailwind v4 + shadcn/ui
- [x] `framer-motion`, `gsap`, `lenis`, `lucide-react`, `zod`, `react-hook-form`, `@skiper-ui/skiper40`
- [x] Single-source-of-truth 4-color theme (`#E4F9F5`, `#30E3CA`, `#11999E`, `#40514E`)
- [x] Live theme editor persisted in Neon Postgres `SiteConfig`
- [x] Anti-AI / `unslop` design spec (`docs/design.md`)
- [x] Security baseline v2.0 (`docs/security.md`: 8–128 char password policy, rate limiting, SQLi ban, DevTools defense, admin separation, CSP/headers)
- [x] `next.config.ts` security headers (`poweredByHeader: false`, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`)
- [x] `/privacy`, `/terms`, `CookieConsent` banner (optional OFF by default)
- [x] `/api/health` (minimal) & `/robots.txt` (blocks `/api`, `/admin`, role portals)
- [x] PWA Web App Manifest (`/manifest.webmanifest`)
- [x] Bangla / English (`বাংলা` / `EN`) cookie-persisted language switcher

#### Role Portals & Core Flows (Real Neon Postgres)
- [x] **Admin (`/admin`)** — Website/server admin ONLY (live theme colors, site name, version, maintenance mode, feature toggles, platform audit log; **zero school data**)
- [x] **Principal (`/principal`)** — Clean school dashboard overview + live counts
- [x] **Academics (`/principal/academics`)** — Create, Read, **Activate Session**, **Delete unused Class**, Sections, Subjects
- [x] **Students (`/principal/students`)** — Admit Student + Auto Guardian Create/Link + Enrollment + Searchable Read table + **Update Student Status** (`ACTIVE`/`TRANSFERRED`/`GRADUATED`/`SUSPENDED`/`ARCHIVED`)
- [x] **Staff (`/principal/staff`)** — Create & Read Staff + Teacher Assignments (**Create & Remove**)
- [x] **Exams (`/principal/exams`)** — Create Exam, Read, Approve / Publish / **Return to Draft (version bump)** / **Delete Draft**
- [x] **Notices (`/principal/notices`)** — Create, Read, **Delete** targeted notices
- [x] **Credentials (`/principal/credentials`)** — Principal issues Better Auth hashed login accounts (`TEACHER`/`ACCOUNTANT`/`STUDENT`/`GUARDIAN`), Activate/Deactivate + session revoke
- [x] **Activity & Leaves (`/principal/audit`)** — School audit log viewer + Leave Request Approve/Reject
- [x] **Teacher (`/teacher`)** — Section/date Attendance roster (`P` `A` `L` `E` upsert) + Marks entry with server-side SSC GPA 5.0
- [x] **Teacher (`/teacher/homework`)** — Create, Read, **Delete** Homework & Class Routine entries
- [x] **Accountant (`/accountant`)** — Create & Read Fee Categories, Generate Invoices, **Void unpaid Invoice**, Record Partial/Full Payments (`CASH`/`BANK`/`MFS`) in integer **paisa**, live Reconciliation
- [x] **Accountant (`/accountant/receipts` & `/accountant/receipts/[id]`)** — Printable Receipts ledger, **Dedicated Printable Single Receipt view**, & **Append-only Payment Reversal**
- [x] **Student (`/student`)** — Live attendance rate, published results, notices
- [x] **Student (`/student/routine`)** — Live Class Routine & Homework
- [x] **Student (`/student/report-card`)** — Printable Transcript / Report Card
- [x] **Guardian (`/guardian`)** — Verified multi-child switcher, live attendance, published results, fees/receipts, notices
- [x] **Guardian (`/guardian/leave`)** — Create & Read Leave Requests
- [x] **Charts (`Recharts`)** — Enrollment-by-class chart on `/principal`, Reconciliation chart (`Cash` / `Bank` / `MFS`) on `/accountant`
- [x] **Credentials Password Reset** — Principal `resetUserPasswordAction` (salted Better Auth hash + active session revoke + audit log)
- [x] **Attendance Correction Action** — `correctAttendanceAction` with mandatory reason & audit trail
- [x] **Unit Tests (`Vitest`)** — `tests/unit/domain.test.ts` (4/4 passing: SSC GPA 5.0 grading, integer paisa money math, 8–128 char password policy)

---

### 📋 Launch / Optional Enhancements (Pre-Production)

- [ ] Set `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `REQUIRE_PORTAL_AUTH=true` in production environment
- [ ] Run Neon Postgres automated backup & restore drill before onboarding real student data
- [ ] Configure Upstash Redis / edge rate limiter for multi-instance production
- [ ] Optional future: Offline IndexedDB (`Dexie`) attendance drafts, full `t(...)` Bangla form labels, Playwright E2E suite, PostgreSQL RLS policies

---

### Legend
| Symbol | Meaning |
| --- | --- |
| `[x]` | Complete, wired to Neon Postgres, verified with build |
| `[ ]` | Not complete yet (partial or backlog) |
