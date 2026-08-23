# Node.js Auth Boilerplate

Industry-standard Express boilerplate with PostgreSQL, Redis, Pino logging,
and JWT-based authentication.

## Stack

- **Express** — HTTP framework
- **PostgreSQL** (`pg`) — connection pool + query/transaction helpers
- **Redis** (`ioredis`) — refresh-token store and access-token blacklist
- **Pino** (`pino` + `pino-http`) — structured, redacted request logging
- **JWT** (`jsonwebtoken`) — access + refresh tokens
- **bcryptjs** — password hashing
- **zod** — env and request validation
- **helmet**, **cors**, **compression**, **express-rate-limit** — baseline hardening

## Project layout

```
server/
  src/
    config/          env loading + validation (zod)
    db/              pg pool, transaction helper, users repository, migrations
    lib/              logger (pino), redis client
    middleware/       auth, validation, rate limiting, error handling
    controllers/      request/response glue
    services/         business logic
    validators/        zod schemas
    routes/           route definitions
    app.js            express app assembly
    server.js         entrypoint + graceful shutdown
```

## Setup

```bash
cd server
cp .env.example .env   # fill in real secrets
npm install
npm run migrate        # creates the users table
npm run dev
```

## API

All routes are mounted under `/api/v1`.

| Method | Path                | Auth       | Description                       |
|--------|----------------------|------------|------------------------------------|
| GET    | `/health`            | none       | Postgres/Redis health check        |
| POST   | `/auth/register`     | none       | Create an account                  |
| POST   | `/auth/login`        | rate-limited | Log in, returns access+refresh tokens |
| POST   | `/auth/refresh`      | none       | Exchange a refresh token for a new pair |
| POST   | `/auth/logout`       | Bearer     | Revoke the current tokens          |
| GET    | `/auth/me`           | Bearer     | Return the authenticated user      |

### Login example

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"correct-horse-battery"}'
```

Response:

```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "email": "user@example.com" },
    "accessToken": "...",
    "refreshToken": "..."
  }
}
```

Send the access token on subsequent requests as `Authorization: Bearer <token>`.

## Design notes

- Access tokens are short-lived JWTs verified statelessly, then checked
  against a Redis blacklist so `logout` can revoke them immediately.
- Refresh tokens are JWTs whose `jti` is tracked in Redis, so a single
  refresh token can be revoked without invalidating every session.
- All errors funnel through `ApiError` and a single `errorHandler`, which
  hides internal error details in production.
- `asyncHandler` wraps async route handlers so rejected promises reach the
  error middleware instead of crashing the process.
- Pino redacts `password`, tokens, and the `Authorization`/`Cookie` headers
  from logs by default.
