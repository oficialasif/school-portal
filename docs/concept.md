# School Management System — Product Concept

**Document status:** Baseline concept  
**Version:** 1.0  
**Product type:** Web-based School Management System (SMS)  
**Initial market:** A single Bangladeshi high school; designed for future multi-school SaaS

## 1. Product vision

Build a reliable, easy-to-use School Management System that brings a school's daily academic, administrative, financial, and communication activities into one secure digital platform.

The first release should solve the practical needs of a small high school with approximately 200–500 students and Classes 6–10. The system must not be hardcoded for only those classes: school administrators should be able to configure academic sessions, classes, sections, subjects, grading rules, fee categories, and other school-specific settings.

The product begins as a single-school deployment but must use tenant-aware data design so that it can evolve into a multi-school SaaS product without rewriting its core domain model.

## 2. Problem statement

Many small schools manage student records, attendance, examination marks, fees, notices, and parent communication through paper registers, spreadsheets, messaging groups, and disconnected tools. This creates several problems:

- Student information is duplicated or difficult to update.
- Attendance records and guardian notifications are delayed.
- Examination marks and report cards require repetitive manual work.
- Fee dues, partial payments, receipts, and reconciliation are difficult to track.
- Guardians do not have one trusted place to view their children's school information.
- Historical academic records can be lost when a student moves to a new class or session.
- School management cannot easily generate consistent reports.

The system should reduce repetitive work, improve record accuracy, and make relevant information available to authorized users.

## 3. Product goals

1. Maintain a reliable central record for students, guardians, teachers, classes, and academic sessions.
2. Make class-wise attendance recording fast and auditable.
3. Support configurable examinations, marks, grading, GPA, result approval, and report cards.
4. Track fees through invoices, partial payments, receipts, reversals, and reconciliation.
5. Give guardians controlled access to all linked children through one account.
6. Provide role-based dashboards and permissions.
7. Work well on desktop and mobile browsers and be installable as a PWA.
8. Support Bangla and English user interfaces.
9. Keep the initial development and demo infrastructure free where practical, without treating free tiers as a safe production guarantee.
10. Preserve a path to multi-school SaaS.

## 4. Non-goals for the first release

The first release is not intended to provide:

- A full learning management system with video lessons and live classes.
- Payroll, HR attendance, inventory, transport GPS, hostel management, or library circulation.
- Biometric attendance hardware integration.
- Native Android or iOS applications.
- Automated SMS at scale.
- Live online payment collection in production before merchant onboarding and gateway verification.
- AI-based student grading or disciplinary decisions.
- Public access to student records or public result search without an approved privacy policy.

These can be considered later based on school demand.

## 5. Target users and roles

| Role | Main responsibility | Typical access |
|---|---|---|
| Admin | Configure and operate the system | School-wide configuration and administration |
| Principal | Academic oversight and approvals | Academic dashboards, result approval, reports |
| Teacher | Manage assigned classes and subjects | Assigned attendance, homework, marks, student context |
| Accountant | Manage school finance | Fee structures, invoices, payments, receipts, finance reports |
| Student | View own academic information | Own routine, homework, attendance and published results |
| Guardian | Follow linked child or children | Linked children's attendance, results, dues, receipts and communication |

Roles are not a substitute for resource-level authorization. For example, a teacher should only access classes and subjects assigned to that teacher, even if the teacher role can access the attendance module.

## 6. Product principles

- **School-configurable:** Academic and financial rules are settings, not hardcoded assumptions.
- **Privacy by default:** Users see only information required for their role and relationship.
- **Historical integrity:** Previous sessions, enrollments, results, and financial transactions remain traceable.
- **Auditability:** Sensitive changes have actor, timestamp, reason, and before/after context where appropriate.
- **Accessible UX:** Clear forms, readable tables, mobile-friendly controls, and Bangla text support.
- **Resilient workflows:** Draft attendance may be captured offline, but server validation is required before it becomes final.
- **Incremental delivery:** Build and verify one milestone at a time.
- **No false free-tier promise:** Free plans are for development and demos; production reliability requires a budget.

## 7. Main product modules

1. School setup and academic structure
2. Authentication, accounts, roles, and permissions
3. Student admission and profiles
4. Teacher and staff profiles
5. Guardian relationships and verification
6. Academic sessions, enrollment, classes, sections, and subjects
7. Attendance
8. Class routine and calendar
9. Homework and assignments
10. Examination, marks, grading, GPA, result approval, and report cards
11. Fees, invoices, payments, receipts, refunds/reversals, and reconciliation
12. Notices, events, and announcements
13. Guardian and student portals
14. Notifications
15. Reports, exports, and audit logs
16. PWA and offline draft support

## 8. Primary user journeys

### 8.1 School onboarding
Admin creates the school profile, configures academic sessions, classes, sections, subjects, grading rules, fee categories, staff accounts, and initial permissions.

### 8.2 Student admission
Admin records an applicant, confirms admission, creates the student profile, links one or more guardians, and creates an enrollment in the active academic session.

### 8.3 Attendance
Teacher opens an assigned class and date, marks each enrolled student as present, absent, late, or excused, reviews the list, and submits it. Corrections after submission follow a controlled correction flow. Guardian alerts follow the school's configured grace period.

### 8.4 Examination and result
Authorized staff create an exam, define subjects and assessment components, enter marks, validate totals, submit marks for review, and obtain approval before publishing. Published results are versioned and report cards can be generated.

### 8.5 Fee collection
Accountant configures fee structures, creates student invoices, records cash/bank/mobile financial payments, issues receipts, allocates payments to invoices, and reconciles the day's collections. Online payment is enabled only after a gateway is configured and verified server-side.

### 8.6 Guardian multi-child access
Guardian signs in once, selects a linked child, and views that child's attendance, homework, routine, published results, dues, invoices, receipts, and school notices. Access to each child is checked on the server.

## 9. Success measures

Initial pilot metrics:

- 100% of active students have a unique school student code.
- At least 90% of attendance sessions are submitted on the same school day.
- No duplicate finalized attendance record for the same student and attendance session.
- All published results have an approval record and version.
- All recorded financial collections have a receipt or documented exception.
- All guardian-to-student links are verified or explicitly marked pending.
- No known cross-school data exposure in authorization tests.
- Admin and teacher users can complete their core workflows with minimal training.

Targets should be reviewed with the pilot school and adjusted based on real usage.

## 10. Assumptions and open decisions

- Initial school is in Bangladesh; school timezone defaults to `Asia/Dhaka`, configurable per school.
- Currency defaults to BDT, but monetary values should be stored as integer minor units.
- Academic structure starts with Classes 6–10 but remains configurable.
- Grading rules are defined by the school and may vary by exam/session.
- Online payments begin in sandbox/test mode.
- SMS is deferred until a provider and budget are selected.
- Data retention, guardian verification, consent, and local legal requirements must be reviewed before production launch.

## 11. Release strategy

- **Prototype:** Local-only app, seed data, no real student data.
- **Pilot:** One school, limited real users, security review, backups, documented support process.
- **Production:** Reliable hosting, managed database, backups and restore tests, monitoring, domain, privacy terms, incident response, and payment gateway approval where applicable.
- **SaaS expansion:** Tenant onboarding, tenant isolation tests, subscription/billing model, operational tooling, and support processes.
