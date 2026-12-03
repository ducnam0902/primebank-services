# PrimeBank Services

A backend for a simplified retail banking system, built with **NestJS**, **Prisma** and **PostgreSQL**.

PrimeBank is a **portfolio project** (not intended for real use). The goal was to model the core of a banking backend as realistically as possible: customer onboarding, payment accounts, a double-entry-style ledger, and OTP-confirmed internal transfers that are safe to retry.

> **Status:** Core backend complete (auth, accounts, ledger, deposits, transfers). Cards and a frontend are intentionally out of scope for now — see [Roadmap](#roadmap).

---

## Features

**Authentication & security**
- Register with customer profile, verify email with a one-time password (OTP)
- Login with a short-lived JWT access token and a rotating refresh token (refresh token stored as a hash)
- Account lockout after repeated wrong passwords (default: 5 attempts → locked 15 minutes)
- Forgot / reset password via OTP
- Role-based access control (`CUSTOMER`, `ADMIN`)
- Rate limiting on sensitive endpoints, `helmet`, strict request validation (unknown fields rejected)
- Passwords hashed with Argon2; OTPs stored only as HMAC hashes, with expiry, attempt limits, resend cooldown and hourly issue limits

**Accounts**
- A payment account (VND) is opened automatically after the customer verifies their email
- Account numbers are 13 digits with a Luhn check digit
- List accounts, view account detail and balance, look up an account by number (to confirm the recipient before transferring)
- Account statement (ledger history) per account

**Ledger & deposits**
- Every balance change is recorded as a ledger entry (`DEPOSIT`, `TRANSFER_OUT`, `TRANSFER_IN`) with the balance after the entry
- Admin-only deposits, protected by an `Idempotency-Key` so a retried request cannot credit twice

**Internal transfers**
- Two-step flow: create a pending transfer, then confirm it with an OTP sent by email
- Idempotent creation via the `Idempotency-Key` header (UUID v4)
- Resend OTP for a pending transfer (with per-transfer and per-hour limits)
- Transfer limits: min 1,000 VND, max 500,000,000 VND per transfer, 1,000,000,000 VND per day
- Insufficient-funds and inactive-account checks; transfer history (sent and received) with pagination

---

## Tech stack

| Area | Choice |
|---|---|
| Framework | NestJS 11 (TypeScript) |
| Database | PostgreSQL with Prisma 7 (`@prisma/adapter-pg`) |
| Auth | Passport JWT, Argon2, cookie-based refresh token |
| Validation | `class-validator` / `class-transformer`, Joi for env config |
| Email | Resend (or a `log` driver for local development) |
| API docs | Swagger (OpenAPI) |
| Tooling | ESLint, Prettier, Husky, lint-staged, Jest |

---

## Design highlights

- **Ledger as the source of truth.** Balances change only by posting ledger entries, and each entry stores `balanceAfter`, so any statement can be audited.
- **Atomic transfers.** Executing a transfer happens inside a single database transaction: the transfer is claimed from `PENDING`, then the debit and credit entries are posted. A transfer that is not pending cannot be executed again.
- **Deadlock avoidance.** The two ledger legs are posted in a deterministic order (sorted by account id), so two opposite transfers between the same accounts do not block each other.
- **Idempotency.** `POST /transfers` and `POST /admin/deposits` require an `Idempotency-Key`; replaying the same key returns the original result instead of creating a second one.
- **Money as decimals.** Amounts are stored as `Decimal(19, 2)`, never floating point.
- **Defense in depth on OTP.** Hashed with a server-side secret, short TTL, limited attempts, resend cooldown, and separate limits for transfer OTPs.

---

## API overview

Base path: `/api/v1`. Interactive docs (non-production only): **`/api/v1/docs`**.

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/auth/register` | public | Register a user and customer profile |
| POST | `/auth/verify-email` | public | Verify email with OTP (also opens the payment account) |
| POST | `/auth/resend-verification` | public | Resend the verification OTP |
| POST | `/auth/login` | public | Login (access token + refresh cookie) |
| GET | `/auth/me` | any | Current user |
| POST | `/auth/refresh` | any | Rotate the refresh token |
| POST | `/auth/logout` | any | Logout |
| POST | `/auth/forgot-password` | public | Send a password reset OTP |
| POST | `/auth/reset-password` | public | Reset the password with the OTP |
| GET | `/accounts` | customer | List my accounts |
| GET | `/accounts/:id` | customer | Account detail and balance |
| GET | `/accounts/lookup/:accountNumber` | customer | Look up a recipient account |
| GET | `/accounts/:id/statement` | customer | Account statement (paginated) |
| POST | `/transfers` | customer | Create a pending transfer (`Idempotency-Key` required) |
| POST | `/transfers/:id/confirm` | customer | Confirm a transfer with the OTP |
| POST | `/transfers/:id/resend-otp` | customer | Resend the transfer OTP |
| GET | `/transfers` | customer | My sent and received transfers |
| GET | `/transfers/:id` | customer | Transfer detail |
| POST | `/admin/deposits` | admin | Deposit money into an account (`Idempotency-Key` required) |
| GET / PATCH | `/users`, `/users/:id` | admin | User management |

---

## Data model

`User` 1—1 `Customer` 1—N `Account` 1—N `LedgerEntry`; `Transfer` links a source account, a destination account and its ledger entries; `Otp` and `RefreshToken` belong to a user (an OTP can also be tied to a transfer).

Main enums: `UserStatus` (`PENDING_VERIFICATION`, `ACTIVE`, `LOCKED`), `Role`, `AccountStatus`, `TransferStatus` (`PENDING`, `COMPLETED`, `FAILED`), `LedgerEntryType`, `OtpPurpose` (`EMAIL_VERIFICATION`, `PASSWORD_RESET`, `TRANSFER_CONFIRMATION`). See [`prisma/schema.prisma`](prisma/schema.prisma).

---

## Getting started

### Prerequisites
- Node.js 20+
- PostgreSQL

### Setup

```bash
git clone https://github.com/ducnam0902/primebank-services.git
cd primebank-services
npm install

cp .env.example .env
# edit .env: DATABASE_URL, DIRECT_URL, JWT_ACCESS_SECRET, OTP_HMAC_SECRET, ...

npx prisma migrate deploy
npm run start:dev
```

The API runs at `http://localhost:3000/api/v1` and Swagger at `http://localhost:3000/api/v1/docs`.

### Environment variables

See [`.env.example`](.env.example). The important ones:

| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DIRECT_URL` | PostgreSQL connection strings |
| `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES_IN` | Access token signing and lifetime |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh token lifetime |
| `OTP_HMAC_SECRET` | Secret (32+ chars) used to hash OTPs |
| `OTP_TTL_SECONDS`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_COOLDOWN_SECONDS` | OTP rules |
| `LOGIN_MAX_FAILED_ATTEMPTS`, `LOGIN_LOCK_MINUTES` | Lockout rules |
| `MAIL_DRIVER` | `log` prints emails to the console (local development); use the Resend driver in production |

> With `MAIL_DRIVER=log`, OTPs are printed in the server console instead of being emailed — convenient for trying the flow locally.

---

## Try it out

1. `POST /auth/register`, then `POST /auth/verify-email` with the OTP from the console. A payment account is opened automatically.
2. `POST /auth/login` and authorize in Swagger with the access token.
3. Make an admin user: [FILL IN — e.g. set `role = 'ADMIN'` on a verified user in the database], log in as that user and call `POST /admin/deposits` to fund an account.
4. Register a second customer, then use `GET /accounts/lookup/:accountNumber` to find their account.
5. `POST /transfers` (with an `Idempotency-Key` header) → read the OTP from the console → `POST /transfers/:id/confirm`.
6. Check `GET /accounts/:id/statement` and `GET /transfers`.

---

## Scripts

| Command | Description |
|---|---|
| `npm run start:dev` | Run in watch mode |
| `npm run build` / `npm run start:prod` | Build and run for production |
| `npm run lint` / `npm run format` | Lint and format |
| `npm test` / `npm run test:e2e` | Unit / end-to-end tests |

---

## Project structure

```
src/
  auth/        registration, login, tokens, OTP, password flows
  customers/   customer profiles
  users/       user management (admin)
  accounts/    accounts, ledger service, statements
  transfers/   transfer creation, OTP confirmation, history, limits
  admin/       admin deposits
  common/      guards, decorators, exceptions, shared DTOs, swagger setup
  config/      typed configuration and env validation
prisma/        schema and migrations
```

---

## Testing

[FILL IN — current state of tests, e.g. "Automated tests are minimal; the main flows were verified manually through Swagger."]

---

## Roadmap

Out of scope for this version, planned for later:
- Cards
- Frontend (customer app / web admin)
- More automated tests (transfer edge cases, concurrency)

---

## License

[FILL IN — e.g. MIT, or "For portfolio and learning purposes only."]