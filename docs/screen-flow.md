# Screen Inventory and User Flow

**Product:** School Management System  
**Version:** 1.0  
**Design direction:** Responsive, accessible, Bangla + English, PWA-ready

## 1. Navigation principles

- Navigation changes by role.
- Every page is school-scoped.
- Use a responsive sidebar on desktop and a drawer/bottom navigation pattern on mobile where appropriate.
- Keep primary actions visible and consistent.
- Use tables with search, filters, pagination, and empty/loading/error states.
- Do not expose unauthorized navigation items as a substitute for server authorization.
- Use translation keys for all UI text.
- Provide clear confirmation for destructive or irreversible operations.

## 2. Global application structure

### Public area
- Landing / school portal entry (optional)
- Login
- Forgot password
- Reset password
- Account activation / invitation acceptance

### Authenticated shell
- School switcher only if the user belongs to multiple schools
- Role-aware navigation
- Language switcher (বাংলা / English)
- Notification center
- Profile menu
- Help/support entry
- Session/account security controls

## 3. Admin screens

| Screen ID | Screen | Main content / actions |
|---|---|---|
| ADM-01 | Admin Dashboard | Student/staff counts, attendance snapshot, dues summary, upcoming exams, recent activity |
| ADM-02 | School Profile | Name, logo, address, contact, timezone, currency, language |
| ADM-03 | Academic Sessions | Create, activate, close, archive sessions |
| ADM-04 | Classes | Create and manage class levels |
| ADM-05 | Sections | Create sections under classes |
| ADM-06 | Subjects | Subject catalog and class/session mapping |
| ADM-07 | Teacher Assignments | Assign teacher to class/section/subject |
| ADM-08 | Users & Roles | Invite, activate/deactivate users, grant roles |
| ADM-09 | Students | Search, filter, add, view, edit, archive |
| ADM-10 | Admission Form | Applicant/student details, guardian link, admission decision |
| ADM-11 | Guardians | Search, view, verify relationship, manage linked children |
| ADM-12 | Teachers & Staff | Staff profile, employee code, assignments |
| ADM-13 | Notices | Draft, schedule, publish, archive |
| ADM-14 | Reports | Academic, attendance, and finance reports by permission |
| ADM-15 | Audit Logs | Search sensitive actions, filter by actor/date/entity |
| ADM-16 | Settings | Grading, attendance alert window, fee settings, localization |

## 4. Principal screens

| Screen ID | Screen | Main content / actions |
|---|---|---|
| PRI-01 | Principal Dashboard | School-wide academic overview |
| PRI-02 | Result Review Queue | Submitted marks/results awaiting review |
| PRI-03 | Result Approval | Review, approve, reject with reason |
| PRI-04 | Academic Reports | Class/subject performance and attendance |
| PRI-05 | Notices & Calendar | Review or publish authorized announcements |
| PRI-06 | Academic Activity | Session, class, exam, and teacher activity |

Principal permissions are explicitly configured; the role does not automatically imply unrestricted access to every module.

## 5. Teacher screens

| Screen ID | Screen | Main content / actions |
|---|---|---|
| TCH-01 | Teacher Dashboard | Assigned classes, today's routine, pending attendance, homework |
| TCH-02 | My Classes | Assigned class/section list |
| TCH-03 | Class Roster | Enrolled students for selected session |
| TCH-04 | Attendance | Date-wise status marking, draft, submit |
| TCH-05 | Attendance Correction | Request or perform authorized correction with reason |
| TCH-06 | Routine | Assigned timetable |
| TCH-07 | Homework | Create, edit draft, publish, view submissions if enabled |
| TCH-08 | Marks Entry | Assigned exam/subject marks entry |
| TCH-09 | Marks Review Status | Draft/submitted/rejected/approved status |

## 6. Accountant screens

| Screen ID | Screen | Main content / actions |
|---|---|---|
| ACC-01 | Finance Dashboard | Today's collection, total dues, overdue invoices, recent payments |
| ACC-02 | Fee Categories | Tuition, admission, exam, transport or school-defined categories |
| ACC-03 | Fee Structures | Session/class-based fee rules |
| ACC-04 | Invoice List | Search/filter invoices, status, due date |
| ACC-05 | Create Invoice | Student, fee items, discounts/waivers with permission, due date |
| ACC-06 | Invoice Details | Lines, paid amount, balance, allocations |
| ACC-07 | Record Payment | Cash/bank/mobile method, reference, amount, allocation |
| ACC-08 | Receipt Details | Receipt view and print/download |
| ACC-09 | Refund / Reversal | Authorized reversal/refund workflow and reason |
| ACC-10 | Reconciliation | Collection totals, allocations, reversals, cash/bank summary |
| ACC-11 | Finance Reports | Outstanding dues, collections by period/category |

## 7. Student screens

| Screen ID | Screen | Main content / actions |
|---|---|---|
| STU-01 | Student Dashboard | Attendance summary, next class, homework, notices |
| STU-02 | My Profile | Limited personal and enrollment summary |
| STU-03 | My Routine | Current session timetable |
| STU-04 | Homework | Published homework and due dates |
| STU-05 | Attendance | Own attendance history |
| STU-06 | Results | Published exam results and report cards |
| STU-07 | Fees | Only permitted fee status information, if school policy allows |
| STU-08 | Notices | Relevant school/class notices |

