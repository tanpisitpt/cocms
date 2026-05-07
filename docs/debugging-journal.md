# Debugging Journal

A running log of non-obvious bugs encountered during development — root cause, how it was found, and how it was fixed. Intended as a reference for recurring patterns and onboarding.

---

## 2026-04-27 — Phase 2 & 3 (Auth + Post Management)

---

### BUG-001 — Nx task not found: `@org/admin-api:migration`

**Symptom**
```
NX Cannot find configuration for task @org/admin-api:migration
```

**Root Cause**
Nx parses task references as `project:target:configuration`, splitting on every colon.
A target named `migration:run` was interpreted as target=`migration`, config=`run` — the
actual target `migration:run` was never found.

**Fix**
Renamed all migration targets in `apps/admin-api/project.json` to use hyphens:
`migration:generate` → `migration-generate`, `migration:run` → `migration-run`,
`migration:revert` → `migration-revert`.

**Lesson**
Never use colons in Nx target names. Hyphens are the safe separator.

---

### BUG-002 — `mockResolvedValueOnce` queue bleeding between tests

**Symptom**
Tests that were supposed to throw (`UnprocessableEntityException`, `ForbiddenException`)
were resolving successfully instead. Only reproducible when run as a full suite, not in
isolation.

**Root Cause**
`jest.clearAllMocks()` in `beforeEach` clears call counts and return values set with
`mockReturnValue`, but it does **not** flush queues built with `mockResolvedValueOnce`.
A `mockResolvedValueOnce(null)` queued by an earlier test was still in the queue when
the next test ran, causing the service to see a `null` from `findOne` and skip its error
branch.

**Fix**
Changed `jest.clearAllMocks()` to `jest.resetAllMocks()` in `beforeEach`.
`resetAllMocks` flushes the `once` queues in addition to clearing call counts.
Also fixed the slug-collision test to use distinct slugs (`'original-slug'` vs
`'taken-slug'`) so the collision check was actually exercised.

**Lesson**
Use `jest.resetAllMocks()` in `beforeEach` when tests use `mockResolvedValueOnce`.
`clearAllMocks` is not enough and produces order-dependent flakiness.

---

### BUG-003 — 403 Forbidden on POST /v1/posts for SUPER_ADMIN

**Symptom**
Creating a post as a seeded `super_admin` user returned `403 Forbidden resource`.

**Root Cause**
`RolesGuard` was implemented as an exact allowlist: `requiredRoles.some(r => user.role === r)`.
The `@Roles(ADMIN, EDITOR, AUTHOR)` decorator on the create endpoint did not include
`SUPER_ADMIN`, so the guard rejected it.

**Fix (initial — quick)**
Added `if (user?.role === UserRole.SUPER_ADMIN) return true` as a special case.

**Fix (proper)**
Replaced the allowlist with a numeric role hierarchy:
```ts
const ROLE_HIERARCHY = { SUPER_ADMIN: 4, ADMIN: 3, EDITOR: 2, AUTHOR: 1 };
```
`@Roles(UserRole.AUTHOR)` now means "minimum level AUTHOR or above". Any higher role
satisfies it automatically. Removed the special-case check entirely.

**Lesson**
Model RBAC as a hierarchy with numeric levels, not as exhaustive allowlists. Allowlists
require every decorator to be updated whenever a new role is added.

---

### BUG-004 — 401 on status-filtered requests after token expiry (cookie path mismatch)

**Symptom**
Filtering posts by status triggered a 401. The network tab showed
`POST /v1/auth/refresh` returning `401 Refresh Token Missing`.

**Root Cause**
The `Set-Cookie` path was `COOKIE_PATH = '/auth'`. Browsers only attach a cookie to a
request when the request path **starts with** the cookie's path attribute.
The versioned refresh endpoint is `/v1/auth/refresh`, which does not start with `/auth`,
so the browser never sent the cookie.

**Fix**
Changed `COOKIE_PATH` from `'/auth'` to `'/v1/auth'` in `apps/admin-api/src/auth/auth.controller.ts`.

