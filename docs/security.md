# Security Requirements and Controls

**Product:** School Management System  
**Version:** 2.0  
**Auth stack:** Better Auth (self-hosted with Prisma + Neon Postgres)  
**Security posture:** Privacy-first, deny-by-default, defense in depth  
**Applies to:** Local development, pilot, production, and future SaaS

---

## 1. Security Objectives & Defense-in-Depth Reality

No internet-connected application can guarantee it will never be targeted. The goal of this baseline is **defense in depth**: block attacks early, and **minimize blast radius** so that even if a single layer is probed, misconfigured, or compromised, attacker impact is contained and no sensitive data or financial record is silently damaged.

Protection goals:
- **Confidentiality:** Users see only records authorized for their role, school, and relationship.
- **Integrity:** Attendance, marks, results, and financial records cannot be silently altered or tampered with (including from browser DevTools).
- **Availability:** Rate limiting, CDN/WAF, connection pooling, load balancing, and tested backups keep the school operational.
- **Accountability:** Sensitive actions leave an immutable audit trail tied to an authenticated actor.

> This document is an engineering security baseline, not a legal certification or a substitute for a professional penetration test.

---

## 2. Layered Defense Architecture

```text
Internet
  -> CDN / DNS / WAF / DDoS Shield (e.g., Cloudflare)
  -> Load Balancer / Stateless App Instances
  -> Rate Limiter (per IP + per account + per action)
  -> Security Headers & CSP
  -> Better Auth Session & CSRF Verification
  -> Server-Side RBAC + Resource Ownership + schoolId Scope
  -> Zod Schema Validation (allowlists, bounds, UUID checks)
  -> Prisma Parameterized Queries + Neon Pooled Connections (+ optional RLS)
  -> Least-Privilege Database Role
  -> Append-Only Audit Log + Encrypted Automated Backups
```

---

## 3. Data Classification

| Classification | Examples | Required handling |
|---|---|---|
| Public | Landing page, privacy policy, explicitly public school notices | Approved publication only |
| Internal | Timetable drafts, internal operational notes | Authenticated school users |
| Confidential | Student profiles, guardian contacts, attendance, marks, invoices | Strict role, assignment, and guardian-link checks |
| Highly restricted | Passwords, auth secrets, session tokens, DB URLs, payment secrets | Never expose to browser, client bundles, or logs |

Collect only data required for school operations. Avoid national ID, biometric, or medical records unless the school establishes a clear lawful policy and extra safeguards.

---

## 4. Authentication & Password Policy (Better Auth)

### 4.1 Password Rules & Limits
- **Minimum length:** `8` characters for all users (recommend `10–12+` for Admin, Principal, and Accountant).
- **Maximum length:** `128` characters (prevents oversized-input hashing DoS).
- **Weak password rejection:**
  - Block common/compromised passwords (e.g., `12345678`, `password`, `qwerty123`, `11111111`).
  - Block passwords containing the user's email, phone number, name, student code, employee code, or school name.
  - Require a mix of character classes **or** a high-entropy passphrase (validated both client-side for UX strength meter and strictly server-side).
  - Never allow reusing the previous password on forced reset.
- **Storage:** Hash passwords using **Better Auth**'s maintained modern KDF (`scrypt` / `Argon2id` configuration). Never store plaintext or reversible encrypted passwords. Never write custom crypto.

### 4.2 Brute-Force Protection & Login Limits
- Progressive slowdown / temporary account lockout after repeated failed attempts (e.g., `5` failed attempts → short cooldown, escalating with repeated lockouts).
- Rate limit login, forgot-password, reset-password, and invite-acceptance endpoints per IP **and** per account identifier.
- Use generic error messages (`Invalid credentials`) so attackers cannot enumerate whether an email/phone exists.
- Password reset tokens must be cryptographically random, single-use, hashed in storage, and expire quickly (e.g., `15–30` minutes).

### 4.3 Sessions & Cookies
- HTTP-only, `SameSite=Lax` (or `Strict` where compatible), and `Secure` (production HTTPS) session cookies.
- Short idle/session expiry appropriate for privileged roles (stricter for Admin/Principal/Accountant than read-only views).
- Immediately revoke active sessions on password reset, role change, account deactivation, or suspected compromise.
- Enforce optional/required **MFA (TOTP)** for Admin, Principal, and Accountant accounts before production launch.

