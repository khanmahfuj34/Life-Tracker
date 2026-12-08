# Life Tracker --- Production-Ready Product Requirements Document (PRD)

**Version:** 1.0\
**Product:** Life Tracker\
**Product type:** Personal Finance Management PWA\
**Status:** Product and architecture specification

> Take control of your money. Understand your life.

------------------------------------------------------------------------

## 1. Executive Summary

Life Tracker is a personal finance management application for tracking
income, expenses, wallets, budgets, savings, debts, bills, and financial
activity in one place.

The application will be built with **Next.js**, **NestJS**, and
**MongoDB**. It will be a Progressive Web App (PWA) with full offline
transaction creation and synchronization when connectivity returns.

### 1.1 Product Decisions

  -----------------------------------------------------------------------
  Area                                Decision
  ----------------------------------- -----------------------------------
  Product name                        Life Tracker

  Application type                    Personal finance

  Frontend                            Next.js + TypeScript

  Backend                             NestJS + TypeScript

  Database                            MongoDB

  ODM                                 Mongoose

  Authentication                      Email and password

  Default currency                    BDT (৳)

  API style                           REST API

  API version                         v1

  Architecture                        Modular monolith

  Application                         Progressive Web App

  Offline support                     Full offline transaction creation
                                      and synchronization

  Target devices                      Mobile, tablet, desktop
  -----------------------------------------------------------------------

### 1.2 Primary Goals

-   Track personal income and expenses.
-   Manage multiple wallets and accounts.
-   Control monthly and category-based budgets.
-   Create and track savings goals.
-   Track money borrowed and lent.
-   Manage bills and subscriptions.
-   Generate financial reports and analytics.
-   Create transactions while offline and synchronize them safely later.

### 1.3 Version 1 Non-goals

The initial release will not include:

-   Family or shared workspaces.
-   Business accounting or payroll.
-   Direct bank integrations or automatic bank imports.
-   Real-money payment processing.
-   Multi-currency conversion.
-   AI-based financial advice.

These may be considered for future versions.

------------------------------------------------------------------------

## 2. Target User and User Journey

**Primary user:** An individual who wants to track everyday financial
activity, control spending, manage savings, and understand their
financial position.

Typical journey:

1.  **Register:** Create an account using email and password.
2.  **Initial setup:** Configure profile, timezone, currency, and
    starting wallet balances.
3.  **Daily tracking:** Record income, expenses, and transfers.
4.  **Financial planning:** Create budgets, savings goals, and bill
    reminders.
5.  **Monitoring:** Review dashboard, reports, and financial insights.
6.  **Offline usage:** Create transactions without internet and
    synchronize later.

------------------------------------------------------------------------

## 3. Functional Requirements

### FR-01: Authentication and User Management

Features:

-   User registration.
-   Email/password login.
-   Email verification.
-   Forgot-password and password-reset flows.
-   JWT access token and refresh-token rotation.
-   Logout and logout from all devices.
-   Profile management.
-   Change password.
-   Session management.
-   Account deletion.

Business rules:

-   Email addresses must be unique.
-   Passwords must meet defined security requirements.
-   Unverified accounts cannot access protected financial APIs.
-   Every financial record must belong to its authenticated owner.
-   Public registration must never grant privileged roles.

### FR-02: Dashboard

Dashboard components:

  Component             Description
  --------------------- ---------------------------------------
  Total balance         Combined balance of active wallets
  Monthly income        Income in the selected period
  Monthly expense       Expenses in the selected period
  Net savings           Income minus expense
  Budget overview       Budget utilization
  Recent transactions   Latest financial activity
  Spending chart        Category-wise expense
  Income chart          Income trends
  Upcoming bills        Due and upcoming payments
  Financial summary     Current period versus previous period

Filters:

-   Today
-   This week
-   This month
-   Last month
-   This year
-   Custom date range

### FR-03: Transaction Management

Transaction types:

-   `INCOME`
-   `EXPENSE`
-   `TRANSFER`

Transaction fields:

-   Transaction ID
-   User ID
-   Transaction type
-   Amount
-   Currency
-   Category
-   Wallet
-   Source and destination wallets for transfers
-   Transaction date
-   Description
-   Notes
-   Tags
-   Attachments
-   Created and updated timestamps
-   Status

Features:

-   Create, view, update, and void transactions.
-   Search and advanced filtering.
-   Date, category, wallet, and type filters.
-   Pagination.
-   CSV export.
-   Receipt attachments.

Business rules:

1.  Amount must be greater than zero.
2.  Income increases the selected wallet balance.
3.  Expense decreases the selected wallet balance.
4.  Transfer decreases the source wallet and increases the destination
    wallet.
5.  Transfers must not count as income or expense.
6.  Updating or voiding a transaction must correctly reverse and reapply
    its financial effect.
7.  Every mutation must validate ownership of referenced records.
8.  Mutations must be idempotent where applicable.

### FR-04: Wallet Management

Wallet types:

-   `CASH`
-   `BANK`
-   `MOBILE_BANKING`
-   `CREDIT_CARD`
-   `SAVINGS`
-   `OTHER`

Examples include cash, bank accounts, bKash, Nagad, and Rocket.

Features:

-   Create and edit wallets.
-   Archive wallets.
-   Set opening balance.
-   View current balance.
-   Transfer between wallets.
-   View wallet-specific transaction history and reports.

A wallet with existing transactions should normally be archived rather
than physically deleted.

### FR-05: Category Management

Default expense categories:

-   Food
-   Transport
-   Shopping
-   Housing
-   Health
-   Education
-   Entertainment
-   Utilities
-   Personal Care
-   Others

Default income categories:

