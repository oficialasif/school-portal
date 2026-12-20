# Free-First Technology Stack and Environment

**Version:** 1.0  
**Purpose:** Build and validate the School Management System with zero-cost local development first.

## 1. Guiding principle

“Free-first” means that development, learning, prototyping, and a limited demo should avoid paid subscriptions wherever practical. It does **not** mean a real school production system can safely operate forever at zero cost.

Real student information, financial records, uptime expectations, backups, and support require dependable infrastructure. Free tiers can change, sleep, pause, impose quotas, or prohibit commercial use. Review current pricing and terms before deployment.

## 2. Recommended stack

| Area | Recommended choice | Cost at development stage | Reason |
|---|---|---:|---|
| OS | Windows 10/11 | Existing | User's environment |
| IDE | Google Antigravity | Free access subject to current terms | AI-assisted development |
| Runtime | Node.js LTS | Free | Next.js runtime |
| Language | TypeScript | Free | Safer application code |
| Framework | Next.js App Router | Free | Full-stack React framework |
| Styling | Tailwind CSS | Free | Utility-first styling |
| UI components | shadcn/ui + Radix primitives | Free | Accessible component foundation |
| Database | PostgreSQL local | Free | Relational data integrity |
| ORM | Prisma | Free core tooling | Type-safe database access |
| Validation | Zod | Free | Runtime input validation |
| Forms | React Hook Form | Free | Form state and validation |
| Tables | TanStack Table | Free | Admin data grids |
| Charts | Recharts | Free | Dashboard reports |
| Icons | Lucide | Free | Consistent icons |
| Authentication | Auth.js or selected maintained auth library | Free library; hosting may cost | Session and login foundation |
| Testing | Vitest + Playwright | Free | Unit and browser tests |
| Version control | Git | Free | Source control |
| Source hosting | GitHub private repository | Free tier subject to limits | Remote backup and collaboration |
| Offline storage | IndexedDB + Dexie | Free | Attendance draft support |
| Push | Firebase Cloud Messaging | No-cost service, subject to terms/limits | Web push foundation |
| File storage | Local during development; object storage later | Local free | Avoid storing production files on app disk |
| Email | Console/dev mail initially | Free locally | Do not depend on unlimited free email |
| SMS | Defer | Paid | Not required for first MVP |
| Payment | Sandbox/test mode | Usually no live transaction | Test integration before merchant launch |

## 3. Local development setup on Windows

Install:
1. Node.js LTS from `https://nodejs.org/`
2. Google Antigravity from its official download page
3. PostgreSQL and pgAdmin from `https://www.postgresql.org/download/windows/`
4. Git for Windows from `https://git-scm.com/downloads/win`

Verify in Antigravity terminal:

```bash
node -v
npm -v
git --version
```

Create a project folder, for example `D:\Projects\school-management`.

## 4. Create the Next.js app

```bash
npx create-next-app@latest school-management
cd school-management
npm run dev
```

Choose TypeScript, ESLint, Tailwind CSS, App Router, and the `@/*` import alias. Select a `src/` directory or no `src/` directory consistently with the architecture document; do not mix example paths from different choices.

Open `http://localhost:3000`.

## 5. PostgreSQL local setup

- Install PostgreSQL and pgAdmin.
- Keep the default port `5432` unless it conflicts with another service.
- Create a database named `school_management`.
- Use a strong local password and keep it only in `.env`.
- Use synthetic data during development.
- Do not expose the local database port publicly.

## 6. Prisma setup

Prisma major versions can change configuration requirements. Pin a compatible version and follow its official documentation. For Prisma 7, a typical setup uses a PostgreSQL driver adapter and a Prisma config file.

Example installation:

```bash
npm install prisma@7 @prisma/client@7 @prisma/adapter-pg pg dotenv
npm install -D @types/pg
npx prisma init --datasource-provider postgresql
```

Use the official Prisma documentation for the exact generated config and client output paths for the installed version:
`https://www.prisma.io/docs`

Never blindly paste configuration from a different Prisma major version.

## 7. Free-tier hosting strategy

### Preferred development approach
Run the app and database locally. This avoids account setup, cloud quotas, sleep behavior, and accidental exposure of real data.

### Demo database
Neon or Supabase may be considered for a small hosted demo. Compare:
- Database storage and compute quotas
- Sleep/pause behavior
- Connection limits and pooling
- Backup/restore options
- Data region and privacy requirements
- Commercial-use terms
- Current pricing and overage behavior

Neon is a reasonable plain-PostgreSQL option for a Prisma-oriented prototype. Supabase is also valid, especially if its additional platform features are needed. Recheck current plans before choosing; free-tier limits change.

### Hosting
Cloudflare Workers with an appropriate Next.js/OpenNext adapter may be evaluated for a demo, but test all required Next.js features and runtime compatibility. Do not assume every Node.js package or background task works in the Workers runtime.

Vercel Hobby has personal/non-commercial restrictions in its terms; do not assume it is suitable for a school's commercial/operational production service. Verify the current terms before use.

### File storage
Keep files local in development. For deployment, evaluate an object storage provider such as Cloudflare R2 or another service after reviewing current free allowances, access control, lifecycle, and backup needs.

## 8. What should remain free in the prototype

- Local coding and testing
- PostgreSQL local database
- Prisma core ORM
- Tailwind and shadcn/ui
- Git
- Synthetic seed data
- Unit and E2E tests
- Local PDF generation
- Local development logs

## 9. What may cost money later

- Domain name
- Production app hosting
- Managed database and connection pooling
- Automated backups and point-in-time recovery
- Object storage and file delivery
- Email delivery at meaningful volume
- SMS delivery
- Payment gateway fees
- Monitoring and error tracking at scale
- Support and maintenance

## 10. Cost-control rules

1. Do not enter a payment card just to begin local development.
2. Do not deploy real student data to a free demo environment.
3. Set usage alerts where the provider supports them.
4. Keep database exports and migration files.
5. Do not depend on a free tier for backups or recovery.
6. Avoid paid UI kits, templates, and AI subscriptions as project dependencies.
7. Recheck provider terms before a school pilot or commercial deployment.
8. Keep vendor-specific integrations behind adapters to make migration possible.

## 11. Environment variable policy

Maintain `.env.example` with placeholders only. Keep `.env` local and ignored by Git.

Example:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/school_management"
AUTH_SECRET="replace-with-a-long-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Only values explicitly designed to be public should use the `NEXT_PUBLIC_` prefix. Never expose database URLs, auth secrets, private API keys, or webhook secrets to client-side code.

## 12. Useful official documentation

- Next.js: `https://nextjs.org/docs`
- Node.js: `https://nodejs.org/docs`
- PostgreSQL: `https://www.postgresql.org/docs/`
- Prisma: `https://www.prisma.io/docs`
- Tailwind CSS: `https://tailwindcss.com/docs`
- shadcn/ui: `https://ui.shadcn.com/docs`
- Auth.js: `https://authjs.dev/`
- Playwright: `https://playwright.dev/docs/`
- Vitest: `https://vitest.dev/guide/`
- Cloudflare OpenNext: `https://opennext.js.org/cloudflare`
