"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Locale = "en" | "bn";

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
    students: "Students",
    staff: "Staff",
    schedules: "Schedules",
    performance: "Performance",
    accounts: "Accounts",
    exams: "Exams",
    notices: "Notices",
    credentials: "Credentials",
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
      "Bring daily attendance, SSC GPA 5.0 examinations, append-only BDT fee receipts, and verified guardian updates together inside one secure, privacy-first platform built for modern high schools.",
    aboutBadge: "About Us",
    aboutStatement1: "We are focused on empowering",
    aboutStatement2: "high schools",
    aboutStatement3: "with",
    aboutStatement4: "accurate, transparent & secure",
    aboutStatement5:
      "digital management. Every record from admission to report card lives in one calm workspace.",
    stat1Label: "Dedicated role workspaces with strict access control",
    stat2Label: "Server-computed SSC GPA grading & transcripts",
    stat3Label: "Append-only BDT fee ledger in integer paisa",
    exploreBadge: "Core Modules",
    exploreTitle: "Explore Our Platform",
    catAll: "All",
    catAcademics: "Academics",
    catExams: "Exams",
    catFinance: "Finance",
    catSecurity: "Security",
    includedLabel: "Included in platform",
    feat1Title: "Attendance & Routines",
    feat1Desc:
      "Daily class attendance with school-local Asia/Dhaka date handling, audited corrections, homework publishing, and conflict-checked timetables.",
    feat1Tag: "Daily Ops",
    feat2Title: "Exams & SSC GPA 5.0",
    feat2Desc:
      "Enforced Draft → Submitted → Approved → Published workflow with server-side grading, immutable published results, and clean printable report cards.",
    feat2Tag: "Grading",
    feat3Title: "Append-Only Fee Ledger",
    feat3Desc:
      "Invoices and partial payments stored in integer paisa—never floats. Reversals create separate voucher entries with live Cash, Bank & MFS totals.",
    feat3Tag: "Accounting",
    feat4Title: "Verified Guardian Access",
    feat4Desc:
      "Multi-child switching strictly scoped to verified guardian-student links, with live attendance summaries, published results, dues, and leave requests.",
    feat4Tag: "Families",
    feat5Title: "One-Time Onboarding",
    feat5Desc:
      "No public self-signup. Every issued account starts with a hashed temporary password that must be replaced before entering any dashboard.",
    feat5Tag: "Zero Trust",
    feat6Title: "Session History & Print",
    feat6Desc:
      "Academic sessions preserve complete enrollment history across promotions with clean print layouts for receipts and transcripts.",
    feat6Tag: "Records",
    securityTitle: "School data stays inside strict role boundaries",
    securitySubtitle:
      "Accounts are issued intentionally with single-use temporary passwords. Every server action checks the verified session, role permission, and school scope—never trusting browser input alone.",
    sec1Label: "One-way hashed credentials",
    sec1Desc: "Passwords are never stored in plaintext or recoverable from the database.",
    sec2Label: "Forced first-login reset",
    sec2Desc: "Temporary passwords block dashboard access until replaced by the user.",
    sec3Label: "Server-side role isolation",
    sec3Desc: "Every query and action checks authenticated session, role, and school scope.",
    sec4Label: "Append-only audit trail",
    sec4Desc: "Attendance edits, exam approvals, and payment reversals record actor and reason.",
    howBadge: "How It Works",
    howTitle: "Private onboarding in 3 simple steps",
    step1Title: "Admin issues Principal",
    step1Desc:
      "Platform Admin creates the school Principal account with a hashed one-time temporary password shown only once.",
    step2Title: "Forced private password",
    step2Desc:
      "On first login, the Principal must replace the one-time password before setting up classes, subjects, staff, and students.",
    step3Title: "Automatic role routing",
    step3Desc:
      "Teachers, accountants, students, and guardians sign in at one page and are routed securely to their own dashboard.",
    ctaTitle: "Ready to access your school dashboard?",
    ctaSubtitle:
      "Sign in with the email and password issued by your school. You will be routed automatically to your assigned workspace.",
    footerDesc:
      "A privacy-first academic, examination, finance, and guardian management platform built for modern high schools.",
    footerPlatform: "Platform",
    footerLegal: "Legal & Access",
    rightsReserved: "All rights reserved.",
    developedBy: "Developed by",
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
    students: "শিক্ষার্থী",
    staff: "শিক্ষক ও স্টাফ",
    schedules: "সময়সূচি",
    performance: "পারফরম্যান্স",
    accounts: "হিসাব",
    exams: "পরীক্ষা",
    notices: "নোটিশ",
    credentials: "ক্রেডেনশিয়াল",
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
      "দৈনিক উপস্থিতি, SSC GPA 5.0 পরীক্ষা, নিরাপদ ফি হিসাব এবং অভিভাবকের আপডেট—সবকিছু আধুনিক হাইস্কুলের জন্য এক নিরাপদ ও প্রাইভেসি-ফার্স্ট প্ল্যাটফর্মে।",
    aboutBadge: "আমাদের সম্পর্কে",
    aboutStatement1: "আমরা আধুনিক",
    aboutStatement2: "হাইস্কুলগুলোকে",
    aboutStatement3: "সক্ষম করছি",
    aboutStatement4: "সঠিক, স্বচ্ছ ও নিরাপদ",
    aboutStatement5:
      "ডিজিটাল ব্যবস্থাপনার মাধ্যমে। ভর্তি থেকে রিপোর্ট কার্ড—সব রেকর্ড থাকে এক শান্ত ওয়ার্কস্পেসে।",
    stat1Label: "কঠোর অ্যাক্সেস কন্ট্রোলসহ আলাদা রোল ওয়ার্কস্পেস",
    stat2Label: "সার্ভার-গণনাকৃত SSC GPA গ্রেডিং ও ট্রান্সক্রিপ্ট",
    stat3Label: "ইন্টিজার পয়সায় append-only টাকা ফি লেজার",
    exploreBadge: "মূল মডিউল",
    exploreTitle: "আমাদের প্ল্যাটফর্ম দেখুন",
    catAll: "সব",
    catAcademics: "একাডেমিক",
    catExams: "পরীক্ষা",
    catFinance: "হিসাব",
    catSecurity: "নিরাপত্তা",
    includedLabel: "প্ল্যাটফর্মে অন্তর্ভুক্ত",
    feat1Title: "উপস্থিতি ও রুটিন",
    feat1Desc:
      "Asia/Dhaka তারিখ অনুযায়ী দৈনিক উপস্থিতি, অডিটেড কারেকশন, হোমওয়ার্ক প্রকাশ ও কনফ্লিক্ট-মুক্ত ক্লাস রুটিন।",
    feat1Tag: "দৈনিক কাজ",
    feat2Title: "পরীক্ষা ও SSC GPA 5.0",
    feat2Desc:
      "Draft → Submitted → Approved → Published ফ্লো, সার্ভার-সাইড গ্রেডিং এবং প্রিন্ট-রেডি রিপোর্ট কার্ড।",
    feat2Tag: "গ্রেডিং",
    feat3Title: "Append-Only ফি লেজার",
    feat3Desc:
      "ইনভয়েস ও আংশিক পেমেন্ট ইন্টিজার পয়সায় সংরক্ষিত—কোনো float error নেই। রিভার্সালে আলাদা ভাউচার তৈরি হয়।",
    feat3Tag: "হিসাবরক্ষণ",
    feat4Title: "ভেরিফাইড অভিভাবক অ্যাক্সেস",
    feat4Desc:
      "একাধিক সন্তান দেখার সুবিধা শুধু ভেরিফাইড লিংকে সীমাবদ্ধ—উপস্থিতি, রেজাল্ট, বকেয়া ও ছুটির আবেদনসহ।",
    feat4Tag: "পরিবার",
    feat5Title: "ওয়ান-টাইম অনবোর্ডিং",
    feat5Desc:
      "কোনো পাবলিক সেলফ-সাইনআপ নেই। প্রতিটি অ্যাকাউন্ট hashed temporary পাসওয়ার্ডে শুরু হয়ে প্রথম লগইনে বদলাতে হয়।",
    feat5Tag: "জিরো ট্রাস্ট",
    feat6Title: "সেশন ইতিহাস ও প্রিন্ট",
    feat6Desc:
      "নতুন শ্রেণিতে উঠলেও পুরনো সেশনের ইতিহাস অক্ষুণ্ন থাকে, সাথে রসিদ ও ট্রান্সক্রিপ্টের ক্লিন প্রিন্ট লেআউট।",
    feat6Tag: "রেকর্ড",
    securityTitle: "স্কুলের ডেটা কঠোর রোল নিরাপত্তায় সুরক্ষিত",
    securitySubtitle:
      "একবার ব্যবহারযোগ্য temporary পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি হয়। প্রতিটি সার্ভার অ্যাকশন যাচাইকৃত সেশন, রোল এবং স্কুল scope চেক করে।",
    sec1Label: "ওয়ান-ওয়ে হ্যাশড পাসওয়ার্ড",
    sec1Desc: "পাসওয়ার্ড কখনোই plaintext আকারে থাকে না বা ডাটাবেজ থেকে উদ্ধার করা যায় না।",
    sec2Label: "প্রথম লগইনে বাধ্যতামূলক পরিবর্তন",
    sec2Desc: "নতুন পাসওয়ার্ড সেট না করা পর্যন্ত ড্যাশবোর্ডে প্রবেশ বন্ধ থাকে।",
    sec3Label: "সার্ভার-সাইড রোল আইসোলেশন",
    sec3Desc: "প্রতিটি কুয়েরি ও অ্যাকশন সেশন, রোল ও স্কুল scope যাচাই করে।",
    sec4Label: "Append-only অডিট ট্রেইল",
    sec4Desc: "উপস্থিতি পরিবর্তন, রেজাল্ট অনুমোদন ও পেমেন্ট রিভার্সালে actor ও কারণ রেকর্ড থাকে।",
    howBadge: "কিভাবে কাজ করে",
    howTitle: "৩টি সহজ ধাপে প্রাইভেট অনবোর্ডিং",
    step1Title: "অ্যাডমিন প্রিন্সিপাল তৈরি করেন",
    step1Desc:
      "প্ল্যাটফর্ম অ্যাডমিন স্কুলের EIIN ও লোকেশন দিয়ে একটি ওয়ান-টাইম প্রিন্সিপাল অ্যাকাউন্ট তৈরি করেন।",
    step2Title: "নিজের পাসওয়ার্ড সেট",
    step2Desc:
      "প্রথম লগইনে প্রিন্সিপাল নিজের গোপন পাসওয়ার্ড সেট করে শ্রেণি, বিষয়, শিক্ষক ও শিক্ষার্থী যোগ করেন।",
    step3Title: "অটোমেটিক রোল রাউটিং",
    step3Desc:
      "শিক্ষক, হিসাবরক্ষক, শিক্ষার্থী ও অভিভাবক এক পেজ থেকে লগইন করে সরাসরি নিজ নিজ ড্যাশবোর্ডে যান।",
    ctaTitle: "আপনার স্কুল ড্যাশবোর্ডে প্রবেশ করতে প্রস্তুত?",
    ctaSubtitle:
      "স্কুল থেকে পাওয়া ইমেইল ও পাসওয়ার্ড দিয়ে সাইন ইন করুন। আপনাকে স্বয়ংক্রিয়ভাবে আপনার নির্ধারিত ড্যাশবোর্ডে নিয়ে যাওয়া হবে।",
    footerDesc:
      "আধুনিক হাইস্কুলের জন্য তৈরি প্রাইভেসি-ফার্স্ট একাডেমিক, পরীক্ষা, হিসাব ও অভিভাবক ম্যানেজমেন্ট প্ল্যাটফর্ম।",
    footerPlatform: "প্ল্যাটফর্ম",
    footerLegal: "আইন ও অ্যাক্সেস",
    rightsReserved: "সর্বস্বত্ব সংরক্ষিত।",
    developedBy: "তৈরি করেছেন",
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
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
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
