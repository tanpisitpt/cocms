# Data Model: CMS Admin Dashboard

**Branch**: `001-cms-admin-dashboard` | **Date**: 2026-04-26

All tables follow the constitution convention: **snake_case column names**, **plural table names**.
All IDs are UUIDs. All timestamps are `timestamptz`. `synchronize` is `false` in all environments.

---

## Entity Relationship Diagram (text)

```
users ──────────────────────────────────────────────────────────────────────┐
  │ (author_id)                                                              │
  ├──< posts >──< post_categories >──< categories (self-ref parent_id) >    │
  │        │                                                                  │
  │        └──< post_tags >──< tags >                                        │
  │        │                                                                  │
  │        └── featured_image_id ──> media_files <── uploaded_by ───────────┘
  │
  └──< pages (self-ref parent_id) >── featured_image_id ──> media_files
  │
  └──< refresh_tokens >
```

---

## Tables

### `users`

| Column        | Type                                           | Constraints                    |
|---------------|------------------------------------------------|--------------------------------|
| id            | uuid                                           | PK, DEFAULT gen_random_uuid()  |
| full_name     | varchar(255)                                   | NOT NULL                       |
| email         | varchar(255)                                   | NOT NULL, UNIQUE               |
| password_hash | varchar(255)                                   | NOT NULL                       |
| role          | enum('super_admin','admin','editor','author')  | NOT NULL                       |
| status        | enum('active','inactive')                      | NOT NULL, DEFAULT 'active'     |
| created_at    | timestamptz                                    | NOT NULL, DEFAULT now()        |
| updated_at    | timestamptz                                    | NOT NULL, DEFAULT now()        |

**Indexes**: `email` (UNIQUE), `role`, `status`

---

### `refresh_tokens`

| Column     | Type        | Constraints                              |
|------------|-------------|------------------------------------------|
| id         | uuid        | PK, DEFAULT gen_random_uuid()            |
| user_id    | uuid        | NOT NULL, FK → users.id ON DELETE CASCADE|
| token_hash | varchar(255)| NOT NULL                                 |
| expires_at | timestamptz | NOT NULL                                 |
| created_at | timestamptz | NOT NULL, DEFAULT now()                  |

**Indexes**: `user_id`, `token_hash`

---

### `media_files`

| Column        | Type         | Constraints                              |
|---------------|--------------|------------------------------------------|
| id            | uuid         | PK, DEFAULT gen_random_uuid()            |
| name          | varchar(255) | NOT NULL (sanitised storage filename)    |
| original_name | varchar(500) | NOT NULL (user-supplied filename)        |
| mime_type     | varchar(100) | NOT NULL (e.g. 'image/jpeg')             |
| file_size     | integer      | NOT NULL (bytes)                         |
| storage_path  | varchar(500) | NOT NULL (relative path from storage root)|
| uploaded_by   | uuid         | NOT NULL, FK → users.id                  |
| created_at    | timestamptz  | NOT NULL, DEFAULT now()                  |

**Indexes**: `uploaded_by`, `mime_type`, `created_at`

---

### `posts`

| Column             | Type                                                        | Constraints                                    |
|--------------------|-------------------------------------------------------------|------------------------------------------------|
| id                 | uuid                                                        | PK, DEFAULT gen_random_uuid()                  |
| title              | varchar(500)                                                | NOT NULL                                       |
| content            | text                                                        | NOT NULL, DEFAULT ''                           |
| slug               | varchar(500)                                                | NOT NULL, UNIQUE                               |
| status             | enum('draft','published','archived','scheduled')            | NOT NULL, DEFAULT 'draft'                      |
| author_id          | uuid                                                        | NOT NULL, FK → users.id                        |
| featured_image_id  | uuid                                                        | NULLABLE, FK → media_files.id ON DELETE SET NULL|
| scheduled_at       | timestamptz                                                 | NULLABLE                                       |
| published_at       | timestamptz                                                 | NULLABLE                                       |
| created_at         | timestamptz                                                 | NOT NULL, DEFAULT now()                        |
| updated_at         | timestamptz                                                 | NOT NULL, DEFAULT now()                        |

