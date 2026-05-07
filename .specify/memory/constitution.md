<!--
Sync Impact Report
==================
Version change: 1.0.2 → 1.1.0 (MINOR)
Reason: Added Principle VIII — Dependency Management (Root-Only Installation)

Added sections:
  - Core Principles > VIII. Dependency Management (Root-Only Installation)

Modified sections:
  - Technology Stack > Languages & Runtimes: added explicit root-only installation rule

Templates requiring updates:
  - .specify/templates/plan-template.md ✅ updated — added Principle VIII checkbox to Constitution Check
  - .specify/templates/spec-template.md ✅ aligned — no dependency management references
  - .specify/templates/tasks-template.md ✅ aligned — no dependency management references

Active feature artifacts updated:
  - CLAUDE.md ✅ updated — "The 'Bun' Constraint" section amended with root-only rule
  - specs/001-cms-admin-dashboard/plan.md ✅ updated — added Principle VIII checkbox

Deferred TODOs: none
-->

# CoCMS Constitution

## Core Principles

### I. Test-First Development (NON-NEGOTIABLE)

You are FORBIDDEN from writing implementation code until a failing test exists.

- **Red**: Write a failing test case based on the task requirements.
- **Green**: Write the minimum code required to pass that specific test.
- **Refactor**: Clean up the implementation while keeping the test green.

Rules:
- All NestJS services MUST have unit tests before implementation.
- All API endpoints MUST have integration tests before implementation.
- All React components with business logic MUST have unit tests before implementation.
- Critical user flows MUST have Playwright E2E tests.
- Test coverage MUST be ≥80% per project, enforced on CI.
- Run `bunx nx test <project>` after every implementation task.

**Tooling**: Vitest + React Testing Library (frontend), Jest (NestJS backend),
Playwright via `@nx/playwright` (E2E).

### II. Scaffold-First Architecture (NO "THIN AIR" FILES)

You MUST NEVER create NestJS modules, controllers, services, apps, libraries,
or React components/apps by manually creating files from scratch.

- ALWAYS use `bunx nx generate ...` for everything.
- After generating, MUST verify `tsconfig.json` paths and `project.json` targets
  match the intended architecture before adding any logic.
- Generator output is the ground truth for project file structure.

### III. Nx Monorepo Structure

The monorepo contains exactly four application projects:

| Project         | Plugin      | Role                              |
|-----------------|-------------|-----------------------------------|
| `apps/user-app` | `@nx/react` | Public-facing user frontend       |
| `apps/admin-app`| `@nx/react` | Internal admin dashboard frontend |
| `apps/user-api` | `@nx/nest`  | User-facing NestJS REST API       |
| `apps/admin-api`| `@nx/nest`  | Admin NestJS REST API             |

Rules:
- Code MUST stay in the app project by default.
- Code MUST only move to `libs/` when it is required by ≥2 projects (DRY principle).
- No premature library extraction.
- All build, test, and lint tasks MUST run via `bunx nx run <project>:<target>`
  or `bunx nx affected`.

### IV. NestJS Architectural Boundaries

- **Controller**: Strictly for routing, DTO validation, and HTTP status codes.
  No business logic whatsoever.
- **Service**: Business logic only. No direct HTTP primitives.
- **Organization**: Feature modules per domain (e.g., `UsersModule`, `AuthModule`).
- **DTOs**: All input and output shapes MUST be defined as classes with
  `class-validator` decorators.