---

## 5. Rate Limiting, Load Balancing & DDoS Protection

### 5.1 Application Rate Limits
Apply sliding-window or token-bucket limits (backed by Redis/Upstash or edge store in multi-instance production; never rely only on in-memory maps once horizontally scaled):

| Endpoint / Action | Suggested Starting Limit | Scope |
|---|---|---|
| Login / Sign-in | `5` req / min, `20` req / hour | IP + identifier |
| Password reset / OTP / Invite | `3` req / 15 min | IP + identifier |
| Public pages & forms | `60` req / min | IP |
| Authenticated API / Server Actions | `120` req / min | User + IP |
| Exports / PDF report generation | `10` req / min | User |
| Payment webhook | High burst with strict signature check | Gateway IP / signature |

Return `429 Too Many Requests` with `Retry-After` header and a safe, minimal message.

### 5.2 Load Balancing & Availability
- Put a **CDN + WAF / DDoS shield** (e.g., Cloudflare) in front of production traffic.
- Keep the Next.js app **stateless** so traffic can be load-balanced across multiple instances horizontally.
- Use **Neon pooled connection string (`DATABASE_URL`)** for runtime queries and unpooled (`DATABASE_URL_UNPOOLED`) only for migrations.
- Enforce request body size limits, upload size limits, query pagination limits (`max 100` rows/page), and server timeouts so a single heavy request cannot exhaust resources.
- Use health-check endpoints (`/api/health` returning minimal `{ status: "ok" }` with no version, DB host, or secret leakage) for load balancer readiness checks.

---

## 6. Hiding & Protecting Admin and API Routes

> **Important principle:** Hiding routes reduces automated scanning noise, **not** risk on its own. Every hidden route MUST still enforce full server-side authentication, authorization, and tenant scoping.

### 6.1 Admin Route Protection
- Never render admin route links, menus, or role-specific bundles to unauthorized users.
- Optionally mount privileged admin routes behind a configurable, non-obvious prefix (e.g., via environment config) for pilot/production deployments.
- Return **`404 Not Found`** (not `403` and not a revealing redirect message) to unauthenticated or unauthorized requests targeting restricted admin paths/actions.
- Mark admin and authenticated routes with `X-Robots-Tag: noindex, nofollow` and exclude them in `robots.txt`.
- Allow optional IP allowlist / MFA step-up for high-risk actions (role grants, school config, financial reversals, audit exports).

### 6.2 API Route Protection
- Do **not** expose public REST/Swagger/OpenAPI/GraphQL introspection endpoints in production.
- Prefer **Server Actions** or session-authenticated internal Route Handlers with explicit Zod input validation and `Cache-Control: no-store`.
- Validate `Content-Type`, request method, origin/CSRF headers, and exact allowed fields (reject unexpected mass-assignment properties).
- Never expose database IDs, internal stack traces, SQL errors, framework versions (`X-Powered-By: false`), or debug routes in production responses.
- Keep webhooks isolated under `/api/webhooks/*` with cryptographic signature verification, timestamp replay check, and idempotency keys.

---

## 7. SQL Injection Prevention

- Use **Prisma ORM** parameterized queries exclusively for all database access.
- **Strictly forbid** string concatenation/interpolation in `$queryRawUnsafe`, `$executeRawUnsafe`, or dynamic SQL builders.
- If a raw query is ever truly unavoidable, use Prisma tagged template `$queryRaw` (parameterized) and document why in code review.
- Validate all dynamic **sort columns, filter keys, and directions** against an explicit server-side allowlist (never pass user strings directly into `orderBy` or `where`).
- Validate every ID with Zod (UUID format) before querying.
- Run the application with a **least-privilege PostgreSQL role** (no `SUPERUSER`, no `DROP DATABASE`, no unneeded schema privileges in runtime).

---

## 8. Browser DevTools & DOM Manipulation Defense

Assume **everything in the browser is attacker-controlled**. Anyone can open Chrome DevTools to:
- Edit HTML/CSS, remove `disabled` or `readonly`, reveal hidden buttons.
- Modify hidden form inputs (`schoolId`, `studentId`, `role`, `feeAmount`, `discount`, `marks`).
- Tamper with `localStorage`, `sessionStorage`, React state, or cookies.
- Replay or craft `fetch` / Server Action requests directly.