**Indexes**: `slug` (UNIQUE), `author_id`, `status`, `scheduled_at`, `published_at`

**State transitions**:
```
draft ──→ published   (manual publish)
draft ──→ scheduled   (set scheduled_at + save)
scheduled ──→ published (cron job: scheduled_at <= now())
published ──→ archived
any ──→ draft         (revert to draft)
```
Constraint: `status = 'scheduled'` requires `scheduled_at IS NOT NULL AND scheduled_at > now()`.

---

### `pages`

| Column            | Type                                            | Constraints                                    |
|-------------------|-------------------------------------------------|------------------------------------------------|
| id                | uuid                                            | PK, DEFAULT gen_random_uuid()                  |
| title             | varchar(500)                                    | NOT NULL                                       |
| content           | text                                            | NOT NULL, DEFAULT ''                           |
| slug              | varchar(500)                                    | NOT NULL, UNIQUE                               |
| status            | enum('draft','published','archived')            | NOT NULL, DEFAULT 'draft'                      |
| author_id         | uuid                                            | NOT NULL, FK → users.id                        |
| parent_id         | uuid                                            | NULLABLE, FK → pages.id ON DELETE SET NULL     |
| featured_image_id | uuid                                            | NULLABLE, FK → media_files.id ON DELETE SET NULL|
| created_at        | timestamptz                                     | NOT NULL, DEFAULT now()                        |
| updated_at        | timestamptz                                     | NOT NULL, DEFAULT now()                        |

**Indexes**: `slug` (UNIQUE), `author_id`, `parent_id`, `status`

**State transitions**: `draft → published → archived` (no scheduling for pages in Phase 1).

---

### `categories`

| Column      | Type         | Constraints                                |
|-------------|--------------|--------------------------------------------|
| id          | uuid         | PK, DEFAULT gen_random_uuid()              |
| name        | varchar(255) | NOT NULL                                   |
| slug        | varchar(255) | NOT NULL, UNIQUE                           |
| description | text         | NULLABLE                                   |
| parent_id   | uuid         | NULLABLE, FK → categories.id ON DELETE SET NULL|
| created_at  | timestamptz  | NOT NULL, DEFAULT now()                    |
| updated_at  | timestamptz  | NOT NULL, DEFAULT now()                    |

**Indexes**: `slug` (UNIQUE), `parent_id`

---

### `tags`

| Column      | Type         | Constraints                   |
|-------------|--------------|-------------------------------|
| id          | uuid         | PK, DEFAULT gen_random_uuid() |
| name        | varchar(255) | NOT NULL                      |
| slug        | varchar(255) | NOT NULL, UNIQUE              |
| description | text         | NULLABLE                      |
| created_at  | timestamptz  | NOT NULL, DEFAULT now()       |
| updated_at  | timestamptz  | NOT NULL, DEFAULT now()       |

**Indexes**: `slug` (UNIQUE)

---

### `post_categories` (pivot)

| Column      | Type | Constraints                              |
|-------------|------|------------------------------------------|
| post_id     | uuid | NOT NULL, FK → posts.id ON DELETE CASCADE|
| category_id | uuid | NOT NULL, FK → categories.id ON DELETE CASCADE|

**Primary Key**: `(post_id, category_id)`

---

### `post_tags` (pivot)

| Column  | Type | Constraints                              |
|---------|------|------------------------------------------|
| post_id | uuid | NOT NULL, FK → posts.id ON DELETE CASCADE|
| tag_id  | uuid | NOT NULL, FK → tags.id ON DELETE CASCADE |

**Primary Key**: `(post_id, tag_id)`

---

## TypeORM Entity Notes

- Every entity extends a `BaseEntity` abstract class with `id`, `created_at`, `updated_at`.
- Enums are defined as TypeScript `enum` and mapped via TypeORM `@Column({ type: 'enum', enum: ... })`.
- `updated_at` uses `@UpdateDateColumn()` decorator to auto-update on save.
- `@BeforeInsert()` / `@BeforeUpdate()` hooks on `PostsEntity` validate the scheduled status constraint.
- No `synchronize: true` anywhere — all schema changes via TypeORM migrations.