**Lesson**
When using URI versioning (`/v1/...`), all cookie paths must include the version prefix.
Test cookie delivery explicitly — it fails silently and looks like a server-side auth bug.

---

### BUG-005 — Dashboard frozen after token expiry (interceptor deadlock)

**Symptom**
After the access token expired, all API requests hung indefinitely. The page never
redirected to `/login`. No errors appeared in the console.

**Root Cause**
The Axios response interceptor intercepted the 401 from `POST /v1/auth/refresh` itself.
At that moment `isRefreshing = true`, so the interceptor pushed the refresh request into
`pendingQueue` and returned a never-settling Promise. The outer `await httpClient.post('/v1/auth/refresh')`
hung forever — the `catch` block never ran, `window.location.href = '/login'` never
executed, and `isRefreshing` was never reset to `false`. Every subsequent 401 joined the
queue and waited forever.

**Fix**
Added an early bail-out at the top of the response error handler in
`apps/admin-app/src/app/api/http-client.ts`:
```ts
if (original.url?.includes('/auth/refresh')) {
  localStorage.removeItem('access_token');
  window.location.href = '/login';
  return Promise.reject(error);
}
```
The refresh endpoint is excluded from retry logic entirely.

**Lesson**
A token-refresh interceptor must explicitly exclude the refresh endpoint from its own
retry logic, or it will deadlock when the refresh itself fails.

---

### BUG-006 — Logout returns 401 with expired access token

**Symptom**
Clicking logout when the access token was expired returned 401. The user could not log
out and was permanently stuck.

**Root Cause**
`DELETE /v1/auth/logout` was behind `@UseGuards(JwtAuthGuard)`. With an expired token,
the guard rejected the request before the handler could revoke the refresh cookie.
Combined with BUG-005 (interceptor deadlock), the retry loop hung and logout never
completed.

**Fix**
Removed `@UseGuards(JwtAuthGuard)` from the logout endpoint. Logout only needs the
`refresh_token` cookie to revoke the DB record — a valid access token is irrelevant.
If no cookie is present, the handler returns 204 silently.

**Lesson**
Logout must always succeed regardless of access token state. Protecting it with
`JwtAuthGuard` creates an unrecoverable state when tokens expire.

---

### BUG-007 — `refresh_token` cookie never set in browser

**Symptom**
After a successful login, no `refresh_token` cookie appeared in DevTools. All subsequent
token refresh attempts failed with `401 Refresh Token Missing` even with the correct
cookie path.

**Root Cause**
`AuthService.login()` called `await this.issueRefreshToken(user.id)` but discarded the
return value. The raw token was saved to the DB but never included in the response
object. In the controller, `if (refreshToken)` was always falsy, so `res.cookie(...)` was
never called.

```ts
// broken
await this.issueRefreshToken(user.id);
return { access_token: accessToken, expires_in: 900 };

// fixed
const refreshToken = await this.issueRefreshToken(user.id);
return { access_token: accessToken, expires_in: 900, refreshToken };
```

The unit spec for `login()` did not assert on `refreshToken` in the response, so the
bug was not caught by tests.

**Fix**
Captured the return value of `issueRefreshToken` and included it in the return object.
Added the missing assertion to `auth.service.spec.ts`.

**Lesson**
When a method's return value is the sole source of a side-effecting value (issuing a
token), always capture and propagate it. Tests must assert on the full return shape, not
just the fields they care about most.

---

## 2026-04-27 — Phase 4 & 5 (Page Management + Taxonomy)

---

### BUG-008 — Radix UI `SelectValue` shows empty when controlled value is set from async data

**Symptom**
On the post and page edit pages, the status `<Select>` showed an empty trigger after
loading. The network response contained the correct `status` field (e.g. `"published"`),
`setStatus` was called, and the `value` prop updated — but the trigger remained blank.

**Root Cause**
Radix UI `SelectValue` derives its display text by scanning mounted `SelectItem`
components. Items register their text via React context when they mount. When the
dropdown is **closed**, `SelectContent` is not mounted, so no items are registered.

