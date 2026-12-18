# Flowdesk

> **Your clients. Your content. One workspace.**

A modern **multi-client agency social media management workspace** built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Recharts**, **React Hook Form**, and **Zod**, styled with a warm, restrained SaaS palette (`#F8F7F4` canvas, `#FFFFFF` surfaces, `#F3F1EC` sidebar, `#E8E5DE` borders, `#272727` charcoal ink, with selective sage, dusty lavender, soft berry, and sand state accents).

---

## Multi-Client Features

- **Agency Overview Dashboard (`/`)**: Cross-client summary metrics (Active Clients, Total Social Accounts, Scheduled Posts, Awaiting Approval, Published This Month, Overdue Tasks), explicit Client Scope & Date filters, client-by-client monthly content progress, upcoming posts & task deadlines, campaign overview, and simulated engagement charts.
- **Clients Directory (`/clients`) & Dedicated Client Workspaces (`/clients/[id]`)**:
  - Card & Table views, status/industry filters, search, Add/Edit Client dialogs, Archive/Restore (non-destructive), and Delete with explicit impact summary.
  - Every client workspace includes 11 isolated tabs: **Overview**, **Content**, **Calendar**, **Social Accounts**, **Media**, **Tasks**, **Campaigns**, **Analytics**, **Brand Kit**, **Notes**, and **Approvals**.
- **All Content (`/content`) & Approval Workflow**:
  - Cross-client content directory with status (`Draft`, `Scheduled`, `Published`, `Failed`) and approval workflow (`Not Submitted`, `Pending Review`, `Approved`, `Changes Requested`, `Rejected`).
  - Records submission/decision timestamps, reviewer name, and feedback; supports resubmission and scheduling approved posts.
- **Visual Content Pipeline (`/pipeline`)**:
  - 9-column Kanban workflow (`Ideas`, `Brief Ready`, `Writing`, `Designing`, `Internal Review`, `Client Approval`, `Approved`, `Scheduled`, `Published`) plus dedicated **Revisions & Exceptions** lanes (`Changes Requested`, `Rejected`, `Failed`).
  - Client-isolated filters (client, platform, content format, workflow stage, campaign, assignee, due window, overdue filter), search, sort, saved filter presets, drag-and-drop & menu stage moves with transition validation, slide-over details drawer with unsaved-change protection, and dynamic workflow overview counters.
- **Reusable Templates & Workflows (`/templates`)**:
  - Template gallery across 9 categories (`Social Media Post`, `Caption`, `Reel Script`, `Carousel Outline`, `Campaign Plan`, `Monthly Content Calendar`, `Task Checklist`, `Content Workflow`, `Client Onboarding`) with Grid/List views, tags, archive/restore, and Workspace vs. Client-specific scope isolation.
  - Dynamic `{{variable}}` engine (`{{client_name}}`, `{{brand_name}}`, `{{platform}}`, `{{campaign_name}}`, `{{target_audience}}`, `{{brand_tone}}`, `{{call_to_action}}`, `{{scheduled_date}}`, `{{hook}}`, `{{problem}}`, `{{main_content}}`, `{{benefits}}`, `{{proof_points}}`) that loads the selected client's Brand Kit, flags missing variables without silently inventing values, and creates editable drafts, planned calendar posts, checklist tasks, or campaigns.
- **Smart Reminders & Notifications (`/reminders`)**:
  - Live reminder engine computed from upcoming scheduled posts, overdue & upcoming tasks, stalled client approvals, requested changes, failed posts, and social account connection checks, synced with the Topbar notification bell and configurable in **Settings**.
  - Supports custom client/post/task-linked reminders, snoozing (`1h` / `1d`), marking complete, dismissing, and restoring dismissed/snoozed alerts.
- **Client-Specific Post Composer (`/create`)**:
  - Required searchable Client Selector that automatically loads the client's compatible social accounts, campaigns, Brand Kit (voice, pillars, CTA, hashtags, and live restricted-word warnings), and client/workspace-shared media.
  - Supports saving drafts, submitting for approval, scheduling, duplicating (with explicit destination client confirmation), deleting, and manual publish handoff (Copy Caption + Download Media + Demo Publish).
