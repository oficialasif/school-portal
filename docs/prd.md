# Product Requirements Document (PRD)

**Product:** School Management System  
**Version:** 1.0  
**Status:** Baseline for MVP planning  
**Primary locale:** Bangladesh (`Asia/Dhaka`, BDT)  
**Initial scale:** 200–500 students, one school  
**Architecture direction:** Modular monolith, tenant-aware

## 1. Executive summary

The School Management System (SMS) is a responsive web application and installable PWA for managing a high school's administrative, academic, financial, and guardian communication workflows. The MVP focuses on school setup, user access, student admission, attendance, examination/results, fees, notices, and guardian access.

The initial deployment serves one school. Every school-owned entity must nevertheless be scoped to a `schoolId` (or be reachable only through a school-scoped parent) to support future multi-tenant operation.

## 2. Objectives

- Replace fragmented paper/spreadsheet processes with a consistent system.
- Reduce manual duplication and improve data accuracy.
- Preserve student academic history across sessions.
- Provide timely, role-appropriate information to guardians.
- Ensure financial transactions and result publication are traceable.
- Support Bangla and English.
- Start with no-cost local development and free-tier demo services where suitable.

## 3. Users and permissions

### 3.1 Roles

- **Admin:** School setup, users, academic structure, student/staff records, system configuration, and broad school operations.
- **Principal:** Academic oversight, approval of results and designated academic changes, school reports.
- **Teacher:** Assigned classes/subjects, attendance, homework, and marks entry where authorized.
- **Accountant:** Fee configuration, invoices, payment recording, receipts, refunds/reversals, reconciliation, and finance reports.
- **Student:** Own routine, homework, attendance summary, notices, and published results.
- **Guardian:** Information for verified linked children, fee status, receipts, notices, and approved communication.

A user may hold more than one role only if the school explicitly grants it. Permission checks must be server-side and include school scope plus resource ownership/assignment.

### 3.2 Authorization requirements

- Deny by default.
- Enforce role permissions on every server action, route handler, and data query.
- Check resource scope (school, class, section, subject, student, guardian link).
- Never trust a role, school ID, student ID, or guardian-child link supplied by the browser without validating it against the authenticated session and database.
- UI hiding is usability only; it is not security.

## 4. MVP scope

### P0 — Required for first usable school pilot

1. School profile and academic setup
2. Authentication and account lifecycle
3. Role-based and resource-level permissions
4. Student and guardian profiles
5. Teacher/staff profiles
6. Academic sessions, classes, sections, subjects, and teacher assignments
7. Enrollment history
8. Attendance
9. Basic notices
10. Audit log for sensitive actions
11. Basic dashboard and reports
12. Bangla/English localization foundation

### P1 — Required before broad operational use

1. Examination setup and marks entry
2. Configurable grading and GPA
3. Result approval, publishing, versioning, and report cards
4. Fee categories and fee structures
5. Invoices, partial payments, allocations, receipts, and reconciliation
6. Guardian portal with multi-child switcher
7. Student portal
8. PWA installation and offline attendance drafts
9. In-app notifications and push notification foundation

### P2 — Later enhancements

- SMS gateway integration
- Online payment gateway production integration
- Advanced analytics and scheduled reports
- Bulk import/export with validation
- Leave applications and approval workflow
- Parent-teacher messaging
- Document management and storage
- Additional modules such as transport, library, payroll, and inventory

## 5. Functional requirements

### FR-01 School profile
- Admin can create and update school name, logo, address, contact information, timezone, currency, and preferred languages.
- Each school has a stable unique identifier and unique slug/code.
- School configuration changes are audit logged.

### FR-02 Academic structure
- Admin can create academic sessions with start/end dates and active status.
- Admin can create, edit, archive classes and sections.
- Admin can define subjects and map them to classes/sessions.
- Admin can assign teachers to classes, sections, and subjects.
- The system must not assume only Classes 6–10.

### FR-03 Student admission and profile
- Admin can create an applicant/student profile with a unique student code within the school.
- Required fields are configurable where practical; sensitive personal fields should be minimized.
- Student status supports applicant, active, transferred, graduated, suspended, and archived (final lifecycle to be configured).
- A student can have enrollment records across multiple academic sessions.
- Historical enrollment records must not be overwritten when a student advances to another class.
- Roll number uniqueness is enforced within session/class/section.