When the controlled `value` prop changes externally (e.g. from `'draft'` to
`'published'` after a `useEffect` fires with fetched data), `SelectValue` can no longer
find a matching label in the empty registry and renders nothing.

**Fix**
Pass the derived label as `children` to `SelectValue`. Radix renders `children`
directly, bypassing the item registry entirely:

```tsx
// ❌ Before — relies on item registry (empty when dropdown is closed)
<SelectValue />

// ✅ After — derives label from state; fully reactive
<SelectValue>{STATUS_OPTIONS.find((o) => o.value === status)?.label}</SelectValue>
```

**Lesson**
Any controlled `<Select>` whose initial value comes from an API call (not user
interaction) must provide the display label explicitly as `SelectValue` children.
Only selects populated through user interaction (dropdown opened → item clicked) are
safe to use `<SelectValue />` without children, because the user must open the dropdown
(mounting items) before selecting.

---

### BUG-009 — TipTap editor: no formatting toolbar and heading styles invisible

**Symptom**
The rich text editor rendered as a plain textarea with no toolbar. Selecting H1 in the
editor sent `<h1>` in the HTML payload, but visually the heading looked identical to
normal text. There was no way to apply formatting without editing raw HTML.

**Root Cause (toolbar)**
TipTap is a headless editor — it renders only `<EditorContent>` and provides no built-in
toolbar UI. The `RichTextEditor` component only mounted `<EditorContent>` with no toolbar
alongside it.

**Root Cause (heading styles)**
Tailwind's Preflight CSS resets all browser heading defaults (`h1`–`h6` inherit
`font-size` and `font-weight` from `body`). The `prose prose-sm` class applied to the
editor content area would restore typographic defaults — but `@tailwindcss/typography`
was never installed, so `prose` was an unrecognised class with no effect.

**Fix**
1. Installed `@tailwindcss/typography` at the workspace root (`bun add -D @tailwindcss/typography`).
2. Registered it in `apps/admin-app/src/styles.css` using Tailwind v4's CSS-first syntax:
   ```css
   @plugin "@tailwindcss/typography";
   ```
3. Added a `<Toolbar>` component above `<EditorContent>` in `rich-text-editor.tsx` with
   buttons for Bold, Italic, Strike, H1–H4, Bullet/Ordered list, Blockquote, Code block,
   and Link. Each button calls the appropriate `editor.chain().focus().*().run()` command.
   Active state is reflected via `editor.isActive(...)`.

**Lesson**
Tailwind v4 uses `@plugin` in CSS instead of `require()` in `tailwind.config.js`.
TipTap is headless — treat the toolbar as application UI, not a library feature. Always
verify that typography utility classes are actually installed and configured; Tailwind
silently ignores unknown classes.

---

### BUG-010 — Login error causes instant page reload instead of showing error message

**Symptom**
Submitting the login form with wrong credentials caused the page to hard-reload
instantly. The error message appeared for a fraction of a second before disappearing.

**Root Cause**
The Axios response interceptor in `http-client.ts` catches all 401 responses and
attempts a token refresh. `POST /v1/auth/login` returning 401 (wrong credentials)
matched this handler. The refresh request then also failed (no refresh cookie), hitting
the failure branch which calls `window.location.href = '/login'` — a hard browser
navigation. That navigation unmounted the React tree, clearing the error state, and
reloaded the page.

The guard at the top of the interceptor only excluded `/auth/refresh`:
```ts
// Before — login 401s fell through to the refresh-retry logic
if (original.url?.includes('/auth/refresh')) { ... }
```

**Fix**
Added an early bail-out for `/auth/login` before the refresh-retry logic. A 401 from
the login endpoint should always propagate as a plain rejection so the mutation's
`isError` state can render the error message:

```ts
if (original.url?.includes('/auth/login')) {
  return Promise.reject(error);
}
```

**Lesson**
Every authentication-related endpoint (`/auth/login`, `/auth/refresh`, `/auth/logout`)
must be explicitly excluded from the 401 refresh-retry interceptor. The interceptor
is intended only for resource requests with expired access tokens — applying it to
auth endpoints creates feedback loops or, worse, hard page reloads on credential
errors.

---
