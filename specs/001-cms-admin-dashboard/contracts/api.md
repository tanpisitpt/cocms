# API Contracts: CMS Admin Dashboard

**Base URL**: `https://<host>/v1`
**Auth**: All endpoints require `Authorization: Bearer <access_token>` except `/auth/*`.
**Format**: JSON (`Content-Type: application/json`) unless noted (file upload uses multipart).

---

## Auth

### POST /v1/auth/login
Login with email and password.

**Request**
```json
{ "email": "admin@cocms.io", "password": "s3cr3t" }
```
**Response 200**
```json
{ "access_token": "<jwt>", "expires_in": 900 }
```
Sets HttpOnly cookie: `refresh_token=<token>; Path=/v1/auth; Secure; SameSite=Strict`

**Response 401** — invalid credentials
```json
{ "statusCode": 401, "message": "Invalid credentials" }
```

---

### POST /v1/auth/refresh
Issue a new access token using the refresh token cookie.

**Request** — no body; reads `refresh_token` cookie automatically.

**Response 200**
```json
{ "access_token": "<new_jwt>", "expires_in": 900 }
```
Rotates cookie with a fresh refresh token.

**Response 401** — expired/invalid cookie
```json
{ "statusCode": 401, "message": "Refresh token invalid or expired" }
```

---

### DELETE /v1/auth/logout
Clear the refresh token and invalidate the server-side record.

**Response 204** — no content; clears cookie.

---

### GET /v1/auth/me
Return the authenticated user's profile.

**Response 200**
```json
{
  "id": "uuid",
  "full_name": "Alice",
  "email": "alice@cocms.io",
  "role": "editor",
  "status": "active",
  "created_at": "2026-04-26T00:00:00Z"
}
```

---

## Posts

### GET /v1/posts
List posts. All roles can list; Authors see only their own posts.

**Query params**
| Param       | Type   | Description                                    |
|-------------|--------|------------------------------------------------|
| status      | string | Filter by: draft, published, archived, scheduled|
| author_id   | uuid   | Filter by author                               |
| category_id | uuid   | Filter by category                             |
| search      | string | Full-text search on title                      |
| date_from   | ISO 8601| Filter published_at >= date_from             |
| date_to     | ISO 8601| Filter published_at <= date_to               |
| page        | int    | Default 1                                      |
| limit       | int    | Default 20, max 100                            |

