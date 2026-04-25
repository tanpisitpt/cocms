# Feature Specification: CMS Admin Dashboard — Content, Media & User Management

**Feature Branch**: `001-cms-admin-dashboard`
**Created**: 2026-04-26
**Status**: Draft

## User Scenarios & Testing

### User Story 1 - Post Management (Priority: P1)

An admin user manages blog posts from the dashboard: creating new posts, writing and editing
content, assigning categories and tags, controlling publication status, and deleting
outdated content.

**Why this priority**: Posts are the core content unit of a CMS. Without post management
the system delivers no value.

**Independent Test**: A logged-in admin can create a post with title, content, category,
and tags; publish it; and see it in the posts list — independently of all other features.

**Acceptance Scenarios**:

1. **Given** I am logged into the admin dashboard, **When** I create a new Post with a
   title, content, at least one category, and at least one tag, **Then** the post is
   saved and appears in the Posts list with the correct status.
2. **Given** a Post is in Draft status, **When** I change its status to Published and
   save, **Then** the post is marked Published with a recorded publication timestamp.
3. **Given** a Published Post exists, **When** I edit its content and save, **Then** the
   post reflects the updated content immediately.
4. **Given** a Post exists, **When** I delete it, **Then** it is removed from the Posts
   list and the associated categories/tags retain their own records.
5. **Given** I set a future publication date on a Draft Post, **When** that date/time
   arrives, **Then** the post status automatically changes to Published.

---

### User Story 2 - Page Management (Priority: P2)

An admin user creates and manages static pages (e.g., "About Us", "Contact") with the
same editing experience as posts. Pages can be arranged hierarchically with parent/child
relationships.

**Why this priority**: Pages are the second core content type. Lower priority than posts
but necessary for a complete CMS.

**Independent Test**: An admin can create a standalone "About Us" page with a unique slug
and publish it, with no dependency on Posts, Categories, or Tags features.

**Acceptance Scenarios**:

1. **Given** I am in the admin dashboard, **When** I create a new Page with a title and
   content and publish it, **Then** it appears in the Pages list with a unique URL slug.
2. **Given** a parent Page exists (e.g., "Services"), **When** I create a child Page
   (e.g., "Consulting") under it, **Then** the child Page is listed under the parent and
   the hierarchy is visible in the Pages list.
3. **Given** a Page exists, **When** I update its content and save, **Then** the change
   is reflected immediately.

---

### User Story 3 - Taxonomy Management (Priority: P3)

An admin user manages Categories (hierarchical) and Tags (flat) to organize and group
content for navigation and discoverability.

**Why this priority**: Taxonomies enrich content organisation. They are not strictly
blocking but are required for meaningful post grouping.

**Independent Test**: An admin can create a "Technology" category and a "machine-learning"
tag, assign both to a post, and view them in their respective list screens — without
depending on User or Page management features.

**Acceptance Scenarios**:

1. **Given** I create a Category with a name and optional parent category, **When** it is
   saved, **Then** it appears in the Categories list and is selectable when editing a post.
2. **Given** a Category has posts assigned to it, **When** I delete the category, **Then**
   the posts are not deleted and their category association is cleared.
3. **Given** I create a Tag with a name, **When** it is saved, **Then** it appears in the
   Tags list and is assignable to posts.

---

### User Story 4 - User & Role Management (Priority: P4)

A super admin manages user accounts in the dashboard, assigns each user a role, and ensures
each role only permits access to the areas and actions that role is authorised to perform.

**Why this priority**: User management is required for a multi-person editorial team. Roles
ensure contributors cannot accidentally or maliciously perform destructive actions.

**Independent Test**: A super admin creates a user with the "Editor" role. That user logs in,
can manage posts and pages, but cannot see the User Management section.

**Acceptance Scenarios**:

1. **Given** I am a super admin, **When** I create a user account with an email, password,
   and role, **Then** the user can log into the admin dashboard with access limited to
   their assigned role's permissions.
2. **Given** a user has a restricted role (e.g., Author), **When** they access the
   dashboard, **Then** they cannot see or access areas outside their role's permitted scope.
3. **Given** a user account exists, **When** I deactivate it, **Then** the user can no
   longer log in to the dashboard.
4. **Given** only one Super Admin account exists, **When** someone attempts to deactivate
   it, **Then** the system rejects the action with a clear error message.

---

### User Story 5 - Media Management (Priority: P5)

