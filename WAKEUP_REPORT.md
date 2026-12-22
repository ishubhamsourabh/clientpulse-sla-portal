# ClientPulse — Morning Wakeup Report

Everything requested has been built, fixed for **Node v26.15.1 / npm 11.21.3**, verified, committed, pushed to GitHub, and deployed to Vercel.

---

## Live Links

| Resource | URL / Status |
| :--- | :--- |
| **GitHub Repository** | https://github.com/ishubhamsourabh/clientpulse-sla-portal |
| **Frontend (Vercel Production)** | https://clientpulse-sla-portal.vercel.app |
| **Vercel Deployment Inspector** | https://vercel.com/ishubhamsourabhs-projects/clientpulse-sla-portal/7HBpyyx8dDk3CSE32eGcdirY2VLw |
| **Backend + Postgres (Render)** | Ready via 1-click [`render.yaml`](./render.yaml) (`CORS_ORIGIN` pre-configured to `https://clientpulse-sla-portal.vercel.app`) |

> **Heads-up on Vercel:** This deployment currently has Vercel's default `vercel_authentication` Deployment Protection enabled. If you want interviewers to open the link without logging into Vercel, disable Deployment Protection under **Vercel Dashboard → Project Settings → Deployment Protection**.

---

## Build, Test & Runtime Verification Results

| Check | Result | Notes |
| :--- | :--- | :--- |
| **Node / npm / Git** | `v26.15.1` / `11.21.3` / `2.56.1` | Clean Windows setup |
| **Prisma Client (`prisma generate`)** | PASS | Generated Prisma Client `v6.19.3` in 139ms after approving npm 11 install scripts (`allowScripts`) |
| **Prisma Migration SQL** | PASS | Generated offline at `backend/prisma/migrations/20261222000000_init/migration.sql` (UTF-8 no BOM) |
| **Backend Typecheck (`tsc --noEmit`)** | PASS | 0 errors (covers `src/`, `prisma/seed.ts`, and `tests/`) |
| **Backend Build (`npm run build`)** | PASS | 0 errors; emits clean CJS build to `backend/dist/` |
| **Backend Tests (`vitest run`)** | **8 / 8 PASS** | Health, `HttpOnly` + `SameSite=Lax` login cookie, `401` unauth block, `403` `CLIENT` RBAC block, ticket create + SLA `dueAt` + atomic `AuditLog`, cross-tenant isolation (`404`), status update + `resolvedAt` + `AuditLog`, tenant-scoped SLA analytics |
| **Backend Smoke Test (`node dist/server.js`)** | PASS | Boots cleanly on Node 26; `GET /` returns `200 OK`; `GET /api/health` degrades cleanly to `503` without `DATABASE_URL` |
| **Frontend Typecheck (`tsc --noEmit`)** | PASS | 0 errors |
| **Frontend Build (`next build`)** | PASS | Patched Next.js **`15.5.31`**; `/dashboard`, `/tickets`, `/projects` build as SSR (`ƒ Dynamic`), `/login` prerenders static (`○ Static`) |
| **Vercel Production Deploy** | **READY** | Deployed cleanly via `vercel --prod --yes` |
| **Docker Desktop** | NOT RUNNING | Daemon pipe `dockerDesktopLinuxEngine` was offline overnight — see single command below |

---

## Node v26.15.1 / Security Fixes Applied Autonomously

1. **npm 11 `allowScripts` approval:** Node 26 / npm 11.21.3 blocks lifecycle scripts by default. Approved `@prisma/client`, `prisma`, `@prisma/engines`, `esbuild` in `backend/package.json` and `sharp` in `frontend/package.json` so fresh installs work reproducibly.
2. **Next.js CVE-2025-66478 patch:** Upgraded `/frontend` from `next@15.5.4` to patched **`next@15.5.31`**.
3. **Offline-safe font stack:** Replaced `next/font/google` (`Inter` network fetch) with a local system font stack so Docker/CI/offline builds never fail on `fonts.googleapis.com`.
4. **Vitest hoisting & snapshot isolation:** Wrapped the Prisma test store in `vi.hoisted()` and returned detached record copies from `ticket.findFirst` so `fromStatus` audit assertions mirror real PostgreSQL behavior.
5. **Migration SQL BOM cleanup:** Stripped PowerShell's UTF-8 BOM from `migration.sql` so PostgreSQL executes `prisma migrate deploy` cleanly on container boot.

---

## Demo Credentials

All seeded demo users share password **`Password123!`** (also wired into 1-click Demo Role Login buttons on `/login`):

| Role | Name | Email | Organization |
| :--- | :--- | :--- | :--- |
| `ADMIN` | Elena Vance | `admin@clientpulse.io` | Acme FinTech |
| `MANAGER` | Marcus Chen | `manager@clientpulse.io` | Acme FinTech |
| `CLIENT` | Sarah Jenkins | `client@clientpulse.io` | Acme FinTech |
| `ADMIN` | David Patel | `nova@clientpulse.io` | Nova EdTech (isolated 2nd tenant) |

Seed totals: **2 organizations**, **4 projects**, **16 realistic tickets** (including **3 overdue/breached** tickets in Acme FinTech), and **6 initial audit logs**.

---

## Single-Command Steps Remaining After Waking Up

### 1. Boot the full stack locally with Docker Desktop
Start **Docker Desktop**, then run from `C:\Study\ClientPulse`:
```powershell
docker compose up -d --build
```
This automatically starts PostgreSQL 16 (with healthcheck), runs `prisma migrate deploy && prisma db seed`, boots the backend on `http://localhost:4000`, and starts the Next.js frontend on `http://localhost:3000`.

Quick live verification once running:
```powershell
Invoke-RestMethod http://localhost:4000/api/health
```

### 2. Deploy the Backend + PostgreSQL on Render (1 click)
1. Open [Render Dashboard → Blueprints](https://dashboard.render.com/blueprints) → **New Blueprint Instance** → select `ishubhamsourabh/clientpulse-sla-portal`.
2. Render automatically provisions `clientpulse-db` (PostgreSQL) and `clientpulse-api` using [`render.yaml`](./render.yaml) (including `prisma migrate deploy && prisma db seed`).
3. Copy your Render API URL (e.g. `https://clientpulse-api.onrender.com`) and set two env vars on Vercel (`clientpulse-sla-portal`), then redeploy frontend:
   - `NEXT_PUBLIC_API_URL=https://<your-render-service>.onrender.com/api`
   - `INTERNAL_API_URL=https://<your-render-service>.onrender.com/api`