**Response 200**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Hello World",
      "slug": "hello-world",
      "status": "draft",
      "author": { "id": "uuid", "full_name": "Alice" },
      "featured_image": { "id": "uuid", "name": "cover.jpg" },
      "categories": [{ "id": "uuid", "name": "Tech" }],
      "tags": [{ "id": "uuid", "name": "intro" }],
      "scheduled_at": null,
      "published_at": null,
      "created_at": "2026-04-26T00:00:00Z",
      "updated_at": "2026-04-26T00:00:00Z"
    }
  ],
  "meta": { "total": 1, "page": 1, "limit": 20, "total_pages": 1 }
}
```

---

### POST /v1/posts
Create a post. Roles: Admin, Editor, Author.

**Request**
```json
{
  "title": "Hello World",
  "content": "<p>Body HTML</p>",
  "slug": "hello-world",
  "status": "draft",
  "category_ids": ["uuid"],
  "tag_ids": ["uuid"],
  "featured_image_id": "uuid",
  "scheduled_at": null
}
```
`slug` is optional — auto-generated from title if omitted.

**Response 201**
```json
{ "id": "uuid", "slug": "hello-world", "status": "draft", "..." }
```

**Response 422** — slug collision
```json
{ "statusCode": 422, "message": "Slug 'hello-world' is already taken" }
```

---

### GET /v1/posts/:id
Get a single post. Authors can only get their own.

**Response 200** — full post object (same shape as list item).
**Response 404** — not found or out-of-scope for Author.

---

### PATCH /v1/posts/:id
Update post fields (partial update). Authors can only update their own.

**Request** — any subset of POST body fields.

**Response 200** — updated post object.
**Response 403** — Author attempting to edit another author's post.

---

### DELETE /v1/posts/:id
Delete a post. Authors can only delete their own drafts.

**Response 204** — deleted.
**Response 403** — forbidden.

---

## Pages

### GET /v1/pages
List pages. Authors have no access (403).

**Query params**: `status`, `author_id`, `parent_id`, `page`, `limit`

**Response 200** — same pagination envelope as Posts.

---

### POST /v1/pages
Create a page. Roles: Admin, Editor.

**Request**
```json
{
  "title": "About Us",
  "content": "<p>Body</p>",
  "slug": "about-us",
  "status": "draft",
  "parent_id": null,
  "featured_image_id": null
}
```

**Response 201** — page object.

---

### GET /v1/pages/:id — **Response 200** page object.
### PATCH /v1/pages/:id — partial update. **Response 200**.
### DELETE /v1/pages/:id — **Response 204**.

---

## Categories

### GET /v1/categories
List all categories in a flat list with `parent_id` field for client-side tree construction.

**Response 200**
```json
{
  "data": [
    {
      "id": "uuid", "name": "Technology", "slug": "technology",
      "description": null, "parent_id": null,
      "created_at": "...", "updated_at": "..."
    }
  ]
}
```
*No pagination — category trees are expected to be small (<500 items).*

---

### POST /v1/categories
Roles: Admin, Editor.

**Request**
```json
{ "name": "Technology", "slug": "technology", "description": null, "parent_id": null }
```

**Response 201** — category object.

---

### GET /v1/categories/:id — **Response 200**.
### PATCH /v1/categories/:id — **Response 200**.
### DELETE /v1/categories/:id
Clears `post_categories` rows; does not delete posts. Child categories have `parent_id` set to NULL.
**Response 204**.

---

## Tags

### GET /v1/tags
List all tags.

**Query params**: `search`, `page`, `limit` (default no pagination for small sets).

**Response 200** — same envelope shape.

---

### POST /v1/tags — **Request** `{ "name": "intro", "slug": "intro", "description": null }`
### GET /v1/tags/:id
### PATCH /v1/tags/:id
### DELETE /v1/tags/:id — clears `post_tags` rows; does not delete posts. **Response 204**.

---

## Media

### GET /v1/media
List media files.

**Query params**: `mime_type` (e.g. `image/jpeg`), `search` (filename), `date_from`, `date_to`, `page`, `limit`

**Response 200**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "cover-1.jpg",
      "original_name": "cover.jpg",
      "mime_type": "image/jpeg",
      "file_size": 204800,
      "url": "/uploads/cover-1.jpg",
      "uploaded_by": { "id": "uuid", "full_name": "Alice" },
      "created_at": "2026-04-26T00:00:00Z"
    }
  ],
  "meta": { "total": 1, "page": 1, "limit": 20, "total_pages": 1 }
}
```

---

### POST /v1/media/upload
Upload a file. Roles: Admin, Editor, Author.
`Content-Type: multipart/form-data`

**Request**: form-data field `file` (binary).

**Response 201** — media file object (same as list item).
**Response 413** — file too large.
**Response 422** — unsupported file type.

---

### GET /v1/media/:id — metadata object.
### DELETE /v1/media/:id
Authors can only delete their own files. Admin/Editor can delete any.

If the file is used as `featured_image_id` on any Post or Page:
- Response includes a warning field listing affected content.
- Deletion still proceeds; affected Posts/Pages have `featured_image_id` set to NULL via FK `ON DELETE SET NULL`.

**Response 200** (when warnings exist)
```json
{
  "deleted": true,
  "warnings": [
    { "type": "post", "id": "uuid", "title": "Hello World" }
  ]
}
```
**Response 204** — deleted, no warnings.
**Response 403** — Author trying to delete another user's file.

---

### GET /v1/media/:id/file
Serve/stream the actual file binary. Used for inline previews and downloads.

**Response 200** — binary with correct `Content-Type` header.
**Response 404** — not found.

---

## Users

### GET /v1/users
Roles: Super Admin, Admin only.

**Query params**: `role`, `status`, `search`, `page`, `limit`

**Response 200** — pagination envelope with user objects (no `password_hash`).

---

### POST /v1/users
Roles: Super Admin, Admin.

**Request**
```json
{
  "full_name": "Bob",
  "email": "bob@cocms.io",
  "password": "initial_pass",
  "role": "editor"
}
```

**Response 201** — user object.
**Response 409** — email already exists.

---

### GET /v1/users/:id — **Response 200** user object.
### PATCH /v1/users/:id — partial update (name, email, role). **Response 200**.

---

### PATCH /v1/users/:id/deactivate
Roles: Super Admin, Admin.

Sets `status = 'inactive'`. Invalidates all refresh tokens for the user.
Rejects if this is the last active Super Admin.

**Response 200** — updated user.
**Response 422** — last Super Admin guard triggered.
```json
{ "statusCode": 422, "message": "Cannot deactivate the last active Super Admin" }
```

---

## Common Error Shape

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "must be a valid email" }
  ]
}
```
