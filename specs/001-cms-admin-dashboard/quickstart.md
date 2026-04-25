# Quickstart: CMS Admin Dashboard

**Branch**: `001-cms-admin-dashboard` | **Date**: 2026-04-26

This guide walks through bootstrapping the Nx workspace and getting the admin dashboard
(backend + frontend) running locally end-to-end.

---

## Prerequisites

- Bun ≥ 1.1 installed (`bun --version`)
- Docker + docker-compose installed and running
- Git configured

---

## Step 1 — Bootstrap the Nx Workspace

```bash
# Create workspace (if not already done)
bunx create-nx-workspace@latest cocms --preset=apps --pm=bun

cd cocms
```

---

## Step 2 — Generate the Admin Apps

```bash
# Backend — NestJS admin API
bunx nx g @nx/nest:app admin-api --directory=apps/admin-api

# Frontend — React admin dashboard
bunx nx g @nx/react:app admin-app --directory=apps/admin-app --routing=true --style=css
```

Verify `apps/admin-api/project.json` and `apps/admin-app/project.json` are generated correctly.

---

## Step 3 — Start Infrastructure (Docker)

```bash
# Start PostgreSQL + Redis
docker-compose up -d
```

Minimum `docker-compose.yml`:

```yaml
services:
  postgres:
    image: postgres:18-alpine
    environment:
      POSTGRES_DB: cocms_dev
      POSTGRES_USER: cocms
      POSTGRES_PASSWORD: cocms_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

---

## Step 4 — Configure admin-api Environment

Create `apps/admin-api/.env` (development only — never commit):

```dotenv
DATABASE_URL=postgres://cocms:cocms_password@localhost:5432/cocms_dev
REDIS_URL=redis://localhost:6379
JWT_SECRET=change_me_in_production
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_SECRET=change_me_in_production
REFRESH_TOKEN_EXPIRES_IN=7d
UPLOAD_DIR=uploads
CORS_ORIGIN=http://localhost:4200
NODE_ENV=development
```

---

## Step 5 — Install Dependencies

```bash
# Install all packages at workspace root
bun install

# Add backend-specific packages to admin-api
bun add --cwd apps/admin-api \
  @nestjs/typeorm typeorm pg \
  @nestjs/config @nestjs/jwt @nestjs/passport @nestjs/schedule @nestjs/throttler \
  passport passport-local passport-jwt \
  nestjs-pino pino-http \
  class-validator class-transformer \
  bcryptjs slugify multer \
  @types/passport-local @types/passport-jwt @types/bcryptjs @types/multer

# Add frontend-specific packages to admin-app
bun add --cwd apps/admin-app \
  @tanstack/react-query react-router-dom \
  @tiptap/react @tiptap/starter-kit @tiptap/extension-link
```

---

## Step 6 — Run TypeORM Migration

```bash
# Generate initial migration (after entities are created)
bunx nx run admin-api:migration:generate --name=InitialSchema

# Run migrations
bunx nx run admin-api:migration:run
```

---

## Step 7 — Start Both Apps

```bash
# Start admin-api (NestJS, port 3000)
bunx nx serve admin-api

# In a second terminal — Start admin-app (React, port 4200)
bunx nx serve admin-app
```

Open `http://localhost:4200` in a browser.

---

## Step 8 — Seed Initial Super Admin

```bash
bunx nx run admin-api:seed
```

This creates the first Super Admin account:
- Email: `superadmin@cocms.local`
- Password: `ChangeMe123!`

**Change the password immediately after first login.**

---

## Verification Checklist

- [ ] `docker ps` shows `postgres` and `redis` containers running
- [ ] `bunx nx run admin-api:migration:run` completes without errors
- [ ] `bunx nx serve admin-api` starts on port 3000 and logs `Application is running on: http://localhost:3000/v1`
- [ ] `bunx nx serve admin-app` starts on port 4200 and shows the login page
- [ ] Login with seeded Super Admin credentials succeeds
- [ ] Posts list page loads with 0 posts
- [ ] Media library page loads empty
- [ ] `bunx nx test admin-api` passes all tests
- [ ] `bunx nx test admin-app` passes all tests
