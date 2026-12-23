<p align="center">
  <img src="public/logo.svg" alt="JobNest — Dream. Apply. Grow." width="360" />
</p>

# JobNest Portal

![JobNest Portal](src/assets/hero.png)

A full-stack enterprise recruitment, career, and professional networking platform built with **React 19**, **Vite 8**, **Express 5**, **PostgreSQL**, and **Socket.IO**.

---

## Brand & Visual Identity

- **Full Logo:** [`public/logo.svg`](public/logo.svg) — Horizontal wordmark with the JobNest bird-and-briefcase emblem and *"Dream. Apply. Grow."* tagline.
- **Brand Mark:** [`public/logo-mark.svg`](public/logo-mark.svg) — Compact icon mark used across navigation bars, auth screens, and page transitions.
- **Favicon:** [`public/favicon.svg`](public/favicon.svg) — Browser tab icon.
- **Color Palette:** Deep Maroon (`#4A0D1A`), Coral Red (`#FF3B4E`), and Enterprise Violet (`#7C3AED`) for the Super Admin Control Center.

---

## Key Features

### 1. Super Admin Control Center (`/super-admin/*`)
- **Enterprise Dashboard (`/super-admin/dashboard`):**
  - Global date-range filtering (`Today`, `7D`, `30D`, `90D`, `This Year`, `Custom Range`) with 15-second live polling.
  - Clickable KPI cards with period-over-period growth/decline comparison.
  - Domain analytics for Candidates, Companies, Recruitment, and Examinations.
  - 6 interactive charts (Candidate Registration Trends, Company Growth, Job Posting Statistics, Recruitment Funnel, Examination Performance, Platform Activity) with `daily` / `weekly` / `monthly` / `yearly` granularity.
  - Real-time platform monitoring (active sessions, database connectivity, memory/uptime, recent registrations) and pending approvals/alerts.
  - 10 Smart Admin Quick Actions and searchable, filterable, paginated Audit Activity.
- **3D Isometric Analytics & Reports (`/super-admin/analytics`):**
  - 12 Executive KPI cards with sparklines and drill-down navigation.
  - **3D Isometric Visualization Engine** covering Platform Overview, Recruitment Funnel (with stage conversion & drop-off %), Company Performance, Revenue Analytics, and Candidate Activity.
  - 9 Domain-Wise Analytics tabs (Candidates, Companies, Jobs, Applications, Finance, Ads, Exams, Security & System).
  - Data-driven AI Analytics Insights and CSV / Print-to-PDF export center.
- **Platform Governance:** User Management, Admin & Access Management, Company Verification, Job Moderation, Recruitment Monitoring, Master Data, Website & Content, Advertisement Management, Subscription & Finance, AI Management, Communication & Integrations, Support Management, Security & Audit, Exam Proctoring, System Monitoring, and Platform Settings.

### 2. Employer Dashboard (`/company/*`)
- **Recruitment Overview:** Real-time metrics (Active Jobs, Total Applications, Upcoming Interviews, Offers Sent), recent applications, audit activity, and quick actions.
- **Company Profile & Verification:** Manage company details, verification status, and branding.
- **Team & Access Management:** Role-based access control (`Company Owner`, `Company Admin`, `HR Manager`, `Talent Acquisition Manager`, `Recruiter`, `Hiring Manager`, `Interviewer`), SMTP-backed team invitation emails with `sha256`-hashed 48-hour tokens, resend/revoke controls, and `/company/accept-invite` onboarding.
- **Job Requisitions & Job Management:** Create, publish, pause, and close job listings.
- **Job Analytics:** Job-wise application counts, conversion rates, and status tracking.
- **Candidate Management & Applications:** Review applicants, update pipeline stages, add notes/tags, and schedule interviews.
- **Interviews, Offers & Communication:** Schedule and track interviews, send and manage job offers, and communicate with candidates.

### 3. Candidate Portal (`/candidate/*`)
- **Job Discovery & Applications:** Search and filter jobs, save jobs, and track application status.
- **Resume Tools:** PDF parsing (`pdf-parse`) and OCR (`tesseract.js`) support.
- **Proctored Assessments:** Online exam runner with camera, microphone, and MediaPipe system checks.
- **Professional Feed & Messaging:** Real-time messaging via Socket.IO, posts, comments, and connections.

---

## Tech Stack

- **Frontend:** React 19, React Router 7, Vite 8, Lucide React, GSAP, Lenis, Socket.IO Client
- **Backend:** Node.js, Express 5, Socket.IO, Helmet, Compression, CORS, Nodemailer
- **Database & Storage:** PostgreSQL (`pg`), MongoDB, Redis (`ioredis`), Supabase, Elasticsearch
- **Utilities:** `pdf-parse`, `tesseract.js`, `@mediapipe/tasks-vision`

---

## Project Structure

```text
portal/
├── public/                 # Static assets, logos, favicons
├── server/                 # Express 5 backend & API routes
│   ├── index.js            # Main server entry point
│   ├── superAdminRoutes.js # Super Admin API endpoints
│   ├── superAdminDashboardService.js
│   ├── superAdminAnalyticsService.js
│   ├── companyRoutes.js    # Employer API endpoints
│   ├── examRoutes.js       # Proctored exam APIs
│   ├── feedRoutes.js       # Social feed APIs
│   ├── messagingRoutes.js  # Real-time messaging APIs
│   └── resumeRoutes.js     # Resume parsing & OCR APIs
├── src/
│   ├── candidate/          # Candidate portal pages & components
│   ├── company/            # Employer dashboard pages & components
│   └── superAdmin/         # Super Admin Control Center
│       ├── components/
│       │   ├── analytics/  # 3D Isometric Visualization Engine
│       │   └── dashboard/  # Interactive charts & audit log table
│       └── pages/          # Dashboard, Analytics, Moderation, Settings, etc.
├── Dockerfile
├── docker-compose.yml
├── vercel.json
└── package.json
```

---

## Environment Variables

Create a `.env` file in the project root (see `.env.example`):

```env
PORT=5000
CANDIDATE_TOKEN_SECRET=replace-with-a-strong-random-secret
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/jobnest
PGSSL=false

# Optional: SMTP configuration for Team & Access Management invitation emails
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
SMTP_FROM="JobNest <no-reply@example.com>"
APP_URL=http://localhost:5173
```

---

## Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- PostgreSQL (optional if running with local JSON store)

### Installation

```bash
npm install
```

### Development

Start the backend server:

```bash
npm run server
```

Start the frontend development server:

```bash
npm run dev
```

### Production Build & Linting

```bash
npm run build
npm run lint
npm run preview
```

---

## Deployment

- **Vercel:** Configured via `vercel.json`.
- **Docker:** Containerized via `Dockerfile`, `docker-compose.yml`, and `nginx/`.
