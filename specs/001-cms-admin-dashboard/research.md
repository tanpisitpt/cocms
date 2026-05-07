# Research: CMS Admin Dashboard — Content, Media & User Management

**Branch**: `001-cms-admin-dashboard` | **Date**: 2026-04-26

---

## 1. Rich Text Editor Library

**Decision**: Tiptap (`@tiptap/react` + `@tiptap/starter-kit`)

**Rationale**: Tiptap is headless, React-first, and MIT-licensed. For our "basic rich text"
scope (bold, italic, H1–H4, ordered/unordered lists, hyperlinks) it requires only
`StarterKit` + `Link` extensions — minimal bundle, no style lock-in, fully compatible with
Shadcn UI. Its output is HTML stored as `text` in PostgreSQL.

**Alternatives considered**:
- Quill: Older, less actively maintained, harder to customise with Shadcn.
- Slate.js: Powerful but low-level; significant extra work for basic rich text.
- ProseMirror: Raw; Tiptap is built on it, so we get the same foundation with a better DX.

---

## 2. File Upload Handling (Backend)

**Decision**: NestJS `FileInterceptor` with `multer` (via `@nestjs/platform-express`)

**Rationale**: The project uses NestJS with Express adapter (default). Multer is the
standard multipart handler, natively supported by `@nestjs/common`. File validation
(type + size) is applied at the interceptor level before the service layer touches the
request, keeping controllers thin.

**File storage (Phase 1)**: Local filesystem under `uploads/` at the project root, served
via a static endpoint. Storage path stored as a relative path in `media_files.storage_path`.
When a cloud storage adapter is added in a future phase, only the `MediaService` upload/read
methods need to change — callers are unaffected.

**Alternatives considered**:
- `@fastify/multipart`: Requires switching to Fastify adapter — not worth the disruption
  for Phase 1.
- S3 directly: Premature given the spec's explicit deferral of storage infrastructure.

---

## 3. Role-Based Access Control (RBAC)

**Decision**: Custom `@Roles()` decorator + `RolesGuard` (NestJS Guard)

**Rationale**: With exactly 4 roles and straightforward resource ownership rules (Author
owns Posts), a lightweight custom guard is sufficient. No need for CASL or Casbin at this
scope — those add abstraction overhead not justified by the current permission matrix.

**Permission matrix**:

| Resource       | Super Admin | Admin | Editor | Author           |
|----------------|-------------|-------|--------|------------------|
| Posts (any)    | CRUD        | CRUD  | CRUD   | Own only (CR+U)  |
| Pages          | CRUD        | CRUD  | CRUD   | —                |
| Categories     | CRUD        | CRUD  | CRUD   | —                |
| Tags           | CRUD        | CRUD  | CRUD   | —                |
| Media (any)    | CRUD        | CRUD  | CRUD   | Own only (CR+D)  |
| Users          | CRUD        | CRUD  | —      | —                |
| System Settings| RU          | —     | —      | —                |

**Author → Post ownership**: Checked in `PostsService` (not the guard) — queries filter
by `author_id = currentUser.id` for Author role.

**Alternatives considered**:
- CASL: Excellent for attribute-based rules, but overkill for 4 roles with simple ownership.
- Database-stored permissions: Flexible but adds DB round-trips per request for rules that
  are effectively static in Phase 1.

---

## 4. JWT + Refresh Token Strategy

**Decision**: Short-lived access token (15 min) in `Authorization: Bearer` header +
long-lived refresh token (7 days) in HttpOnly `Secure` cookie.

**Flow**:
1. `POST /v1/auth/login` → returns `{ access_token }` body + sets `refresh_token` cookie.
2. `POST /v1/auth/refresh` → validates cookie, issues new access token + rotates refresh token.
3. `DELETE /v1/auth/logout` → clears cookie, invalidates stored refresh token hash.

**Refresh token storage**: Hashed refresh token stored in `refresh_tokens` table (one row
per active device session). On refresh, old token is deleted and new token is inserted
(rotation). On logout, all tokens for the user can optionally be revoked.

**Alternatives considered**:
- Access token only (no refresh): Poor UX — admins logged out every 15 min.
- Storing refresh token in localStorage: Vulnerable to XSS — HttpOnly cookie is safer.

---

## 5. Scheduled Post Publishing

**Decision**: `@nestjs/schedule` with a cron job running every minute.

**Rationale**: Simple, no external queue needed. The cron job queries:
```sql
SELECT id FROM posts WHERE status = 'scheduled' AND scheduled_at <= NOW()
```
and updates those posts to `status = 'published'`, `published_at = NOW()`.

**Alternatives considered**:
- BullMQ delayed jobs: More precise timing but requires Redis queue configuration — spec
  defers queue use to a future amendment. Cron-per-minute has at most 59-second latency,
  acceptable for a CMS.
- pg_cron: Database-level scheduling — keeps logic outside the app layer, harder to test.

---

## 6. Slug Generation

**Decision**: `slugify` npm package + uniqueness check + auto-suffix on collision.

**Flow**:
1. Auto-generate slug from title: `slugify(title, { lower: true, strict: true })`.
2. Check uniqueness in DB.
3. If collision: append `-2`, `-3`, … until unique.
4. User can manually override the slug in the editor before saving.

---

## 7. File Type Validation

**Decision**: Dual validation — MIME type check (from `file.mimetype`) + file extension
check (`file.originalname`).

**Accepted MIME types**:
- Images: `image/jpeg`, `image/png`, `image/gif`, `image/webp`, `image/svg+xml`
- Documents: `application/pdf`

**Size limits** (enforced in multer options):
- Images: 50 MB (`50 * 1024 * 1024` bytes)
- Documents: 10 MB (`10 * 1024 * 1024` bytes)
- General fallback: reject anything else.

---

## 8. Admin App Routing

**Decision**: React Router v6 (`react-router-dom`) with protected route wrapper that checks
JWT access token presence and role.

**Route structure** (admin-app):
```
/login
/dashboard           → redirect to /posts
/posts               → PostsListPage
/posts/new           → PostEditorPage (create mode)
/posts/:id/edit      → PostEditorPage (edit mode)
/pages               → PagesListPage
/pages/new           → PageEditorPage (create mode)
/pages/:id/edit      → PageEditorPage (edit mode)
/categories          → CategoriesPage
/tags                → TagsPage
/media               → MediaLibraryPage
/users               → UsersListPage (Admin/Super Admin only)
/users/new           → UserFormPage
/users/:id/edit      → UserFormPage
```

---

## 9. API Versioning

**Decision**: URI versioning with prefix `/v1/` on all admin-api endpoints (via
NestJS `app.setGlobalPrefix('v1')` or `@Controller('v1/posts')`).

**Rationale**: Matches constitution (URI versioning) and makes version explicit in all
API calls from the frontend.
