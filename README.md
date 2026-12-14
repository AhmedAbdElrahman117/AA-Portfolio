<div align="center">

# Ahmed Abdelrahman — Dynamic Portfolio & Realtime CMS

**A high-performance, security-hardened personal portfolio and real-time admin CMS built with Next.js 16 (App Router + Turbopack), TypeScript 5.9, React 19, Tailwind CSS v4, Supabase (PostgreSQL + SSR Auth + Realtime), and Cloudinary.**

[![Live Portfolio](https://img.shields.io/badge/Live%20Portfolio-aa--portfolio--app.vercel.app-2196F3?style=for-the-badge&logo=vercel&logoColor=white)](https://aa-portfolio-app.vercel.app/)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.5%20Turbopack-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media%20CDN-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)

<br />

[🌐 Live Site](https://aa-portfolio-app.vercel.app/) • [📸 Screenshots](#-screenshots) • [✨ Features](#-features) • [💬 Dialog System](#-custom-60-fps-adaptive-dialog-system) • [🎛️ Admin CMS](#%EF%B8%8F-admin-dashboard-cms) • [🛡️ Security](#%EF%B8%8F-security-hardening) • [🗄️ Architecture](#%EF%B8%8F-architecture-api-routes--realtime-streams) • [⚡ Performance](#-performance--image-pipeline) • [🚀 Getting Started](#-getting-started)

</div>

---

## 📸 Screenshots

### Public Portfolio

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/portfolio-home.png" alt="Portfolio Hero Section" />
      <p align="center"><b>Hero Section</b> — Typewriter roles, social links, CV download & off-screen-pausing Lottie animation</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/portfolio-skills.png" alt="Portfolio Skills Section" />
      <p align="center"><b>Skills Section</b> — Tech Stack icon grid, animated Soft Skills progress bars & Language gauges</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/portfolio-projects.png" alt="Portfolio Projects Grid" />
      <p align="center"><b>Projects & Certificates</b> — Tabbed gallery with Cloudinary-sized cards, rebuilt View Certificate hover animation & conditional links</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/portfolio-project-dialog.png" alt="Portfolio Project Details Dialog" />
      <p align="center"><b>Project Details Modal</b> — 60 FPS compositor-animated glassmorphic modal with ordered features, packages & lightbox screenshots</p>
    </td>
  </tr>
</table>

### Redesigned Contact Me & Get In Touch (Dark & Light Modes)

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/portfolio-contact-dark.png" alt="Redesigned Contact Section — Dark Mode" />
      <p align="center"><b>Contact Section (Dark Mode)</b> — Paired glassmorphic <i>Get In Touch</i> & <i>Send a Message</i> cards with gradient accent hairlines, interactive blue icon tiles & availability badge</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/portfolio-contact-light.png" alt="Redesigned Contact Section — Light Mode" />
      <p align="center"><b>Contact Section (Light Mode)</b> — Automatic browser theme detection, crisp light surfaces, live character counter & themed brand-colored social hover states</p>
    </td>
  </tr>
</table>

### Admin Dashboard & Adaptive Dialog System

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/dashboard-analytics.png" alt="Dashboard Analytics Live Stream" />
      <p align="center"><b>Live Visitor Analytics</b> — Real-time Supabase Postgres Changes streams, KPI cards, 7-day/monthly charts & paginated visitor table</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/dashboard-calendar.png" alt="Dashboard Custom Date Range Calendar" />
      <p align="center"><b>Custom Date Range Calendar</b> — Adaptive popover (bottom sheet on mobile) with Quick Range presets & live hover range preview</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/dashboard-projects.png" alt="Dashboard Projects Manager" />
      <p align="center"><b>Projects Manager</b> — Drag-and-drop reordering with smart diff-based "Save Order" visibility</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/dashboard-project-dialog.png" alt="Dashboard Project Form Dialog" />
      <p align="center"><b>Add / Edit Project Dialog</b> — Live image previews, multi-file screenshots, drag-to-reorder Technologies/Packages/Features & smart Save validation</p>
    </td>
  </tr>
</table>

<details>
<summary><b>🔒 Expand Confirmation & Alert Dialog Preview</b></summary>
<br />
<p align="center">
  <img src="docs/screenshots/dashboard-confirm-dialog.png" alt="Dashboard Logout Confirmation Dialog" width="720" />
  <br />
  <sub>Locked-backdrop confirmation dialog with red-hover close button, keyboard focus trapping & mobile bottom-sheet adaptability</sub>
</p>
</details>

---

## ✨ Features

### 🌐 Public Portfolio ([`https://aa-portfolio-app.vercel.app/`](https://aa-portfolio-app.vercel.app/))
- **Next.js 16 SSR + ISR (`revalidate = 60`) & On-Demand Revalidation** — Server-rendered HTML with full SEO metadata + JSON-LD structured data, revalidated instantly via `/api/revalidate` whenever content changes in the CMS.
- **Native Light & Dark Mode** — Detects the visitor's OS/browser theme (`prefers-color-scheme`) before first paint (zero FOUC), persists preference in `localStorage`, and syncs live across the public portfolio, splash screen, modals, and admin dashboard.
- **Animated Splash Screen** — Theme-adaptive, GPU-composited intro that cleanly clears once hydration completes.
- **Sticky Responsive Navigation** — Active-section scroll spying, accessible skip-to-content link, theme switcher, and scrollbar-compensated mobile drawer.
- **Home / Hero** — Dynamic typewriter roles, social links, direct CV PDF download, and a locally bundled `lottie_light` animation that automatically pauses via `IntersectionObserver` when scrolled off-screen.
- **About Me & Skills Showcase** — Face-centered Cloudinary portrait (`srcset`), formatted bio paragraphs, Tech Stack cards with mouse-tracking highlights, Soft Skills animated progress bars, and Language circular proficiency gauges.
- **Projects & Certificates Tabs**:
  - **60 FPS Project Details Modal** — Adaptive bottom sheet on mobile & centered modal on tablet/desktop with zero-reflow scrollbar compensation, progressive hi-res Cloudinary hero swap, ordered Technologies, Packages, Key Features, GitHub/Store links, and full-screen screenshot lightbox.
  - **Certificates Gallery** — Rebuilt two-layer **View Certificate** hover animation (immune to cursor-path interruption); certificates with a verification URL open externally while those without a URL open in the full-screen lightbox.
- **Redesigned Contact Section** — Paired **Get In Touch** (Location, clickable Phone & Email tiles with unified blue icons, brand-accurate Follow Me social buttons) and **Send a Message** (boxed icon inputs, live `0 / 2000` character counter, `Available for work` badge, anti-bot honeypot & rate throttling).
- **Ad-Blocker-Proof Server-Side Analytics** — First-party `/api/track` and `/api/track/session` endpoints capture Vercel geo headers, mask visitor IPs, and receive `keepalive` duration beacons on `visibilitychange`, `pagehide`, and `beforeunload`.

---

## 💬 Custom 60 FPS Adaptive Dialog System

Zero third-party modal bloat (`sweetalert2` and `react-datepicker` completely eliminated). Every modal, confirmation, alert, loading indicator, calendar picker, and toast is custom-built in TypeScript + React (`src/components/dashboard/dialogs/`):

- **Locked 60+ FPS Compositor-Thread Animations** — Pure CSS `@keyframes` (`dialogBackdropIn/Out`, `dialogSurfaceIn/Out`, `dialogSheetIn/Out`, `popoverIn/Out`) animating strictly `transform: translate3d(...) scale(...)` and `opacity` with `animation-fill-mode: both` and `onAnimationEnd` unmounting — completely immune to Tailwind v4 individual-property transition snapping.
- **Adaptive Across All 3 Viewports**:
  - **Mobile (`< 640px`)**: Portal bottom sheet (`rounded-t-[26px]`, drag handle pill, `max-h-[92dvh]`, safe-area inset, `44px+` touch targets).
  - **Tablet & Desktop (`>= 640px`)**: Centered elevated modal (`sm` / `md` / `lg` / `xl`) with top gradient hairline, sticky header/footer, and custom scrollbars.
- **Smart Form Validation & Dirty-State Save Gating** — When **adding** an item, Save stays disabled until all required fields and optional URLs are valid; when **editing**, Save stays disabled until the form is valid **and** at least one field or drag-reordered array actually changed.
- **Locked Backdrops, Red-Hover Close & WCAG A11y** — Clicking outside never accidentally discards unsaved edits; all dialogs include a red-hover `×` button (`hover:bg-red-500`), full `Tab`/`Shift+Tab` focus trap, focus restoration on close, `Escape` dismissal (locked while submitting), and `prefers-reduced-motion` support.

<details>
<summary><b>📋 Explore Full Dialog & Picker Inventory (Click to expand)</b></summary>
<br />

| Component | Role / Job | Key Capabilities |
|---|---|---|
| `BaseDialog.tsx` | Core adaptive modal primitive | Portal rendering, compositor `@keyframes` open/close, focus trap, locked backdrop, mobile bottom sheet / desktop modal |
| `DialogContext.tsx` | Global `useDialog()` hook | Promise-based `confirm()`, `alert()`, non-blocking `notify()` toast stack with progress bars, blocking `showLoading()`/`hideLoading()` |
| `SkillFormDialog.tsx` | Add / Edit Tech, Soft & Language Skills | Live image preview (Tech), live color + proficiency bar preview (Soft/Lang), server-signed Cloudinary upload, valid/dirty Save gating |
| `ServiceFormDialog.tsx` | Add / Edit Service | Live Font Awesome icon badge preview as you type, valid/dirty Save gating |
| `ProjectFormDialog.tsx` | Add / Edit Project | Cover image & multi-screenshot previews, **drag-and-drop reordering for Technologies, Packages & Key Features**, GitHub & Store URLs, valid/dirty Save gating |
| `CertificateFormDialog.tsx` | Add / Edit Certificate | Live certificate thumbnail preview, optional verification URL, valid/dirty Save gating |
| `DateRangePicker.tsx` | Analytics Filter Calendar | Quick Range presets (`Today`, `Last 7d`, `Last 30d`, `This month`, `Last month`, `This year`), month/year dropdowns, live hover range preview, day-count badge |
| Confirmation Dialogs (×7) | Logout, Delete Skill, Service, Project, Certificate, Typewriter Text & About Paragraph | Danger-toned icon & red destructive CTA preventing accidental deletions |
| Upload Progress (×2) | CV PDF & Profile Image Upload | Non-dismissible spinner dialog while replacing/uploading assets via `/api/media/*` |

</details>

---

## 🎛️ Admin Dashboard (CMS)

Accessible at [`/dashboard`](https://aa-portfolio-app.vercel.app/dashboard) and protected server-side by Next.js 16 `src/proxy.ts` + **Supabase SSR `httpOnly` Cookies** + PostgreSQL **Row Level Security**:

- **Adaptive Collapsible Sidebar** — Full-height sidebar with a pin/unpin toggle: collapses to a sleek icon rail that smoothly expands on hover when unpinned, or stays pinned open (persisted in `localStorage`), with centered Logout & View Portfolio actions and smooth `tabSwitch` animations.
- **Smart "Save Order" Diff Detection** — Across Skills, Services, Projects, and Certificates, **Save Order** compares live drag order against the saved database order and automatically hides if items return to their original order.

| Section | Management Capabilities |
|---|---|
| **📊 Analytics** | Real-time streaming KPIs (`Total`, `Today`, `This Week`, `This Month`), local-timezone 7-day & 12-month charts, custom **Date Range Calendar** filter, live session duration merging, and paginated visitor log table. |
| **🏠 Home** | Tabbed editor for **Typewriter Texts** (with delete confirmation), **Social Links** (LinkedIn, GitHub, Facebook, Email, WhatsApp, Instagram), and **CV / Resume** (Cloudinary PDF upload + custom filename). |
| **👤 About** | Profile image upload with instant preview + automatic deletion of the old Cloudinary asset on save, Full Name, and dynamic bio paragraphs (with delete confirmation). |
| **⚙️ Skills** | 3-tab manager (**Tech Stack**, **Soft Skills**, **Languages**) with drag-and-drop reordering (`@dnd-kit`), smart **Save Order**, and live-preview dialogs. |
| **🛎️ Services** | Full CRUD + drag-and-drop reordering with live Font Awesome icon previews. |
| **📂 Projects** | Full CRUD + project drag-and-drop reordering, plus **inner drag-and-drop reordering** for **Technologies**, **Packages**, and **Key Features**, cover & multi-screenshot uploads, GitHub & Store links. |
| **🏅 Certificates** | Full CRUD + drag-and-drop reordering with Cloudinary uploads and optional verification links. |
| **✉️ Contact Info** | Manage public address, phone number, and email address with instant ISR cache revalidation. |

---

## 🛡️ Security Hardening

Hardened end-to-end against the Top 20 web application threats:

<details>
<summary><b>🔐 View Complete Security Controls Matrix (Click to expand)</b></summary>
<br />

| Layer | Implemented Protections |
|---|---|
| **Server-Side Auth & Proxy (`src/proxy.ts`)** | Next.js 16 request proxy verifies Supabase SSR `httpOnly` session cookies and admin authorization before serving `/dashboard/*`, `/api/media/*`, or `/api/revalidate`. |
| **Database RLS (`supabase/security_hardening.sql`)** | Strict `app_metadata.role = 'admin'` RLS checks, PostgreSQL `CHECK` length/count anti-DoS constraints, visitor flood-guard & IP-masking triggers, and an immutable `admin_audit_logs` table. |
| **Server-Side Media Signing** | Cloudinary API credentials stay strictly server-only (`src/app/api/media/upload` & `/delete`), validating MIME types, magic bytes, file sizes, and folder boundaries before signing. |
| **XSS & Injection Defense (`src/lib/security.ts`)** | Strict URL protocol allowlisting (`sanitizeSafeUrl`), zero raw `innerHTML` sinks, SRI (`integrity`) hashes on external Font Awesome assets, and sanitized `mailto:` / `tel:` links. |
| **HTTP Security Headers (`next.config.ts`)** | Content-Security-Policy (CSP), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`. |
| **Session & Login Hardening** | Exponential login backoff on failed attempts, 30-minute idle auto-logout in the dashboard, `noindex, nofollow` robots rules on `/dashboard/*`, and SHA-pinned GitHub Actions CI. |

</details>

---

## 🗄️ Architecture, API Routes & Realtime Streams

```mermaid
flowchart LR
  subgraph Client["Next.js 16 + React 19 Client"]
    Portfolio["Public Portfolio (/)\nSSR + ISR (60s)"]
    Dashboard["Admin Dashboard (/dashboard)\nCMS + 60fps Custom Dialogs"]
    Tracker["VisitorTracker\nkeepalive beacons"]
  end

  subgraph Server["Next.js 16 Server & Proxy (Vercel)"]
    Proxy["src/proxy.ts\nSSR Cookie & Admin Guard"]
    MediaAPI["/api/media/upload & /delete\nSigned Cloudinary Proxy"]
    TrackAPI["/api/track & /api/track/session\nGeo Headers + IP Masking"]
    RevalAPI["/api/revalidate\nOn-Demand ISR Purge"]
  end

  subgraph Supabase["Supabase Backend"]
    Auth["Supabase Auth\n(SSR Cookies + Admin Role)"]
    DB[("PostgreSQL (12 Tables + Audit Log)\nStrict RLS")]
    RT["Supabase Realtime\n(postgres_changes)"]
  end

  subgraph Media["Media CDN"]
    CDN["Cloudinary CDN\n(f_auto, q_auto, dpr_auto)"]
  end

  Portfolio -- "Server SELECT (10 section tables)" --> DB
  Tracker -- "First-party POST" --> TrackAPI
  TrackAPI -- "INSERT visitors & session_updates" --> DB
  Dashboard --> Proxy
  Proxy -- "Verify session" --> Auth
  Dashboard -- "Admin CRUD (RLS verified)" --> DB
  Dashboard -- "Purge cache after save" --> RevalAPI
  Dashboard -- "WebP upload / delete" --> MediaAPI
  MediaAPI -- "Server-signed request" --> CDN
  DB -- "WAL Stream" --> RT
  RT -- "Live visitors + session_updates" --> Dashboard
  CDN -- "Exact-sized srcset images" --> Portfolio
```

<details>
<summary><b>🔌 First-Party API Routes (5 Route Handlers)</b> — click to expand</summary>
<br />

| Endpoint | Method | Auth | Purpose |
|---|---|---|---|
| `/api/media/upload` | `POST` | Admin SSR Cookie | Validates image/PDF uploads and signs Cloudinary uploads server-side |
| `/api/media/delete` | `POST` | Admin SSR Cookie | Safely destroys replaced/removed Cloudinary assets server-side |
| `/api/revalidate` | `POST` | Admin SSR Cookie | Instantly purges the `/` ISR cache whenever CMS content is saved |
| `/api/track` | `POST` | Public (rate-guarded) | Logs visitor metadata using Vercel geo headers and masked IPs |
| `/api/track/session` | `POST` | Public (rate-guarded) | Records `keepalive` session duration heartbeats and unload updates |

</details>

<details>
<summary><b>🗃️ Dedicated PostgreSQL Schema (12 Core Tables + Audit Log)</b> — click to expand</summary>
<br />

| Table | Type | Key Columns | Access |
|---|---|---|---|
| `social_links` | Singleton (`id = 1`) | `linkedin`, `github`, `facebook`, `email`, `whatsapp`, `instagram`, `upwork` | Public `SELECT` · Admin Write |
| `about_profile` | Singleton (`id = 1`) | `full_name`, `profile_image`, `paragraphs text[]`, `typewriter_texts text[]` | Public `SELECT` · Admin Write |
| `cv_settings` | Singleton (`id = 1`) | `path`, `filename` | Public `SELECT` · Admin Write |
| `contact_info` | Singleton (`id = 1`) | `address`, `phone`, `email` | Public `SELECT` · Admin Write |
| `tech_skills` | Ordered (`sort_order`) | `id`, `name`, `image`, `sort_order` | Public `SELECT` · Admin Write |
| `soft_skills` | Ordered (`sort_order`) | `id`, `name`, `percentage`, `color`, `sort_order` | Public `SELECT` · Admin Write |
| `lang_skills` | Ordered (`sort_order`) | `id`, `name`, `level`, `percentage`, `color`, `sort_order` | Public `SELECT` · Admin Write |
| `services` | Ordered (`sort_order`) | `id`, `title`, `description`, `icon`, `sort_order` | Public `SELECT` · Admin Write |
| `projects` | Ordered (`sort_order`) | `id`, `title`, `description`, `details`, `image`, `technologies text[]`, `packages text[]`, `features text[]`, `screenshots text[]`, `github`, `store`, `sort_order` | Public `SELECT` · Admin Write |
| `certificates` | Ordered (`sort_order`) | `id`, `title`, `image`, `url`, `sort_order` | Public `SELECT` · Admin Write |
| `visitors` | Realtime Stream | `id uuid`, `timestamp`, `ip`, `country`, `city`, `region`, `isp`, `org`, `browser`, `device_type`, `referrer`, `duration` | Server/Public `INSERT` · Admin `SELECT`/`DELETE` |
| `session_updates` | Realtime Stream | `id uuid`, `visitor_id fk`, `session_id`, `duration`, `visibility_changes`, `device_type`, `source`, `timestamp` | Server/Public `INSERT` · Admin `SELECT`/`DELETE` |
| `admin_audit_logs` | Immutable Audit | `id`, `actor_email`, `action`, `target_table`, `created_at` | Admin `SELECT` · Trigger `INSERT` |

</details>

---

## ⚡ Performance & Image Pipeline

- **Cloudinary Responsive Pipeline ([`src/lib/imageOptimizer.ts`](src/lib/imageOptimizer.ts))** — Injects `f_auto,q_auto,dpr_auto,c_...,w_...` transforms and multi-width `srcset` attributes across every card, avatar, skill icon, modal hero, and dashboard thumbnail, paired with client-side WebP compression prior to upload.
- **Zero-Reflow Scroll Locking** — Dynamically measures and compensates scrollbar width (`paddingRight`) on `body` and `#navbar` whenever a modal or drawer opens so background project grids never shift or reflow.
- **60 FPS GPU Compositing** — Off-main-thread `@keyframes` (`translate3d`, `scale`, `opacity`), `contain: layout style paint`, `content-visibility: auto`, zero-blur radial ambient glows, and off-screen-pausing `lottie_light`.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Framework & Bundler** | [Next.js 16.5](https://nextjs.org/) (App Router + Turbopack + ISR) |
| **Language** | [TypeScript 5.9](https://www.typescriptlang.org/) |
| **UI Library** | [React 19.2](https://react.dev/) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/postcss`) |
| **Database, Auth & Streams** | [Supabase](https://supabase.com/) (`@supabase/ssr` + `@supabase/supabase-js` — PostgreSQL, Auth, Realtime, RLS) |
| **Media CDN** | [Cloudinary](https://cloudinary.com/) (server-signed uploads + responsive transforms) |
| **Animations** | Compositor-thread CSS `@keyframes` + `lottie-web` (`lottie_light`) |
| **Drag & Drop & Dates** | [@dnd-kit](https://dndkit.com/) (`core`, `sortable`, `utilities`) + `date-fns` v4 |
| **Hosting & CI** | [Vercel](https://aa-portfolio-app.vercel.app/) + SHA-pinned GitHub Actions CI |

---

<details>
<summary><b>📁 Project Structure (Click to expand)</b></summary>

```text
/
├── .github/workflows/ci.yml           # SHA-pinned typecheck & production build CI
├── docs/screenshots/                  # Portfolio, Dark/Light Contact & Dashboard screenshots
├── public/                            # Static icons, manifest & Lottie JSON
├── supabase/
│   ├── schema.sql                     # 12 dedicated tables, Realtime publication & RLS
│   ├── security_hardening.sql         # Strict admin RLS, CHECK bounds, IP masking & audit logs
│   └── seed_from_firebase.sql         # Initial portfolio seed data
├── src/
│   ├── proxy.ts                       # Next.js 16 SSR auth & admin route guard
│   ├── types/portfolio.ts             # Shared TypeScript domain interfaces
│   ├── app/
│   │   ├── layout.tsx                 # Root layout, Poppins font, zero-FOUC theme init & SEO
│   │   ├── page.tsx                   # Public portfolio (SSR + 60s ISR + JSON-LD)
│   │   ├── globals.css                # Tailwind v4 tokens, Light/Dark themes & 60fps keyframes
│   │   ├── portfolio.css              # Public portfolio section & card styles
│   │   ├── dashboard/                 # Admin CMS shell & login routes (noindex)
│   │   ├── login/page.tsx             # Redirect to /dashboard/login
│   │   └── api/
│   │       ├── media/upload/route.ts  # Signed server-side Cloudinary upload
│   │       ├── media/delete/route.ts  # Signed server-side Cloudinary asset deletion
│   │       ├── revalidate/route.ts    # On-demand ISR revalidation for /
│   │       └── track/                 # First-party visitor & session duration tracking
│   ├── components/
│   │   ├── common/SectionHeader.tsx
│   │   ├── portfolio/                 # Navbar, SplashScreen, Home, About, Skills, Services, Portfolio, Contact, VisitorTracker
│   │   └── dashboard/
│   │       ├── DashboardShell.tsx     # Auth provider, idle auto-logout & DialogProvider
│   │       ├── CMSManager.tsx         # Collapsible hover/pinned sidebar & tab shell
│   │       ├── DateRangePicker.tsx    # Custom adaptive calendar & Quick Range presets
│   │       ├── DraggableList.tsx      # Reusable @dnd-kit sortable container
│   │       ├── ThemeToggle.tsx        # Hydration-safe Light/Dark mode switch
│   │       ├── dialogs/               # BaseDialog, DialogContext, FormFields & 4 Form Dialogs
│   │       └── managers/              # Analytics, Home, About, Skills, Services, Projects, Certificates, Contact
│   └── lib/
│       ├── supabase/                  # Browser client, SSR server client & portfolio data loader
│       ├── imageOptimizer.ts          # Cloudinary responsive transform & srcset generator
│       ├── uploadService.ts           # Client WebP compression + /api/media/* uploader
│       ├── security.ts                # URL/protocol sanitization & validation helpers
│       └── theme.ts                   # Theme detection, localStorage sync & custom events
├── next.config.ts                     # Security headers (CSP/HSTS/XFO) & Turbopack config
├── tsconfig.json
└── package.json
```

</details>

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 20+** & **npm 10+**
- A [Supabase](https://supabase.com/) project and [Cloudinary](https://cloudinary.com/) account

### 1. Clone & Install

```sh
git clone https://github.com/AhmedAbdElrahman117/AA-Portfolio.git
cd AA-Portfolio
npm install
```

### 2. Configure Environment Variables

Copy [`.env.example`](.env.example) to `.env.local` and fill in your credentials:

```env
# Public site URL (for Open Graph & canonical metadata)
NEXT_PUBLIC_SITE_URL=https://aa-portfolio-app.vercel.app

# Supabase (Public client credentials)
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>

# Server-Only Cloudinary Secrets (NEVER prefix with NEXT_PUBLIC_)
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>
```

### 3. Initialize Database & Admin Auth

1. Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase **SQL Editor** to create all 12 tables, indexes, Realtime publications, and base RLS policies.
2. Run [`supabase/security_hardening.sql`](supabase/security_hardening.sql) to apply strict `app_metadata.role = 'admin'` RLS, anti-DoS `CHECK` constraints, IP masking, and `admin_audit_logs`.
3. *(Optional)* Run [`supabase/seed_from_firebase.sql`](supabase/seed_from_firebase.sql) to populate starter content.
4. Create your admin user in **Supabase Auth → Users** and set `app_metadata: { "role": "admin" }`.

### 4. Run Locally

```sh
npm run dev
```

- **Public Portfolio:** `http://localhost:3000/` *(append `?track=1` to test visitor analytics locally)*
- **Admin Dashboard:** `http://localhost:3000/dashboard`

---

## 🔧 Commands

| Command | Action |
|---|---|
| `npm run dev` | Start Next.js 16 Turbopack dev server at `http://localhost:3000` |
| `npm run typecheck` | Run strict TypeScript checking (`tsc --noEmit`) |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build locally |

---

## ☁️ Deployment

Live in production on **Vercel** at **[`https://aa-portfolio-app.vercel.app/`](https://aa-portfolio-app.vercel.app/)**, with automated typecheck and production build verification on every push via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

---

## 📄 License

This project is for personal portfolio use. Feel free to explore and use it as inspiration for your own portfolio.