-   Salary
-   Freelancing
-   Business
-   Investment
-   Gift
-   Other

Features:

-   Custom categories and subcategories.
-   Category icons and colors.
-   Activate/deactivate categories.
-   Prevent deletion where historical records depend on a category;
    prefer deactivation.

### FR-06: Budget Management

Features:

-   Weekly, monthly, and custom-period budgets.
-   Category-based budgets.
-   Overall expense budget.
-   Budget progress and remaining amount.
-   Budget alerts.
-   Previous-period comparison.

Suggested alert thresholds:

  Usage   Alert
  ------- ------------------
  70%     Warning
  90%     Critical warning
  100%    Budget exceeded

Budget usage must be calculated from eligible expense transactions, not
transfers.

### FR-07: Savings Goals

Features:

-   Create savings goals.
-   Set target amount and target date.
-   Track current saved amount.
-   Add contributions and withdrawals.
-   View contribution history and progress.
-   Notify when a goal is completed.

Examples: laptop fund, emergency fund, travel fund, and phone fund.

Savings contributions should be represented as internal wallet transfers
into a designated savings wallet, with a separate goal-contribution
record. This avoids incorrectly counting savings as an expense.

### FR-08: Debt and Lending Management

Types:

-   `BORROWED`: Money received from someone.
-   `LENT`: Money given to someone.

Features:

-   Person name and optional contact details.
-   Principal amount and outstanding amount.
-   Due date.
-   Partial and full repayment.
-   Repayment history.
-   Pending, partial, paid, and overdue statuses.

Borrowing and lending principal must not be counted as ordinary income
or expense. Repayment accounting must distinguish principal from
interest or fees.

### FR-09: Bills and Subscriptions

Features:

-   Create and manage bills.
-   Amount, due date, recurrence, and payment status.
-   Payment history.
-   Upcoming and overdue bill views.
-   Reminders.
-   Mark bill as paid.

Supported recurrence:

-   Once
-   Daily
-   Weekly
-   Monthly
-   Yearly
-   Custom interval (if implemented)

When a bill is marked paid, a linked expense transaction must be created
exactly once.

### FR-10: Reports and Analytics

Reports:

-   Income report.
-   Expense report.
-   Category report.
-   Wallet report.
-   Budget report.
-   Savings report.
-   Monthly and yearly comparison.
-   Daily spending report.

Charts:

-   Income versus expense.
-   Monthly cash flow.
-   Category-wise expense.
-   Wallet balance distribution.
-   Savings progress.
-   Budget utilization.

Exports:

-   CSV
-   PDF

------------------------------------------------------------------------

## 4. System Architecture

### 4.1 Architecture Style

Use a **Modular Monolith**.

Reasons:

-   Microservices are unnecessary for the initial scope.
-   NestJS modules can be independently maintained.
-   Shared database transactions are easier to manage.
-   Development and deployment remain straightforward.
-   Modules can be extracted into services later if justified by scale
    or team boundaries.

### 4.2 High-Level Architecture

``` text
Users: Browser / Installed PWA
              |
              v
       Next.js Application
       - App Router
       - React UI
       - TanStack Query
       - Zustand
       - IndexedDB
       - Service Worker
       - Offline Outbox / Sync Engine
              |
          HTTPS / REST
              |
              v
          NestJS API
       - Authentication
       - Validation
       - Controllers
       - Services
       - Repositories
       - Domain modules
              |
              v
            MongoDB
       - Mongoose
       - Indexes
       - Aggregation
       - Replica set transactions

Supporting services:
- Cloudinary: receipt and attachment storage
- Email provider: verification and password reset
- Web Push: notifications
```

### 4.3 NestJS Modules

  Module                Responsibility
  --------------------- --------------------------------------------
  AuthModule            Registration, login, JWT, refresh sessions
  UsersModule           Profile and preferences
  TransactionsModule    Income, expenses, transfers
  WalletsModule         Accounts, balances, transfers
  CategoriesModule      Categories and subcategories
  BudgetsModule         Budget rules and alerts
  SavingsModule         Goals and contributions
  DebtsModule           Borrowing, lending, repayments
  BillsModule           Bills, subscriptions, payments
  RecurringModule       Recurring transaction schedules
  ReportsModule         Aggregations and analytics
  NotificationsModule   In-app and push notifications
  SyncModule            Offline synchronization
  AuditLogsModule       Financial activity audit trail

### 4.4 Request Lifecycle

``` text
Client Request
     |
Middleware / Request Context
     |
Authentication Guard
     |
DTO Validation
     |
Controller
     |
Service (business logic)
     |
Repository / Mongoose Model
     |
MongoDB
     |
Response Mapper
     |
Client Response
```

Controllers should remain thin. Business logic belongs in services or
domain-level components, not controllers.

### 4.5 Technology Stack

  Layer                 Technology
  --------------------- --------------------------------------
  Frontend              Next.js App Router + TypeScript
  UI                    React
  Styling               Tailwind CSS
  Components            shadcn/ui
  Client UI state       Zustand
  Server state          TanStack Query
  Forms                 React Hook Form
  Frontend validation   Zod
  Backend               NestJS + TypeScript
  Database              MongoDB
  ODM                   Mongoose
  Authentication        JWT + refresh sessions
  API documentation     Swagger
  Offline database      IndexedDB
  PWA                   Serwist or Workbox
  Charts                Recharts
  Testing               Jest, Supertest, Playwright
  Attachments           Cloudinary
  Deployment            Vercel + Railway/VPS + MongoDB Atlas

------------------------------------------------------------------------

## 5. MongoDB Database Architecture

Database name: `life_tracker`

