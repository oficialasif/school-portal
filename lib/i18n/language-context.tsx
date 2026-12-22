"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SITE_METADATA, type Locale } from "./site-metadata";

export type { Locale };

const LANG_COOKIE = "sms_lang";

const DICT: Record<Locale, Record<string, string>> = {
  en: {
    // Nav & Chrome
    home: "Home",
    about: "About",
    features: "Features",
    security: "Security",
    howItWorks: "How it Works",
    signIn: "Sign In",
    signInNow: "Sign In Now",
    signOut: "Sign out",
    privacy: "Privacy",
    terms: "Terms",
    privacyPolicy: "Privacy Policy",
    termsOfService: "Terms of Service",
    // Sidebar items
    overview: "Overview",
    schools: "Schools",
    themes: "Themes",
    settings: "Settings",
    academics: "Academics",
    groupsTools: "Groups & tools",
    students: "Students",
    staff: "Staff",
    schedules: "Schedules",
    performance: "Performance",
    accounts: "Accounts",
    exams: "Exams",
    notices: "Notices",
    credentials: "Credentials",
    publicProfile: "Public profile",
    admissions: "Admissions",
    documents: "Documents",
    activityLeaves: "Activity & leaves",
    attendanceMarks: "Attendance & marks",
    homeworkRoutine: "Homework & routine",
    receipts: "Receipts",
    routineHomework: "Routine & homework",
    reportCard: "Report card",
    children: "Children",
    leaveRequest: "Leave request",
    // Home page
    heroBadge: "School Management Platform",
    heroLine1: "Smart School",
    heroLine2: "Deeper & More",
    heroLine3: "—Organized",
    heroSubtitle:
      "A unified multi-school management platform where every institution operates through its own secure, isolated account—streamlining attendance, examinations, fee management, and guardian communication in one place.",
    aboutBadge: "About the Platform",
    aboutStatement1: "Purpose-built to unite",
    aboutStatement2: "educational institutions",
    aboutStatement3: "under",
    aboutStatement4: "one secure, transparent",
    aboutStatement5:
      "management system—where every school operates autonomously within its own isolated account.",
    purpose1Title: "Our Purpose",
    purpose1Desc:
      "Fragmented registers, manual spreadsheets, and disconnected records slow down daily school administration and increase the risk of error. This platform replaces scattered workflows with one reliable, unified system.",
    purpose2Title: "Independent Institutional Accounts",
    purpose2Desc:
      "Every registered school operates inside its own strictly isolated workspace—complete with its own Principal, faculty, accountant, students, guardians, and EIIN. Institutional data is never shared across schools.",
    purpose3Title: "Built to Scale Long-Term",
    purpose3Desc:
      "Architected to serve your institution today and grow seamlessly tomorrow, supporting structured expansion across every stage of schooling without migrating platforms.",
    roadmapBadge: "Platform Roadmap",
    roadmapTitle: "Designed for every stage of education",
    roadmapSubtitle:
      "Currently live for secondary institutions, with upcoming expansion to primary and higher secondary levels on the same unified architecture.",
    stagePrimaryTitle: "Primary Level",
    stagePrimaryDesc: "Structured attendance, foundational assessments, and timely guardian updates.",
    stageSecondaryTitle: "Secondary Level",
    stageSecondaryDesc: "Live today: attendance, routines, coursework, examinations, transcripts, and fee management.",
    stageCollegeTitle: "Higher Secondary Level",
    stageCollegeDesc: "Upcoming support for academic streams, elective subjects, internal exams, and fee ledgers.",
    statusActive: "Active Now",
    statusUpcoming: "Upcoming",
    benefitsBadge: "Key Advantages",
    benefitsTitle: "Meaningful value for every stakeholder",
    benefitsSubtitle:
      "Reduces administrative overhead, eliminates avoidable accounting errors, and keeps families informed with verified, real-time institutional records.",
    ben1Title: "Principals & Leadership",
    ben1Desc:
      "Centralized oversight of faculty, admissions, academics, notices, and audit logs—ensuring full accountability across the institution.",
    ben2Title: "Faculty & Teachers",
    ben2Desc:
      "Streamlined daily attendance, conflict-free timetables, coursework distribution, and organized mark entry with less paperwork.",
    ben3Title: "Accounts & Finance",
    ben3Desc:
      "Accurate fee accounting with instant receipts, partial payment tracking, and documented reversal vouchers—built for clean audits.",
    ben4Title: "Students & Guardians",
    ben4Desc:
      "Reliable access to attendance records, schedules, published results, fee statements, and leave requests through verified accounts.",
    stat1Label: "Role-based workspaces with strict access boundaries",
    stat2Label: "Automated, standardized grading & academic transcripts",
    stat3Label: "Tamper-evident fee ledger with complete audit history",
    exploreBadge: "Core Modules",
    exploreTitle: "Platform Capabilities",
    catAll: "All",
    catAcademics: "Academics",
    catExams: "Exams",
    catFinance: "Finance",
    catSecurity: "Security",
    includedLabel: "Included in platform",
    feat1Title: "Attendance & Timetables",
    feat1Desc:
      "Local-date daily attendance with audited adjustments, coursework publishing, and conflict-checked academic schedules.",
    feat1Tag: "Operations",
    feat2Title: "Examinations & Transcripts",
    feat2Desc:
      "Structured Draft → Submitted → Approved → Published workflow with server-verified grading, immutable results, and print-ready report cards.",
    feat2Tag: "Assessment",
    feat3Title: "Fee & Receipt Management",
    feat3Desc:
      "Exact BDT fee ledgers with partial payment support, numbered receipts, and auditable reversal entries across Cash, Bank, and MFS.",
    feat3Tag: "Accounting",
    feat4Title: "Guardian Portal",
    feat4Desc:
      "Secure multi-child access restricted to verified guardian-student relationships, covering attendance, results, dues, and leave requests.",
    feat4Tag: "Families",
    feat5Title: "Controlled Onboarding",
    feat5Desc:
      "No open public registration. Every account is issued with a one-time hashed credential that must be updated upon first sign-in.",
    feat5Tag: "Access Control",
    feat6Title: "Academic History & Print",
    feat6Desc:
      "Complete session records preserved across promotions, paired with clean print layouts for official receipts and transcripts.",
    feat6Tag: "Records",
    securityTitle: "Institutional data safeguarded by strict boundaries",
    securitySubtitle:
      "Every account is provisioned intentionally with one-time temporary credentials. All server operations validate the authenticated session, assigned role, and institutional scope.",
    sec1Label: "One-way hashed credentials",
    sec1Desc: "Passwords are encrypted irreversibly and are never stored in readable form.",
    sec2Label: "Mandatory first-login reset",
    sec2Desc: "Temporary credentials cannot access any workspace until replaced by the account holder.",
    sec3Label: "Strict tenant & role isolation",
    sec3Desc: "Every request verifies session identity, role permissions, and school ownership server-side.",
    sec4Label: "Immutable audit trail",
    sec4Desc: "Attendance edits, result approvals, and financial reversals permanently record actor and reason.",
    howBadge: "Onboarding",
    howTitle: "Three structured steps to get started",
    step1Title: "Institution Provisioning",
    step1Desc:
      "The platform administrator registers the school and issues a one-time Principal credential.",
    step2Title: "Private Credential Setup",
    step2Desc:
      "On first sign-in, the Principal sets a private password and configures academics, staff, and students.",
    step3Title: "Unified Role Access",
    step3Desc:
      "Teachers, accountants, students, and guardians sign in from one portal and enter their dedicated workspace.",
    ctaTitle: "Ready to access your institutional workspace?",
    ctaSubtitle:
      "Sign in using the credentials issued by your school to be routed directly to your assigned portal.",
    footerDesc:
      "A unified multi-school management platform designed for accuracy, accountability, and calm daily administration—with isolated accounts for every institution.",
    footerPlatform: "Platform",
    footerLegal: "Legal & Access",
    rightsReserved: "All rights reserved.",
    developedBy: "Developed by",
    dirNav: "Directory",
    dirSearchPlaceholder: "Search by institution name, EIIN, or location...",
    dirDistrict: "District",
    dirAllDistricts: "All districts",
    dirType: "Type",
    dirAllTypes: "All types",
    dirTypeSchool: "School",
    dirTypeCollege: "College",
    dirTypeBoth: "School & College",
    dirLevel: "Level",
    dirAllLevels: "All levels",
    dirLevelPrimary: "Primary",
    dirLevelSecondary: "Secondary",
    dirLevelHigher: "Higher Secondary",
    dirApplyFilters: "Apply filters",
    dirVerifiedOnly: "Verified institutions only",
    dirReset: "Reset filters",
    // Login & Roles
    loginTitle: "Sign in",
    roleAdmin: "Admin",
    rolePrincipal: "Principal",
    roleTeacher: "Teacher",
    roleAccountant: "Accountant",
    roleStudent: "Student",
    roleGuardian: "Guardian",
    email: "Email",
    password: "Password",
    signInAs: "Sign in as",
    invalidCredentials: "Invalid credentials",
    // Admin Forms
    siteIdentity: "Site identity",
    siteName: "Site name",
    appVersion: "App version",
    platformSwitches: "Platform switches",
    maintenanceNotice: "Maintenance notice",
    saveSettings: "Save settings",
    saveThemes: "Save themes",
    globalThemePresets: "Global theme & presets",
    perPortalThemes: "Per-portal themes",
    useGlobalTheme: "Use global theme",
    softSurface: "Soft surface",
    brightAccent: "Bright accent",
    primaryColor: "Primary",
    deepInk: "Deep ink",
    schoolOnboardingTitle: "School onboarding & Principal credential",
    schoolName: "School name",
    eiinNumber: "EIIN number",
    locationLabel: "Location (Upazila / District)",
    principalName: "Principal name",
    principalEmail: "Principal email",
    oneTimePasswordOptional: "One-time password (optional)",
    generatePrincipal: "Generate Principal",
    directoryTitle: "Schools & Principals Directory",
    searchDirectory: "Search school, EIIN, location...",
    currentPassword: "Current password",
    newPassword: "New password",
    confirmNewPassword: "Confirm new password",
    updatePassword: "Update password",
  },
  bn: {
    // Nav & Chrome
    home: "হোম",
    about: "আমাদের সম্পর্কে",
    features: "ফিচারসমূহ",
    security: "নিরাপত্তা",
    howItWorks: "কিভাবে কাজ করে",
    signIn: "সাইন ইন",
    signInNow: "এখনই সাইন ইন",
    signOut: "লগ আউট",
    privacy: "গোপনীয়তা",
    terms: "শর্তাবলী",
    privacyPolicy: "গোপনীয়তা নীতি",
    termsOfService: "ব্যবহারের শর্তাবলী",
    // Sidebar items
    overview: "ওভারভিউ",
    schools: "স্কুলসমূহ",
    themes: "থিম",
    settings: "সেটিংস",
    academics: "একাডেমিক",
    groupsTools: "গ্রুপ ও বাল্ক টুলস",
    students: "শিক্ষার্থী",
    staff: "শিক্ষক ও স্টাফ",
    schedules: "সময়সূচি",
    performance: "পারফরম্যান্স",
    accounts: "হিসাব",
    exams: "পরীক্ষা",
    notices: "নোটিশ",
    credentials: "ক্রেডেনশিয়াল",
    publicProfile: "পাবলিক প্রোফাইল",
    admissions: "ভর্তি আবেদন",
    documents: "ডকুমেন্ট যাচাই",
    activityLeaves: "কার্যক্রম ও ছুটি",
    attendanceMarks: "উপস্থিতি ও নম্বর",
    homeworkRoutine: "হোমওয়ার্ক ও রুটিন",
    receipts: "রসিদ",
    routineHomework: "রুটিন ও হোমওয়ার্ক",
    reportCard: "রিপোর্ট কার্ড",
    children: "সন্তান",
    leaveRequest: "ছুটির আবেদন",
    // Home page
    heroBadge: "স্কুল ম্যানেজমেন্ট প্ল্যাটফর্ম",
    heroLine1: "স্মার্ট স্কুল",
    heroLine2: "আরও সহজ ও",
    heroLine3: "—সুসংগঠিত",
    heroSubtitle:
      "একটি সমন্বিত মাল্টি-স্কুল ম্যানেজমেন্ট প্ল্যাটফর্ম, যেখানে প্রতিটি প্রতিষ্ঠান নিজস্ব নিরাপদ ও আলাদা অ্যাকাউন্টের মাধ্যমে পরিচালিত হয়—উপস্থিতি, পরীক্ষা, ফি ব্যবস্থাপনা এবং অভিভাবক যোগাযোগ সবকিছু এক জায়গায়।",
    aboutBadge: "প্ল্যাটফর্ম পরিচিতি",
    aboutStatement1: "সকল",
    aboutStatement2: "শিক্ষা প্রতিষ্ঠানকে",
    aboutStatement3: "একটি",
    aboutStatement4: "নিরাপদ ও স্বচ্ছ",
    aboutStatement5:
      "ব্যবস্থাপনার আওতায় আনতে নির্মিত—যেখানে প্রতিটি প্রতিষ্ঠান নিজস্ব আলাদা অ্যাকাউন্টের মাধ্যমে স্বাধীনভাবে পরিচালিত হয়।",
    purpose1Title: "আমাদের উদ্দেশ্য",
    purpose1Desc:
      "বিচ্ছিন্ন হাজিরা খাতা, ম্যানুয়াল স্প্রেডশিট ও অসংগঠিত নথি প্রতিষ্ঠানের দৈনন্দিন কার্যক্রমকে ধীর করে এবং ভুলের ঝুঁকি বাড়ায়। এই প্ল্যাটফর্ম সকল কার্যক্রমকে একটি নির্ভরযোগ্য ও সুশৃঙ্খল সিস্টেমে নিয়ে আসে।",
    purpose2Title: "স্বতন্ত্র প্রাতিষ্ঠানিক অ্যাকাউন্ট",
    purpose2Desc:
      "নিবন্ধিত প্রতিটি প্রতিষ্ঠান নিজস্ব সম্পূর্ণ আলাদা ওয়ার্কস্পেসে পরিচালিত হয়—যেখানে প্রিন্সিপাল, শিক্ষক, হিসাবরক্ষক, শিক্ষার্থী, অভিভাবক ও EIIN স্বতন্ত্র থাকে। এক প্রতিষ্ঠানের তথ্য কখনো অন্য প্রতিষ্ঠানের সাথে ভাগ করা হয় না।",
    purpose3Title: "দীর্ঘমেয়াদী সম্প্রসারণের উপযোগী",
    purpose3Desc:
      "বর্তমান চাহিদা পূরণের পাশাপাশি ভবিষ্যতের জন্য প্রস্তুত কাঠামোতে নির্মিত, যাতে কোনো প্ল্যাটফর্ম পরিবর্তন ছাড়াই শিক্ষার প্রতিটি ধাপ পর্যায়ক্রমে যুক্ত করা যায়।",
    roadmapBadge: "প্ল্যাটফর্ম রোডম্যাপ",
    roadmapTitle: "শিক্ষার প্রতিটি ধাপের জন্য পরিকল্পিত",
    roadmapSubtitle:
      "বর্তমানে মাধ্যমিক পর্যায়ে চালু রয়েছে; ভবিষ্যতে একই কেন্দ্রীয় কাঠামোর অধীনে প্রাথমিক ও উচ্চ মাধ্যমিক পর্যায় যুক্ত হবে।",
    stagePrimaryTitle: "প্রাথমিক পর্যায়",
    stagePrimaryDesc: "সুশৃঙ্খল উপস্থিতি, মৌলিক মূল্যায়ন এবং নিয়মিত অভিভাবক আপডেট।",
    stageSecondaryTitle: "মাধ্যমিক পর্যায়",
    stageSecondaryDesc: "বর্তমানে চালু: উপস্থিতি, রুটিন, হোমওয়ার্ক, পরীক্ষা, ট্রান্সক্রিপ্ট ও ফি ব্যবস্থাপনা।",
    stageCollegeTitle: "উচ্চ মাধ্যমিক পর্যায়",
    stageCollegeDesc: "আসন্ন সংযোজন: বিভাগ ভিত্তিক বিষয়, অভ্যন্তরীণ পরীক্ষা এবং পূর্ণ ফি লেজার।",
    statusActive: "সক্রিয়",
    statusUpcoming: "আসন্ন",
    benefitsBadge: "মূল সুবিধা",
    benefitsTitle: "সংশ্লিষ্ট সবার জন্য বাস্তব ও দীর্ঘস্থায়ী সুবিধা",
    benefitsSubtitle:
      "প্রশাসনিক কাজের সময় সাশ্রয় করে, হিসাবের ভুল কমায় এবং নির্ভরযোগ্য ও রিয়েল-টাইম তথ্যের মাধ্যমে পরিবারকে সংযুক্ত রাখে।",
    ben1Title: "প্রিন্সিপাল ও নেতৃত্ব",
    ben1Desc:
      "শিক্ষক, ভর্তি, একাডেমিক কার্যক্রম, নোটিশ ও অডিট লগ এক ড্যাশবোর্ড থেকে পর্যবেক্ষণ—প্রতিটি সিদ্ধান্তে স্বচ্ছতা ও জবাবদিহিতা।",
    ben2Title: "শিক্ষকমণ্ডলী",
    ben2Desc:
      "দ্রুত দৈনিক উপস্থিতি, কনফ্লিক্ট-মুক্ত সময়সূচি, হোমওয়ার্ক প্রকাশ ও সুসংগঠিত নম্বর এন্ট্রি—কম কাগজপত্রে বেশি দক্ষতা।",
    ben3Title: "হিসাব ও অর্থ বিভাগ",
    ben3Desc:
      "তাৎক্ষণিক রসিদ, আংশিক পেমেন্ট ট্র্যাকিং ও অডিটেড রিভার্সাল ভাউচারসহ নির্ভুল ফি হিসাবরক্ষণ।",
    ben4Title: "শিক্ষার্থী ও অভিভাবক",
    ben4Desc:
      "ভেরিফাইড অ্যাকাউন্ট থেকে যেকোনো সময় উপস্থিতি, রুটিন, প্রকাশিত ফলাফল, বকেয়া বিবরণী ও ছুটির আবেদন।",
    stat1Label: "কঠোর অ্যাক্সেস সীমারেখাসহ রোল-ভিত্তিক ওয়ার্কস্পেস",
    stat2Label: "স্বয়ংক্রিয় ও মানসম্মত গ্রেডিং এবং একাডেমিক ট্রান্সক্রিপ্ট",
    stat3Label: "সম্পূর্ণ অডিট ইতিহাসসহ নিরাপদ ফি লেজার",
    exploreBadge: "মূল মডিউল",
    exploreTitle: "প্ল্যাটফর্মের সক্ষমতা",
    catAll: "সব",
    catAcademics: "একাডেমিক",
    catExams: "পরীক্ষা",
    catFinance: "হিসাব",
    catSecurity: "নিরাপত্তা",
    includedLabel: "প্ল্যাটফর্মে অন্তর্ভুক্ত",
    feat1Title: "উপস্থিতি ও সময়সূচি",
    feat1Desc:
      "স্থানীয় তারিখ অনুযায়ী দৈনিক উপস্থিতি, অডিটেড সংশোধন, হোমওয়ার্ক প্রকাশ ও কনফ্লিক্ট-মুক্ত ক্লাস রুটিন।",
    feat1Tag: "পরিচালনা",
    feat2Title: "পরীক্ষা ও ট্রান্সক্রিপ্ট",
    feat2Desc:
      "সুশৃঙ্খল Draft → Submitted → Approved → Published প্রক্রিয়া, সার্ভার-যাচাইকৃত গ্রেডিং ও প্রিন্ট-রেডি রিপোর্ট কার্ড।",
    feat2Tag: "মূল্যায়ন",
    feat3Title: "ফি ও রসিদ ব্যবস্থাপনা",
    feat3Desc:
      "নগদ, ব্যাংক ও MFS মাধ্যম অনুযায়ী নির্ভুল ফি লেজার, আংশিক পেমেন্ট, নম্বরযুক্ত রসিদ ও অডিটেড রিভার্সাল ভাউচার।",
    feat3Tag: "হিসাবরক্ষণ",
    feat4Title: "অভিভাবক পোর্টাল",
    feat4Desc:
      "যাচাইকৃত সম্পর্কের ভিত্তিতে একাধিক সন্তানের উপস্থিতি, ফলাফল, বকেয়া ও ছুটির আবেদন দেখার নিরাপদ সুবিধা।",
    feat4Tag: "পরিবার",
    feat5Title: "নিয়ন্ত্রিত অনবোর্ডিং",
    feat5Desc:
      "কোনো উন্মুক্ত পাবলিক নিবন্ধন নেই। প্রতিটি অ্যাকাউন্ট একবার ব্যবহারযোগ্য হ্যাশড পাসওয়ার্ড দিয়ে তৈরি হয় যা প্রথম লগইনে পরিবর্তন বাধ্যতামূলক।",
    feat5Tag: "অ্যাক্সেস কন্ট্রোল",
    feat6Title: "একাডেমিক ইতিহাস ও প্রিন্ট",
    feat6Desc:
      "নতুন শ্রেণিতে উন্নীত হলেও পূর্ববর্তী সেশনের সম্পূর্ণ ইতিহাস সংরক্ষিত থাকে, সাথে রসিদ ও ট্রান্সক্রিপ্টের মানসম্মত প্রিন্ট লেআউট।",
    feat6Tag: "রেকর্ড",
    securityTitle: "প্রতিষ্ঠানের তথ্য কঠোর নিরাপত্তা সীমারেখায় সুরক্ষিত",
    securitySubtitle:
      "প্রতিটি অ্যাকাউন্ট একবার ব্যবহারযোগ্য অস্থায়ী পাসওয়ার্ড দিয়ে প্রদান করা হয়। প্রতিটি সার্ভার অ্যাকশন যাচাইকৃত সেশন, রোল এবং প্রতিষ্ঠানের পরিধি নিশ্চিত করে।",
    sec1Label: "ওয়ান-ওয়ে হ্যাশড ক্রেডেনশিয়াল",
    sec1Desc: "পাসওয়ার্ড কখনো পাঠযোগ্য অবস্থায় সংরক্ষিত থাকে না বা উদ্ধার করা যায় না।",
    sec2Label: "প্রথম লগইনে পাসওয়ার্ড পরিবর্তন বাধ্যতামূলক",
    sec2Desc: "ব্যক্তিগত পাসওয়ার্ড সেট না করা পর্যন্ত কোনো ওয়ার্কস্পেসে প্রবেশ করা যায় না।",
    sec3Label: "কঠোর প্রতিষ্ঠান ও রোল আইসোলেশন",
    sec3Desc: "প্রতিটি অনুরোধ সার্ভারে সেশন পরিচয়, রোল অনুমতি ও প্রতিষ্ঠানের মালিকানা যাচাই করে।",
    sec4Label: "অপরিবর্তনশীল অডিট ট্রেইল",
    sec4Desc: "উপস্থিতি সংশোধন, ফলাফল অনুমোদন ও আর্থিক রিভার্সালে ব্যবহারকারী ও কারণ স্থায়ীভাবে সংরক্ষিত থাকে।",
    howBadge: "অনবোর্ডিং",
    howTitle: "তিনটি সুশৃঙ্খল ধাপে শুরু করুন",
    step1Title: "প্রতিষ্ঠান নিবন্ধন",
    step1Desc:
      "প্ল্যাটফর্ম অ্যাডমিন প্রতিষ্ঠান নিবন্ধন করে একবার ব্যবহারযোগ্য প্রিন্সিপাল ক্রেডেনশিয়াল প্রদান করেন।",
    step2Title: "ব্যক্তিগত পাসওয়ার্ড সেটআপ",
    step2Desc:
      "প্রথম লগইনে প্রিন্সিপাল নিজস্ব পাসওয়ার্ড সেট করে একাডেমিক কাঠামো, শিক্ষক ও শিক্ষার্থী কনফিগার করেন।",
    step3Title: "একক পোর্টাল থেকে প্রবেশ",
    step3Desc:
      "শিক্ষক, হিসাবরক্ষক, শিক্ষার্থী ও অভিভাবক একই পোর্টাল থেকে সাইন ইন করে নিজ নিজ ওয়ার্কস্পেসে প্রবেশ করেন।",
    ctaTitle: "আপনার প্রাতিষ্ঠানিক ওয়ার্কস্পেসে প্রবেশ করতে প্রস্তুত?",
    ctaSubtitle:
      "প্রতিষ্ঠান কর্তৃক প্রদত্ত ইমেইল ও পাসওয়ার্ড দিয়ে সাইন ইন করুন; আপনাকে স্বয়ংক্রিয়ভাবে নির্ধারিত পোর্টালে নিয়ে যাওয়া হবে।",
    footerDesc:
      "সঠিকতা, জবাবদিহিতা ও সুশৃঙ্খল দৈনন্দিন পরিচালনার জন্য নির্মিত মাল্টি-স্কুল ম্যানেজমেন্ট প্ল্যাটফর্ম—প্রতিটি প্রতিষ্ঠানের জন্য আলাদা ও নিরাপদ অ্যাকাউন্টসহ।",
    footerPlatform: "প্ল্যাটফর্ম",
    footerLegal: "আইন ও অ্যাক্সেস",
    rightsReserved: "সর্বস্বত্ব সংরক্ষিত।",
    developedBy: "তৈরি করেছেন",
    dirNav: "প্রতিষ্ঠানসমূহ",
    dirSearchPlaceholder: "প্রতিষ্ঠানের নাম, EIIN বা লোকেশন দিয়ে খুঁজুন...",
    dirDistrict: "জেলা",
    dirAllDistricts: "সকল জেলা",
    dirType: "ধরন",
    dirAllTypes: "সকল ধরন",
    dirTypeSchool: "স্কুল",
    dirTypeCollege: "কলেজ",
    dirTypeBoth: "স্কুল ও কলেজ",
    dirLevel: "পর্যায়",
    dirAllLevels: "সকল পর্যায়",
    dirLevelPrimary: "প্রাথমিক",
    dirLevelSecondary: "মাধ্যমিক",
    dirLevelHigher: "উচ্চ মাধ্যমিক",
    dirApplyFilters: "ফিল্টার প্রয়োগ করুন",
    dirVerifiedOnly: "শুধু যাচাইকৃত প্রতিষ্ঠান",
    dirReset: "ফিল্টার রিসেট",
    // Login & Roles
    loginTitle: "সাইন ইন",
    roleAdmin: "অ্যাডমিন",
    rolePrincipal: "প্রিন্সিপাল",
    roleTeacher: "শিক্ষক",
    roleAccountant: "হিসাবরক্ষক",
    roleStudent: "শিক্ষার্থী",
    roleGuardian: "অভিভাবক",
    email: "ইমেইল",
    password: "পাসওয়ার্ড",
    signInAs: "সাইন ইন করুন:",
    invalidCredentials: "ইমেইল বা পাসওয়ার্ড সঠিক নয়",
    // Admin Forms
    siteIdentity: "সাইট পরিচয়",
    siteName: "সাইটের নাম",
    appVersion: "অ্যাপ ভার্সন",
    platformSwitches: "প্ল্যাটফর্ম সুইচসমূহ",
    maintenanceNotice: "মেইনটেন্যান্স বার্তা",
    saveSettings: "সেটিংস সেভ করুন",
    saveThemes: "থিম সেভ করুন",
    globalThemePresets: "গ্লোবাল থিম ও প্রিসেট",
    perPortalThemes: "পোর্টাল অনুযায়ী আলাদা থিম",
    useGlobalTheme: "গ্লোবাল থিম ব্যবহার করুন",
    softSurface: "সফট সারফেস",
    brightAccent: "ব্রাইট অ্যাকসেন্ট",
    primaryColor: "প্রাইমারি",
    deepInk: "ডিপ ইংক",
    schoolOnboardingTitle: "স্কুল অনবোর্ডিং ও প্রিন্সিপাল ক্রেডেনশিয়াল",
    schoolName: "স্কুলের নাম",
    eiinNumber: "EIIN নম্বর",
    locationLabel: "লোকেশন (উপজেলা / জেলা)",
    principalName: "প্রিন্সিপালের নাম",
    principalEmail: "প্রিন্সিপালের ইমেইল",
    oneTimePasswordOptional: "ওয়ান-টাইম পাসওয়ার্ড (ঐচ্ছিক)",
    generatePrincipal: "প্রিন্সিপাল তৈরি করুন",
    directoryTitle: "স্কুল ও প্রিন্সিপাল তালিকা",
    searchDirectory: "স্কুল, EIIN, লোকেশন খুঁজুন...",
    currentPassword: "বর্তমান পাসওয়ার্ড",
    newPassword: "নতুন পাসওয়ার্ড",
    confirmNewPassword: "নতুন পাসওয়ার্ড নিশ্চিত করুন",
    updatePassword: "পাসওয়ার্ড আপডেট করুন",
  },
};

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  setLocale: () => {},
  t: (key) => DICT.en[key] ?? key,
});

function syncDocumentTitle(next: Locale) {
  const target = SITE_METADATA[next];
  const other = SITE_METADATA[next === "en" ? "bn" : "en"];
  const current = document.title;

  if (!current || current === target.title || current === other.title) {
    document.title = target.title;
    return;
  }

  const otherSuffix = ` | ${other.brand}`;
  if (current.endsWith(otherSuffix)) {
    document.title = `${current.slice(0, -otherSuffix.length)} | ${target.brand}`;
  }
}

export function LanguageProvider({
  initialLocale = "en",
  children,
}: {
  initialLocale?: Locale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    syncDocumentTitle(locale);
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    syncDocumentTitle(next);
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${LANG_COOKIE}=${next}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
  };

  const t = (key: string) => DICT[locale][key] ?? DICT.en[key] ?? key;

  return (
    <LanguageContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === "en" ? "bn" : "en")}
      aria-label="Toggle language"
      className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-card px-2.5 font-mono text-[11px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
    >
      {locale === "en" ? "বাংলা" : "EN"}
    </button>
  );
}
