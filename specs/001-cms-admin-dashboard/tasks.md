---
description: "Task list for CMS Admin Dashboard — Content, Media & User Management"
---

# Tasks: CMS Admin Dashboard — Content, Media & User Management

**Input**: Design documents from `specs/001-cms-admin-dashboard/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/api.md ✅ quickstart.md ✅

**TDD**: Constitution Principle I is NON-NEGOTIABLE. Test tasks MUST be written and
FAIL before any implementation task in the same story begins.

**Organization**: Tasks grouped by user story to enable independent delivery.

## Format: `[ID] [P?] [Story?] Description — file path`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: Maps to user story (US1–US5)
- Setup and Foundation phases have no story label

---

## Phase 1: Setup

**Purpose**: Nx workspace, app generation, infrastructure, and dependency installation.

- [x] T001 Initialize Nx workspace with Bun as package manager — `bunx create-nx-workspace@latest cocms --preset=apps --pm=bun`
- [x] T002 Generate NestJS admin API — `bunx nx g @nx/nest:app admin-api --directory=apps/admin-api`
- [x] T003 Generate React admin app — `bunx nx g @nx/react:app admin-app --directory=apps/admin-app --routing=true --style=css`
- [x] T004 [P] Create Docker Compose file with PostgreSQL 18 and Redis 7 services — `docker-compose.yml`
- [x] T005 [P] Create environment files for admin-api — `apps/admin-api/.env` and `apps/admin-api/.env.test`
- [x] T006 [P] Add all backend dependencies to admin-api — `typeorm pg @nestjs/typeorm @nestjs/config @nestjs/jwt @nestjs/passport @nestjs/schedule passport passport-local passport-jwt nestjs-pino pino-http class-validator class-transformer bcryptjs slugify multer @types/multer @types/bcryptjs @types/passport-local @types/passport-jwt`
- [x] T007 [P] Add all frontend dependencies to admin-app — `react-router-dom @tanstack/react-query @tiptap/react @tiptap/starter-kit @tiptap/extension-link` and initialise Shadcn UI via `bunx shadcn-ui@latest init`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story begins.

⚠️ **CRITICAL**: No user story work can begin until this phase is complete.

### NestJS Core Setup

- [x] T008 Configure global ValidationPipe, Helmet, CORS, and @nestjs/config in — `apps/admin-api/src/app.module.ts`
- [x] T009 [P] Create Joi env validation schema for all required environment variables — `apps/admin-api/src/config/env.validation.ts`
- [x] T010 [P] Configure TypeORM module (synchronize: false, autoLoadEntities: true) in — `apps/admin-api/src/app.module.ts`
- [x] T011 [P] Configure nestjs-pino logger with HTTP request lifecycle logging in — `apps/admin-api/src/app.module.ts`
- [x] T012 [P] Configure Redis cache module (@nestjs/cache-manager) in — `apps/admin-api/src/app.module.ts`
- [x] T013 [P] Create abstract BaseEntity with id (uuid), created_at, updated_at — `apps/admin-api/src/common/entities/base.entity.ts`
- [x] T014 [P] Create CurrentUser decorator for extracting JWT payload from request — `apps/admin-api/src/common/decorators/current-user.decorator.ts`
- [x] T015 [P] Create global HttpExceptionFilter for consistent error response shape — `apps/admin-api/src/common/filters/http-exception.filter.ts`

### Auth Module — Tests First (RED)

- [x] T016 [P] Write failing unit tests for AuthService (validateUser, login, refresh, logout) — `apps/admin-api/src/auth/auth.service.spec.ts`
- [x] T017 [P] Write failing integration tests for POST /v1/auth/login, /refresh, DELETE /v1/auth/logout, GET /v1/auth/me — `apps/admin-api/src/auth/auth.controller.spec.ts`

### Auth Module — Entities and Migrations

- [x] T018 [P] Create User entity with role enum (super_admin/admin/editor/author) and status enum — `apps/admin-api/src/users/entities/user.entity.ts`
- [x] T019 [P] Create RefreshToken entity — `apps/admin-api/src/auth/entities/refresh-token.entity.ts`
- [x] T020 Generate initial TypeORM migration for users and refresh_tokens tables — `apps/admin-api/src/migrations/<timestamp>-InitialSchema.ts`
- [x] T021 Run migration and verify users + refresh_tokens tables exist — `bunx nx run admin-api:migration:run`
- [x] T022 Create database seeder that inserts initial Super Admin user — `apps/admin-api/src/database/seeds/super-admin.seed.ts`

### Auth Module — Implementation (GREEN)

- [x] T023 Generate AuthModule scaffold — `bunx nx g @nx/nest:module auth --project=admin-api --directory=src/auth`
- [x] T024 Implement LocalStrategy (validates email + password via bcrypt) — `apps/admin-api/src/auth/strategies/local.strategy.ts`
- [x] T025 Implement JwtStrategy (validates Bearer token, returns user payload) — `apps/admin-api/src/auth/strategies/jwt.strategy.ts`
- [x] T026 [P] Create JwtAuthGuard extending AuthGuard('jwt') — `apps/admin-api/src/auth/guards/jwt-auth.guard.ts`
- [x] T027 [P] Create @Roles() decorator and RolesGuard implementing CanActivate — `apps/admin-api/src/auth/guards/roles.guard.ts` and `apps/admin-api/src/auth/decorators/roles.decorator.ts`
- [x] T028 Implement AuthService (validateUser, login with refresh token rotation, refresh, logout with token revocation) — `apps/admin-api/src/auth/auth.service.ts`
- [x] T029 Implement AuthController with POST /v1/auth/login, POST /v1/auth/refresh, DELETE /v1/auth/logout, GET /v1/auth/me — `apps/admin-api/src/auth/auth.controller.ts`
- [x] T030 Create LoginDto and AuthResponseDto with class-validator decorators — `apps/admin-api/src/auth/dto/`

### React Admin App Core Setup

- [x] T031 [P] Configure React Router v6 with all route definitions and lazy-loaded pages — `apps/admin-app/src/app/router.tsx`
- [x] T032 [P] Create AuthContext storing access token + current user, with login/logout actions — `apps/admin-app/src/app/contexts/auth.context.tsx`
- [x] T033 [P] Create ProtectedRoute component that redirects unauthenticated users to /login — `apps/admin-app/src/app/components/protected-route/protected-route.tsx`
- [x] T034 [P] Configure TanStack Query client with default staleTime and error handling — `apps/admin-app/src/app/app.tsx`
- [x] T035 [P] Create axios instance with JWT interceptor (adds Authorization header, handles 401 refresh) — `apps/admin-app/src/app/api/http-client.ts`
- [x] T036 [P] Write failing tests for LoginPage (renders form, submits, shows error) — `apps/admin-app/src/app/pages/login/login.page.spec.tsx`
- [x] T037 Implement Login page with email/password form and React Query mutation — `apps/admin-app/src/app/pages/login/login.page.tsx`
- [x] T038 Create auth API client (login, refresh, logout, me) — `apps/admin-app/src/app/api/auth.api.ts`
- [x] T039 Implement admin layout shell with sidebar navigation (Posts, Pages, Categories, Tags, Media, Users) using Shadcn UI — `apps/admin-app/src/app/components/layout/admin-layout.tsx`

**Checkpoint**: Foundation complete — login works, JWT auth flows end-to-end, layout shell renders.

---

## Phase 3: User Story 1 — Post Management (Priority: P1) 🎯 MVP

**Goal**: Admin can create, edit, publish, schedule, and delete posts with categories, tags, and status control.

**Independent Test**: A logged-in Admin creates a post with title, content, category, and tag, publishes it, edits it, then deletes it — the categories and tags still exist.

### Tests for User Story 1 (RED) ⚠️ Write these FIRST — ensure they FAIL

- [x] T040 [P] [US1] Write failing unit tests for PostsService (create, findAll with filters, findOne, update, remove, slug uniqueness, Author ownership) — `apps/admin-api/src/posts/posts.service.spec.ts`
- [x] T041 [P] [US1] Write failing integration tests for GET/POST /v1/posts and GET/PATCH/DELETE /v1/posts/:id — `apps/admin-api/src/posts/posts.controller.spec.ts`
- [x] T042 [P] [US1] Write failing tests for PostsListPage (renders list, filters, delete confirmation) — `apps/admin-app/src/app/pages/posts/posts-list.page.spec.tsx`
- [x] T043 [P] [US1] Write failing tests for PostEditorPage (renders form, submits create, submits update) — `apps/admin-app/src/app/pages/posts/post-editor.page.spec.tsx`

### Implementation for User Story 1 (GREEN)

- [x] T044 [P] [US1] Create Post entity with all columns from data-model.md including many-to-many relations to categories and tags — `apps/admin-api/src/posts/entities/post.entity.ts`
- [x] T045 [US1] Create TypeORM migration for posts, post_categories, post_tags tables (featured_image_id as plain uuid nullable — FK added in US5) — `apps/admin-api/src/migrations/<timestamp>-Posts.ts`
- [x] T046 [US1] Run migration — `bunx nx run admin-api:migration-run`
- [x] T047 [US1] Generate PostsModule scaffold — `bunx nx g @nx/nest:module posts --project=admin-api --directory=src/posts`
- [x] T048 [P] [US1] Create CreatePostDto and UpdatePostDto with class-validator constraints — `apps/admin-api/src/posts/dto/`
- [x] T049 [US1] Implement PostsService (CRUD, slugify + uniqueness check, Author ownership filter, status validation) — `apps/admin-api/src/posts/posts.service.ts`
- [x] T050 [US1] Implement PostsController (GET /v1/posts with query filters, POST, GET /:id, PATCH /:id, DELETE /:id) with JwtAuthGuard + RolesGuard — `apps/admin-api/src/posts/posts.controller.ts`
- [x] T051 [US1] Create PostSchedulerService with @Cron every-minute job to publish scheduled posts — `apps/admin-api/src/scheduler/post-scheduler.service.ts`
- [x] T052 [P] [US1] Create posts API client (list with params, create, getById, update, delete) — `apps/admin-app/src/app/api/posts.api.ts`
- [x] T053 [US1] Implement RichTextEditor Tiptap component (StarterKit + Link extension, controlled value) — `apps/admin-app/src/app/components/rich-text-editor/rich-text-editor.tsx`
- [x] T054 [US1] Implement PostsListPage (table with status/author/category filters, search, pagination, delete with confirmation) — `apps/admin-app/src/app/pages/posts/posts-list.page.tsx`
- [x] T055 [US1] Implement PostEditorPage (create/edit form: title, RichTextEditor, slug, status select, scheduled_at picker, category multi-select, tag multi-select) — `apps/admin-app/src/app/pages/posts/post-editor.page.tsx`

**Checkpoint**: User Story 1 fully functional and testable independently.

---

## Phase 4: User Story 2 — Page Management (Priority: P2)

**Goal**: Admin can create, edit, publish, and delete static pages with parent-child hierarchy.

**Independent Test**: An Admin creates an "About Us" page, publishes it, creates a "Team" child page under "About Us" — both visible in Pages list with correct hierarchy.

### Tests for User Story 2 (RED) ⚠️ Write these FIRST

- [x] T056 [P] [US2] Write failing unit tests for PagesService (CRUD, slug uniqueness, parent hierarchy) — `apps/admin-api/src/pages/pages.service.spec.ts`
- [x] T057 [P] [US2] Write failing integration tests for GET/POST /v1/pages and GET/PATCH/DELETE /v1/pages/:id — `apps/admin-api/src/pages/pages.controller.spec.ts`
- [x] T058 [P] [US2] Write failing tests for PagesListPage (renders list, hierarchy display, delete) — `apps/admin-app/src/app/pages/pages-admin/pages-list.page.spec.tsx`

### Implementation for User Story 2 (GREEN)

- [x] T059 [P] [US2] Create Page entity with self-referential parent_id and status enum (no 'scheduled' status) — `apps/admin-api/src/pages/entities/page.entity.ts`
- [x] T060 [US2] Create TypeORM migration for pages table (featured_image_id as plain uuid nullable — FK added in US5) — `apps/admin-api/src/migrations/1777238594007-PagesSchema.ts`
- [ ] T061 [US2] Run migration — `bunx nx run admin-api:migration-run` (requires Docker up)
- [x] T062 [US2] Generate PagesModule scaffold — `bunx nx g @nx/nest:module pages --project=admin-api --directory=src/pages`
- [x] T063 [P] [US2] Create CreatePageDto and UpdatePageDto — `apps/admin-api/src/pages/dto/`
- [x] T064 [US2] Implement PagesService (CRUD, slug generation, parent hierarchy validation — prevent circular references) — `apps/admin-api/src/pages/pages.service.ts`
- [x] T065 [US2] Implement PagesController (GET /v1/pages, POST, GET /:id, PATCH /:id, DELETE /:id) — `apps/admin-api/src/pages/pages.controller.ts`
- [x] T066 [P] [US2] Create pages API client — `apps/admin-app/src/app/api/pages.api.ts`
- [x] T067 [US2] Implement PagesListPage (indented tree view, status filter, delete) — `apps/admin-app/src/app/pages/pages-admin/pages-list.page.tsx`
- [x] T068 [US2] Implement PageEditorPage (reuses RichTextEditor, parent page selector dropdown) — `apps/admin-app/src/app/pages/pages-admin/page-editor.page.tsx`

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 — Taxonomy Management (Priority: P3)

**Goal**: Admin can manage Categories (hierarchical) and Tags (flat) and assign them to posts.

**Independent Test**: Admin creates a "Technology" category, creates "machine-learning" tag, assigns both to an existing post — taxonomy screens show them; deleting the category does not delete the post.

### Tests for User Story 3 (RED) ⚠️ Write these FIRST

- [ ] T069 [P] [US3] Write failing unit tests for CategoriesService (CRUD, slug uniqueness, delete cascades associations not posts) — `apps/admin-api/src/categories/categories.service.spec.ts`
- [ ] T070 [P] [US3] Write failing unit tests for TagsService (CRUD, slug uniqueness, delete cascades associations not posts) — `apps/admin-api/src/tags/tags.service.spec.ts`
- [ ] T071 [P] [US3] Write failing integration tests for /v1/categories endpoints — `apps/admin-api/src/categories/categories.controller.spec.ts`
- [ ] T072 [P] [US3] Write failing integration tests for /v1/tags endpoints — `apps/admin-api/src/tags/tags.controller.spec.ts`

### Implementation for User Story 3 (GREEN)

- [ ] T073 [P] [US3] Create Category entity with self-referential parent_id — `apps/admin-api/src/categories/entities/category.entity.ts`
- [ ] T074 [P] [US3] Create Tag entity (flat, no parent) — `apps/admin-api/src/tags/entities/tag.entity.ts`
- [ ] T075 [US3] Create TypeORM migration for categories and tags tables — `apps/admin-api/src/migrations/<timestamp>-Taxonomies.ts`
- [ ] T076 [US3] Run migration — `bunx nx run admin-api:migration:run`
- [ ] T077 [P] [US3] Generate CategoriesModule scaffold — `bunx nx g @nx/nest:module categories --project=admin-api --directory=src/categories`
- [ ] T078 [P] [US3] Generate TagsModule scaffold — `bunx nx g @nx/nest:module tags --project=admin-api --directory=src/tags`
- [ ] T079 [P] [US3] Create CreateCategoryDto + UpdateCategoryDto — `apps/admin-api/src/categories/dto/`
- [ ] T080 [P] [US3] Create CreateTagDto + UpdateTagDto — `apps/admin-api/src/tags/dto/`
- [ ] T081 [P] [US3] Implement CategoriesService and CategoriesController (GET/POST/PATCH/DELETE /v1/categories) — `apps/admin-api/src/categories/`
- [ ] T082 [P] [US3] Implement TagsService and TagsController (GET/POST/PATCH/DELETE /v1/tags) — `apps/admin-api/src/tags/`
- [ ] T083 [P] [US3] Create categories API client — `apps/admin-app/src/app/api/categories.api.ts`
- [ ] T084 [P] [US3] Create tags API client — `apps/admin-app/src/app/api/tags.api.ts`
- [ ] T085 [US3] Implement CategoriesPage (nested tree view, inline create/edit/delete, slug auto-fill) — `apps/admin-app/src/app/pages/categories/categories.page.tsx`
- [ ] T086 [US3] Implement TagsPage (flat list, inline create/edit/delete, slug auto-fill) — `apps/admin-app/src/app/pages/tags/tags.page.tsx`

**Checkpoint**: All three user stories independently functional; category/tag dropdowns in PostEditor are now populated.

---

## Phase 6: User Story 4 — User & Role Management (Priority: P4)

**Goal**: Super Admin creates/edits/deactivates users, assigns roles, enforces last-Super-Admin guard.

**Independent Test**: Super Admin creates an "Editor" user — that user logs in, reaches Posts list, but cannot access /users (redirected with access-denied message).

### Tests for User Story 4 (RED) ⚠️ Write these FIRST

- [ ] T087 [P] [US4] Write failing unit tests for UsersService (create, list, update, deactivate + last-super-admin guard) — `apps/admin-api/src/users/users.service.spec.ts`
- [ ] T088 [P] [US4] Write failing integration tests for GET/POST /v1/users, GET/PATCH /v1/users/:id, PATCH /v1/users/:id/deactivate — `apps/admin-api/src/users/users.controller.spec.ts`
- [ ] T089 [P] [US4] Write failing tests for UsersListPage (renders users, filters by role/status, shows deactivate button for Admin only) — `apps/admin-app/src/app/pages/users/users-list.page.spec.tsx`

### Implementation for User Story 4 (GREEN)

- [ ] T090 [US4] Generate UsersModule scaffold — `bunx nx g @nx/nest:module users --project=admin-api --directory=src/users`
- [ ] T091 [P] [US4] Create CreateUserDto + UpdateUserDto with role and status validation — `apps/admin-api/src/users/dto/`
- [ ] T092 [US4] Implement UsersService (CRUD, password hashing with bcrypt, deactivate with last-super-admin guard, invalidate refresh tokens on deactivate) — `apps/admin-api/src/users/users.service.ts`
- [ ] T093 [US4] Implement UsersController (GET /v1/users, POST, GET /:id, PATCH /:id, PATCH /:id/deactivate) restricted to Admin/Super Admin — `apps/admin-api/src/users/users.controller.ts`
- [ ] T094 [P] [US4] Create users API client — `apps/admin-app/src/app/api/users.api.ts`
- [ ] T095 [US4] Implement UsersListPage (table with role/status filter, search, create/edit actions, deactivate with confirmation) — `apps/admin-app/src/app/pages/users/users-list.page.tsx`
- [ ] T096 [US4] Implement UserFormPage (create/edit: full_name, email, password, role selector) — `apps/admin-app/src/app/pages/users/user-form.page.tsx`
- [ ] T097 [US4] Enforce role-based route guarding in ProtectedRoute — Admin/Super Admin routes for /users; Author route restrictions — `apps/admin-app/src/app/components/protected-route/protected-route.tsx`

**Checkpoint**: All four user stories independently functional; role-based access enforced across the dashboard.

---

## Phase 7: User Story 5 — Media Management (Priority: P5)

**Goal**: Admin uploads images/documents to a Media Library and assigns featured images to Posts and Pages.

**Independent Test**: Admin uploads a JPEG, assigns it as featured image on an existing post, then deletes the file — file is gone from library, post's featured image is cleared, and a warning was shown before deletion.

### Tests for User Story 5 (RED) ⚠️ Write these FIRST

- [ ] T098 [P] [US5] Write failing unit tests for MediaService (upload validation, list, delete with warning logic, owner check) — `apps/admin-api/src/media/media.service.spec.ts`
- [ ] T099 [P] [US5] Write failing integration tests for GET/POST /v1/media/upload, DELETE /v1/media/:id, GET /v1/media/:id/file — `apps/admin-api/src/media/media.controller.spec.ts`
- [ ] T100 [P] [US5] Write failing tests for MediaLibraryPage (renders grid, upload button, delete with warning modal) — `apps/admin-app/src/app/pages/media/media-library.page.spec.tsx`

### Implementation for User Story 5 (GREEN)

- [ ] T101 [P] [US5] Create MediaFile entity — `apps/admin-api/src/media/entities/media-file.entity.ts`
- [ ] T102 [US5] Create TypeORM migration for media_files table and ALTER posts + pages to add featured_image_id FK (ON DELETE SET NULL) — `apps/admin-api/src/migrations/<timestamp>-Media.ts`
- [ ] T103 [US5] Run migration — `bunx nx run admin-api:migration:run`
- [ ] T104 [US5] Create multer file upload interceptor with MIME type whitelist and per-type size limits (50 MB images, 10 MB PDFs) — `apps/admin-api/src/media/interceptors/file-upload.interceptor.ts`
- [ ] T105 [US5] Configure @nestjs/serve-static to serve `uploads/` directory as static files — `apps/admin-api/src/app.module.ts`
- [ ] T106 [US5] Generate MediaModule scaffold — `bunx nx g @nx/nest:module media --project=admin-api --directory=src/media`
- [ ] T107 [US5] Implement MediaService (upload to `uploads/`, list with pagination + filters, delete with FK warning detection, serve file stream) — `apps/admin-api/src/media/media.service.ts`
- [ ] T108 [US5] Implement MediaController (GET /v1/media, POST /v1/media/upload, GET /v1/media/:id, DELETE /v1/media/:id with warning body, GET /v1/media/:id/file) — `apps/admin-api/src/media/media.controller.ts`
- [ ] T109 [P] [US5] Create media API client (list, upload, delete, getFile URL helper) — `apps/admin-app/src/app/api/media.api.ts`
- [ ] T110 [US5] Implement MediaLibraryPage (responsive grid, upload button with progress, file type filter, date filter, delete with warning confirmation modal) — `apps/admin-app/src/app/pages/media/media-library.page.tsx`
- [ ] T111 [US5] Implement MediaPicker modal component (browse library, search, select image, confirm) — `apps/admin-app/src/app/components/media-picker/media-picker.tsx`
- [ ] T112 [US5] Wire MediaPicker into PostEditorPage — featured image preview + change/remove actions — `apps/admin-app/src/app/pages/posts/post-editor.page.tsx`
- [ ] T113 [US5] Wire MediaPicker into PageEditorPage — featured image preview + change/remove actions — `apps/admin-app/src/app/pages/pages-admin/page-editor.page.tsx`

**Checkpoint**: All five user stories independently functional and testable.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: E2E tests for critical flows, coverage gate, TypeScript health, UX polish.

- [ ] T114 [P] Write Playwright E2E test for critical flow: login → create post → publish → verify in list — `apps/admin-app-e2e/src/posts.spec.ts`
- [ ] T115 [P] Write Playwright E2E test for media flow: upload image → assign as featured image on post → delete with warning — `apps/admin-app-e2e/src/media.spec.ts`
- [ ] T116 [P] Write Playwright E2E test for RBAC: Author role cannot access /users route — `apps/admin-app-e2e/src/rbac.spec.ts`
- [ ] T117 [P] Run `bunx nx affected --target=test` and confirm ≥80% coverage on admin-api and admin-app
- [ ] T118 [P] Run `bunx nx affected --target=typecheck` and resolve all TypeScript strict-mode errors across both projects
- [ ] T119 Validate full quickstart.md checklist end-to-end (docker up → migrate → seed → login → CRUD smoke test)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — **BLOCKS all user stories**
- **US1 Posts (Phase 3)**: Depends on Foundation. Categories/tags dropdowns empty until US3, featured image until US5 — both acceptable
- **US2 Pages (Phase 4)**: Depends on Foundation. Featured image absent until US5 — acceptable
- **US3 Taxonomy (Phase 5)**: Depends on Foundation. Can run in parallel with US1/US2 on backend; frontend dropdowns in PostEditor populated after US3
- **US4 Users (Phase 6)**: Depends on Foundation (User entity already exists). Independent of US1–US3
- **US5 Media (Phase 7)**: Depends on Foundation, US1 (posts table exists), US2 (pages table exists). Adds FK columns via migration
- **Polish (Phase 8)**: Depends on all user stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundation — no story dependencies
- **US2 (P2)**: After Foundation — no story dependencies; can run in parallel with US1
- **US3 (P3)**: After Foundation — no story dependencies; can run in parallel with US1/US2
- **US4 (P4)**: After Foundation — no story dependencies
- **US5 (P5)**: After US1 + US2 complete (needs posts and pages tables for migration)

### Within Each User Story

1. Tests MUST be written first and confirmed FAILING (RED) before any implementation
2. Entity tasks before service tasks
3. Service tasks before controller tasks
4. Backend controller before frontend page
5. Verify tests pass (GREEN) before moving to next story

### Parallel Opportunities

- All Setup tasks T004–T007 can run in parallel after T003
- T016 and T017 (auth tests) can run in parallel before auth implementation
- T018 and T019 (auth entities) can run in parallel
- T026–T030 (guards, decorator, controller, dto) can run in parallel after T025 (service)
- US3 (T069–T086) backend tasks split into Categories [P] and Tags [P] — fully parallel
- US5 T109 (media API client) can run in parallel with T107/T108 (service/controller)

---

## Parallel Example: Foundational Auth

```bash
# Run in parallel (different files):
Task T016: Write failing AuthService unit tests
Task T017: Write failing auth integration tests
Task T018: Create User entity
Task T019: Create RefreshToken entity