An admin user uploads images and documents to a central Media Library, manages the library,
and assigns a featured image to any Post or Page.

**Why this priority**: Media enriches content with visual assets. Posts and Pages can be
published without it, so it comes after core content and user features but is still part
of Phase 1.

**Independent Test**: An admin can upload a JPEG image to the Media Library and assign it
as the featured image on an existing post — without relying on any other Phase 1 feature
beyond Post Management.

**Acceptance Scenarios**:

1. **Given** I am in the admin dashboard, **When** I upload an image file (JPEG, PNG, GIF,
   WebP, or SVG), **Then** it appears in the Media Library with its file name, type, size,
   and upload date.
2. **Given** I am editing a Post, **When** I open the Media Library and select an image as
   the featured image, **Then** the image is assigned to that post and shown as a preview
   in the post editor.
3. **Given** a file exists in the Media Library and is used as the featured image on a Post,
   **When** I delete that file, **Then** the file is removed from the library, the post's
   featured image is cleared, and a warning is displayed before the deletion is confirmed.
4. **Given** I am in the Media Library, **When** I search by file name or filter by file
   type, **Then** only matching files are displayed.
5. **Given** I attempt to upload a file that exceeds the size limit or has an unsupported
   file type, **When** the upload is submitted, **Then** the system rejects it with a clear
   error message describing the reason and the accepted formats/limits.

---

### Edge Cases

- What happens when two posts or pages share the same slug? The system MUST either
  auto-append a numeric suffix or reject the save with a clear, actionable error.
- What happens when a category with assigned posts is deleted? Posts MUST NOT be deleted;
  category association MUST be cleared.
- What happens when a tag is deleted? Posts MUST NOT be deleted; tag association is cleared.
- What happens when the last Super Admin is deactivated? The system MUST prevent this
  to avoid administrative lockout.
- What happens when a user accesses a section outside their role? The system MUST redirect
  with a clear "access denied" message — never silently show empty content.
- What happens when a media file used as a featured image is deleted? The post/page
  featured image MUST be cleared; the user MUST be warned before the deletion completes.
- What happens when an upload exceeds the file size limit or uses an unsupported type?
  The system MUST reject the upload with a clear, specific error message.

## Requirements

### Functional Requirements

- **FR-001**: The system MUST allow authorised users to create, view, edit, and delete Posts.
- **FR-002**: A Post MUST include: title, content body, URL slug (auto-generated from title,
  manually overridable), publication status (Draft / Published / Archived / Scheduled),
  publication date, assigned author, and optionally assigned Categories and Tags.
- **FR-003**: Admin MUST be able to schedule a Post for automatic publication at a future
  date and time.
- **FR-004**: Post URL slugs MUST be unique. The system MUST prevent or auto-resolve
  duplicate slugs.
- **FR-005**: The system MUST allow authorised users to create, view, edit, and delete Pages.
- **FR-006**: A Page MUST include: title, content body, URL slug, publication status, and
  optionally a parent page to create a hierarchical structure.
- **FR-007**: Page URL slugs MUST be unique. The system MUST prevent or auto-resolve
  duplicate slugs.
- **FR-008**: Admin MUST be able to create, view, edit, and delete Categories.
- **FR-009**: Categories MUST support optional parent-child relationships (multi-level
  nesting allowed).
- **FR-010**: Deleting a Category MUST NOT delete its associated Posts; the association
  MUST be removed instead.
- **FR-011**: Admin MUST be able to create, view, edit, and delete Tags (flat taxonomy —
  no parent-child relationship).
- **FR-012**: Deleting a Tag MUST NOT delete its associated Posts; the association is
  cleared.
- **FR-013**: Super Admin MUST be able to create, view, edit, and deactivate User accounts.
- **FR-014**: Every User MUST be assigned exactly one Role that governs their permitted
  actions within the admin dashboard.
- **FR-015**: The system MUST prevent deactivation of the last active Super Admin account.
- **FR-016**: The content editor for Posts and Pages MUST support basic rich text
  formatting: bold, italic, headings (H1–H4), ordered lists, unordered lists, and
  hyperlinks. No image embedding or block-based structure is required in this phase.
- **FR-017**: Admin MUST be able to list Posts and Pages and filter/search them by status,
  author, category, or date range.
- **FR-018**: Admin MUST be able to list Users and filter/search them by role or account
  status.
- **FR-019**: Admin MUST be able to assign multiple Categories and multiple Tags to a
  single Post.