- **Global pipe**: `ValidationPipe` MUST be applied globally with
  `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.

### V. Database & Persistence Integrity

- TypeORM `synchronize` MUST be `false` in ALL environments — dev, test, and production.
- All schema changes MUST go through TypeORM migrations. No exceptions.
- All migrations MUST be committed to version control before merging.
- PostgreSQL naming convention: **snake_case column names**, **plural table names**
  (e.g., table `users`, column `created_at`).
- No raw SQL outside of migration files.
- Redis is used exclusively for HTTP response caching. No session storage,
  no job queues until this constitution is amended.

### VI. Security & Configuration

- **Authentication**: JWT access token (15 min) + refresh token (7 days) as HttpOnly cookie.
- **Strategies**: Passport Local (email + password) and Passport JWT — both MUST be
  implemented on `user-api` and `admin-api`.
- **Middleware**: Helmet and CORS (restricted to known frontend origins) MUST be applied
  on all NestJS apps by default.
- **Configuration**: Use `@nestjs/config` with schema validation (Joi or Zod).
  - `.env` files are permitted in `development` and `test` (unit, integration, e2e) environments.
  - Production MUST use runtime-injected environment variables via CI/CD or Docker env.
  - Secrets MUST NEVER be committed to version control.

### VII. Observability

- All NestJS apps MUST use `nestjs-pino` for structured JSON logging.
- HTTP request lifecycle (method, path, status code, duration) MUST be logged
  on every endpoint.
- Log levels: `error`, `warn`, `info`, `debug`. Production default: `info`.

### VIII. Dependency Management (Root-Only Installation)

All package installations MUST be performed from the **workspace root** only.

Rules:
- `bun add <package>` MUST always be run from the monorepo root directory.
  NEVER run `bun add` from inside `apps/[project]/` or `libs/[lib]/`.
- `node_modules/` MUST only exist at the workspace root. Individual project
  directories MUST NOT have their own `node_modules/` folder.
- Individual `apps/[project]/package.json` files are permitted for Nx project
  metadata and dist-specific scripts only. They MUST NOT be the target of
  `bun add` operations.
- If a dependency is needed only by one project, it is still installed at the
  root. Workspace hoisting via Bun handles resolution automatically.
- To verify no rogue installs exist: `node_modules/` subdirectories inside
  `apps/` or `libs/` MUST be treated as a constitution violation and removed.

**Rationale**: Bun workspaces hoist all dependencies to the root `node_modules/`,
ensuring a single lock file (`bun.lock`), deterministic resolution, and no version
conflicts across projects. Per-project installs fragment the dependency graph and
undermine these guarantees.

## Technology Stack

### Languages & Runtimes

- TypeScript 5.x with **strict mode ON** across all apps and libs.
- **Bun (latest)** as the runtime for all apps — frontend and backend. Never use Node.js directly.
- Package manager: **Bun exclusively**. Never use npm or yarn.
  All commands MUST use `bun` or `bunx` (e.g., `bunx nx generate`).
- **Dependency installation**: ALWAYS run `bun add <package>` from the workspace
  root. Never from inside a project subdirectory. See Principle VIII.

### Frontend (`user-app`, `admin-app`)

- Framework: React via `@nx/react`.
- UI components: Shadcn UI.
- Server state: TanStack Query (React Query).
- Client state: React Context API — no external state library.
- Testing: Vitest + React Testing Library.
- E2E: Playwright via `@nx/playwright`.

### Backend (`user-api`, `admin-api`)

- Framework: NestJS via `@nx/nest`.
- ORM: TypeORM with PostgreSQL 18.
- Caching: Redis 7+ (HTTP response caching only).
- Auth: `@nestjs/passport` — Local + JWT strategies.
- Config: `@nestjs/config` with environment schema validation.
- Logging: `nestjs-pino`.
- API style: REST with URI versioning (`/v1/`, `/v2/`, …).

### Infrastructure

- Containerization: Docker + docker-compose for all services.
- CI/CD: GitHub Actions with `bunx nx affected` for scoped task execution.

## Development Workflow

- **Branching**: GitHub Flow — feature branches off `main`, merged via Pull Requests.
- **Branch naming**: Sequential `###-feature-name` format (e.g., `001-user-auth`),
  managed by Spec Kit's git extension.
- **PR merge gates** — both MUST pass before merge:
  1. All affected tests pass: `bunx nx affected --target=test`.
  2. No TypeScript errors: `bunx nx affected --target=typecheck` or `tsc --noEmit`.
- **Commit messages**: Conventional Commits format `type(scope): description`.
- **No force push** to `main` under any circumstances.

## Governance

- This constitution supersedes all other development practices and prior agreements.
- Any violation of a MUST-level principle requires written justification in the
  **Complexity Tracking** table in the feature's `plan.md`.
- **Amendments**: Update this file, increment the semantic version, update
  `LAST_AMENDED_DATE`, and propagate changes to affected templates.
- All PRs MUST include a constitution compliance check, enforced via the
  Constitution Check gate in `plan-template.md`.
- **Versioning policy**:
  - MAJOR: Principle removal, redefinition, or backward-incompatible governance change.
  - MINOR: New principle or section added.
  - PATCH: Clarification, wording, or non-semantic refinement.

**Version**: 1.1.0 | **Ratified**: 2026-04-25 | **Last Amended**: 2026-04-26
