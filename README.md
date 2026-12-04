# EPAM Connect

> **Connect before you join. Grow together.**

An independent, student-driven onboarding and networking portal for students selected for EPAM Systems across joining locations (**Hyderabad – Sattva**, **Hyderabad – Gowra**, **Coimbatore**, and **Chennai**).

> **Disclaimer:** EPAM Connect is an independent community project and is **not** an official EPAM Systems platform.

---

## Key Features

- **Privacy-First Student Directory:** Registered students are hidden by default (`isShared: false`).
- **Give-to-Get Directory Lock (Backend-Enforced):** Students must share their joining date, office location, and explicit contact consent before unlocking location directories. Unselected contact fields (`email`, `phoneNumber`, `linkedinUrl`) and `passwordHash` are never returned by the API.
- **Role Separation (Student & Admin Superuser):**
  - **Students:** Manage profile, control per-field contact visibility, withdraw joining info, block/report users, join discussions, and find roommates.
  - **Admin Superuser:** Bootstrapped via `ADMIN_EMAIL` & `ADMIN_PASSWORD` environment variables; views all students across all locations (including unshared profiles), manages reports, suspends/removes accounts, publishes announcements, and manages locations.
- **GitHub PR-Driven Student Help:** Initially displays the *Coming Soon! Contribute via GitHub* callout (configured via `VITE_GITHUB_REPO_URL`), backed by `content/resources/*.md` Markdown guides (see [CONTRIBUTING.md](CONTRIBUTING.md)).
- **Community & Roommate Finder:** Location-filtered discussion board with upvotes/replies, opt-in roommate matching with consent projection, and in-app notifications.

---

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, Lucide Icons (`client/`)
- **Backend:** Node.js, Express, TypeScript, Mongoose, Zod, `bcryptjs`, JWT `HttpOnly` cookies (`server/`)
- **Shared Validation:** `@epam-connect/shared` (`shared/`)
- **Deployment Target:** 100% Free Tier on **Vercel** (Frontend + `/api` Serverless Function) + **MongoDB Atlas M0**

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
   - For local MongoDB via Docker:
     ```bash
     docker compose up -d
     ```
     and set `MONGODB_URI=mongodb://127.0.0.1:27017/epam_connect`.
3. **Run dev servers (API on `:5000`, Web on `:5173`):**
   ```bash
   npm run dev
   ```
4. **Run tests, typecheck, and production build:**
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

---

## Free Deployment Guide (Vercel + MongoDB Atlas Free Tier)

1. **Create a Free MongoDB Atlas M0 Cluster:**
   - Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a **Free M0** cluster.
   - Create a database user and copy the connection string (`mongodb+srv://...`).
   - Under **Network Access**, allow `0.0.0.0/0` (required for Vercel serverless dynamic IPs).
2. **Deploy to Vercel (Free Hobby Tier):**
   - Push this repository to GitHub and import it in [Vercel](https://vercel.com).
   - **Important:** Keep **Root Directory** set to the repository root (`./` or empty — do **not** set it to `server` or `client`) and **Framework Preset** as `Other`.
   - Vercel automatically reads root `vercel.json` (`buildCommand: npm run vercel-build`, `outputDirectory: client/dist`, and `/api/(.*)` routed to `api/index.ts`).
3. **Set Environment Variables in Vercel Project Settings:**
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = your MongoDB Atlas M0 connection string
   - `JWT_SECRET` = a 64-character random hex secret
   - `APP_URL` = `https://your-app.vercel.app`
   - `ADMIN_EMAIL` = your superuser admin email
   - `ADMIN_PASSWORD` = a strong unique admin password
   - `ADMIN_FULL_NAME` = `EPAM Connect Admin`
   - `VITE_GITHUB_REPO_URL` = your GitHub repository URL
   - *(Optional, for real email delivery)* `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` (e.g., Brevo free SMTP tier or Gmail App Password).
4. **Deploy!** The database automatically seeds the 4 initial locations and your env-configured Admin account on first request.
