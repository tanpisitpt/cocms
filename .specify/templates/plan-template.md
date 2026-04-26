# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]
**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: TypeScript 5.x (strict mode) — frontend and backend
**Primary Dependencies**: See constitution Technology Stack section
**Storage**: PostgreSQL 18 (TypeORM migrations only) + Redis 7+ (HTTP cache)
**Testing**: Vitest + RTL (frontend), Jest (NestJS), Playwright (E2E)
**Target Platform**: Docker + docker-compose; CI via GitHub Actions
**Project Type**: Nx monorepo — React frontend(s) + NestJS REST API(s)
**Performance Goals**: [feature-specific — state if applicable or N/A]
**Constraints**: ≥80% test coverage; TypeScript strict; no synchronize in TypeORM
**Scale/Scope**: [feature-specific — state expected load/data volume or NEEDS CLARIFICATION]

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [ ] **Principle I — TDD**: Failing tests exist (or are planned in tasks.md) before any implementation task.
- [ ] **Principle II — Scaffold-First**: All new files will be generated via `bunx nx generate`. No manual file creation.
- [ ] **Principle III — Nx Structure**: New code goes into an existing `apps/` project. Moving to `libs/` only if shared by ≥2 projects.
- [ ] **Principle IV — NestJS Boundaries**: Controllers handle only routing/DTOs; Services handle only business logic.
- [ ] **Principle V — DB Integrity**: `synchronize: false`; all schema changes via TypeORM migrations committed to git.
- [ ] **Principle VI — Security**: Auth uses JWT (access+refresh); Helmet+CORS applied; no secrets in version control.
- [ ] **Principle VII — Observability**: `nestjs-pino` configured; request logging on all HTTP endpoints.
- [ ] **Principle VIII — Dependency Management**: All `bun add` commands run from workspace root only. No `node_modules/` inside `apps/` or `libs/`.

Any MUST-level violation MUST be justified in the Complexity Tracking table below.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (Nx monorepo)
<!--
  ACTION REQUIRED: List only the projects and paths affected by this feature.
  Delete rows that do not apply. Expand with real file paths.
-->

```text
# Nx workspace root
apps/
├── user-app/src/          # React — public-facing frontend
│   ├── app/
│   │   ├── components/    # Shared UI components for this app
│   │   ├── pages/         # Route-level page components
│   │   └── hooks/         # Custom React hooks
│   └── ...
├── admin-app/src/         # React — admin dashboard frontend
│   └── ...                # (same structure as user-app)
├── user-api/src/          # NestJS — user-facing REST API
│   ├── [domain]/          # Feature module per domain
│   │   ├── [domain].module.ts
│   │   ├── [domain].controller.ts
│   │   ├── [domain].service.ts
│   │   └── dto/
│   └── ...
└── admin-api/src/         # NestJS — admin REST API
    └── ...                # (same structure as user-api)

libs/                      # ONLY if logic is shared by ≥2 projects
└── [lib-name]/src/
```

**Structure Decision**: [List the specific apps/libs affected and the new
directories or files this feature adds to each]

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., 4th project] | [current need] | [why 3 projects insufficient] |
| [e.g., Repository pattern] | [specific problem] | [why direct DB access insufficient] |