## 8. Guardian screens

| Screen ID | Screen | Main content / actions |
|---|---|---|
| GUA-01 | Guardian Dashboard | Linked children overview and notices |
| GUA-02 | Child Switcher | Switch between verified linked children |
| GUA-03 | Child Overview | Class, section, attendance, upcoming events |
| GUA-04 | Attendance | Child's attendance history |
| GUA-05 | Routine | Child's timetable |
| GUA-06 | Homework | Published homework |
| GUA-07 | Results | Published results and report cards |
| GUA-08 | Fees & Dues | Invoices, balances, due dates |
| GUA-09 | Payment History | Payments and receipts |
| GUA-10 | Notices | School and child's class notices |
| GUA-11 | Leave Request | Submit and track leave request, if enabled |
| GUA-12 | Communication | Teacher/school contact channel, if enabled |

The active child selection is a UI convenience only. Every request must independently verify the guardian-child relationship on the server.

## 9. Core user flows

### Flow A — First-time school setup
```text
Admin Login
  -> School Profile
  -> Create Academic Session
  -> Create Classes
  -> Create Sections
  -> Create Subjects
  -> Assign Teachers
  -> Configure Grading
  -> Configure Fee Categories
  -> Invite Staff
  -> Ready for Admission
```

### Flow B — Student admission
```text
Admin Dashboard
  -> Students
  -> Add Student / Admission
  -> Enter Student Details
  -> Add or Find Guardian
  -> Verify Guardian Relationship
  -> Select Academic Session
  -> Select Class and Section
  -> Assign Roll Number
  -> Review
  -> Confirm Admission
  -> Student Profile
```

### Flow C — Attendance
```text
Teacher Login
  -> Teacher Dashboard
  -> My Classes
  -> Select Class / Section
  -> Select School Date
  -> Load Enrolled Students
  -> Mark Present / Absent / Late / Excused
  -> Review Summary
  -> Save Draft or Submit
  -> Server Validation
  -> Attendance Confirmation
  -> Alert Queue after configured grace window
```

### Flow D — Examination and result publication
```text
Authorized Staff
  -> Examinations
  -> Create Exam
  -> Select Session / Classes / Subjects
  -> Configure Assessment Components
  -> Enter Marks
  -> Validate Marks
  -> Submit for Review
  -> Principal / Authorized Approver Review
  -> Approve or Return with Reason
  -> Publish Result
  -> Create Immutable Result Version
  -> Student / Guardian Can View
  -> Generate Report Card
```

### Flow E — Fee collection
```text
Accountant
  -> Finance
  -> Create Fee Structure
  -> Generate Student Invoice
  -> Open Invoice
  -> Record Partial / Full Payment
  -> Allocate Payment
  -> Commit Transaction
  -> Generate Receipt
  -> Update Invoice Balance
  -> Reconciliation
```

### Flow F — Guardian multi-child access
```text
Guardian Login
  -> Guardian Dashboard
  -> Verify Active Guardian Account
  -> Load Verified Linked Children
  -> Select Child
  -> Child Overview
  -> Attendance / Routine / Homework / Results / Fees
  -> Switch Child
```

## 10. Navigation map

```text
Authenticated App
├── Dashboard (role-specific)
├── Academics
│   ├── Sessions
│   ├── Classes & Sections
│   ├── Subjects
│   ├── Teacher Assignments
│   ├── Routine
│   └── Homework
├── People
│   ├── Students
│   ├── Admission
│   ├── Guardians
│   └── Teachers & Staff
├── Attendance
├── Examinations
│   ├── Exams
│   ├── Marks Entry
│   ├── Review & Approval
│   └── Published Results
├── Finance
│   ├── Fee Categories
│   ├── Fee Structures
│   ├── Invoices
│   ├── Payments & Receipts
│   ├── Reversals
│   └── Reconciliation
├── Notices & Events
├── Reports
├── Notifications
├── Audit Logs (authorized users)
└── Settings
```

The visible menu is filtered by role and permission. Route handlers and server actions still enforce authorization independently.

## 11. Screen states and UX requirements

Every data-driven screen should define:
- Loading state
- Empty state with a useful next action
- Error state with safe retry guidance
- Permission-denied state
- Validation state
- Success confirmation
- Pagination/filter state for lists
- Mobile responsive behavior

For high-impact actions such as publishing results, issuing a refund, or correcting attendance, show a review step and require a reason where appropriate.

## 12. MVP screen build order

1. Login and authenticated shell
2. Admin dashboard
3. School profile and academic setup
4. Users/roles and staff
5. Student list, admission, and profile
6. Guardian management
7. Enrollment
8. Teacher dashboard and class roster
9. Attendance
10. Exam setup and marks entry
11. Result review and publishing
12. Fee categories, invoices, payments, receipts
13. Guardian portal
14. Student portal
15. Notices, reports, audit, PWA enhancements

## 13. Design system guidance

- Use a restrained professional palette with accessible contrast.
- Use one consistent spacing scale and typography system.
- Support Bangla fonts and mixed Bangla/English content.
- Tables must work on narrow screens, using horizontal scroll or card layouts.
- Use confirmation dialogs for irreversible actions.
- Do not rely on color alone to communicate attendance, payment, or result status.
- Display school-local dates consistently.
- Keep dashboards focused on role-specific tasks rather than showing every module to every user.
