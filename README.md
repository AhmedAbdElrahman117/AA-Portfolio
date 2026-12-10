<div align="center">

# Ahmed Abdelrahman — Dynamic Portfolio & Realtime CMS Dashboard

**A high-performance, fully dynamic personal portfolio and real-time admin CMS built with Astro 5, React 19, Tailwind CSS v4, Supabase (PostgreSQL + Auth + Realtime), Cloudinary, and Sharp.**

[![Live Demo](https://img.shields.io/badge/Live%20Portfolio-Visit%20Site-2196F3?style=for-the-badge&logo=githubpages&logoColor=white)](https://ahmedabdelrahman117.github.io/AA-Portfolio/)
[![Astro 5](https://img.shields.io/badge/Astro-5.17-BC52EE?style=for-the-badge&logo=astro&logoColor=white)](https://astro.build/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Media%20CDN-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)](https://cloudinary.com/)

[✨ Features](#-features) • [📸 Screenshots](#-screenshots) • [💬 Dialog System](#-custom-adaptive-dialog-system) • [🎛️ Dashboard CMS](#%EF%B8%8F-admin-dashboard-cms) • [🗄️ Architecture & Streams](#%EF%B8%8F-architecture-database--real-time-streams) • [⚡ Performance](#-performance--image-pipeline) • [🚀 Getting Started](#-getting-started)

</div>

---

## 📸 Screenshots

### Public Portfolio

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/portfolio-home.png" alt="Portfolio Hero Section" />
      <p align="center"><b>Hero Section</b> — Typewriter roles, social links, CV download & lightweight off-screen-pausing Lottie animation</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/portfolio-skills.png" alt="Portfolio Skills Section" />
      <p align="center"><b>Skills Section</b> — Tech Stack icon grid, animated Soft Skills progress bars & Language gauges</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/portfolio-projects.png" alt="Portfolio Projects Grid" />
      <p align="center"><b>Projects & Certificates</b> — Tabbed gallery with Cloudinary-sized cards & conditional certificate links</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/portfolio-project-dialog.png" alt="Portfolio Project Details Dialog" />
      <p align="center"><b>Rebuilt Project Details Dialog</b> — Matching dashboard glassmorphic modal with ordered features, packages & lightbox screenshots</p>
    </td>
  </tr>
</table>

### Admin Dashboard & Dialog System

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/dashboard-analytics.png" alt="Dashboard Analytics Live Stream" />
      <p align="center"><b>Live Visitor Analytics</b> — Real-time Supabase Postgres Changes streams, KPI cards, 7-day/monthly charts & paginated visitor table</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/dashboard-calendar.png" alt="Dashboard Custom Date Range Calendar" />
      <p align="center"><b>Custom Date Range Calendar</b> — Dark obsidian popover (bottom sheet on mobile) with Quick Range presets & live range preview</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/dashboard-projects.png" alt="Dashboard Projects Manager" />
      <p align="center"><b>Projects Manager</b> — Drag-and-drop reordering with smart "Save Order" diff detection</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/dashboard-project-dialog.png" alt="Dashboard Project Form Dialog" />
      <p align="center"><b>Add / Edit Project Dialog</b> — Live image previews, multi-file screenshots & drag-to-reorder Technologies, Packages & Key Features</p>
    </td>
  </tr>
</table>

<details>
<summary><b>🔒 View Confirmation & Alert Dialog Preview</b> (click to expand)</summary>
<br />
<p align="center">
  <img src="docs/screenshots/dashboard-confirm-dialog.png" alt="Dashboard Logout Confirmation Dialog" width="720" />
  <br />
  <sub>Locked-backdrop confirmation dialog with red-hover close button, keyboard focus trapping & mobile bottom-sheet adaptability</sub>
</p>
</details>

---

## ✨ Features

### 🌐 Public Portfolio (`/AA-Portfolio/`)
- **Animated Splash Screen** — Fast GPU-composited radial-gradient intro that unlocks scroll and removes itself from the DOM once portfolio data finishes loading.
- **Sticky Responsive Navigation** — Active-section scroll spying, accessible skip-to-content link, and mobile drawer.
- **Home / Hero** — Dynamic typewriter roles, social links, direct CV PDF download, and a local lazy-loaded `lottie_light` animation that automatically pauses via `IntersectionObserver` when scrolled off-screen.
- **About Me** — Face-centered Cloudinary portrait (`srcset`), full name, and rich formatted bio paragraphs.
- **Skills Showcase** — Tech Stack cards with mouse-tracking radial highlights, Soft Skills animated progress bars, and Language circular proficiency gauges (continuous animations auto-pause off-screen).
- **Services Grid** — Responsive card grid powered by Font Awesome icons and smooth scroll reveals.
- **Projects & Certificates Tabs**:
  - **Rebuilt Project Details Modal** — Adaptive bottom sheet on mobile & centered modal on tablet/desktop with sticky header/footer, hero hi-res progressive swap, ordered Technologies, Packages, Key Features, GitHub/Store links, and lazy-loaded screenshot thumbnails with a full-screen lightbox.
  - **Smart Certificates Gallery** — Certificates with a verification/redirect URL display the **View Certificate** external link button; certificates without a URL omit the button and open in the full-screen image preview on click.
- **Contact Section** — Dynamic location, phone, email, social links, and an interactive floating-label contact form.
- **Production Visitor & Session Analytics** — Automatic visitor logging (`ipwho.is` → `ipapi.co` cascading geo/ISP lookup, browser & device detection), 30s active heartbeats, and synchronous `fetch(..., { keepalive: true })` duration reporting on `visibilitychange`, `pagehide`, and `beforeunload` (supports `?track=1` for local testing).

---

## 💬 Custom Adaptive Dialog System

Zero third-party modal bloat (`sweetalert2` and `react-datepicker` completely removed). Every modal, confirmation, alert, loading progress indicator, and toast across the dashboard is built from scratch in React (`src/components/dashboard/dialogs/`):

- **Adaptive Layouts Across All 3 Viewports**:
  - **Mobile (`< 640px`)**: Portal-mounted bottom sheet (`rounded-t-[26px]`, drag handle pill, `max-h-[92dvh]`, safe-area bottom inset, `44px+` stacked touch buttons).
  - **Tablet (`640px–1024px`) & Desktop (`> 1024px`)**: Centered elevated modal (`sm` / `md` / `lg` / `xl` sizes) with gradient hairline accent, sticky header & footer, and custom thin scrollbars.
- **60/120fps Jitter-Free Animations** — GPU-composited `transform-gpu` + `opacity` transitions (`cubic-bezier(0.22, 1, 0.36, 1)`) with zero nested `backdrop-filter` blur bottlenecks, proper `requestAnimationFrame` cleanup, and `prefers-reduced-motion` support.
- **Locked Backdrop & Red-Hover Close** — Pressing outside any dialog never accidentally discards unsaved edits; all dialogs feature a red-hover `×` close button (`hover:bg-red-500`) alongside explicit Cancel/Action controls.
- **WCAG Accessibility** — Full `Tab`/`Shift+Tab` focus trap, deferred `{ preventScroll: true }` auto-focus, focus restoration on close, `role="dialog"` / `role="alertdialog"`, `aria-modal="true"`, `aria-labelledby`, and `Escape` key dismissal (automatically locked during active uploads).
- **Non-Blocking Toast Stack** — Animated status notifications with countdown progress bars and `aria-live="polite"` announcements for instant save/reorder/delete feedback.

<details>
<summary><b>📋 Full Dialog & Picker Inventory (12 Dialogs + Calendar)</b> — click to expand</summary>
<br />

| Component | Role / Job | Key Capabilities |
|---|---|---|
| `BaseDialog.jsx` | Core adaptive modal primitive | Portal rendering, focus trap, locked backdrop, mobile bottom sheet / desktop modal |
| `DialogContext.jsx` | Global `useDialog()` hook | Promise-based `confirm()`, `alert()`, non-blocking `notify()` toasts, blocking `showLoading()`/`hideLoading()` |
| `SkillFormDialog.jsx` | Add / Edit Tech, Soft & Language Skills | Live image thumbnail preview (Tech), live color + proficiency bar preview (Soft/Lang), Cloudinary upload |
| `ServiceFormDialog.jsx` | Add / Edit Service | Live Font Awesome icon badge preview as you type |
| `ProjectFormDialog.jsx` | Add / Edit Project | Cover image & screenshot previews, multi-file upload with inline progress, **drag-and-drop reordering for Technologies, Packages & Key Features**, GitHub & Store URLs |
| `CertificateFormDialog.jsx` | Add / Edit Certificate | Live certificate thumbnail preview, optional verification URL |
| `DateRangePicker.jsx` | Analytics Filter Calendar | Quick Range presets (`Today`, `Last 7d`, `Last 30d`, `This month`, `Last month`, `This year`), month/year dropdowns, live hover range preview, day-count badge |
| Confirmation Dialogs (×5) | Logout, Delete Skill, Service, Project, Certificate | Danger-toned icon & red destructive CTA, centered header, body confirmation prompt |
| Upload Progress (×2) | CV PDF & Profile Image Upload | Non-dismissible spinner dialog while replacing/uploading assets on Cloudinary |

</details>

---

## 🎛️ Admin Dashboard (CMS)

Accessible at `/AA-Portfolio/dashboard/` and protected by **Supabase Auth** + PostgreSQL **Row Level Security** (`@aa.com` admin authorization):

| Section | Management Capabilities |
|---|---|
| **📊 Analytics** | Real-time streaming visitor KPIs (`Total`, `Today`, `This Week`, `This Month`), local-timezone 7-day & 12-month bar charts, custom **Date Range Calendar** filter, live session duration merging, and paginated visitor log table (IP, Location, ISP/Org, Browser, Referrer). |
| **🏠 Home** | Tabbed editor for **Typewriter Texts** (add/edit/remove), **Social Links** (LinkedIn, GitHub, Facebook, Email), and **CV / Resume** (Cloudinary PDF upload + custom download filename + one-click download test). |
| **👤 About** | Profile image upload with instant local preview + automatic deletion of the old Cloudinary asset on save, Full Name, and dynamic HTML bio paragraphs. |
| **⚙️ Skills** | 3-tab manager (**Tech Stack**, **Soft Skills**, **Languages**) with drag-and-drop reordering (`@dnd-kit`), smart **Save Order** visibility, and live-preview add/edit dialogs. |
| **🛎️ Services** | Add, edit, delete, and drag-and-drop reorder service cards with live Font Awesome icon previews. |
| **📂 Projects** | Full CRUD + project drag-and-drop reordering, plus **inner drag-and-drop reordering** for **Technologies**, **Packages**, and **Key Features**, cover image & multi-screenshot Cloudinary uploads, GitHub & Store links. |
| **🏅 Certificates** | Add, edit, delete, and drag-and-drop reorder certificates with Cloudinary image upload and optional verification URLs. |
| **✉️ Contact Info** | Manage public address, phone number, and email address. |

> **Smart "Save Order" Detection:** Across Skills, Services, Projects, and Certificates, the **Save Order** button compares the live drag order against the persisted database order — if you drag an item and move it back to its original slot, **Save Order** automatically hides.

---

## 🗄️ Architecture, Database & Real-Time Streams

```mermaid
flowchart LR
  subgraph Client["Astro 5 + React 19 Client"]
    Portfolio["Public Portfolio\n(Static + Client Hydration)"]
    Dashboard["Admin Dashboard\n(React Island + Custom Dialogs)"]
    Tracker["Visitor & Session Tracker\n(keepalive REST beacons)"]
  end

  subgraph Supabase["Supabase Backend"]
    Auth["Supabase Auth\n(@aa.com Admin)"]
    DB[("PostgreSQL (12 Tables)\nRLS Enabled")]
    RT["Supabase Realtime\n(postgres_changes)"]
  end

  subgraph Media["Media Pipeline"]
    Worker["Cloudflare Worker"]
    CDN["Cloudinary CDN\n(f_auto, q_auto, dpr_auto)"]
  end

  Portfolio -- "Parallel SELECT (10 section tables)" --> DB
  Tracker -- "INSERT visitors & session_updates" --> DB
  Auth -- "onAuthStateChange stream" --> Dashboard
  Dashboard -- "Admin CRUD (RLS verified)" --> DB
  DB -- "WAL Stream" --> RT
  RT -- "Live visitors + session_updates" --> Dashboard
  Dashboard -- "WebP compressed upload/delete" --> Worker
  Worker --> CDN
  CDN -- "Exact-sized srcset images" --> Portfolio
  CDN -- "Thumbnail previews" --> Dashboard
```

### Real-Time Streams Migrated 1-to-1
1. **Auth State Stream** (`DashboardApp.jsx`): `supabase.auth.getSession()` + `supabase.auth.onAuthStateChange(...)` reactively toggles between `<Login />` and `<CMSManager />`.
2. **Visitors Live Stream** (`AnalyticsManager.jsx`): Initial date-filtered query + `postgres_changes` Realtime channel on `public.visitors` (`INSERT`/`UPDATE`/`DELETE`) with live range filtering and sorting.
3. **Session Updates Live Stream** (`AnalyticsManager.jsx`): Initial query + `postgres_changes` Realtime channel on `public.session_updates` that merges updated durations live into displayed visitor rows.

<details>
<summary><b>🗃️ Dedicated PostgreSQL Tables (12 Tables in <code>supabase/schema.sql</code>)</b> — click to expand</summary>
<br />

| Table | Type | Columns | RLS Access |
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
| `visitors` | Realtime Stream | `id uuid`, `timestamp`, `ip`, `country`, `city`, `region`, `isp`, `org`, `browser`, `device_type`, `user_agent`, `referrer`, `duration` | Public `INSERT` · Admin `SELECT`/`DELETE` |
| `session_updates` | Realtime Stream | `id uuid`, `visitor_id fk`, `session_id`, `duration`, `visibility_changes`, `device_type`, `source`, `timestamp` | Public `INSERT` · Admin `SELECT`/`DELETE` |

</details>

---

## ⚡ Performance & Image Pipeline

- **Sharp + Cloudinary Dual Image Pipeline**:
  - `sharp` powers Astro's `sharpImageService()` for local static assets (e.g., `portfolio.png` compressed by 70%).
  - Client-side browser uploads compress images to WebP before sending to Cloudinary.
  - [imageOptimizer.js](src/lib/imageOptimizer.js) injects `f_auto,q_auto,dpr_auto,c_...,w_...` and responsive `srcset` attributes across every Portfolio card, modal, avatar, skill icon, and Dashboard thumbnail so no oversized assets are downloaded.
- **Zero-Blur GPU Ambient Surfaces**: Replaced continuous `filter: blur(60px–120px)` and nested `backdrop-blur` layers with pre-softened `radial-gradient` layers and `contain: layout style paint`.
- **Lightweight Lazy Lottie**: Replaced the external CDN `@lottiefiles/lottie-player` Web Component with locally bundled, lazy-loaded `lottie-web/build/player/lottie_light` (~48 KB gzip) that pauses automatically off-screen.
- **Lazy SDK Loading**: `@supabase/supabase-js` is dynamically imported via `import()` to stay out of the critical rendering path.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | [Astro 5](https://astro.build/) (static output + `sharpImageService`) |
| **Dashboard UI** | [React 19](https://react.dev/) (`@astrojs/react` client island) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) |
| **Database, Auth & Streams** | [Supabase](https://supabase.com/) (`@supabase/supabase-js` — PostgreSQL + Auth + Realtime + RLS) |
| **Image Optimization & CDN** | [Sharp](https://sharp.pixelplumbing.com/) + [Cloudinary](https://cloudinary.com/) (via Cloudflare Worker) |
| **Animations** | GPU CSS Keyframes + `lottie-web` (`lottie_light`) |
| **Drag & Drop** | [@dnd-kit](https://dndkit.com/) (`core`, `sortable`, `utilities`) |
| **Dialog & Calendar System** | Custom React Portal Dialogs + `date-fns` Date Range Picker |
| **Deployment** | GitHub Pages via GitHub Actions |

---

<details>
<summary><b>📁 Project Structure</b> — click to expand</summary>

```text
/
├── docs/
│   └── screenshots/                  # Optimized README screenshots (Sharp)
├── supabase/
│   ├── schema.sql                    # 12 dedicated tables, Realtime publication & RLS policies
│   └── seed_from_firebase.sql        # Migrated portfolio seed data
├── public/                           # Static icons, SVGs, manifest & Lottie JSON
├── src/
│   ├── pages/
│   │   ├── index.astro               # Public portfolio entry point
│   │   └── dashboard/index.astro     # Admin dashboard entry point
│   ├── layouts/
│   │   └── MainLayout.astro          # SEO, JSON-LD, preconnects & global image lightbox
│   ├── components/
│   │   ├── layout/                   # Navbar, SplashScreen, AnimatedBackground
│   │   ├── common/                   # SectionHeader
│   │   ├── portfolio/                # Home, About, Skills, Services, Portfolio, Certificates, Contact
│   │   └── dashboard/
│   │       ├── DashboardApp.jsx      # Auth stream gate + DialogProvider
│   │       ├── CMSManager.jsx        # Responsive sidebar & tab shell
│   │       ├── Login.jsx             # Admin login with @aa.com validation
│   │       ├── DraggableList.jsx     # Reusable @dnd-kit vertical sortable list
│   │       ├── DateRangePicker.jsx   # Custom adaptive calendar & Quick Range presets
│   │       ├── ErrorBoundary.jsx
│   │       ├── dialogs/              # Custom React dialog system
│   │       │   ├── BaseDialog.jsx
│   │       │   ├── DialogContext.jsx
│   │       │   ├── FormFields.jsx    # Inputs, image pickers & SortableDynamicTextList
│   │       │   ├── SkillFormDialog.jsx
│   │       │   ├── ServiceFormDialog.jsx
│   │       │   ├── ProjectFormDialog.jsx
│   │       │   └── CertificateFormDialog.jsx
│   │       └── managers/             # Section CMS managers
│   │           ├── AnalyticsManager.jsx
│   │           ├── HomeManager.jsx
│   │           ├── AboutManager.jsx
│   │           ├── SkillsManager.jsx
│   │           ├── ServicesManager.jsx
│   │           ├── ProjectsManager.jsx
│   │           ├── CertificatesManager.jsx
│   │           └── ContactManager.jsx
│   ├── lib/
│   │   ├── supabase.js               # Lazy Supabase client + per-table CRUD helpers
│   │   ├── imageOptimizer.js         # Cloudinary transform & srcset generator
│   │   ├── uploadService.js          # WebP compression + Cloudflare/Cloudinary uploader
│   │   └── utils.js                  # Visitor geo tracking + keepalive session duration
│   └── styles/
│       └── global.css                # Theme tokens, animations & reduced-motion rules
├── astro.config.mjs
└── package.json
```

</details>

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 18+** & **npm 9+**
- A [Supabase](https://supabase.com/) project

### 1. Clone & Install

```sh
git clone https://github.com/AhmedAbdElrahman117/AA-Portfolio.git
cd AA-Portfolio
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```env
PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
```

### 3. Initialize Database & Admin Auth

1. Open your Supabase **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql) to create all 12 tables, indexes, Realtime publications, and RLS policies.
2. *(Optional)* Run [`supabase/seed_from_firebase.sql`](supabase/seed_from_firebase.sql) to seed initial portfolio data.
3. In **Authentication → Users**, create your admin user with an `@aa.com` email address (enable **Auto Confirm User**).

### 4. Run Locally

```sh
npm run dev
```

- **Portfolio:** `http://localhost:4321/AA-Portfolio/` *(append `?track=1` to test visitor analytics locally)*
- **Admin Dashboard:** `http://localhost:4321/AA-Portfolio/dashboard`

---

## 🔧 Commands

| Command | Action |
|---|---|
| `npm run dev` | Start local dev server at `localhost:4321` |
| `npm run build` | Build production static site to `./dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run astro ...` | Run Astro CLI commands |

---

## ☁️ Deployment

Deployed automatically to **GitHub Pages** via [`.github/workflows/astro.yml`](.github/workflows/astro.yml) on every push to `main`:

```js
// astro.config.mjs
export default defineConfig({
  site: 'https://ahmedabdelrahman117.github.io',
  base: '/AA-Portfolio/',
});
```

---

## 📄 License

This project is for personal portfolio use. Feel free to explore and use it as inspiration for your own portfolio.
