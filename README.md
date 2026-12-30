# Life Tracker

> Take control of your money. Understand your life.

**Life Tracker** is a production-ready, offline-first personal finance management Progressive Web App (PWA) built with **Next.js**, **NestJS**, and **MongoDB**.

The codebase is cleanly separated into two independent, standalone applications:

```text
life-tracker/
├── Backend/                 # Standalone NestJS Modular Monolith REST API (life-tracker-backend)
│   ├── src/
│   │   ├── shared/          # Contracts, enums, constants, integer poisha BigInt utilities & Zod schemas
│   │   ├── config/          # Environment validation & configuration
│   │   ├── database/        # Mongoose connection & multi-document ACID transaction helper
│   │   ├── common/          # Guards, filters, interceptors, pipes, decorators, mail service
│   │   ├── auth/            # Argon2id + JWT + rotating HttpOnly refresh tokens (reuse detection)
│   │   ├── users/           # Profile & password management
│   │   ├── wallets/         # Multi-wallet management (Cash, Bank, bKash/Nagad/Rocket, Card, Savings)
│   │   ├── categories/      # 16 seeded system defaults + custom categories
│   │   ├── transactions/    # ACID income, expense, transfer, voiding & CSV export
│   │   ├── budgets/         # Overall & category budgets with 70/90/100% alert thresholds
│   │   ├── savings/         # Savings goals with atomic transfer-backed contributions
│   │   ├── debts/           # Borrowed/lent tracking separating principal from interest
│   │   ├── bills/           # Bills & subscriptions with idempotent payment creation
│   │   ├── analytics/       # Dashboard & Reports aggregation endpoints
│   │   ├── sync/            # Idempotent offline push/pull synchronization with conflict detection
│   │   ├── notifications/   # Notification & push subscription schemas
│   │   ├── audit-logs/      # Financial mutation audit trail
│   │   └── health/          # Health check endpoint (/api/v1/health)
│   ├── test/
│   ├── .env.example
│   └── package.json
│
├── Frontend/                # Standalone Next.js App Router PWA (life-tracker-frontend)
│   ├── public/              # PWA manifest.json & SVG icons
│   ├── src/
│   │   ├── shared/          # Frontend copy of API contracts, enums, constants, poisha utilities & Zod schemas
│   │   ├── app/             # Auth (/login, /register), App (/dashboard, /transactions, /wallets, ...) & /offline
│   │   ├── components/      # Responsive AppShell, shadcn/ui primitives & Providers
│   │   ├── offline/         # Dexie IndexedDB (9 stores), outbox queue, sync engine & conflict resolver
│   │   ├── services/        # Typed Axios API services (authService, financeService)
│   │   └── stores/          # Zustand stores (in-memory auth, UI state, offline status)
│   ├── .env.example
│   └── package.json
│
├── infrastructure/
│   └── docker/              # Optional local MongoDB 7 replica-set Docker Compose setup
├── docs/
│   └── ARCHITECTURE.md
├── Life_Tracker_PRD.md      # Product Requirements Document (single source of truth)
└── package.json             # Convenience workspace scripts
```

## Key Engineering Guarantees

- **Currency & Precision:** Fixed to `BDT (৳)`. Monetary values are stored in MongoDB as BSON Int64 (`Schema.Types.BigInt`) representing integer **poisha** (`1 BDT = 100 poisha`) and serialized as decimal integer strings (e.g., `"15050"` for `৳150.50`).
- **ACID Consistency:** All wallet balance updates, transfers, voids, savings contributions, debt repayments, and bill payments execute inside MongoDB replica-set transactions via `runInTransaction`.
- **Security:** Argon2id password hashing, short-lived in-memory JWT access tokens, rotating `HttpOnly` refresh cookies with token-family reuse detection, Helmet, CORS allowlist, rate limiting, and Pino log redaction.
- **Offline-First PWA:** IndexedDB (`LifeTrackerDB` via Dexie.js) with local balance projections, UUIDv4 `clientMutationId` outbox queue, and Serwist service worker fallback (`/offline`).

## Setup & Installation

1. **Install dependencies (from root, or independently inside `Backend/` and `Frontend/`):**

```bash
npm install
```

2. **Configure environment files:**

- Copy `Backend/.env.example` to `Backend/.env` and provide your MongoDB replica-set URI (MongoDB Atlas or local Docker `rs0`) and strong `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values.
- Copy `Frontend/.env.example` to `Frontend/.env.local` (`NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1`).

## Running Backend & Frontend Independently

### Development

```bash
# Terminal 1 — Backend (http://localhost:5000/api/v1, Swagger: http://localhost:5000/api/docs)
npm run dev:backend

# Terminal 2 — Frontend (http://localhost:3000)
npm run dev:frontend
```

### Production Build & Run

```bash
# Build both standalone applications
npm run build:backend
npm run build:frontend

# Run Backend in production (from Backend/ or root)
npm run start:backend

# Run Frontend in production (from Frontend/ or root)
npm run start:frontend
```

## Verification Commands

```bash
# Backend
npm run typecheck -w life-tracker-backend
npm run lint -w life-tracker-backend
npm run test -w life-tracker-backend
npm run test:e2e -w life-tracker-backend

# Frontend
npm run typecheck -w life-tracker-frontend
npm run lint -w life-tracker-frontend
npm run test -w life-tracker-frontend
```

## Vercel Deployment Guide

Both `Frontend/` and `Backend/` are standalone and ready to deploy directly to Vercel from this repository.

### 1. Deploy Backend on Vercel (or Railway / Render)
- Import this GitHub repository in Vercel and set **Root Directory** to `Backend`.
- Add Environment Variables:
  - `NODE_ENV=production`
  - `MONGODB_URI=<your-mongodb-atlas-replica-set-uri>`
  - `JWT_ACCESS_SECRET=<strong-64-char-secret>`
  - `JWT_REFRESH_SECRET=<strong-64-char-secret>`
  - `FRONTEND_URL=https://<your-frontend-domain>.vercel.app`
  - `REQUIRE_EMAIL_VERIFICATION=false` (set to `true` once `SMTP_*` variables are configured)
- Serverless entry point is configured via `Backend/api/index.ts` and `Backend/vercel.json`.

### 2. Deploy Frontend on Vercel
- Import this GitHub repository in Vercel and set **Root Directory** to `Frontend`.
- Framework Preset: **Next.js** (auto-detected via `Frontend/vercel.json`).
- Add Environment Variable:
  - `NEXT_PUBLIC_API_URL=https://<your-backend-domain>.vercel.app/api/v1`
- Deploy — then update `FRONTEND_URL` in your Backend project to match the deployed Frontend URL.

---

## Author

**Md Mahfuj Khan** (*Md Mahfuj Al Hossain Khan*)
- 🌐 Portfolio: [https://mdmahfujkhan.pages.dev](https://mdmahfujkhan.pages.dev)
- 🐙 GitHub: [@khanmahfuj34](https://github.com/khanmahfuj34)
- 💼 LinkedIn: [Md Mahfuj Al Hossain Khan](https://www.linkedin.com/in/md-mahfuj-al-hossain-khan-377835349)