- **FR-020**: Authorised users (Admin, Editor, Author) MUST be able to upload files to
  the Media Library.
- **FR-021**: Supported upload types MUST include images (JPEG, PNG, GIF, WebP, SVG) and
  documents (PDF). All other file types MUST be rejected with a clear error.
- **FR-022**: The system MUST enforce a maximum file size per upload. Uploads exceeding
  the limit MUST be rejected with a clear error message stating the limit.
- **FR-023**: The system MUST provide a browsable Media Library where users can view all
  uploaded files with their name, type, size, and upload date.
- **FR-024**: Admin and Editor roles MUST be able to delete any file from the Media Library.
  Authors MUST only be able to delete files they uploaded themselves.
- **FR-025**: When editing a Post or Page, an authorised user MUST be able to assign a
  featured image by selecting a file from the Media Library.
- **FR-026**: A Post or Page can have at most one featured image at a time. Assigning a
  new featured image MUST replace the previous one (not accumulate).
- **FR-027**: Admin MUST be able to search and filter the Media Library by file name,
  file type, or upload date.
- **FR-028**: When a file currently used as a featured image on any Post or Page is
  deleted, the system MUST warn the user before the deletion completes and MUST clear
  the featured image on all affected Posts and Pages.

### Key Entities

- **Post**: title, content, slug, status (Draft / Published / Archived / Scheduled),
  scheduled_at, published_at, author (User), featured_image (MediaFile, optional),
  categories (many-to-many), tags (many-to-many), created_at, updated_at.
- **Page**: title, content, slug, status, parent_page (self-referential, optional),
  author (User), featured_image (MediaFile, optional), created_at, updated_at.
- **Category**: name, slug, description (optional), parent_category (self-referential,
  optional).
- **Tag**: name, slug, description (optional).
- **User**: full_name, email, password (hashed), role, status (Active / Inactive),
  created_at, updated_at.
- **Role**: name, permissions (defines allowed actions per resource — Posts, Pages,
  Categories, Tags, Users, Media).
- **MediaFile**: name, file_type, file_size, status, uploaded_by (User), created_at.

## Success Criteria

- **SC-001**: A user with sufficient permissions can create and publish a post — including
  assigning categories and tags — in under 3 minutes.
- **SC-002**: All major list screens (Posts, Pages, Categories, Tags, Users) load and
  become interactive in under 3 seconds on a standard connection.
- **SC-003**: Role-based access restrictions are enforced without exception: no user can
  perform any action outside their role's permitted scope.
- **SC-004**: All data operations (create, update, delete) complete without silent data
  loss; errors surface with clear, actionable messages to the user.
- **SC-005**: An admin can locate any specific post, page, or user within 30 seconds using
  the available search and filter tools.
- **SC-006**: An admin can upload an image and assign it as the featured image on a post
  in under 2 minutes.
- **SC-007**: The Media Library loads and displays up to 500 files within 3 seconds on a
  standard connection.

## Assumptions

- This spec covers **Admin Dashboard — Phase 1**: Post management, Page management,
  Taxonomy management (Categories & Tags), Media management, and User/Role management.
- **Out of scope for this phase**: Themes, Plugins, Page Builder, Site Settings,
  public-facing web application, and public API. These will be specified separately as
  the spec grows progressively.
- File storage location (local disk vs. cloud object storage) is an infrastructure
  implementation detail outside the scope of this specification.
- Maximum file sizes default to 50 MB for images and 10 MB for documents. These limits
  will be made configurable in a future Settings phase.
- Authors can upload files for use in their own posts. Editing or deleting files uploaded
  by others is restricted to Admin and Editor roles.
- Login, logout, and password reset are treated as prerequisite infrastructure, not
  described as user-facing features in this spec.
- URL slugs are auto-generated from the title (lowercase, hyphens, no special characters)
  with the option for manual override before saving.
- The system uses a **4-role model**:
  - **Super Admin**: Full access to all areas including User management and system-level
    settings.
  - **Admin**: Full access to all content (Posts, Pages, Categories, Tags) and User
    management; no access to system-level settings (reserved for Super Admin).
  - **Editor**: Can create, edit, publish, and delete any Post or Page; can manage
    Categories and Tags; cannot access User management.
  - **Author**: Can create and edit their own Posts only; cannot publish without Editor/Admin
    review; cannot access Pages, Categories, Tags management, or User management.