### FR-04 Guardian relationship
- A guardian can be linked to multiple students.
- A student can have multiple guardians.
- Relationship type can be Father, Mother, Local Guardian, or configurable equivalent.
- Relationship includes verification status and primary-contact designation.
- Guardian access is limited to students with an active, verified relationship, subject to school policy.
- Changes to guardian links are audited.

### FR-05 Teacher and staff
- Admin can create staff profiles and employee codes unique within a school.
- Staff accounts can be activated/deactivated.
- Teacher assignments determine which classes/subjects the teacher can access.
- Deactivation must not delete historical academic records.

### FR-06 Attendance
- Teacher can open an attendance session for an assigned class/section/date.
- Status values: present, absent, late, excused.
- One finalized attendance record per student per attendance session.
- Teacher can save a draft and submit it.
- Submitted attendance corrections require permission, reason, actor, and timestamp.
- Offline drafts may be stored locally and synced later; the server validates them before finalization.
- Guardian absence alerts must respect a school-configurable grace/correction window.
- Attendance dates use school-local date-only semantics, not browser timezone conversion.

### FR-07 Routine and homework
- Authorized staff can create class/section/subject timetable entries.
- The system detects conflicting teacher/room/time assignments where configured.
- Teachers can publish homework with title, instructions, due date, attachments (when storage is available), and target class/section.
- Students and guardians can view relevant published homework.

### FR-08 Examination and results
- Authorized staff can create exam definitions for an academic session.
- Exams can include subjects and configurable assessment components.
- Marks must be validated against maximum marks and configured rules.
- Grading scales are school-configurable and must not contain overlapping percentage ranges.
- GPA/grade calculation follows the school's configured rules and must be versioned with the result.
- Marks can move through draft, submitted, approved, and published states.
- Only authorized approvers can approve results.
- Published results are immutable snapshots; corrections create a new version with an audit trail.
- Report cards can be generated as PDFs.
- Students and guardians see only published results.

### FR-09 Fees and finance
- Admin/accountant can configure fee categories and fee structures.
- System can generate invoices for a student/session/period.
- An invoice can be paid in multiple installments.
- Payments can be recorded against one or more invoices through explicit allocations.
- Supported manual methods include cash, bank, and mobile financial service, subject to school policy.
- Every successful collection generates a receipt number unique within the school.
- Refunds/reversals are separate immutable records linked to the original payment.
- Financial records must not be directly deleted or silently edited.
- Reconciliation report compares recorded collections, allocations, reversals, and cash/bank totals.
- Online payments remain sandbox-only until merchant onboarding and secure webhook verification are completed.

### FR-10 Notices and events
- Authorized staff can draft, schedule, publish, and archive notices.
- Target audience can be whole school, selected class/section, teachers, students, or guardians.
- Users see notices relevant to their school and audience.
- Publication and edits are audited.

### FR-11 Guardian portal
- Guardian can sign in and switch between linked children.
- Guardian can view each child's attendance, homework, routine, published results, invoices, dues, receipts, and notices.
- Guardian can submit leave requests if the school enables the feature.
- Guardian cannot view another student's information by changing URL or request parameters.

### FR-12 Student portal
- Student can view own profile summary, timetable, homework, attendance summary, notices, and published results.
- Student cannot change official academic or financial records.

### FR-13 Notifications
- In-app notifications are the baseline.
- Push notifications may use Firebase Cloud Messaging.
- SMS is deferred until a provider and operating budget are approved.
- Notification content must not expose unnecessary sensitive information on lock screens.
- Notification sending must be idempotent where retries are possible.

### FR-14 Reports and exports
- Attendance summaries by date/class/section/student.
- Academic result summaries by exam/class/subject.
- Financial summaries for invoices, collections, dues, reversals, and reconciliation.
- Exports must be permission checked and logged.
- Exported data must include only the fields needed for the report.

### FR-15 Audit log
- Record sensitive actions: user/role changes, student profile changes, guardian-link changes, attendance corrections, marks approval/publication, invoice/payment/reversal actions, and school configuration changes.
- Capture actor, school, action, entity type/id, timestamp, reason where required, and safe before/after metadata.
- Never log passwords, authentication tokens, full payment secrets, or unnecessary sensitive data.

## 6. Non-functional requirements

### Performance
- For the initial school size, common dashboard and list views should normally load within 2–3 seconds on a reasonable broadband connection.
- Use pagination for large lists; do not fetch all records by default.
- Add indexes for common filters and tenant-scoped queries.
- Avoid N+1 database query patterns.