- **Multi-Client Content Calendar (`/calendar`)**:
  - Month, Week, and Day views with **All Clients** vs **Single Client** mode, color-coded client bars, campaign/platform/status/search filters, optional task deadline overlay, and drag-and-drop rescheduling that preserves `clientId`.
- **Client-Isolated Media Library (`/media`)**:
  - Explicit `Workspace` vs `Client` ownership scopes stored in browser **IndexedDB** (with MIME type & 25 MB validation), tags, descriptions, campaign association, grid/list views, video previews, and strict client filtering.
- **Tasks & Projects (`/tasks`) & Campaigns (`/campaigns/[id]`)**:
  - Client-linked tasks with due dates, overdue detection, priorities, statuses, schedule view, and 1-click workflow templates.
  - Campaign detail workspaces tracking objectives, date windows, target platforms, linked posts, tasks, and metrics.
- **Brand-Kit-Aware AI Content Assistant (`/ai-assistant`)**:
  - Demo template generator customized to the selected client's Brand Kit across Captions, Hashtags, Reel Ideas, Content Calendars, Hooks, CTAs, and Campaign Concepts in **English**, **Hindi**, and **Hinglish**, with 1-click **Save as Client Draft**.
- **Two-Level Analytics & Reporting (`/analytics`)**:
  - **Workspace Analytics** (live cross-client content volume, approval backlog, task completion, simulated engagement rollup) and **Client Analytics & Monthly Report** (per-client platform breakdown, top posts, campaigns, CSV export, and print-friendly layout).
- **MERN Stack Backend & Authentication (`/login`, `/account`, `/portal`, `/settings`)**:
  - Dedicated **Node.js + Express (`server/`)** REST API connected to **MongoDB Atlas** (`mongoose`), **JWT** (`jsonwebtoken` HS256 `httpOnly` cookie + Bearer support), **`bcryptjs`** password hashing, **Zod** validation, **`helmet`**, **`cors`**, **`express-rate-limit`**, and **Cloudinary** (`multer` + `cloudinary`) media storage (with authenticated Express local fallback in `server/.uploads/` when Cloudinary keys are not set).
  - Supports three roles enforced across Next.js Edge Middleware (`src/middleware.ts`), Express RBAC (`requireRole`, `assertClientAccess`), and client portal views:
    - **Super Admin**: Full agency access plus user invitations, role/client assignments, and 15-minute single-use password reset link generation in **Settings -> Team & Access Control**.
    - **Team Member**: Scoped agency workspace access limited to assigned client IDs across clients, posts, calendar, tasks, media, and `/api/v1/ai/generate`.
    - **Client**: Dedicated client portal (`/portal`) scoped strictly to their assigned brand's calendar, approvals (`Approve` / `Request Changes` with feedback), published records, and reports, with internal notes stripped and agency routes/AI endpoints blocked (`403` / `307`).
  - Account security page (`/account`) with profile overview, signed-in session expiry check, and verified **Change Password** workflow (which revokes other active sessions).
  - Honest password recovery (`/forgot-password` & `/reset-password`): checks server `SMTP_HOST` / `SMTP_FROM` configuration and reports when outbound email transport is not configured instead of faking email delivery; Super Admins can generate single-use `/reset-password?token=...` links directly from Settings.
- **Settings & Safe Data Portability (`/settings`)**:
  - Profile settings, 4 monochrome workspace contrast presets, default posting & smart reminder preferences, JSON export (`schemaVersion: 3`), Zod-validated JSON import into MongoDB, Team & Access Control (Super Admin), and demo data reset.

---

## Included Demo Clients

Flowdesk seeds 4 clearly labeled fictional demo clients across distinct industries when MongoDB connects for the first time:
1. **Lumière Botanics** (*Skincare & Clean Beauty*)
2. **Saffron & Cedar** (*Restaurant & Hospitality*)
3. **Pulse & Flow Studio** (*Fitness & Wellness*)
4. **Brightpath Academy** (*Digital Education*)