### 5.1 Collections

  Collection                Responsibility
  ------------------------- ----------------------------------
  `users`                   User accounts and preferences
  `wallets`                 Financial accounts
  `categories`              Income and expense categories
  `transactions`            Posted financial transactions
  `budgets`                 Budget configurations
  `savings_goals`           Savings targets
  `savings_contributions`   Goal contribution history
  `debts`                   Borrowing and lending records
  `debt_repayments`         Repayment history
  `bills`                   Bills and subscriptions
  `recurring_rules`         Recurring schedules
  `notifications`           Notification records
  `push_subscriptions`      PWA push endpoints
  `refresh_tokens`          Revocable refresh sessions
  `sync_operations`         Offline mutation idempotency
  `audit_logs`              Financial activity audit history

### 5.2 Common Document Conventions

User-owned documents should generally include:

``` typescript
{
  _id: ObjectId;
  userId: ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
```

Conventions:

-   Use ObjectId identifiers.
-   Store timestamps in UTC.
-   Include `userId` on user-owned records.
-   Use archival or soft deletion where historical references matter.
-   Validate documents with Mongoose schemas.
-   Use explicit versioning for synchronized mutable entities where
    needed.

### 5.3 Logical TypeScript Schemas

These are logical interface definitions. The implementation should use
Mongoose schemas, DTOs, indexes, and database validators.

#### A. User

``` typescript
interface User {
  _id: ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  emailVerifiedAt?: Date;

  preferences: {
    currency: "BDT";
    timezone: "Asia/Dhaka";
    language: "en" | "bn";
    theme: "light" | "dark" | "system";
  };

  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  createdAt: Date;
  updatedAt: Date;
}
```

#### B. Wallet

``` typescript
interface Wallet {
  _id: ObjectId;
  userId: ObjectId;
  name: string;

  type:
    | "CASH"
    | "BANK"
    | "MOBILE_BANKING"
    | "CREDIT_CARD"
    | "SAVINGS"
    | "OTHER";

  currency: "BDT";
  openingBalanceMinor: Long;
  balanceMinor: Long;

  color?: string;
  icon?: string;
  isArchived: boolean;

  createdAt: Date;
  updatedAt: Date;
}
```

#### C. Category

``` typescript
interface Category {
  _id: ObjectId;
  userId: ObjectId | null; // null for system defaults
  name: string;
  type: "INCOME" | "EXPENSE";
  parentId?: ObjectId;
  icon?: string;
  color?: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

System default categories should not be editable by users.

#### D. Transaction

``` typescript
interface Transaction {
  _id: ObjectId;
  userId: ObjectId;
  type: "INCOME" | "EXPENSE" | "TRANSFER";

  amountMinor: Long;
  currency: "BDT";

  categoryId?: ObjectId;
  walletId?: ObjectId;

  transfer?: {
    fromWalletId: ObjectId;
    toWalletId: ObjectId;
  };

  description: string;
  note?: string;
  transactionDate: Date;
  tags: string[];
  attachmentIds: ObjectId[];

  recurringRuleId?: ObjectId;
  billId?: ObjectId;

  status: "POSTED" | "VOIDED";
  clientMutationId?: string;

