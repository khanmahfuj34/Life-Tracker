# Life Tracker Architecture Overview

## 1. Monorepo Layout

- `apps/web`: Next.js App Router PWA frontend (`@life-tracker/web`)
- `apps/api`: NestJS modular monolith REST API (`@life-tracker/api`)
- `packages/shared`: Shared TypeScript enums, API contract types, constants, Zod schemas, and float-free money utilities (`@life-tracker/shared`)
- `infrastructure/docker`: Docker Compose configuration for MongoDB 7 replica set (`rs0`)

Frontend and backend do not share business logic; `packages/shared` is strictly limited to contracts, constants, validation schemas, and formatting/minor-unit conversion helpers.

## 2. Monetary Representation (BDT / Poisha)

- All monetary amounts are stored in MongoDB as BSON Int64 (`Schema.Types.BigInt` in Mongoose) representing integer **poisha** (`1 BDT = 100 poisha`).
- JavaScript floating-point numbers are never used for financial math.
- API payloads serialize monetary values as decimal integer strings (e.g. `"15050"` for `৳150.50`).

## 3. Authentication & Session Security

- Passwords are hashed with **Argon2id** (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`).
- Short-lived JWT access tokens are kept in memory on the frontend (never in `localStorage` or `IndexedDB`).
- Refresh tokens are stored in `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookies, rotated on every `/api/v1/auth/refresh`, and tracked server-side by `jti` + `familyId` in `refresh_tokens`.
- Refresh-token reuse revokes the entire token family immediately.

## 4. Offline-First Synchronization

- IndexedDB (`LifeTrackerDB` via Dexie.js) maintains local caches (`transactions`, `wallets`, `categories`, `budgets`, `savings`, `bills`) plus an `outbox`, `sync_metadata`, and `settings` store.
- Every offline mutation receives a UUIDv4 `clientMutationId` and is persisted locally before syncing.
- Server-side `sync_operations` enforces idempotency via a unique compound index on `(userId, clientMutationId)`.
- Mutable records carry an integer `version` field to detect and surface conflicts without silent last-write-wins overwrites.