---

## Demo Login Accounts

When MongoDB initializes cleanly for the first time, 3 role accounts are seeded (and can be tested or updated from **Settings -> Team & Access Control**):

- **Super Admin**: `maya@flowdesk.app` / `FlowdeskAdmin!2026`
- **Team Member** (assigned to *Lumière Botanics* & *Saffron & Cedar*): `alex@flowdesk.app` / `FlowdeskTeam!2026`
- **Client** (*Lumière Botanics* portal): `claire@lumierebotanics.example` / `FlowdeskClient!2026`

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (tested with Node.js v26.14.0)
- **npm** 9+
- **MongoDB Atlas** cluster URI (`MONGODB_URI`)
- Optional **Cloudinary** account (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)

### Environment Variables (`server/.env` & `.env.local`)

Copy `server/.env.example` to `server/.env`:

```bash
PORT=5000
CORS_ORIGIN=http://localhost:3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/flowdesk?retryWrites=true&w=majority
JWT_SECRET=replace-with-random-64-char-hex-secret
CLOUDINARY_CLOUD_NAME=optional-cloud-name
CLOUDINARY_API_KEY=optional-api-key
CLOUDINARY_API_SECRET=optional-api-secret
GEMINI_API_KEY=optional-server-side-gemini-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Keep the matching `AUTH_SECRET` / `JWT_SECRET` in `.env.local` so Next.js Edge Middleware verifies the Express HS256 JWT cookie seamlessly.

### Installation & Local Startup

```bash
# 1. Install frontend & backend dependencies
npm install
npm --prefix server install

# 2. Start Express backend (port 5000) and Next.js frontend (port 3000) in two terminals
npm run server:dev
npm run dev
```

Open **http://localhost:3000** in your browser (Next.js proxies `/api/v1/*` cleanly to Express on `:5000`, and unauthenticated requests redirect to `/login`).

### Available Scripts

- `npm run server:dev` — Start Express backend (`tsx watch`)
- `npm run server:build` — Build Express backend (`tsc -p server/tsconfig.json`)
- `npm run server:typecheck` — Typecheck Express backend
- `npm run dev` — Start the Next.js frontend development server
- `npm run build` — Build the optimized Next.js frontend bundle
- `npm run lint` — Run ESLint across `src/`
- `npm run typecheck` — Run `tsc --noEmit` across `src/`

---

## Architecture, Limitations & Security Notes

- **Database & Cross-Device Sync**: Users, revocable JWT sessions, password reset tokens, clients, brand kits, posts, campaigns, tasks, client notes, templates, reminders, preferences, notifications, and media metadata persist in **MongoDB Atlas** via Express (`/api/v1/*`). Without `MONGODB_URI` configured in `server/.env`, database-backed routes return `503 DATABASE_UNAVAILABLE` honestly instead of silently falling back to `localStorage`.
- **Media Storage**: Uploads (`POST /api/v1/media/upload`) validate MIME type & 25 MB size via `multer` and stream directly to **Cloudinary** when configured; otherwise they store securely inside `server/.uploads/` behind authenticated `/api/v1/media/file/:filename` access control.
- **Email Delivery for Password Reset**: `/api/v1/auth/forgot-password` requires `SMTP_HOST` and `SMTP_FROM` to dispatch password-reset emails. Without SMTP configured, it returns a clear configuration notice and directs users to ask a Super Admin for a single-use `/reset-password?token=...` link.
- **Demo Publishing, Analytics & AI**: Official social platform OAuth tokens are never stored in browser storage. Publishing actions run a transparent local demo / manual handoff workflow, and analytics engagement numbers are clearly labeled **Simulated Demo Data**. AI generation uses Express (`POST /api/v1/ai/generate`) protected by JWT and client-assignment checks, reading `GEMINI_API_KEY` on the server (never exposed to the browser) and falling back to a local template generator if unconfigured.