**Mandatory server-side defenses:**
1. **Never trust client calculations:** Recompute invoice totals, discounts, balances, GPA, grades, and pass/fail status **on the server** from database values.
2. **Never trust client identity or scope:** Always derive `userId`, `role`, and `schoolId` from the verified Better Auth server session.
3. **Never trust UI state:** Disabled buttons, read-only fields, and hidden nav items are UX only. Every Server Action / Route Handler must independently re-verify permissions and state transitions (e.g., cannot edit marks after `approved`/`published`).
4. **No sensitive data in DOM / `localStorage`:** Store zero secrets, tokens, or unmasked sensitive PII in `localStorage`, `sessionStorage`, URL query strings, or hidden inputs.
5. **Prevent XSS & script injection:**
   - Never use `dangerouslySetInnerHTML`, `innerHTML`, or `eval`.
   - Escape all user-generated text automatically via React; sanitize if rich text is ever introduced.
   - Apply a strict **Content Security Policy (CSP)**, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (`frame-ancestors 'none'`), `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

---

## 9. Privacy Policy & Cookie Consent

### 9.1 Privacy Policy (`/privacy`) & Terms (`/terms`)
Publish clear, accessible pages in **Bangla and English** linked from the public site, login screen, and authenticated footer, covering:
- What personal data is collected (student, guardian, teacher, attendance, exam, and fee records).
- Why the school collects it and legal/consent basis (especially for minors / guardian authorization).
- Who can access each category of data (role & guardian-link boundaries).
- Data retention, archival, correction, and deletion request process.
- Third-party service providers used (hosting, database, push/email notifications, payment gateway when enabled).
- Security incident notification policy and school data-protection contact.

### 9.2 Cookie Consent
- Display a minimal, clear **Cookie Consent** banner on first visit to public/login pages with equal-weight choices (`Accept optional` / `Reject optional` / `Manage preferences`). No dark patterns.
- **Strictly Necessary Cookies (always on, disclosed clearly):**
  - Better Auth HTTP-only session cookie
  - CSRF protection cookie
  - Language (`bn`/`en`) & theme preference cookie
  - Cookie consent choice cookie
- **Optional Cookies (OFF by default):**
  - Any analytics, telemetry, or non-essential third-party scripts must **not** load until the user explicitly opts in.
- Provide a persistent footer link to reopen and withdraw/change cookie preferences at any time.

---

## 10. Authorization, RBAC & Tenant Isolation

Roles: `Admin`, `Principal`, `Teacher`, `Accountant`, `Student`, `Guardian`.

1. **Deny by default** on every page, Server Action, Route Handler, and export.
2. Check **role permission + resource ownership/assignment + `schoolId`**.
3. **Teachers:** only assigned classes, sections, and subjects.
4. **Guardians:** only **verified**, active linked children; revoking a link immediately revokes access.
5. **Students:** only their own records and published results.
6. **Accountants:** financial modules only; cannot edit/publish academic marks unless explicitly granted.
7. **Principals:** explicit review/approval permissions with audit log.
8. **Multi-tenant safety:** Include `schoolId` on all school-owned tables and unique constraints. Verify both sides of every relationship belong to the same school. Consider **PostgreSQL Row-Level Security (RLS)** as extra defense in depth.
9. Write automated integration tests attempting cross-school and cross-student reads/writes.

---

## 11. Domain Integrity Controls

### Attendance Integrity
- Draft → Submitted lifecycle with database unique constraint (one record per student per attendance session).
- Post-submission corrections require explicit permission, reason, actor, timestamp, and before/after audit entry.
- Offline IndexedDB drafts carry idempotency keys and are **untrusted** until validated server-side.
- Guardian absence alerts respect the school-configurable grace period.

### Examination & Result Integrity
- Validate marks against maximums and prevent overlapping grade bands.
- Separate entry, review, approval, and publication steps.
- Published results are immutable **versioned snapshots**; corrections produce a new version with reason and audit trail.

### Financial Integrity
- Money stored as integer minor units (**paisa**, `BigInt`/bounded int), never floats.
- Separate `Invoice`, `Payment`, `PaymentAllocation`, `Receipt`, and `RefundOrReversal`.
- Append-only financial ledger: never hard-delete or silently edit finalized transactions.
- Never store card PAN, CVV, or payment gateway secrets.
- Online payment success is confirmed **only** via verified server-side webhook signature/amount/currency/idempotency check—never a browser redirect.

---

## 12. File Upload Security
- Validate MIME type, extension allowlist, magic bytes (where practical), and strict file size limit.
- Store uploads outside executable/public web paths using randomized object keys in private storage.
- Serve private files through permission-checked, short-lived signed URLs with `Content-Disposition: attachment` where appropriate.
- Never execute or blindly render uploaded SVG/HTML files inline.

---

## 13. Secrets, Dependencies & Supply Chain
- Store secrets strictly in environment variables or a secret manager (`.env.local` git-ignored; commit `.env.example` with placeholders only).
- Separate dev, staging, and production credentials and databases.
- Rotate any secret immediately if exposed (including API keys or tokens).
- Run `npm audit` / automated dependency vulnerability checks regularly; keep dependencies pinned and updated.
- Never paste secrets, `.env` values, or real student PII into AI prompts, screenshots, issue trackers, or logs.

---

## 14. Audit Logging & Monitoring
Audit all sensitive events in an append-only table:
- Login/logout failures, password resets, account deactivation, MFA/role/permission changes.
- Student profile and enrollment changes.
- Guardian link creation, verification, and revocation.
- Attendance submission and correction.
- Marks changes, result approval, and publication.
- Invoice, payment, allocation, reversal, refund, and reconciliation actions.
- School settings, grading, and fee configuration changes.
- Data exports and restricted admin access.

Fields: `schoolId`, `actorId`, `action`, `entityType`, `entityId`, `timestamp`, `requestId`, `ipHash` (where appropriate), `reason`, and safe before/after metadata. **Never log passwords, tokens, session IDs, or full payment credentials.**

---

## 15. Backups, Recovery & Incident Response

### Backups & Recovery
- Automated encrypted database backups (plus point-in-time recovery in production).
- Approved retention policy + scheduled **restore drills** (a backup is not valid until restored and verified).
- Documented RPO (acceptable data loss) and RTO (acceptable recovery time) before real student data enters production.

### Incident Response Runbook
1. **Detect & triage:** Identify scope from audit logs, error monitoring, and alerts.
2. **Contain:** Revoke compromised sessions/keys, disable affected accounts or routes, enable WAF challenge if under attack.
3. **Preserve evidence:** Keep immutable logs intact for investigation.
4. **Assess impact:** Identify affected schools, accounts, or records.
5. **Recover:** Restore from verified clean backup if integrity is affected; patch root cause.
6. **Notify:** Inform school leadership and affected parties as required by policy/law.
7. **Post-incident review:** Rotate credentials, add regression tests, update this document.

---

## 16. Pre-Production Security Checklist

- [ ] Better Auth configured with HTTP-only, `Secure`, `SameSite` cookies and session revocation
- [ ] Password policy enforces min `8` chars (10–12+ for privileged), max `128`, blocks weak/common passwords
- [ ] Login, reset, invite, API, and export rate limits active (`429` + `Retry-After`)
- [ ] CDN/WAF/load balancing + Neon pooled connections + `/api/health` configured
- [ ] Admin routes hidden from non-admins, return `404` when unauthorized, `X-Robots-Tag: noindex, nofollow`
- [ ] No public introspection/debug routes; `X-Powered-By` disabled; security headers + CSP active
- [ ] Zero `$queryRawUnsafe` / `$executeRawUnsafe`; all inputs and sort keys validated with Zod allowlists
- [ ] All fees, totals, GPA, roles, `schoolId`, and state transitions recomputed/verified server-side (DevTools tampering fails)
- [ ] No sensitive data or tokens in `localStorage`, `sessionStorage`, or DOM hidden inputs
- [ ] Privacy Policy (`/privacy`), Terms (`/terms`), and Cookie Consent banner live (optional cookies OFF by default)
- [ ] Teacher, Guardian, Student, Accountant, Principal, and cross-school isolation tests pass
- [ ] Attendance unique constraints, result approval/versioning, and append-only finance ledger verified
- [ ] Payment webhook signature, amount, currency, and idempotency verified (before live payments)
- [ ] Dependency audit clean; secrets absent from client bundle, Git history, and logs
- [ ] Encrypted backup restore drill completed and passed