### Availability and recovery
- Local prototype has no uptime guarantee.
- Production must have automated backups, tested restore procedures, monitoring, and a documented recovery objective.
- Free database tiers may sleep, pause, impose quotas, or lack SLA; they are not a production reliability plan.

### Security and privacy
- TLS for production traffic.
- Secure password hashing through a maintained authentication library.
- Secure, HTTP-only, same-site cookies for sessions where applicable.
- Server-side authorization on every protected operation.
- Rate limiting for authentication and sensitive endpoints.
- Audit logging for critical operations.
- Data minimization and retention policy.
- No real student data in public demos or untrusted AI prompts.

### Accessibility and usability
- Responsive layouts for mobile, tablet, and desktop.
- Keyboard accessible forms and controls.
- Visible labels, clear validation messages, sufficient contrast.
- Bangla font rendering and date/number formatting must be tested.

### Localization
- UI text must use translation keys, not scattered hardcoded strings.
- Support Bangla and English.
- Store timestamps consistently; display in school timezone.
- Store school dates as date-only values where they represent calendar dates.

## 7. Core data concepts

- School
- User
- Role / Permission
- Student
- Guardian
- GuardianStudent relationship
- Teacher/Staff
- AcademicSession
- Class
- Section
- Subject
- TeacherAssignment
- Enrollment
- AttendanceSession
- AttendanceRecord
- TimetableEntry
- Homework
- Exam
- ExamSubject / AssessmentComponent
- Mark
- GradingScale / GradeBand
- ResultPublication / ResultVersion
- FeeCategory
- FeeStructure
- Invoice / InvoiceLine
- Payment / PaymentAllocation
- RefundOrReversal
- Notice
- Notification
- AuditLog

All school-owned records must be scoped to a school. Relationship tables must be scoped and validated too.

## 8. Key business rules

1. One active enrollment per student per academic session unless an explicit transfer/re-enrollment workflow allows otherwise.
2. Student code unique within a school.
3. Employee code unique within a school.
4. Roll number unique within academic session/class/section.
5. One attendance record per student per attendance session.
6. Attendance correction after submission requires an authorized correction workflow.
7. Grading percentage bands cannot overlap.
8. Marks cannot exceed the configured maximum.
9. Published results are versioned snapshots.
10. Invoice totals and payment allocations must balance.
11. Payments may be partial and may be allocated to multiple invoices if policy permits.
12. Financial transactions are append-only; corrections use reversal/refund entries.
13. Online payment success is determined only by verified server-side gateway notification/status verification, never by a browser redirect alone.
14. Guardian-child access requires a verified relationship and server-side scope check.
15. Tenant scope is mandatory for all school-owned data access.

## 9. Acceptance criteria for first pilot

- Admin can configure a school, session, classes, sections, and subjects.
- Admin can create student, guardian, and teacher records.
- Student can be enrolled in a session without destroying prior session history.
- Teacher can submit attendance for an assigned class.
- Duplicate attendance submission is prevented or safely idempotent.
- Attendance correction is traceable.
- Admin can create an exam and record marks using a configurable grading scale.
- Result cannot be published without approval.
- Accountant can create an invoice and record a partial payment with a receipt.
- Guardian can view only their verified linked children.
- Unauthorized users cannot access protected data through direct URL/API manipulation.
- Audit records exist for critical workflows.
- Bangla and English interface switching works on core screens.
- Backup and restore have been tested before production data is introduced.

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope becomes too large | Deliver by vertical slices; keep P0/P1/P2 priorities |
| Free-tier service limits | Local-first development; budget for production reliability |
| Incorrect student history | Use session-based Enrollment records |
| Financial inconsistency | Immutable transactions, allocations, reconciliation |
| Unauthorized guardian access | Verified relationship + server-side checks |
| Teacher sees unrelated class | Assignment-based resource authorization |
| Offline sync conflict | Draft state, idempotency key, server validation |
| Data loss | Backups, restore drills, export policy |
| Incorrect grading | Config validation, test cases, result versioning |

## 11. Release gates

Do not move a release to production until:
- Security review and role/resource authorization tests pass.
- Tenant-scope tests pass, even in single-school mode.
- Database backups and restore are verified.
- Critical workflows are tested end-to-end.
- Privacy notice, data retention, user support, and incident process are documented.
- Production hosting and domain terms permit the intended school/commercial use.
