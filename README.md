# ClientPulse — Multi-Tenant Enterprise Client & SLA Operations Portal

A production-grade, multi-tenant **Enterprise Client & SLA Operations Portal** built with **Next.js 15 (App Router)**, **Express + TypeScript**, **Prisma ORM**, and **PostgreSQL 16**. Designed for clean architecture, strict tenant isolation, role-based access control (RBAC), atomic audit logging, and easy line-by-line walkthrough.

---

## Architecture Overview

```mermaid
flowchart LR
    Browser["Client Browser"] -->|"HTTPS / HttpOnly JWT Cookie"| FE["Next.js 15 App Router (Frontend)"]
    FE -->|"SSR Cookie Forwarding (INTERNAL_API_URL)"| BE["Express + TypeScript API (Backend)"]
    Browser -->|"CORS + credentials: include"| BE
    BE -->|"Helmet / Rate Limit / Zod Validation / RBAC"| SVC["Layered Services & Transactions"]
    SVC -->|"Prisma ORM (strict organizationId scope)"| DB[("PostgreSQL 16")]
```

### Multi-Tenancy & Security Model
- **Zero-trust tenant scoping:** Every database read/write strictly scopes queries to `req.user.organizationId` derived from the verified JWT cookie—never trusting client-supplied `organizationId`.
- **Authentication:** `bcryptjs` password hashing and signed JWT stored in an `HttpOnly`, `SameSite=Lax` cookie (`secure` in production; configurable via `COOKIE_SAMESITE` / `COOKIE_SECURE` for cross-origin deployments).
- **RBAC Enforcement:** `requireRole(...roles)` middleware guards privileged endpoints (`POST /api/projects`, `PATCH /api/tickets/:id/status`, `GET /api/audit-logs`), returning `403 Forbidden` for `CLIENT` users.
- **Atomic Audit Trail:** Creating a ticket or updating its status executes inside `prisma.$transaction`, guaranteeing that domain state and `AuditLog` entries succeed or roll back together.
- **Automatic SLA Computation:** Ticket `dueAt` deadlines are dynamically computed from the organization's `slaTargetHours` baseline multiplied by ticket priority (`CRITICAL`: 0.25x, `HIGH`: 0.5x, `MEDIUM`: 1.0x, `LOW`: 2.0x).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js, Express 4, TypeScript, Prisma ORM, Zod, bcryptjs, jsonwebtoken, cookie-parser, helmet, cors, express-rate-limit |
| **Database** | PostgreSQL 16 (5 normalized models + composite index `[organizationId, status, dueAt]`) |
| **Testing** | Vitest + Supertest |
| **Containers & Deploy** | Multi-stage Dockerfiles, Docker Compose, Render Blueprint (`render.yaml`), Vercel (Frontend) |

---

## Database Schema (PostgreSQL + Prisma)

1. **`Organization`** — `id`, `name`, `slug` (unique), `slaTargetHours` (default `24`), `createdAt`
2. **`User`** — `id`, `email` (unique), `passwordHash`, `name`, `role` (`ADMIN | MANAGER | CLIENT`), `organizationId` FK, `createdAt`
3. **`Project`** — `id`, `name`, `description`, `status` (`ACTIVE | ON_HOLD | COMPLETED`), `organizationId` FK, `createdAt`
4. **`Ticket`** — `id`, `title`, `description`, `priority` (`LOW | MEDIUM | HIGH | CRITICAL`), `status` (`OPEN | IN_PROGRESS | RESOLVED | BREACHED`), `dueAt`, `resolvedAt?`, `projectId` FK, `organizationId` FK, `assigneeId?` FK, `createdById` FK, `createdAt`, `updatedAt` — indexed with `@@index([organizationId, status, dueAt])`
5. **`AuditLog`** — `id`, `action`, `entityType`, `entityId`, `actorId` FK, `organizationId` FK, `metadata` (JSON), `createdAt`

---

## Demo Credentials

All seeded users share password **`Password123!`**:

