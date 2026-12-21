# Animation Board — GSAP Motion Rollout

> Tracks every GSAP animation implemented across the platform. Checked off (`[x]`) as each item is completed. All animations respect `prefers-reduced-motion` and are tuned for 60Hz–144Hz+ displays.

---

## 1. Landing Page (`components/marketing/landing-content.tsx` & `curtain-footer.tsx`)
- [x] **Navbar Sign In magnetic pull & click rebound** (`MagneticWrap` — `gsap.quickTo` + `scale: 0.96`)
- [x] **Hero headline & image entrance** (smooth mount transition + `TextDecode`)
- [x] **Hero background shapes parallax depth** (`ScrollSmoother` `data-speed="0.92"` & `data-speed="1.08"`)
- [x] **About statement scroll-scrub word highlight** (`ScrollScrubText` — `ScrollTrigger` `scrub: 0.5`, word opacity `0.22 → 1`)
- [x] **Stats row count-up** (`OdometerNumber` + GSAP stagger reveal)
- [x] **Roadmap & Onboarding connector rails draw-on** (`ScrollDrawRail` — SVG `strokeDashoffset` + `ScrollTrigger` `scrub`)
- [x] **Feature filter tab transitions** (smooth shared-layout pill + card popLayout transitions)
- [x] **Security & Role cards staggered reveal** (`whileInView` + hover lift + accent bar reveal)
- [x] **CTA button magnetic pull + click press** (`MagneticWrap` — `gsap.quickTo` + `back.out(2)`)
- [x] **Curtain footer breakable magnetic wordmark** (`gsap.quickTo` `x`/`y`/`rotation`/`scaleX`/`scaleY`)

## 2. Public Directory, Apply & Verify
- [x] **Directory cards stagger reveal** (`/schools` — `BatchStaggerGrid` using `ScrollTrigger.batch`)
- [x] **School profile pass-rate bar fill** (`/schools/[slug]` — `AnimatedProgressBar` `gsap.fromTo` `scaleX: 0 → 1` + `ScrollTrigger`)
- [x] **Apply form submit → tracking code reveal** (`public-apply-form.tsx` — `DrawCheckmark`)
- [x] **Verify page authentic checkmark draw-on** (`/verify/[code]` — `DrawCheckmark` SVG `strokeDashoffset`)

## 3. Click, Toggle & Action Micro-Animations
- [x] **Primary / CTA magnetic click rebound** (`MagneticWrap` in `components/shared/gsap-effects.tsx`)
- [x] **Footer email copy animation** (`AnimatePresence` `Copy → Check Copied`)
- [x] **Theme toggle icon spin transition** (`components/shared/theme-provider.tsx` — `gsap.fromTo` `rotation: -120 → 0`, `back.out(2)`)
- [x] **Form error shake helper** (`shakeElement` exported in `components/shared/gsap-effects.tsx`)
- [x] **Table row action highlight flash helper** (`flashElement` exported in `components/shared/gsap-effects.tsx`)
- [x] **Sidebar active indicator glide** (spring layout glide in `dashboard-shell.tsx`)

---

## Performance & Accessibility Guardrails
- GPU-only transforms (`x`, `y`, `scaleX`, `scaleY`, `rotation`, `opacity`).
- Zero React re-renders during pointer/scroll tracking (`gsap.quickTo`, refs).
- `smooth: 0.65`, `normalizeScroll: false`, `smoothTouch: false` in `ScrollSmoother` (60Hz–144Hz+ fluid).
- Full `prefers-reduced-motion: reduce` respect on every component.
