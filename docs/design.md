# Design System & UI Direction

**Product:** High School Management System  
**Version:** 1.0  
**Auth decision:** Better Auth (self-hosted with Prisma + Neon Postgres)  
**Aesthetic standard:** Human-crafted, restrained, anti-AI-slop (`unslop` methodology)

---

## 1. Design Direction

- **Product:** Daily academic, attendance, exam, fee, and guardian tracking platform for a Bangladeshi high school (Classes 6–10, 200–500 students).
- **Character:** Quiet, exact, dependable. Never loud, hype-driven, or decorative.
- **World:** Academic ledger, crisp paper registers, chalkboards, and structured instruments. Surfaces stay neutral so attendance data, marks, and receipts carry the visual focus.
- **Moments:** One focal chart or structured table per screen (e.g., attendance trend, fee collection vs due, result distribution). Printable report cards and fee receipts designed with ledger-level precision.
- **Signature:** Monospace tabular identifiers for roll numbers, student codes, receipts, and grades (`2026-06A-014`, `RCP-00412`, `4.75`). One subtle hairline status dot for live/sync states.

---

## 2. Anti-AI Rules (Strict)

These rules override any component preset copied from third-party libraries:

### Copy & Text Restraint
- **No filler descriptions.** Never put an explanatory sentence under every heading, card title, or form section. If a label is clear, stop there.
- **No subheading spam.** Use page title → content directly. Subheadings only when separating distinct functional blocks.
- **No greetings.** Never write `Welcome back, Rahim!` or `Manage all your students effortlessly here`. Use the context itself: `Attendance`, `Class 9 — A`, `December 2026`.
- **Short labels.** `Search` (not `Search students by name or roll...`). `Save` (not `Save your changes now`). `Mark absent` (not `Click here to mark this student absent`).
- **No exclamation marks, no hype words.** Ban: *seamless, supercharge, effortless, smart, revolutionize, AI-powered, unlock, next-gen, overview of your...*
- **No trailing periods** on titles, labels, buttons, or short captions.
- **Real data.** Use plausible Bangladeshi names, codes, dates, and BDT amounts. Never `John Doe`, `Lorem ipsum`, or `123,456`.
- **No emoji in UI chrome.** Use Lucide icons only (`16px` / `18px`, stroke `1.5`).

### Visual Restraint
- **No purple/violet-to-blue gradients**, gradient text, glowing borders, neon shadows, floating orbs, or random blobs.
- **No glossy glassmorphism spam** or thick bento-grid decoration.
- **No decorative badges** (`PRO`, `NEW ✨`, `BETA`). Status badges only for real state (`Paid`, `Due`, `Draft`, `Published`, `Pending`).
- **No card bloat.** Stat cards contain label + figure + compact comparison (`+2.4% vs last week`). No mini sparklines, tallies, or corner icons glued into every card.
- **Varied layout rhythm.** Never stack 4 identical grids of equal boxes. Pair 3–4 compact stats over 1 wide chart/table + 1 narrow action list.

---

## 3. Color System (Single-Source-of-Truth Theme)

Change only the 4 brand CSS variables in `app/globals.css` (`:root`) to retheme the entire application:

| Token | Value | Usage |
| --- | --- | --- |
| `--brand-soft` | `#E4F9F5` | Soft tint, active/selected row background, subtle wash |
| `--brand-bright` | `#30E3CA` | Dark-mode primary accent, chart highlight |
| `--brand-primary` | `#11999E` | Light-mode primary actions, active indicator, focus ring |
| `--brand-deep` | `#40514E` | Deep ink, primary text anchor, strong contrast |

All semantic shadcn/Tailwind tokens (`--primary`, `--accent`, `--secondary`, `--ring`, `--sidebar-primary`, `--chart-1..5`) derive from these 4 variables. Surfaces stay calm and neutral so data stays readable.

### Semantic Colors (Muted, Never Neon)
- **Positive / Present / Paid:** `#16a34a` (light) / `#4cc38a` (dark)
- **Warning / Late / Partial / Pending:** `#d97706` (light) / `#eab308` (dark)
- **Negative / Absent / Due / Rejected:** `#dc2626` (light) / `#e5484d` (dark)

*Rule:* Never rely on color alone for status. Always pair with clear text (`Present`, `Absent`, `Late`, `Paid`, `Due`).

---

## 4. Typography & Bilingual Support

| Role | Font Family | Fallback |
| --- | --- | --- |
| English UI | `Geist` (or `Inter`) | system-ui, sans-serif |
| Bangla UI | `Noto Sans Bengali` (or `Hind Siliguri`) | sans-serif |
| Numbers / Codes / Receipts | `Geist Mono` (or `JetBrains Mono`) | monospace |

- **Weights:** `400` and `500` primarily; `600` rarely for emphasis. No `700`–`900` screaming headings.
- **Case:** Sentence case everywhere. No `UPPERCASE` widely tracked labels (`NAVIGATION`, `TOTAL STUDENTS`).
- **Numbers:** Always `tabular-nums` (`font-variant-numeric: tabular-nums`) in tables, stat cards, roll numbers, GPA, and BDT amounts. One currency format per screen.
- **Scale:**
  - Meta / codes / counts: `12px` / `16px`
  - Captions / table secondary: `13px` / `20px`
  - Body / nav rows: `14px` / `20px`
  - Card figures: `28px` / `1.0` (`500`, tabular)
  - Page title: `24px`–`28px` / `1.15` (`500`)
  - Hero headline (public/login only): `44px`–`56px` desktop, `32px`–`38px` mobile (`500`, tracking `-0.025em`)
- **Tracking:** `0` for text under `16px`. Never negative tracking on small text.

---

## 5. Spacing, Layout & Radius