| Role | Name | Email | Organization | Access |
| :--- | :--- | :--- | :--- | :--- |
| `ADMIN` | Elena Vance | `admin@clientpulse.io` | Acme FinTech | Full access (projects, ticket status, audit logs) |
| `MANAGER` | Marcus Chen | `manager@clientpulse.io` | Acme FinTech | Create projects, triage/resolve tickets, audit logs |
| `CLIENT` | Sarah Jenkins | `client@clientpulse.io` | Acme FinTech | Create tickets & view SLA dashboard (`403` on privileged routes) |
| `ADMIN` | David Patel | `nova@clientpulse.io` | Nova EdTech | Separate isolated tenant for multi-tenancy verification |

---

## REST API Reference

| Method | Endpoint | Auth / RBAC | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & database connectivity check |
| `POST` | `/api/auth/register` | Public | Register user with new isolated organization |
| `POST` | `/api/auth/login` | Public | Authenticate & issue `HttpOnly` JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile & organization |
| `GET` | `/api/users` | Authenticated | List members in current organization (for assignment) |
| `GET` | `/api/projects` | Authenticated | List org projects with ticket health stats |
| `POST` | `/api/projects` | `ADMIN`, `MANAGER` | Create project + `AuditLog` in transaction |
| `GET` | `/api/tickets` | Authenticated | Paginated tickets (`status`, `priority`, `projectId`, `search`, `page`, `limit`) |
| `POST` | `/api/tickets` | Authenticated | Create ticket with auto SLA `dueAt` + atomic `AuditLog` |
| `PATCH` | `/api/tickets/:id/status` | `ADMIN`, `MANAGER` | Update status, set `resolvedAt` when `RESOLVED` + atomic `AuditLog` |
| `GET` | `/api/analytics/sla` | Authenticated | Total, open, breached, SLA %, avg resolution hours, priority breakdown |
| `GET` | `/api/audit-logs` | `ADMIN`, `MANAGER` | Recent immutable audit log entries for org |

---

## Getting Started

### Option 1: Docker Compose (Recommended)
Boots PostgreSQL 16, applies Prisma migrations, seeds demo data, and starts both Backend (`:4000`) and Frontend (`:3000`):

```bash
docker compose up -d --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000/api/health`

### Option 2: Local Development

```bash
# 1. Backend
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev

# 2. Frontend (separate terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

### Build & Run Tests

```bash
# Backend build + integration tests
cd backend
npm run build
npm test

# Frontend production build
cd frontend
npm run build
```

---

## Repository Structure

```text
ClientPulse/
├── backend/
│   ├── prisma/
│   │   ├── migrations/        # Initial PostgreSQL migration SQL
│   │   ├── schema.prisma      # 5 normalized relational models
│   │   └── seed.ts            # Idempotent demo seed (2 orgs, 4 projects, 16 tickets)
│   ├── src/
│   │   ├── config/            # Zod-validated environment configuration
│   │   ├── controllers/       # Thin HTTP request/response handlers
│   │   ├── lib/               # Prisma singleton, SLA calculator, asyncHandler
│   │   ├── middleware/        # JWT auth, RBAC guard, Zod validation, error handler
│   │   ├── routes/            # Express route registration
│   │   ├── services/          # Tenant-scoped business logic & transactions
│   │   └── validators/        # Zod request schemas
│   ├── tests/api.test.ts      # Vitest + Supertest integration suite
│   └── Dockerfile
├── frontend/
│   ├── src/app/               # App Router pages (/login, /dashboard, /tickets, /projects)
│   ├── src/components/        # Modular SaaS UI components & modals
│   ├── src/lib/               # Client/SSR API helpers & shared TypeScript types
│   └── Dockerfile
├── docker-compose.yml
└── render.yaml                # 1-click Render Blueprint (API + PostgreSQL)
```

---

## Deployment

- **Backend + PostgreSQL:** Push to GitHub and deploy via [`render.yaml`](./render.yaml) (1-click Render Blueprint). Set `CORS_ORIGIN` to your live Vercel URL after deploying the frontend.
- **Frontend:** Deploy `/frontend` on Vercel with `NEXT_PUBLIC_API_URL` and `INTERNAL_API_URL` pointing to `https://<your-render-service>.onrender.com/api`.
