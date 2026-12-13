# Store Ratings

Users rate registered stores from 1 to 5. One login serves three roles: system administrator, normal user and store owner.

**Stack:** NestJS 11, TypeORM, PostgreSQL 16, React 19 (Vite), TypeScript.

## Run it

You need Node.js 22+ and PostgreSQL 14+ (or Docker: `docker compose up -d`).

```bash
# 1. Database (skip if you used Docker)
createdb store_ratings
createdb store_ratings_test   # only needed for tests

# 2. Backend
cd backend
npm ci
cp .env.example .env          # set DATABASE_URL and JWT_SECRET
npm run db:migrate
npm run db:seed               # optional demo data
npm run start:dev             # http://localhost:3000

# 3. Frontend, in a second terminal
cd frontend
npm ci
npm run dev                   # open http://localhost:5173
```

To run as a single server, build both and open http://localhost:3000:

```bash
(cd frontend && npm run build) && (cd backend && npm run build && npm start)
```

### Demo accounts

Created by `db:seed`. All use the password `Password@123`.

| Role | Email |
| --- | --- |
| Administrator | admin@example.com |
| Store owner | owner1@example.com, owner2@example.com |
| Normal user | user1@example.com, user2@example.com |

The seed is for local demos only. Do not run it on a public deployment.

## Tests

```bash
cd backend && npm test
```

36 API tests run against a real PostgreSQL database (`TEST_DATABASE_URL`, default `store_ratings_test`). **The tests erase that database**, so do not point it at real data. They cover validation boundaries, role access, rating submit and modify, filtering, sorting, pagination, password change and database constraints.

## API

All routes start with `/api`.

| Method and path | Who | Purpose |
| --- | --- | --- |
| POST `/auth/signup`, `/auth/login`, `/auth/logout` | anyone | Sign up, log in, log out |
| GET `/auth/me` | signed in | Current user |
| PATCH `/auth/password` | signed in | Change password |
| GET `/admin/stats` | admin | Totals |
| GET, POST `/admin/users`; GET `/admin/users/:id` | admin | List, add, view users |
| GET, POST `/admin/stores` | admin | List, add stores |
| GET `/admin/owners/available` | admin | Owners without a store |
| GET `/stores` | normal user | Search stores |
| PUT `/stores/:id/rating` | normal user | Submit or change a rating |
| GET `/owner/dashboard` | store owner | Average and raters |

Lists accept `sortBy`, `order`, `page`, `limit` and field filters such as `name` or `address`.

## Database

```
users   (id, name, email, password_hash, address, role, token_version, created_at, updated_at)
stores  (id, name, email, address, owner_id -> users, created_at, updated_at)
ratings (id, user_id -> users, store_id -> stores, value, created_at, updated_at)
```

- Unique `(user_id, store_id)` gives one rating per user per store. Changing it is an upsert.
- `CHECK` constraints enforce the 1 to 5 range and name length even if the API is bypassed.
- Emails are unique regardless of letter case.
- Averages are calculated from `ratings` when read, so they cannot drift.
- Schema changes go through migrations; `synchronize` is off.

## Security

- Passwords are hashed with bcrypt.
- The session is a JWT in an `HttpOnly`, `SameSite=Strict` cookie, not in `localStorage`. Set `COOKIE_SECURE=true` behind HTTPS.
- Every route needs a session unless marked public, and roles are checked on the server.
- Changing a password signs out other sessions.
- Login, sign-up and password change are rate limited.
- Unknown request fields are rejected, so sign-up cannot choose a role.

## Assumptions

The brief leaves these open:

- The administrator can also create **Store Owner** accounts, since no other way to create one is described.
- A store has at most one owner and an owner at most one store. The owner is optional.
- Account names are required but have no length limit; store names remain 20 to 60 characters.
- The admin user list includes store owners, so they can be filtered and viewed.
- Only normal users can rate.
- Editing and deleting users or stores is not in the brief and is not built.