- **Grid:** Strict `4px` base scale (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`).
- **Shell:**
  - Desktop sidebar: `240px`–`260px` wide
  - Top bar: `56px` tall
  - Content padding: `24px`–`32px`, max-width `1440px`
  - Mobile: collapsible drawer + bottom bar for key Guardian/Teacher flows
- **Navigation density:** Row height `36px`, gap `2px`–`4px`, section label `24px` above / `8px` below.
- **Nested radius:**
  - Keycaps, small tags: `4px`–`6px`
  - Inputs, buttons, nav rows: `8px`
  - Cards: `12px`
  - Dialogs, panels: `16px`
  - Inner radius = outer radius − padding (never below `4px`).
- **Alignment:** Icons in one fixed column (`16px`–`18px`, gap `8px`–`10px`), labels left-aligned, numbers right-aligned in tables.

---

## 6. Motion, Micro-Interactions & Smooth Scrolling

Motion must explain state changes, never entertain or distract. Respect `prefers-reduced-motion`.

- **Single easing curve:** `cubic-bezier(0.22, 1, 0.36, 1)`
- **Durations:**
  - Hover, press, toggles: `120ms`–`180ms`
  - Menus, popovers, drawers: `160ms`–`220ms`
  - Page/panel entrance: `280ms`–`400ms`
  - Stagger: `40ms`–`60ms` (max 6 items)
- **Allowed properties:** `transform`, `opacity`, `color`, `background-color`, `border-color`. Never animate `width`, `height`, `top`, `left`, or heavy blurs.
- **Banned:** `transition-all`, bouncy springs on business tables, `hover:scale` on cards, `animate-pulse` on static items, continuous floating loops.
- **Press feedback:** Subtle `scale(0.98)` on buttons.
- **Smooth scrolling:** `Lenis` on public/landing and long document views; disabled inside tight scrollable data tables/modals so native scroll stays crisp.
- **Library roles:**
  - **Framer Motion (`framer-motion`):** UI micro-interactions, tab indicators (`layoutId`), modals/drawers, list reorder/presence, guardian child-switcher transition, subtle number transitions.
  - **GSAP (`gsap`):** Only for choreographed scroll/landing reveals or complex SVG transitions on public-facing pages. Keep dashboard routes lightweight.

---

## 7. Approved UI Libraries, Registries & Assets

| Tool / Source | Type | How to use | Rule |
| --- | --- | --- | --- |
| `shadcn/ui` | CLI component library | Core primitives (Button, Dialog, Sheet, Table, Form, Select) | Restyle to Graphite tokens above |
| `framer-motion` | npm package | Micro-animations, transitions, `AnimatePresence`, `layoutId` | Follow single easing curve |
| `gsap` | npm package | Public/landing scroll choreography only | Clean up contexts on unmount |
| `lenis` | npm package | Smooth scrolling on public/long views | Respect `prefers-reduced-motion` |
| **Skiper UI** (`@skiper-ui/skiper40`) | shadcn registry | `npx shadcn add @skiper-ui/skiper40` | Strip any extra filler copy or glow |
| **21st.dev** | Component registry | Copy/install selective high-craft components | Pass through unslop checklist before keeping |
| **Watermelon UI** (`ui.watermelon.sh`) | shadcn registry | Selective dashboard blocks, tables, forms | Match Graphite ramp, remove excess descriptions |
| **Animmaster Lib** (`animmasterlib.dev`) | Copy-paste animated blocks | Public/login/transition blocks only | Never bloat core attendance/marks tables |
| **Haikei** (`haikei.app`) | SVG generator | Subtle geometric divider / login backdrop shape | Max 1 subtle monochrome SVG per page at low opacity (`<= 6%`), never colorful blobs |
| **unslop skill** | Design review checklist | Audit every screen before marking done | Check spacing, copy, contrast, motion, template test |

---

## 8. Screen-Level Restraint Guide

- **Login:** Clean split layout. Left: quiet school mark + minimal login form (email/phone + password, no tagline paragraph). Right: calm subtle Haikei monochrome pattern or school campus visual.
- **Admin / Principal / Accountant Dashboard:** 3–4 compact numeric stat cards → 1 wide chart + 1 compact action/review queue table. Zero welcome paragraphs.
- **Attendance Sheet:** High-density roster table. Roll (mono) · Name · Quick status toggle (`P` `A` `L` `E`) · Sync dot · Sticky submit bar. Designed for fast mobile/desktop tapping.
- **Marks Entry:** Keyboard-friendly spreadsheet-like table. Arrow/Tab navigation, instant max-marks validation, quiet status pill (`Draft` / `Submitted`).
- **Guardian Portal:** Top child switcher (instant transition) → Today's attendance status → Due fees → Recent published results → Notices. Zero clutter, built for parents on mobile.
- **Reports & Receipts:** Clean print-first monochrome layout with crisp hairlines, monospace figures, and signature lines.

---

## 9. Unslop Pre-Ship Checklist

Before finalizing any screen:
- [ ] Zero unnecessary subheadings or filler description text
- [ ] No greetings (`Welcome back!`), no exclamation marks, no hype words
- [ ] Strict 4px spacing grid; equal items share exact height & padding
- [ ] Graphite neutral surfaces + single accent; zero hue gradients or glows
- [ ] One icon set (Lucide, 16–18px, stroke 1.5), zero emojis
- [ ] Sentence case everywhere; `tabular-nums` for all numbers & codes
- [ ] Micro-animations use `cubic-bezier(0.22, 1, 0.36, 1)` and respect reduced motion
- [ ] Bangla + English text renders cleanly without clipping
- [ ] Template test: swapping the school name shouldn't feel like a generic SaaS template