  createdAt: Date;
  updatedAt: Date;
}
```

#### E. Budget

``` typescript
interface Budget {
  _id: ObjectId;
  userId: ObjectId;
  name: string;
  categoryId?: ObjectId;
  amountMinor: Long;
  period: "WEEKLY" | "MONTHLY" | "CUSTOM";
  startDate: Date;
  endDate: Date;
  alertThresholds: number[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

A budget without a category represents an overall expense budget.

#### F. Savings Goal

``` typescript
interface SavingsGoal {
  _id: ObjectId;
  userId: ObjectId;
  title: string;
  description?: string;
  targetAmountMinor: Long;
  currentAmountMinor: Long;
  targetDate?: Date;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  createdAt: Date;
  updatedAt: Date;
}
```

#### G. Savings Contribution

``` typescript
interface SavingsContribution {
  _id: ObjectId;
  userId: ObjectId;
  goalId: ObjectId;
  amountMinor: Long;
  sourceWalletId: ObjectId;
  destinationWalletId: ObjectId;
  transferTransactionId: ObjectId;
  contributionDate: Date;
  createdAt: Date;
}
```

The contribution record, goal balance update, and wallet transfer should
commit in one MongoDB transaction.

#### H. Debt

``` typescript
interface Debt {
  _id: ObjectId;
  userId: ObjectId;
  type: "BORROWED" | "LENT";
  personName: string;
  contact?: string;
  principalAmountMinor: Long;
  outstandingAmountMinor: Long;
  interestAmountMinor: Long;
  dueDate?: Date;
  status: "PENDING" | "PARTIAL" | "PAID" | "OVERDUE";
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

#### I. Debt Repayment

``` typescript
interface DebtRepayment {
  _id: ObjectId;
  userId: ObjectId;
  debtId: ObjectId;
  amountMinor: Long;
  principalPaidMinor: Long;
  interestPaidMinor: Long;
  walletId: ObjectId;
  transactionId: ObjectId;
  repaymentDate: Date;
  createdAt: Date;
}
```

#### J. Bill

``` typescript
interface Bill {
  _id: ObjectId;
  userId: ObjectId;
  title: string;
  amountMinor: Long;
  categoryId?: ObjectId;
  walletId?: ObjectId;
  frequency: "ONCE" | "WEEKLY" | "MONTHLY" | "YEARLY";
  dueDate: Date;
  nextDueDate?: Date;
  reminderDays: number[];
  status: "ACTIVE" | "PAUSED" | "COMPLETED";
  createdAt: Date;
  updatedAt: Date;
}
```

#### K. Recurring Rule

``` typescript
interface RecurringRule {
  _id: ObjectId;
  userId: ObjectId;
  type: "INCOME" | "EXPENSE";
  amountMinor: Long;
  walletId: ObjectId;
  categoryId?: ObjectId;
  frequency: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
  startDate: Date;
  nextRunAt: Date;
  endDate?: Date;
  lastGeneratedAt?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

#### L. Sync Operation

``` typescript
interface SyncOperation {
  _id: ObjectId;
  userId: ObjectId;
  clientMutationId: string;
  entityType: string;
  operation: "CREATE" | "UPDATE" | "DELETE";
  status: "PROCESSED" | "REJECTED";
  result?: {
    entityId: ObjectId;
    serverVersion: number;
  };
  createdAt: Date;
}
```

Create a unique compound index on `(userId, clientMutationId)`.

### 5.4 Money Representation

Do not use JavaScript floating-point numbers for financial calculations.

For BDT, store integer poisha in BSON Int64:

  Display amount     Stored minor units
  ---------------- --------------------
  ৳100.00                         10000
  ৳150.50                         15050
  ৳999.99                         99999

API amounts should be serialized as decimal strings representing minor
units, for example `"15050"` for ৳150.00. Document the unit explicitly
in API contracts.

Use a safe Int64/BigInt conversion strategy in Node.js. Never silently
convert large integer values to JavaScript `number`.

### 5.5 Logical Relationships

``` mermaid
erDiagram
    USERS ||--o{ WALLETS : owns
    USERS ||--o{ TRANSACTIONS : creates
    USERS ||--o{ BUDGETS : defines
    USERS ||--o{ SAVINGS_GOALS : creates
    USERS ||--o{ DEBTS : manages
    USERS ||--o{ BILLS : schedules

    CATEGORIES ||--o{ TRANSACTIONS : categorizes
    WALLETS ||--o{ TRANSACTIONS : records

    SAVINGS_GOALS ||--o{ SAVINGS_CONTRIBUTIONS : receives
    WALLETS ||--o{ SAVINGS_CONTRIBUTIONS : funds

    DEBTS ||--o{ DEBT_REPAYMENTS : receives
    WALLETS ||--o{ DEBT_REPAYMENTS : pays

    BILLS ||--o{ TRANSACTIONS : generates
    USERS ||--o{ SYNC_OPERATIONS : synchronizes
```

MongoDB is document-oriented; these are logical relationships, not a
requirement to implement relational foreign keys. Validate referenced
documents and ownership in the service layer.

### 5.6 Index Strategy

  ---------------------------------------------------------------------------------------------------
  Collection              Index                                               Purpose
  ----------------------- --------------------------------------------------- -----------------------
  users                   `{ email: 1 }` unique                               Login

  wallets                 `{ userId: 1, isArchived: 1 }`                      Wallet listing

  categories              `{ userId: 1, type: 1 }`                            Category lookup

  transactions            `{ userId: 1, transactionDate: -1 }`                Transaction history

  transactions            `{ userId: 1, type: 1, transactionDate: -1 }`       Type filtering

  transactions            `{ userId: 1, walletId: 1, transactionDate: -1 }`   Wallet history

  budgets                 `{ userId: 1, startDate: 1, endDate: 1 }`           Budget lookup

  debts                   `{ userId: 1, status: 1 }`                          Debt filtering

  bills                   `{ userId: 1, nextDueDate: 1 }`                     Upcoming bills

  sync_operations         `{ userId: 1, clientMutationId: 1 }` unique         Idempotency
  ---------------------------------------------------------------------------------------------------

Validate indexes against actual query patterns using
`explain("executionStats")`. Avoid indexing every field
indiscriminately.

### 5.7 Financial Data Consistency

-   Transactions are the financial source of truth.
-   Wallet balance is a maintained aggregate/cache.
-   Each financial mutation and its wallet balance changes must commit
    atomically.
-   Use MongoDB sessions and transactions for multi-document mutations.
-   Add reconciliation jobs to compare stored balances with
    ledger-derived balances.
-   Keep audit history for financial mutations.
-   Use replica-set or compatible sharded-cluster deployment; standalone
    MongoDB does not support multi-document transactions.

------------------------------------------------------------------------

## 6. REST API Architecture

Base URL:

``` text
/api/v1
```

### 6.1 Standard Success Response

``` json
{
  "success": true,
  "message": "Transaction created successfully",
  "data": {},
  "meta": null
}
```

### 6.2 Standard Error Response

``` json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "amount",
      "message": "Amount must be greater than zero"
    }
  ]
}
```

### 6.3 Authentication APIs

  Method   Endpoint                      Purpose
  -------- ----------------------------- ---------------------
  POST     `/auth/register`              Registration
  POST     `/auth/login`                 Login
  POST     `/auth/verify-email`          Email verification
  POST     `/auth/resend-verification`   Resend verification
  POST     `/auth/refresh`               Refresh token
  POST     `/auth/logout`                Logout
  POST     `/auth/logout-all`            Logout all sessions
  POST     `/auth/forgot-password`       Forgot password
  POST     `/auth/reset-password`        Reset password
  GET      `/auth/me`                    Current user
  PATCH    `/users/profile`              Update profile
  PATCH    `/users/password`             Change password
  DELETE   `/users/account`              Account deletion

### 6.4 Dashboard APIs

  Method   Endpoint                           Purpose
  -------- ---------------------------------- -----------------------
  GET      `/dashboard/summary`               Financial summary
  GET      `/dashboard/cash-flow`             Income/expense trends
  GET      `/dashboard/recent-transactions`   Recent activity
  GET      `/dashboard/category-breakdown`    Category analytics
  GET      `/dashboard/upcoming-bills`        Upcoming payments
  GET      `/dashboard/budget-overview`       Budget progress

### 6.5 Transaction APIs

  Method   Endpoint                   Purpose
  -------- -------------------------- ---------------------
  POST     `/transactions`            Create transaction
  GET      `/transactions`            List transactions
  GET      `/transactions/:id`        Transaction details
  PATCH    `/transactions/:id`        Update transaction
  DELETE   `/transactions/:id`        Void transaction
  POST     `/transactions/transfer`   Wallet transfer
  GET      `/transactions/export`     Export CSV

Example create request:

``` json
{
  "type": "EXPENSE",
  "amount": "15000",
  "categoryId": "CATEGORY_OBJECT_ID",
  "walletId": "WALLET_OBJECT_ID",
  "description": "Grocery Shopping",
  "transactionDate": "2026-12-08T10:00:00.000Z"
}
```

Here `"15000"` means 15000 poisha, or ৳150.00.

### 6.6 Wallet APIs

  Method   Endpoint                      Purpose
  -------- ----------------------------- ----------------
  POST     `/wallets`                    Create wallet
  GET      `/wallets`                    List wallets
  GET      `/wallets/:id`                Wallet details
  PATCH    `/wallets/:id`                Update wallet
  PATCH    `/wallets/:id/archive`        Archive wallet
  GET      `/wallets/:id/transactions`   Wallet history
  POST     `/wallets/transfer`           Transfer money

### 6.7 Category APIs

  Method   Endpoint            Purpose
  -------- ------------------- ---------------------
  GET      `/categories`       List categories
  POST     `/categories`       Create category
  PATCH    `/categories/:id`   Update category
  DELETE   `/categories/:id`   Deactivate category

### 6.8 Budget APIs

  Method   Endpoint                  Purpose
  -------- ------------------------- -----------------
  POST     `/budgets`                Create budget
  GET      `/budgets`                List budgets
  GET      `/budgets/:id`            Budget details
  PATCH    `/budgets/:id`            Update budget
  DELETE   `/budgets/:id`            Delete budget
  GET      `/budgets/:id/progress`   Budget progress

### 6.9 Savings APIs

  Method   Endpoint                             Purpose
  -------- ------------------------------------ ----------------------
  POST     `/savings/goals`                     Create goal
  GET      `/savings/goals`                     List goals
  GET      `/savings/goals/:id`                 Goal details
  PATCH    `/savings/goals/:id`                 Update goal
  POST     `/savings/goals/:id/contributions`   Add contribution
  GET      `/savings/goals/:id/contributions`   Contribution history
  POST     `/savings/goals/:id/withdrawals`     Withdraw savings

### 6.10 Debt APIs

  Method   Endpoint                  Purpose
  -------- ------------------------- -------------------
  POST     `/debts`                  Create debt
  GET      `/debts`                  List debts
  GET      `/debts/:id`              Debt details
  PATCH    `/debts/:id`              Update debt
  POST     `/debts/:id/repayments`   Record repayment
  GET      `/debts/:id/repayments`   Repayment history
  GET      `/debts/summary`          Debt summary

### 6.11 Bill APIs

  Method   Endpoint                Purpose
  -------- ----------------------- ----------------
  POST     `/bills`                Create bill
  GET      `/bills`                List bills
  GET      `/bills/:id`            Bill details
  PATCH    `/bills/:id`            Update bill
  POST     `/bills/:id/payments`   Pay bill
  GET      `/bills/upcoming`       Upcoming bills
  GET      `/bills/overdue`        Overdue bills

### 6.12 Reports APIs

  Method   Endpoint                       Purpose
  -------- ------------------------------ --------------------
  GET      `/reports/overview`            Overview
  GET      `/reports/income-expense`      Comparison
  GET      `/reports/category-expenses`   Category breakdown
  GET      `/reports/wallets`             Wallet analysis
  GET      `/reports/savings`             Savings analysis
  GET      `/reports/monthly`             Monthly report
  GET      `/reports/yearly`              Yearly report
  GET      `/reports/export`              PDF/CSV export

### 6.13 Offline Sync APIs

  Method   Endpoint         Purpose
  -------- ---------------- --------------------------
  POST     `/sync/push`     Upload offline mutations
  GET      `/sync/pull`     Download server changes
  GET      `/sync/status`   Sync status

Example sync request:

``` json
{
  "deviceId": "DEVICE_UUID",
  "operations": [
    {
      "clientMutationId": "UUID-001",
      "entityType": "TRANSACTION",
      "operation": "CREATE",
      "payload": {
        "type": "EXPENSE",
        "amount": "15000",
        "walletId": "WALLET_ID",
        "description": "Lunch"
      }
    }
  ]
}
```

Example response:

``` json
{
  "success": true,
  "data": {
    "processed": 1,
    "rejected": 0,
    "conflicts": 0
  }
}
```

Document all request DTOs, response schemas, status codes, validation
rules, and authentication requirements in Swagger.

------------------------------------------------------------------------

## 7. Offline-First PWA Architecture

Offline support requires more than a service worker. It needs local
persistence, a mutation queue, retry logic, synchronization, and
conflict handling.

### 7.1 Offline Synchronization Flow

``` mermaid
flowchart TD
    A[User creates transaction] --> B[Next.js application]
    B --> C[IndexedDB]
    C --> D[Local outbox]
    D --> E{Internet available?}
    E -->|No| F[Keep operation pending]
    F --> G[Show pending sync status]
    G --> E
    E -->|Yes| H[Sync engine]
    H --> I[NestJS sync API]
    I --> J[Validate and deduplicate]
    J --> K[MongoDB transaction]
    K --> L[Sync acknowledgement]
    L --> M[Update IndexedDB]
    M --> N[Mark operation synced]
```

### 7.2 IndexedDB Stores

  Store             Purpose
  ----------------- ---------------------
  `transactions`    Cached transactions
  `wallets`         Cached wallets
  `categories`      Cached categories
  `budgets`         Cached budgets
  `savings`         Cached goals
  `bills`           Cached bills
  `outbox`          Pending operations
  `sync_metadata`   Last sync cursor
  `settings`        Local preferences

### 7.3 Offline Requirements

-   Previously synchronized data can be viewed offline.
-   Users can create income and expense transactions offline.
-   Local wallet balance projections update immediately.
-   Pending transactions are visibly marked as pending.
-   Pending operations synchronize when connectivity returns.
-   Failed operations can be retried safely.
-   Duplicate transactions must not be created.
-   Users can see synchronization status and errors.

### 7.4 Conflict Resolution

Example: A transaction is updated on the server while the device is
offline and also updated locally.

Recommended approach:

1.  Every mutable entity has a server version.
2.  The client stores the last known version.
3.  Update requests include the expected version.
4.  A version mismatch returns a conflict response.
5.  The user can review and resolve the conflict.
6.  Financial changes must not silently use last-write-wins.

Every offline operation must have a unique `clientMutationId`. The
server must process each mutation idempotently.

### 7.5 Offline Data Protection

-   Cache only data required for offline functionality.
-   Clear user-specific local data on logout.
-   Consider encryption for sensitive local data and the limitations of
    browser key storage.
-   Never store access or refresh tokens in localStorage or IndexedDB.
-   Treat IndexedDB as potentially accessible on a compromised or shared
    device.
-   Provide a clear policy for shared-device use.

------------------------------------------------------------------------

## 8. Project Folder Structure

Use a monorepo with separate frontend and backend applications.

``` text
life-tracker/
│
├── apps/
│   ├── web/                         # Next.js PWA
│   │   ├── public/
│   │   │   ├── icons/
│   │   │   ├── manifest.json
│   │   │   └── images/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── (auth)/
│   │   │   │   ├── (dashboard)/
│   │   │   │   │   ├── dashboard/
│   │   │   │   │   ├── transactions/
│   │   │   │   │   ├── income/
│   │   │   │   │   ├── expenses/
│   │   │   │   │   ├── wallets/
│   │   │   │   │   ├── budgets/
│   │   │   │   │   ├── savings/
│   │   │   │   │   ├── debts/
│   │   │   │   │   ├── bills/
│   │   │   │   │   ├── reports/
│   │   │   │   │   └── settings/
│   │   │   │   ├── offline/
│   │   │   │   ├── layout.tsx
│   │   │   │   └── globals.css
│   │   │   ├── components/
│   │   │   │   ├── ui/
│   │   │   │   ├── layout/
│   │   │   │   ├── charts/
│   │   │   │   └── shared/
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── transactions/
│   │   │   │   ├── wallets/
│   │   │   │   ├── budgets/
│   │   │   │   ├── savings/
│   │   │   │   ├── debts/
│   │   │   │   └── bills/
│   │   │   ├── lib/
│   │   │   ├── hooks/
│   │   │   ├── stores/
│   │   │   ├── services/
│   │   │   ├── offline/
│   │   │   │   ├── database.ts
│   │   │   │   ├── outbox.ts
│   │   │   │   ├── sync-engine.ts
│   │   │   │   └── conflict-resolver.ts
│   │   │   └── types/
│   │   ├── next.config.ts
│   │   └── package.json
│   │
│   └── api/                         # NestJS backend
│       ├── src/
│       │   ├── main.ts
│       │   ├── app.module.ts
│       │   ├── common/
│       │   │   ├── decorators/
│       │   │   ├── guards/
│       │   │   ├── filters/
│       │   │   ├── interceptors/
│       │   │   ├── pipes/
│       │   │   ├── middleware/
│       │   │   └── utils/
│       │   ├── config/
│       │   ├── database/
│       │   │   ├── database.module.ts
│       │   │   └── mongoose.config.ts
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── users/
│       │   │   ├── transactions/
│       │   │   ├── wallets/
│       │   │   ├── categories/
│       │   │   ├── budgets/
│       │   │   ├── savings/
│       │   │   ├── debts/
│       │   │   ├── bills/
│       │   │   ├── recurring/
│       │   │   ├── reports/
│       │   │   ├── notifications/
│       │   │   ├── sync/
│       │   │   └── audit-logs/
│       │   ├── jobs/
│       │   └── health/
│       ├── test/
│       └── package.json
│
├── packages/
│   ├── shared-types/
│   ├── validation/
│   └── constants/
│
├── docs/
│   ├── PRD.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── OFFLINE-SYNC.md
│   └── SECURITY.md
│
├── .gitignore
├── package.json
└── README.md
```

Frontend and backend must not share business logic. Shared packages
should be limited to API contracts, types, enums, constants, and
compatible validation definitions.

------------------------------------------------------------------------

## 9. Security Requirements

Security is a first-class requirement because the application stores
personal financial data.

  Area             Requirement
  ---------------- --------------------------------------------------------------
  Authentication   Short-lived JWT access tokens and refresh rotation
  Password         Argon2id hashing
  Authorization    User ownership validation on every resource
  Transport        HTTPS
  Validation       Strict DTO validation and whitelisting
  XSS              Output escaping and Content Security Policy
  CSRF             CSRF protection when cookie-based authentication requires it
  CORS             Explicit origin allowlist
  Rate limiting    Login and sensitive endpoints
  Secrets          Environment variables or secret manager
  Uploads          MIME, size, and ownership validation
  Logging          Redact secrets and sensitive data
  Offline          Local cache cleanup and protection
  Sessions         Revocable refresh sessions

### 9.1 Authentication Strategy

Recommended initial settings:

-   Access token lifetime: approximately 10--15 minutes.
-   Refresh token lifetime: configurable, for example 7--30 days.
-   Rotate refresh tokens on use.
-   Store refresh-token hashes server-side.
-   Use `HttpOnly`, `Secure`, and appropriate `SameSite` cookie
    settings.
-   Apply CSRF protection where required by the cookie and deployment
    model.
-   Never store authentication tokens in localStorage or IndexedDB.

### 9.2 Financial Security Rules

1.  Never trust wallet balances sent by the frontend.
2.  Never accept a client-supplied `userId` as proof of ownership.
3.  Validate ownership of wallet, category, debt, bill, and other
    referenced documents.
4.  Use MongoDB sessions for multi-document financial mutations.
5.  Make offline sync and bill-payment operations idempotent.
6.  Maintain audit history for financial changes.
7.  Do not log passwords, tokens, or unnecessary financial payloads.
8.  Restrict file uploads to safe file types and sizes.
9.  Protect account deletion and password changes with re-authentication
    where appropriate.

Example ownership-scoped query:

``` typescript
async findTransaction(
  transactionId: string,
  userId: string,
) {
  const transaction = await this.transactionModel.findOne({
    _id: transactionId,
    userId,
    status: 'POSTED',
  });

  if (!transaction) {
    throw new NotFoundException('Transaction not found');
  }

  return transaction;
}
```

------------------------------------------------------------------------

## 10. Non-Functional Requirements

  Requirement        Initial target
  ------------------ ------------------------------------------
  API availability   99.5% target
  Common API reads   p95 under 500 ms under expected load
  Dashboard          p95 under 1 second for normal datasets
  Pagination         Server-side pagination
  Offline            Core transaction flows usable offline
  Data integrity     No duplicate sync mutations
  Security           OWASP-aligned controls
  Responsive UI      320px--1920px
  Accessibility      WCAG 2.2 AA target
  Testing            Critical financial flows covered
  Backup             Automated database backup
  Monitoring         API errors, latency, and database health

These are engineering targets, not guarantees. Validate them using
representative datasets and production-like load tests.

------------------------------------------------------------------------

## 11. Financial Business Logic

### 11.1 Wallet Balance Example

Opening wallet balance: ৳10,000.

  Operation         Amount   Resulting balance
  -------------- --------- -------------------
  Opening              ---             ৳10,000
  Income           +৳5,000             ৳15,000
  Expense          -৳2,000             ৳13,000
  Transfer out     -৳1,000             ৳12,000
  Transfer in        +৳500             ৳12,500

A transfer affects two wallets but is not income or expense.

### 11.2 Financial Summary

``` text
Total Income = Sum of posted income transactions

Total Expense = Sum of posted expense transactions

Net Savings = Total Income - Total Expense

Total Balance = Sum of active wallet balances
```

Net savings and the balance of savings goals are different concepts.

### 11.3 Budget Calculation

``` text
Budget Usage (%) =
  (Eligible Expenses / Budget Amount) * 100

Remaining Budget =
  Budget Amount - Eligible Expenses
```

Example:

``` text
Monthly Budget = ৳10,000
Total Expense  = ৳7,000
Budget Usage   = 70%
Remaining      = ৳3,000
```

### 11.4 Debt Calculation

``` text
Outstanding Principal =
  Principal Amount - Principal Repaid
```

Interest and fees must be tracked separately.

### 11.5 Accounting Rules

-   Transfers are not income or expenses.
-   Savings contributions are transfers plus goal records, not expenses.
-   Borrowing and lending principal are not ordinary income or expenses.
-   Debt repayment must separate principal from interest and fees.
-   Bill payment creates one linked expense transaction.
-   Recurring generation must be idempotent.
-   Voided transactions must be excluded from financial summaries and
    must have their wallet effects reversed.

------------------------------------------------------------------------

## 12. Testing Strategy

  -----------------------------------------------------------------------
  Test type               Tools                   Coverage
  ----------------------- ----------------------- -----------------------
  Unit                    Jest                    Services and
                                                  calculations

  Integration             Jest + replica-set      Database mutations
                          MongoDB test            
                          environment             

  API                     Supertest               REST endpoints

  E2E                     Playwright              Complete user journeys

  PWA                     Playwright and browser  Offline behavior
                          tooling                 

  Security                OWASP ZAP and manual    Common vulnerabilities
                          review                  

  Load                    k6                      API performance
  -----------------------------------------------------------------------

### Critical Test Scenarios

-   Replaying the same sync mutation does not create a duplicate.
-   A failed transfer does not partially update wallet balances.
-   One user cannot access another user's transaction.
-   Insufficient balance follows the configured wallet policy.
-   A bill cannot be paid twice for the same occurrence.
-   Savings contributions keep wallet and goal balances consistent.
-   Offline transactions synchronize without duplicate effects.
-   Concurrent updates cannot silently corrupt balances.
-   Voided transactions are excluded from reports.
-   Refresh-token reuse is detected and handled.
-   Account deletion follows the documented retention and deletion
    policy.

------------------------------------------------------------------------

## 13. Development Roadmap

Indicative schedule for one developer. Actual duration depends on
implementation depth, testing, and design scope.

  -----------------------------------------------------------------------
  Phase                   Timeline                Deliverables
  ----------------------- ----------------------- -----------------------
  1\. Foundation          Week 1                  Monorepo, Next.js,
                                                  NestJS, MongoDB,
                                                  config, Swagger,
                                                  logging

  2\. Authentication      Week 2                  User schema,
                                                  registration,
                                                  verification, login,
                                                  sessions, wallets,
                                                  categories

  3\. Core transactions   Weeks 3--4              Income, expenses,
                                                  transfers, history,
                                                  filters, dashboard,
                                                  balance consistency

  4\. Budget and savings  Week 5                  Budgets, alerts,
                                                  savings goals and
                                                  contributions

  5\. Debts and bills     Week 6                  Borrowing, lending,
                                                  repayments, bills,
                                                  recurring rules

  6\. Analytics           Week 7                  Aggregation pipelines,
                                                  reports, charts,
                                                  exports

  7\. Offline PWA         Weeks 8--9              Manifest, service
                                                  worker, IndexedDB,
                                                  outbox, sync, conflict
                                                  handling

  8\. Production release  Week 10                 Automated tests,
                                                  security review,
                                                  performance tests,
                                                  backups, monitoring,
                                                  deployment
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 14. Deployment Architecture

Recommended initial deployment:

``` text
Users
  |
  v
lifetracker.yourdomain.com
  |
  v
Vercel (Next.js PWA)
  |
  | HTTPS REST API
  v
api.yourdomain.com
  |
  v
Railway or VPS (NestJS)
  |
  v
MongoDB Atlas (replica set)

Supporting services:
- Cloudinary: attachments
- Email provider: verification and password reset
- Web Push: notifications
```

### 14.1 Frontend Environment

`.env.local`:

``` env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1
```

### 14.2 Backend Environment

`.env`:

``` env
NODE_ENV=production
PORT=5000

MONGODB_URI=

JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=

FRONTEND_URL=https://lifetracker.yourdomain.com

SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

WEB_PUSH_PUBLIC_KEY=
WEB_PUSH_PRIVATE_KEY=
```

Never commit secrets to Git. Use deployment secret management and
separate credentials for development, testing, and production.

------------------------------------------------------------------------

## 15. MVP Acceptance Criteria

The first production release is acceptable when:

-   [ ] Users can register, verify email, log in, and log out.
-   [ ] Users can create and manage multiple wallets.
-   [ ] Users can create, update, view, and void income, expense, and
    transfer transactions.
-   [ ] Wallet balances remain correct after every financial mutation.
-   [ ] Users can create budgets and view progress.
-   [ ] Users can create savings goals and contributions.
-   [ ] Users can track borrowed money, lent money, and repayments.
-   [ ] Users can create bills, reminders, and payment records.
-   [ ] Users can view monthly income, expense, and category reports.
-   [ ] Users can create transactions while offline.
-   [ ] Pending transactions synchronize without duplicate effects.
-   [ ] Users cannot access another user's financial data.
-   [ ] Database backup and restore procedures have been tested.
-   [ ] Critical financial business logic has automated test coverage.

------------------------------------------------------------------------

## 16. Final Architecture Decisions

  Area               Final recommendation
  ------------------ ------------------------------------------
  Architecture       Modular monolith
  Frontend           Next.js App Router
  Backend            NestJS
  Database           MongoDB replica set
  ODM                Mongoose
  API                REST + Swagger
  Authentication     JWT + refresh-token rotation
  Password hashing   Argon2id
  Money storage      BSON Int64 / integer poisha
  Offline storage    IndexedDB
  Offline sync       Outbox + idempotency + conflict handling
  State management   Zustand + TanStack Query
  PWA                Serwist or Workbox
  Testing            Jest + Supertest + Playwright
  Deployment         Vercel + Railway/VPS + MongoDB Atlas

------------------------------------------------------------------------

## 17. Development Principles

1.  **Database first:** Understand schemas, indexes, and relationships
    before implementing dependent APIs.
2.  **Business logic separation:** Keep controllers thin and services
    responsible for business rules.
3.  **Financial integrity:** Never commit partially applied financial
    mutations.
4.  **Offline-first planning:** Design offline behavior into the
    architecture from the beginning.
5.  **Security first:** Every protected endpoint must authenticate the
    user and validate ownership.
6.  **Test critical logic:** Prioritize wallet transfers, balance
    changes, savings, debt repayment, bill payments, and
    synchronization.
7.  **Documentation:** Maintain API, database, security, and
    architectural documentation.
8.  **Incremental delivery:** Complete and test one dependency layer
    before moving to the next.

------------------------------------------------------------------------

## 18. Immediate Implementation Order

Start with the foundation rather than implementing all features
simultaneously.

### First Sprint

1.  Initialize the monorepo.
2.  Initialize the Next.js application.
3.  Initialize the NestJS application.
4.  Configure MongoDB replica-set connectivity.
5.  Configure Mongoose.
6.  Implement global validation and exception handling.
7.  Integrate Swagger.
8.  Configure environment validation.
9.  Add a health-check endpoint.
10. Implement the initial User schema and authentication.

**First milestone:** A working Next.js PWA connected to a properly
structured NestJS API and MongoDB database, with secure email/password
authentication.

### Recommended dependency order

``` text
Authentication
     |
Database foundation
     |
Wallets
     |
Categories
     |
Transactions
     |
     +---- Budgets
     +---- Savings
     +---- Debts
     +---- Bills
     |
Reports and Analytics
     |
Offline synchronization
     |
Production hardening
```

This order ensures that dependent modules are built on a consistent
transaction and wallet foundation.

------------------------------------------------------------------------

**Project vision:** Life Tracker should be simple to use as an everyday
expense tracker, while remaining maintainable, secure, offline-capable,
and financially reliable at the engineering level.