# Then sequentially:
Task T020: Generate migration (depends on T018, T019)
Task T021: Run migration
# Then parallel again:
Task T023: Create JwtAuthGuard
Task T024: Create RolesGuard + @Roles() decorator
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational — **CRITICAL, blocks everything**
3. Complete Phase 3: User Story 1 (Posts)
4. **STOP and VALIDATE**: Login, create post, publish, edit, delete — all work independently
5. Deploy/demo if needed

### Incremental Delivery

1. Setup + Foundation → Auth works, layout renders
2. Add US1 (Posts) → Test independently → Demo (MVP)
3. Add US2 (Pages) → Test independently
4. Add US3 (Taxonomy) → Category/tag dropdowns populate in PostEditor
5. Add US4 (Users) → Role-based access fully enforced
6. Add US5 (Media) → Featured images + media library complete
7. Add E2E + Polish → Production-ready

### Parallel Team Strategy

After Foundation is complete:
- Developer A: US1 Posts
- Developer B: US2 Pages
- Developer C: US3 Taxonomy (backend) — can start in parallel

US4 and US5 require US1/US2 database tables to exist first — start after merge.

---

## Notes

- `[P]` = different files, no blocking dependencies within the same phase
- `[US#]` maps each task to its user story for traceability
- TDD is NON-NEGOTIABLE per constitution: test task must FAIL before implementation begins
- Each story phase ends with a **Checkpoint** — validate story works independently before proceeding
- Migrations run sequentially; never run two migration tasks in parallel
- The `uploads/` directory at the workspace root is created by the MediaService on first upload (create-if-not-exists)
