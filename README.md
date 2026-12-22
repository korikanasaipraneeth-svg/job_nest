<p align="center">
  <img src="public/logo.svg" alt="JobNest — Dream. Apply. Grow." width="360" />
</p>

# JobNest Portal

![JobNest Portal](src/assets/hero.png)

A full-stack recruitment, career, and professional networking platform built with **React 19**, **Vite 8**, **Express 5**, **PostgreSQL**, and **Socket.IO**.

---

## Brand & Visual Identity

- **Full Logo:** [`public/logo.svg`](public/logo.svg) — Horizontal wordmark with the JobNest bird-and-briefcase emblem and *"Dream. Apply. Grow."* tagline.
- **Brand Mark:** [`public/logo-mark.svg`](public/logo-mark.svg) — Compact icon mark used across navigation bars, auth screens, and page transitions.
- **Favicon:** [`public/favicon.svg`](public/favicon.svg) — Browser tab icon.
- **Color Palette:** Deep Maroon (`#4A0D1A`) and Coral Red (`#FF3B4E`).

---

## Key Features

### 1. Employer Dashboard (`/company/*`)
- **Recruitment Overview:** Real-time metrics (Active Jobs, Total Applications, Upcoming Interviews, Offers Sent), recent applications, audit activity, and quick actions.
- **Company Profile & Verification:** Manage company details, verification status, and branding.
- **Team & Access Management:** Role-based access control (`Company Owner`, `Company Admin`, `HR Manager`, `Talent Acquisition Manager`, `Recruiter`, `Hiring Manager`, `Interviewer`), SMTP-backed team invitation emails with `sha256`-hashed 48-hour tokens, resend/revoke controls, and `/company/accept-invite` onboarding.
- **Job Requisitions & Job Management:** Create, publish, pause, and close job listings.
- **Job Analytics:** Job-wise application counts, conversion rates, and status tracking.
- **Candidate Management & Applications:** Review applicants, update pipeline stages, add notes/tags, and schedule interviews.
- **Interviews, Offers & Communication:** Schedule and track interviews, send and manage job offers, and communicate with candidates.

### 2. Candidate Portal (`/candidate/*`)
- **Job Discovery & Applications:** Search and filter jobs, save jobs, and track application status.
- **Resume Tools:** PDF parsing (`pdf-parse`) and OCR (`tesseract.js`) support.
- **Proctored Assessments:** Online exam runner with system checks.
- **Professional Feed & Messaging:** Real-time messaging via Socket.IO, posts, comments, and connections.

### 3. Super Admin Portal (`/super-admin/*`)
- Platform-wide analytics, company verification/moderation, job moderation, user management, advertisements, finance, and system settings.

---

## Tech Stack

- **Frontend:** React 19, React Router 7, Vite 8, Lucide React, GSAP, Lenis, Socket.IO Client
- **Backend:** Node.js, Express 5, Socket.IO, Helmet, Compression, CORS, Nodemailer
- **Database:** PostgreSQL (`pg`) with schema in `server/db/schema.sql`
- **Utilities:** `pdf-parse`, `tesseract.js`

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
- PostgreSQL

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
npm run preview
npm run lint
```
