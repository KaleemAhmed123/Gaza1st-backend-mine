# Changes Audit

This file tracks the final implementation state after the early schema/API simplification pass. Earlier abandoned intermediate designs were removed so this audit matches the current codebase.

## 2026-05-16 - Project Guardrails And Planning Docs

### Files Added

- `AGENT.md`
  - Added project-specific Codex instructions.
  - Established `vision/requirements.md` as the MVP source of truth.
  - Established `vision/problem_statement.md` as context only.
  - Added collaboration rule: Codex is assistant, not pilot.
  - Added tech-lead pushback rule for constructive criticism.
  - Added requirement to update this audit after code changes.

- `ENGINEERING.md`
  - Added concise engineering rules focused on simplicity, readability, reuse, security, testing, and avoiding scope drift.

### Planning Files Added

- `plans/00_requirements_audit.md`
- `plans/01_user_journeys.md`
- `plans/02_data_model.md`
- `plans/03_architecture_decisions.md`
- `plans/04_security_rbac.md`
- `plans/05_mvp_scope.md`

These documents define the initial planning baseline and keep the work anchored to `vision/requirements.md`.

## 2026-05-16 / 2026-05-17 - Backend Foundation

### Project Setup

- `.gitignore`
  - Ignores dependencies, build output, environment files, upload storage, and logs.

- `.env.example`
  - Added local development environment template.
  - Includes API, JWT, CORS, cookie, and development admin variables.

- `package.json`
  - Added Express/TypeScript/Prisma backend scripts:
    - `dev`
    - `build`
    - `start`
    - `lint`
    - `prisma:generate`
    - `prisma:migrate`
    - `prisma:seed`
    - `prisma:seed:admin`
    - `prisma:seed:regional-admin`
    - `prisma:studio`

- `tsconfig.json`
  - Added strict TypeScript configuration.

### API Foundation

- `src/config/env.ts`
  - Added environment validation.

- `src/db/prisma.ts`
  - Added shared Prisma client.

- `src/shared/http.ts`
  - Added `ApiError`, `asyncHandler`, and `sendSuccess`.

- `src/shared/audit.ts`
  - Added audit-log helper.

- `src/middleware/auth.middleware.ts`
  - Added JWT cookie auth middleware.
  - Added role checks based on `User.roles`.
  - Added DB-backed role validation for sensitive routes.

- `src/middleware/error.middleware.ts`
  - Added not-found and global error handling.
  - Added clean Zod, multer, malformed JSON, Prisma unique, and Prisma foreign-key errors.

- `src/app.ts`
  - Added Express app, security middleware, CORS, JSON parsing, cookies, logging, and route mounting.

- `src/server.ts`
  - Added API startup and graceful Prisma disconnect.

- `src/modules/health/health.routes.ts`
  - Added `GET /health`.
  - Added `GET /health/db`.

## 2026-05-16 / 2026-05-17 - Final Database Schema

### Prisma Schema

- `prisma/schema.prisma`
  - Added PostgreSQL datasource and Prisma client generator.
  - Added enums:
    - `RoleCode`
    - `AccountStatus`
    - `ProfileStatus`
    - `VolunteerStatus`
    - `RegionalAdminStatus`
    - `Sex`
    - `GazaLocation`
    - `PassportStatus`
    - `PassportLocation`
    - `DocumentType`
    - `DocumentStatus`
    - `OfferReviewStatus`
    - `QueryStatus`
  - Added final models:
    - `User`
    - `StudentProfile`
    - `VolunteerProfile`
    - `RegionalAdminProfile`
    - `Region`
    - `University`
    - `ConfigOption`
    - `Offer`
    - `OfferRevision`
    - `Document`
    - `Query`
    - `QueryMessage`
    - `Announcement`
    - `AppConfig`
    - `AuditLog`

### Final Schema Decisions

- Fixed roles are stored directly on `User.roles RoleCode[]`.
- One regional admin belongs to exactly one region through `RegionalAdminProfile.regionId`.
- `Region` remains a real configurable master-data table because it owns relationships and access boundaries.
- `University` belongs to `Region`.
- `Offer` belongs directly to the student `User` through `studentUserId`.
- `Offer` keeps required `regionId` and optional `universityId`.
- `Offer.universityName` remains as fallback text for universities not yet in master data.
- `ConfigOption` stores simple editable dropdown values.
- `AppConfig` stores structured settings such as offer financial rules.
- `Document` remains the central private file metadata table.
- `AuditLog` remains generic instead of creating entity-specific activity-log tables.

### Migrations

- `prisma/migrations/20260517000000_clean_baseline/migration.sql`
  - Current clean baseline for the simplified Prisma schema.
  - Includes users, regions, universities, config, profiles, documents, offers, query/ticket tables, announcements, audit logs, and app config.

- `prisma/migrations/20260519000000_auth_tokens/migration.sql`
  - Added `AuthToken` and `AuthTokenType` for password reset and email verification.

- `prisma/migrations/20260519001000_query_acceptance/migration.sql`
  - Added `acceptedAt` for mentor query acceptance.

### Seed Scripts

- `prisma/seed.ts`
  - Seeds configured regions.
  - Seeds offer financial rules.
  - Seeds config options for course fields, course levels, offer types, query categories, and announcement categories.

- `prisma/seed-admin.ts`
  - Seeds development Master Admin:
    - `admin@example.com`
    - `AdminPassword123!`

- `prisma/seed-regional-admin.ts`
  - Seeds development UK Regional Admin:
    - `regional.uk@example.com`
    - `RegionalPassword123!`

## 2026-05-16 / 2026-05-17 - Auth APIs

### Files Added

- `src/modules/auth/auth.validation.ts`
- `src/modules/auth/token.ts`
- `src/modules/auth/auth.service.ts`
- `src/modules/auth/auth.controller.ts`
- `src/modules/auth/auth.routes.ts`

### Behavior Added

- Student registration.
- Volunteer registration.
- Login with httpOnly JWT cookie.
- Logout.
- Current user lookup.
- Role payloads sourced from `User.roles`.

### Routes Added

- `POST /api/auth/register/student`
- `POST /api/auth/register/volunteer`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

## 2026-05-16 / 2026-05-17 - Student Profile Review APIs

### Files Added

- `src/modules/student-profile/student-profile.validation.ts`
- `src/modules/student-profile/student-profile.service.ts`
- `src/modules/student-profile/student-profile.controller.ts`
- `src/modules/student-profile/student-profile.routes.ts`
- `src/modules/admin/student-profiles/admin-student-profile.validation.ts`
- `src/modules/admin/student-profiles/admin-student-profile.service.ts`
- `src/modules/admin/student-profiles/admin-student-profile.controller.ts`
- `src/modules/admin/student-profiles/admin-student-profile.routes.ts`

### Behavior Added

- Student profile read/update/submit.
- Edit allowed only in `draft` or `changes_requested`.
- Submission validates required profile fields and required documents.
- Master Admin list/detail/review for student profiles.
- Single profile review endpoint with `approved`, `changes_requested`, and `rejected`.
- Audit logs for profile submission and review actions.

### Routes Added

- `GET /api/student/profile/me`
- `PATCH /api/student/profile/me`
- `POST /api/student/profile/me/submit`
- `GET /api/admin/student-profiles`
- `GET /api/admin/student-profiles/:id`
- `PATCH /api/admin/student-profiles/:id/review`

## 2026-05-16 / 2026-05-17 - Document Upload APIs

### Files Added

- `src/modules/documents/document.constants.ts`
- `src/modules/documents/upload.middleware.ts`
- `src/modules/documents/document.validation.ts`
- `src/modules/documents/document.service.ts`
- `src/modules/documents/document.controller.ts`
- `src/modules/documents/document.routes.ts`

### Behavior Added

- Local private uploads under `uploads/private/`.
- File type validation for PDF/JPEG/JPG/PNG.
- 5MB max upload size.
- Profile document support:
  - `national_id`
  - `passport`
  - `moi_letter`
  - `consent_form`
- Offer document support:
  - `offer_letter`
  - `scholarship_letter`
- Re-upload supersedes previous active document of the same type/scope.
- Protected document download for owner or Master Admin.

### Routes Added

- `POST /api/documents`
- `GET /api/documents/:id/download`

## 2026-05-16 / 2026-05-17 - Offer Management APIs

### Files Added

- `src/modules/offers/offer.validation.ts`
- `src/modules/offers/offer-financial.ts`
- `src/modules/offers/offer.service.ts`
- `src/modules/offers/student-offer.controller.ts`
- `src/modules/offers/student-offer.routes.ts`
- `src/modules/offers/admin-offer.controller.ts`
- `src/modules/offers/admin-offer.routes.ts`

### Behavior Added

- Student offer list/detail/create/update/delete/submit.
- Offer APIs require approved student profile.
- Offer region can be resolved by `universityId`, `regionId`, or `universityCountry`.
- Offer document required before submit.
- Scholarship document required when scholarship is selected.
- Approved-offer edits create `OfferRevision` and return the offer to review.
- Backend financial summary calculation using configurable financial rules.
- Master Admin can review all offers.
- Regional Admin can review offers only for their `RegionalAdminProfile.regionId`.
- Approval marks the student's profile as having a verified offer.
- Audit logs for offer submit, removal, approved-offer edit, and admin review.

### Routes Added

- `GET /api/student/offers`
- `POST /api/student/offers`
- `GET /api/student/offers/:id`
- `PATCH /api/student/offers/:id`
- `DELETE /api/student/offers/:id`
- `POST /api/student/offers/:id/submit`
- `GET /api/admin/offers`
- `GET /api/admin/offers/:id`
- `PATCH /api/admin/offers/:id/review`

## 2026-05-17 - Config And Master Data APIs

### Files Added

- `src/modules/config/config.validation.ts`
- `src/modules/config/config.service.ts`
- `src/modules/config/config.controller.ts`
- `src/modules/config/config.routes.ts`

### Behavior Added

- Public read APIs for:
  - active regions
  - active universities
  - active config options by group
- Master Admin write APIs for:
  - config options
  - regions
  - universities
- Deactivation uses `isActive=false` and `deletedAt` instead of hard delete.

### Routes Added

- `GET /api/config/regions`
- `GET /api/config/universities`
- `GET /api/config/options`
- `POST /api/admin/config/options`
- `PATCH /api/admin/config/options/:id`
- `DELETE /api/admin/config/options/:id`
- `POST /api/admin/config/regions`
- `PATCH /api/admin/config/regions/:id`
- `DELETE /api/admin/config/regions/:id`
- `POST /api/admin/config/universities`
- `PATCH /api/admin/config/universities/:id`
- `DELETE /api/admin/config/universities/:id`

## 2026-05-17 - Queries / Ticketing APIs

### Files Added

- `src/modules/queries/query.validation.ts`
- `src/modules/queries/query.service.ts`
- `src/modules/queries/student-query.controller.ts`
- `src/modules/queries/admin-query.controller.ts`
- `src/modules/queries/mentor-query.controller.ts`
- `src/modules/queries/query.routes.ts`
- `src/shared/email.ts`

### Behavior Added

- Student-created in-app queries/tickets.
- Config-driven query categories through `query_category`.
- Query messages as chronological ticket replies, not threaded comments.
- Master Admin access to all queries.
- Regional Admin access only to queries linked to their region.
- Admin assignment of queries to active mentors.
- Mentor access only to assigned queries.
- Admin or assigned mentor can resolve a query.
- Resolved queries are read-only.
- Optional Resend email notifications are best-effort and never block query creation or replies.
- Offer-review alerting remains separate and deferred.

### Routes Added

- `POST /api/queries`
- `GET /api/queries/my`
- `GET /api/queries/:id`
- `POST /api/queries/:id/messages`
- `GET /api/admin/queries`
- `GET /api/admin/queries/:id`
- `PATCH /api/admin/queries/:id/assign`
- `POST /api/admin/queries/:id/messages`
- `PATCH /api/admin/queries/:id/resolve`
- `GET /api/mentor/queries`
- `GET /api/mentor/queries/:id`
- `POST /api/mentor/queries/:id/messages`
- `PATCH /api/mentor/queries/:id/resolve`

## 2026-05-17 - Announcements APIs

### Files Added

- `src/modules/announcements/announcement.validation.ts`
- `src/modules/announcements/announcement.service.ts`
- `src/modules/announcements/announcement.controller.ts`
- `src/modules/announcements/announcement.routes.ts`

### Behavior Added

- Global published announcements for all authenticated roles.
- Master Admin list/detail/create/update/delete for announcements.
- Category validation against `announcement_category`.
- Publish/unpublish support through `isPublished`.
- Soft delete with `deletedAt`.
- Audit logs for create, update, and delete actions.

### Routes Added

- `GET /api/announcements`
- `GET /api/announcements/:id`
- `GET /api/admin/announcements`
- `POST /api/admin/announcements`
- `GET /api/admin/announcements/:id`
- `PATCH /api/admin/announcements/:id`
- `DELETE /api/admin/announcements/:id`

## 2026-05-17 - Light Security Hardening

### Files Added

- `src/middleware/rate-limit.middleware.ts`

### Behavior Added

- Added `express-rate-limit`.
- Added general `/api` rate limiting.
- Added stricter auth route rate limiting.
- Added document upload route rate limiting.
- Added environment defaults for rate-limit windows and limits.
- Documented safe logging rules.
- Documented deferred CSRF, account lockout, and distributed rate limiting.
- Password reset and email verification were deferred at this point, then implemented later with hashed `AuthToken` records.

## 2026-05-17 - Admin Students Grid API

### Files Added

- `src/modules/admin/students/admin-student-grid.validation.ts`
- `src/modules/admin/students/admin-student-grid.service.ts`
- `src/modules/admin/students/admin-student-grid.controller.ts`
- `src/modules/admin/students/admin-student-grid.routes.ts`

### Behavior Added

- Added role-aware `GET /api/admin/students`.
- Master Admin can list all registered students with profile and offer summary fields.
- Master Admin can filter by profile status, passport status, Gaza location, consent, verified offer, and search text.
- Regional Admin can list only students with offers in the admin's assigned offer/university region.
- Kept `locationInGaza` separate from offer/university `Region` for access control.
- Added pagination with `page` and `pageSize`.

## 2026-05-17 - Admin Volunteers Grid API

### Files Added

- `src/modules/admin/volunteers/admin-volunteer-grid.validation.ts`
- `src/modules/admin/volunteers/admin-volunteer-grid.service.ts`
- `src/modules/admin/volunteers/admin-volunteer-grid.controller.ts`
- `src/modules/admin/volunteers/admin-volunteer-grid.routes.ts`

### Behavior Added

- Added role-aware `GET /api/admin/volunteers`.
- Master Admin can list all registered volunteers with status, roles, and profile summary fields.
- Master Admin can filter by volunteer status, role, preferred region, and search text.
- Regional Admin can list volunteers whose `preferredRegionId` matches the admin's assigned offer/university region.
- Added pagination with `page` and `pageSize`.

## 2026-05-18 - Admin Offers Grid Improvements

### Behavior Updated

- Extended existing `GET /api/admin/offers`; no new route added.
- Added filters for offer type, university name, course field, course level, funding type, scholarship flag, search, pagination, region, and status.
- Added response summary counts by offer type, university, funding type, and review status.
- Kept Master Admin access to all offers.
- Kept Regional Admin scoped to `RegionalAdminProfile.regionId`.
- Regional Admin cannot request another region's offers.

## 2026-05-18 - Postman Collection Cleanup

### Developer Testing Updated

- Updated `Gaza1st API.postman_collection.json` for easier developer testing.
- Added role-specific auth requests that capture httpOnly auth cookies into collection variables.
- Organized new grid requests into `13 Admin Students Grid` and `14 Admin Volunteers Grid`.
- Expanded `07 Admin Offer Review` with current filters, summaries, pagination, and review actions.
- Aligned Query/Ticketing payloads with the current API fields: `queryType`, `title`, and `assignedToUserId`.
- Added negative/security requests for invalid admin offer and volunteer grid access cases.
- Added `scripts/update-postman-collection.ps1` so collection changes can be regenerated without manual Postman editing.

## 2026-05-18 - CSV Export API Slice

### Behavior Added

- Added `GET /api/admin/students/export`.
- Added `GET /api/admin/volunteers/export`.
- Added `GET /api/admin/offers/export`.
- Exports reuse the existing grid filters and server-side regional scoping.
- Export responses return `text/csv` with attachment filenames.
- Export actions write audit logs with actor, scope, filters, and row count.
- Updated API docs, RBAC docs, flows docs, and Postman collection requests.

## 2026-05-18 - Offer Revision Visibility And Volunteer Assignment

### Behavior Added

- Admin offer list now includes `latestRevision` when an approved offer was edited and sent back to review.
- Admin offer detail now includes full `revisions` with `changedFields` and before/after values for field highlighting.
- Added `GET /api/admin/offers/:id/revisions` for direct change-log access.
- Added `PATCH /api/admin/volunteers/:id/assignment`.
- Master Admin can update volunteer preferred region, status, and mentor role enablement.
- Regional Admin can update only volunteers already assigned to their own region and cannot grant privileged roles.
- Volunteer assignment writes audit logs.

## 2026-05-18 - Admin Audit Log API

### Behavior Added

- Added `GET /api/admin/audit-logs`.
- Added `GET /api/admin/audit-logs/:id`.
- Supports filters for action, entity type, entity id, actor, date range, and pagination.
- Restricted audit-log visibility to active Master Admins only for MVP.
- Updated API docs, RBAC docs, flows docs, and Postman collection requests.

## 2026-05-18 - Dashboard Summary APIs

### Behavior Added

- Added `GET /api/student/dashboard`.
- Added `GET /api/admin/dashboard`.
- Added `GET /api/mentor/dashboard`.
- Student dashboard returns profile status, offer/query counts, recent offers, recent queries, and latest announcements.
- Admin dashboard returns lightweight counts and recent items; Regional Admin results are scoped to assigned offer/university region.
- Mentor dashboard returns assigned query counts and recent assigned queries.
- Detailed filtering and exports remain in the existing grid APIs.

## 2026-05-18 - Review Email Notifications And Document Download Audit

### Behavior Added

- Added best-effort review email notifications through the existing Resend-backed email utility.
- Profile submission now notifies active Master Admins when `RESEND_API_KEY` is configured.
- Offer submission and approved-offer edits now notify active Regional Admins for the offer region.
- If an offer region has no active Regional Admin, active Master Admins are notified instead.
- Email failures are logged and never block profile or offer workflows.
- Protected document downloads now write `document_downloaded` audit logs.

## 2026-05-18 - Temporary Profile Document Gate Relaxed

### Behavior Changed

- Temporarily disabled required profile-document checks during `POST /api/student/profile/me/submit` to speed manual API testing.
- Field validation still runs.
- Upload file type and size validation remains enabled.
- Re-enable document checks before production because the SRS requires consent and required documents before profile submission.

## 2026-05-19 - Password Reset And Email Verification

### Behavior Added

- Added `AuthToken` model and `AuthTokenType` enum.
- Added `POST /api/auth/forgot-password`.
- Added `POST /api/auth/reset-password`.
- Added `POST /api/auth/send-verification-email`.
- Added `POST /api/auth/verify-email`.
- Auth tokens are stored hashed, expire, and are single-use.
- Forgot-password response is generic to avoid email enumeration.
- Added `FRONTEND_URL` env variable for email links.

## 2026-05-19 - Mentor Query Acceptance

### Behavior Added

- Added `acceptedAt` to queries.
- Added `PATCH /api/mentor/queries/:id/accept`.
- Assigned mentors can accept only their own assigned queries.
- Accepting a query writes a `query_accepted` audit log.
- Kept the workflow simple: no extra query status was added.

## 2026-05-19 - Admin Grid Summaries

### Behavior Added

- Extended existing `GET /api/admin/students`; no new route added.
- Master Admin student grid now returns summary counts by profile status, passport status, Gaza location, consent, and verified offer.
- Regional Admin student grid returns only scoped total summary to avoid exposing extra profile details.
- Extended existing `GET /api/admin/volunteers`; no new route added.
- Volunteer grid now returns summary counts by volunteer status, role, and preferred region.

## 2026-05-19 - MVP Gaps And Deployment Documentation

### Documentation Added

- Added `documentation/mvp-gaps.md`.
- Added `documentation/deployment.md`.
- Updated `documentation/README.md`.
- Updated `documentation/setup.md`.

### Decisions Captured

- Profile document gate is intentionally bypassed only for testing and must be re-enabled before production/demo sign-off.
- Local upload storage is acceptable for development but not durable for hosted production.
- Render free hosting can be used for demo/staging with UptimeRobot keep-alive.
- Email deliverability requires a verified Resend domain before production.

## 2026-05-19 - Git Hygiene Cleanup

### Repository Rules Updated

- Updated `.gitignore` so project planning docs are no longer ignored.
- Kept `.env`, dependencies, build output, upload storage, logs, cookies, and local debug files ignored.
- Removed local Git exclude rules for `documentation`, `plans`, and `prisma/migrations`.

### Result

- Documentation, plans, and Prisma migrations are now visible to Git and can be committed intentionally.
- Local secrets and generated/runtime artifacts remain ignored.

## 2026-05-19 - Final Backend Cleanup Docs

### Behavior And Documentation Updated

- Added Node `22.x` engine pin for Render consistency.
- Updated testing docs to reflect the temporary profile document bypass.
- Documented that CSV exports must not include public document URLs.
- Clarified that protected document IDs or authenticated download paths are preferred for sensitive file references.

## 2026-05-19 - Postman Collection Overview Guide

### Developer Testing Updated

- Added a detailed collection-level testing story to `Gaza1st API.postman_collection.json`.
- Updated `scripts/update-postman-collection.ps1` so the collection overview survives future regeneration.
- The guide now gives a numbered API execution order from health checks through auth, profile, admin review, offers, revisions, queries, announcements, grids, dashboards, audit logs, auth recovery, and negative security tests.

## 2026-05-19 - Final Documentation Alignment

### Documentation Updated

- Updated `documentation/architecture.md` with the current backend modules and API coverage.
- Updated `documentation/models.md` to include `AuthToken` and `AuthTokenType`.
- Updated `documentation/database-schema.md` for `AuthToken`, query acceptance, and a clean relationship summary.
- Updated `documentation/database-erd.svg` to show query acceptance and auth tokens.
- Marked `plans/Simplified_Solution.md` as an external/reference document rather than the current implementation contract.
- Filled `documentation/setup.md` prerequisites for Node `22.x`, pnpm `10.18.0`, Supabase/Postgres, and `.env`.
- Clarified `documentation/auth-rbac.md` for the current DB-backed role middleware behavior.
- Added auth recovery and email verification flow documentation to `documentation/flows.md`.
- Fixed `documentation/testing.md` manual flow numbering and pointed developers to the Postman collection story.
- Updated `plans/04_security_rbac.md` so implemented auth-token flows are not still described as future work.

## 2026-05-16 / 2026-05-17 - Developer Documentation

### Documentation Added

- `documentation/README.md`
- `documentation/setup.md`
- `documentation/architecture.md`
- `documentation/api.md`
- `documentation/models.md`
- `documentation/flows.md`
- `documentation/auth-rbac.md`
- `documentation/file-uploads.md`
- `documentation/testing.md`
- `documentation/database-schema.md`
- `documentation/database-erd.svg`

### Documentation Coverage

- Local setup.
- Architecture overview.
- API routes and curl examples.
- Database schema and grouped ERD.
- Auth/RBAC.
- File uploads.
- User/system flows.
- Manual testing.

## Current Verification Status

- `corepack pnpm prisma:generate` passed after the Query model rename.
- Migration history was cleaned to the current baseline plus later auth-token and query-acceptance migrations.
- `corepack pnpm prisma migrate deploy` passed after the clean baseline reset.
- `corepack pnpm prisma:seed` passed and seeds `query_category`.
- `corepack pnpm lint` passed.
- `corepack pnpm build` passed.
- `corepack pnpm lint` passed after the Announcements API slice.
- `corepack pnpm build` passed after the Announcements API slice.
- `corepack pnpm lint` passed after the light security hardening slice.
- `corepack pnpm build` passed after the light security hardening slice.
- `corepack pnpm lint` passed after the Admin Students Grid API slice.
- `corepack pnpm build` passed after the Admin Students Grid API slice.
- `corepack pnpm lint` passed after the Admin Volunteers Grid API slice.
- `corepack pnpm build` passed after the Admin Volunteers Grid API slice.
- `corepack pnpm lint` passed after Admin Offers Grid improvements.
- `corepack pnpm build` passed after Admin Offers Grid improvements.

Earlier verification before the Query slice:

- `corepack pnpm prisma validate` passed.
- `corepack pnpm prisma migrate deploy` passed for the simplified schema migration.
- `corepack pnpm prisma:generate` passed.
- `corepack pnpm prisma:seed` passed.
- `corepack pnpm prisma:seed:admin` passed.
- `corepack pnpm prisma:seed:regional-admin` passed.
- `corepack pnpm lint` passed.
- `corepack pnpm build` passed.

## Known Non-Committed Local Files

These files should not be committed unless deliberately needed:

- `audit_report_gaza40`
- `plans/audit_report_gaza40`
- `*.cookies`
- `error.txt`

`Simplified_Solution.md` is optional reference material. Commit it only if the team wants to keep that external planning reference in the repo.

## 2026-05-26 - Auth Session Payload Enrichment

### Files Updated

- `src/modules/auth/auth.service.ts`
- `documentation/api.md`
- `plans/changes_audit.md`

### Behavior Updated

- Enriched auth user responses from register, login, and `GET /api/auth/me`.
- Auth responses now include display and integration fields needed by a separate frontend:
  - `fullName`
  - `phone`
  - `accountStatus`
  - `emailVerifiedAt`
  - `studentProfile`
  - `volunteerProfile`
  - `regionalAdminProfile`
- Kept the JWT payload minimal. The cookie token still signs only identity and role claims needed by backend middleware.

### Notes

- No new frontend-specific routes were added.
- The frontend should adapt to backend role names and the existing `{ data: ... }` response envelope instead of the backend duplicating routes for prototype naming.

## 2026-05-26 - Profile Document Submission Gate Restored

### Files Updated

- `src/modules/student-profile/student-profile.service.ts`
- `documentation/api.md`
- `documentation/architecture.md`
- `documentation/mvp-gaps.md`
- `documentation/testing.md`
- `scripts/update-postman-collection.ps1`
- `plans/changes_audit.md`

### Behavior Updated

- Re-enabled required profile document validation before `POST /api/student/profile/me/submit`.
- Profile submission now requires active `national_id` and `consent_form` documents.
- This intentionally shifts integration responsibility to the frontend: the onboarding flow must upload documents through `POST /api/documents` before submitting the profile for review.

## 2026-06-26 - CSV Generator Module Implementation

### Files Added

- `src/modules/csv-generator/csv-column-definitions.ts`
  - Defines `STUDENT_COLUMNS`, `MENTOR_COLUMNS`, and `REGIONAL_ADMIN_COLUMNS` as the single source of truth.
- `src/modules/csv-generator/csv-generator.validation.ts`
  - Enforces Zod validations, including the maximum 90-day range and column validation.
- `src/modules/csv-generator/csv-query-builder.ts`
  - Standardizes search filters, scoping Regional Admins to their respective regions.
- `src/modules/csv-generator/csv-storage.service.ts`
  - Manages uploads, signed URLs, and deletions using R2.
- `src/modules/csv-generator/csv-job.service.ts`
  - Oversees async background workers, listing, deleting, retrying, and scheduling cleanup.
- `src/modules/csv-generator/csv-generator.controller.ts`
  - Handles API requests and routes execution to core services.
- `src/modules/csv-generator/csv-generator.routes.ts`
  - Maps module handlers to HTTP routes with authentication and role filters.
- `src/modules/csv-generator/csv-generator.cron.ts`
  - Defines a daily cleanup job that runs at 02:00 UTC.
- `src/modules/csv-generator/student-export.service.ts`
  - Processes student placements pagination and parses financial gap values.
- `src/modules/csv-generator/mentor-export.service.ts`
  - Processes mentors and their assigned students/offers pagination.
- `src/modules/csv-generator/regional-admin-export.service.ts`
  - Processes regional admin placement exports.
- `src/modules/documents/csv-doc-token.ts`
  - Signs and verifies secure JWT tokens for offer letter direct-download links.

### Files Updated

- `prisma/schema.prisma`
  - Added enums `CsvDataset` and `CsvJobStatus`, and model `CsvJob`.
- `src/app.ts`
  - Registered `/api/csv-generator` routes.
- `src/config/env.ts`
  - Added configurable parameters for signed URLs and CSV doc links.
- `src/modules/documents/document.controller.ts` & `document.routes.ts`
  - Created unauthenticated JWT redirection handler for direct file downloads.
- `src/server.ts`
  - Added stuck job fail-safe recovery on startup and registered cleanup cron.


---

## 2026-07-07 — Bug-fix & feature batch (vibe-coder cleanup)

Fixes and small feature completions across backend + frontend (frontend repo:
`C:\Users\hp\Desktop\gaza40plus`). Grouped by the tracking IDs used during the work.

### Backend files updated

- `prisma/schema.prisma`
  - `DocumentType` enum: added `tawjihi`, `cv` (optional student docs).
  - `Announcement` model: added `guideFileName`, `guideStorageKey`, `guideStorageBucket` (PDF guide attachment).
- `src/modules/admin/volunteers/admin-volunteer-grid.service.ts` (A5)
  - Regional admins may now reject/manage volunteers in their own region OR unassigned volunteers
    (`preferredRegionId == null`); other regions still blocked.
- `src/modules/offers/offer.service.ts` (A7, B1, B2)
  - `submitMyOffer`: tags `OFFER_SUBMITTED` with `submissionKind` (`requested_edits` vs `new`).
  - `updateMyOffer`: emits an in-app `OFFER_SUBMITTED` event on approved-offer edits (was email-only).
  - New `removeOfferAsAdmin` (soft delete, `canReviewOffer` gate, audit `offer_removed_by_admin`).
  - `reviewOffer`: now allows re-review from `approved`/`rejected` (not just `under_review`); recomputes
    `hasVerifiedOffer` when un-approving.
- `src/modules/offers/admin-offer.controller.ts` & `admin-offer.routes.ts` (B1)
  - `deleteAdminOfferHandler` + `DELETE /api/admin/offers/:id`.
- `src/modules/notifications/notification.listeners.ts` (A7)
  - `OFFER_SUBMITTED` copy varies by `submissionKind` ("submitted an offer with requested edits").
- `src/modules/queries/query.service.ts`, `admin-query.controller.ts`, `query.routes.ts` (B3)
  - New `reopenAdminQuery` + `PATCH /api/admin/queries/:id/reopen` (resolved → assigned/open).
- `src/modules/csv-generator/csv-job.service.ts` (A8)
  - `getCsvJobDownloadUrl`: guards missing key/bucket, returns retryable 503 instead of a generic 500.
- `src/modules/announcements/*` (B6)
  - `setAnnouncementGuide` / `removeAnnouncementGuide` / `getAnnouncementGuideForDownload` in service;
    handlers + routes `POST`/`DELETE /api/admin/announcements/:id/guide` and public
    `GET /api/announcements/:id/guide` (redirects to signed URL or streams local).
- `src/modules/documents/document.constants.ts` (B7)
  - Added `tawjihi`, `cv` to allowed + profile + mentor-visible + regional-visible doc sets.

### New API routes (Postman collection needs regeneration)

- `DELETE /api/admin/offers/:id`
- `PATCH /api/admin/queries/:id/reopen`
- `POST /api/admin/announcements/:id/guide` (multipart), `DELETE /api/admin/announcements/:id/guide`
- `GET /api/announcements/:id/guide`

### Frontend files updated (gaza40plus)

- `src/components/shared/NotificationDropdown.tsx` (A1) — removed role-based link rewrite (caused 404s);
  uses backend-computed link as-is.
- `src/app/regional-admin/offer-reviews/page.tsx` (A2, B1, B2) — clear spinner on cache hit; delete button; re-review approved.
- `src/app/regional-admin/queries/page.tsx` + `src/app/admin/queries/page.tsx` (A3, B3) — optimistic query
  select; resolve + reopen buttons.
- `src/app/chat/components/NewDirectChatModal.tsx` (A4) — admin can pick target role (mentor, etc.).
- `src/app/student/offers/page.tsx` (A6) — client-side validation for courseField/courseLevel + placeholders.
- `src/app/admin/offers/page.tsx` (B1, B2, B4) — delete, re-review approved, and assign-mentor UI.
- `src/app/admin/students/page.tsx`, `regional-admin/students/page.tsx`, `admin/students/[id]/page.tsx`,
  `src/lib/apiAdapters.ts` (B5) — passport validity/expiry column + fuller detail (passport expiry/number,
  emergency email/location).
- `src/app/admin/announcements/page.tsx`, `src/components/shared/PublishedAnnouncementDetail.tsx`,
  `src/redux/slices/announcementsSlice.ts`, `src/lib/apiAdapters.ts` (B6) — PDF guide upload + download button.
- `src/app/onboarding/page.tsx` (B7) — optional Tawjihi + CV uploads with a "may affect funding" notice.
- `src/app/student/university-processes/page.tsx` (C) — guard regionId to a valid ObjectId before querying
  (fixes the "Validation failed" error).

### No change needed (verified already correct)

- Dashboard total funding gap already sums each student's smallest per-year gap across approved offers.
- Profile `changes_requested` already routes the student to a "Modify Profile Questionnaire" flow.
- Regional CSV export is already region-scoped.

## 2026-07-17 - Ponytail Audit Cleanup (duplication removal, no behavior change)

Follow-up to `/ponytail-audit`. Both findings were pure duplication — same result reachable through
a shorter path. No routes, payloads, or response shapes changed; RBAC semantics verified identical
before/after via live requests (see Verification below).

### Files Updated

- `src/shared/storage.ts`
  - Deleted `uploadFileToStorage` (file-path upload variant). Its local-fallback + R2 upload logic was
    a near-duplicate of `uploadToStorage` (buffer variant), differing only in how the body was read.
    `uploadToStorage` is now the only upload path into storage.
- `src/modules/csv-generator/csv-storage.service.ts`
  - Deleted `uploadCsvFile` (its only job was forwarding to the now-deleted `uploadFileToStorage`).
- `src/modules/csv-generator/csv-job.service.ts`
  - `processCsvJob`: reads the finished export file into a `Buffer` (`fs.readFile`) and calls the
    existing `uploadCsv`, instead of calling the separate file-path upload function.
- `src/middleware/auth.middleware.ts`
  - Deleted `requireActiveDbRole` and `requireAnyActiveDbRole` — both ran byte-identical logic to
    `requireRole` (check `req.authUser.roles` against an allow-list), just with narrower parameter
    types (`RoleCodeType` / `RoleCodeType[]` vs `string[]`). `requireRole`'s parameter type tightened
    to `RoleCodeType[]`; plain string-literal call sites (`["student"]`, `["master_admin", ...]`)
    still typecheck since Prisma's `RoleCode` is a string-literal union, not a runtime enum.
  - `requireActiveMentor` was left alone — it's a genuine shorthand (9 call sites) with a mentor-
    specific error message, not a duplicate.
- 4 route files updated to call `requireRole([...])` instead of the deleted functions:
  `admin-audit-log.routes.ts`, `config.routes.ts`, `admin-student-profile.routes.ts`,
  `announcement.routes.ts`.

### Verification

- `pnpm lint` (tsc --noEmit): clean.
- Live smoke test against a running server with real seeded accounts:
  - `master_admin` → 200 on all 4 routes whose middleware changed (`/api/admin/audit-logs`,
    `/api/admin/config/regions`, `/api/admin/student-profiles`, `/api/admin/announcements`).
  - `regional_admin` → 403 on the two master_admin-only routes, 200 on the multi-role route
    (`/api/admin/announcements`) — confirms the role gate still restricts, not just permits.
  - No cookie → 401.
  - Full CSV export round-trip (`students` dataset): job created → completed → real R2 signed URL
    generated → file downloaded back and content verified — exercises the entire rewritten upload path
    end-to-end against production storage, not a mock.

## 2026-11-02 - Public Site Content CMS (About, Impact, Stories, Media)

### Files Added

- `src/modules/site-content/` (routes, controllers, services, validation per feature)
  - `media.*`: image upload (magic-byte check, JPEG/PNG/WebP only, `sharp` re-encode strips metadata and caps size), public serving by DB id, admin preview of private assets.
  - `impact.*`: impact statistics CRUD, reorder, soft delete; public list.
  - `about.*`: block-based About page with draft and published copies; zod discriminated-union blocks; starter scaffold created lazily on first admin read.
  - `stories.*`: student stories with consent status, separate photo consent, publish/unpublish; public whitelist DTO.
  - `html-sanitizer.ts`: allowlist sanitiser applied on write to all rich text.
  - `request-actor.ts`: shared audit actor extraction.

### Files Changed

- `prisma/schema.prisma`: added `StoryConsentStatus`, `MediaAsset`, `ImpactStat`, `SitePage`, `StudentStory` (new collections only; apply with `pnpm prisma:push`).
- `src/app.ts`: mounted `/api/public` and `/api/admin/site`.
- `src/modules/config/app-config.controller.ts`: added `enable_public_stories` to the public config keys.
- `scripts/update-postman-collection.ps1`: new folder `17 Site Content (CMS)` and variables `storyId`, `mediaId`, `impactStatId`.
- `package.json`: added `sharp`, `sanitize-html`, `@types/sanitize-html`.

### Behaviour

- Admin routes: `master_admin` only; every mutation writes an audit log (no story text in metadata).
- A story is public only when published AND consent is `granted`; leaving `granted` unpublishes it and makes its photo private immediately. The photo is returned only with photo consent.
- Granting consent requires a note recording where the signed consent is held.

### Verification

- `pnpm lint` (tsc --noEmit): clean.
- `prisma db push` applied (additive: 4 new collections and their indexes).
- Live smoke test (47 checks, all passing) against a local server with the seeded development Master Admin: impact CRUD/reorder/date and public DTO; upload rejects SVG, renamed non-image, missing alt and >5MB; private story photo 404 publicly but previewable by admin; publish without consent -> 409; consent grant needs a note; photo hidden without photo consent and served (image/png, CORP cross-origin) with it; withdrawing consent removes the story and its photo immediately and blocks republish; public story DTO has no internal fields; audit rows written without story text; About validation (4 core areas, unique ids, unknown media), HTML sanitised, draft does not change public, publish bumps version.
- Bug found and fixed by the test: on MongoDB, Prisma `deletedAt: null` does not match a document where the field is missing, so creates now write `deletedAt: null` explicitly (see `scripts/backfill-mongo-deleted-at.ts` for the same issue elsewhere).
- Not covered: EXIF stripping on a real photo with GPS data (re-encoding with sharp drops metadata, not asserted by a test).
- Test data was removed afterwards. The About page was published once with the starter scaffold; it is not visible anywhere until the frontend page exists.

## 2026-11-02 - Retire homepage_metrics; Platform Settings regrouped

- `src/modules/config/app-config.controller.ts`: removed `homepage_metrics` from the public config keys. Nothing reads it any more (home and About pages use `ImpactStat` via `/api/public/impact`). Existing stored data is untouched.
- Frontend (`Gaza40Plus`): removed the "Global System Metrics" card and its load/save from `HomePageConfigsTab.tsx`; deleted the unused `FaqsTab.tsx`; `admin/settings/page.tsx` is now driven by one grouped list (Public Website, Lists & Reference Data, Platform Controls). No tab internals changed, so no existing setting was removed.

## 2026-11-02 - Retire legacy query tags; split Platform Configs / Miscellaneous

- Removed `require_admin_approval_tags` from the public config keys. The legacy "Support Query Tags" list (`query_category`) and its approval checkbox were read only by their own settings card; query routing uses `query_type`. Existing stored rows are left untouched; `scripts/backfill-query-types.ts` is kept as the historical migration.
- `documentation/api.md` and `documentation/database-schema.md`: `query_category` replaced with `query_type`.
- Frontend (`Gaza40Plus`): the two catch-all settings tabs were replaced by single-purpose tabs with the same behaviour and API calls: Query Types, Announcement Categories, Limits & Chat, Legal Documents. Deleted `SystemConfigsTab.tsx` and `MiscConfigsTab.tsx`. Each tab has its own load and Save, and Save is disabled until something changed (list tabs).

## 2026-11-29 - Blogger access for volunteers; multi-select degree/subject; PRD labels removed

Plan: `plans/2026-11-29-blogger-access-and-scholarship-multiselect.md`.

### Data model
- `Announcement.degreeLevel` / `subject` (string) replaced by `degreeLevels` / `subjects` (`String[]`, default `[]`); indexes moved to the array fields.
- `VolunteerProfile.isBlogger Boolean @default(false)`: capability flag, not a role (no change to `RoleCode`/`roles[]` or the JWT).
- One-off script `scripts/migrate-scholarship-multiselect.ts` (idempotent, raw Mongo): copies the legacy string into a one-element array, unsets the legacy field, defaults missing arrays to `[]`. **Run once per environment before deploying this backend**, then `prisma db push`. Done on the dev DB (2 scholarships migrated).

### API
- New mount `/api/blogger/announcements` (`bloggerAnnouncementRouter`) reusing the admin announcement handlers, gated by new `requireActiveBlogger` (DB-backed: active, non-deleted mentor, approved volunteer, `isBlogger`).
- `announcement.service.ts`: non-admin callers (bloggers) are limited to their own posts (list/get filter by `createdByUserId`; edit/delete/guide keep using `ensureAuthorOrAdmin`), to categories `scholarships`/`university_process`, and are forced `isPublic=true`, `regionId=null`. Master admin keeps full CRUD; regional admins still cannot edit others' posts.
- Scholarships require at least one degree level and one subject (create and update).
- Public filter `degreeLevel` / `subject` now matches when the array contains the value.
- Privacy: `createdBy` (id, name, email) removed from every announcement response; the frontend never read it. `createdByUserId` is also omitted from the public and logged-in reader endpoints (kept on management endpoints, which need it for ownership).
- `PATCH /api/admin/volunteers/:id/assignment` accepts `bloggerEnabled`. Master admin: any volunteer. Regional admin: only volunteers whose `preferredRegionId` is their region (unassigned and other regions -> 403). Never changes `volunteerStatus`/roles. Audit-logged via the existing `volunteer_assignment_updated` entry.
- `isBlogger` returned by `GET /api/auth/me` and `GET /api/admin/volunteers/:id`.
- Postman: new folder `18 Blogger Publishing` via `scripts/update-postman-collection.ps1`.

### Behaviour decisions (product owner, 2026-11-29)
- Blogger access off: posts stay published; only master admin can edit/delete them. Turning it back on restores the volunteer's control of their own posts.
- "Select all" stores the explicit list of options existing at that moment.
- Notifications unchanged.

### Frontend (`Gaza40Plus`, same branch name)
- `SearchableSelect` gained a `multiple` mode (checkboxes, Select all / Clear all, summary label); single mode unchanged.
- Admin announcements page body moved to `components/shared/AnnouncementsManager.tsx` with `mode: 'admin' | 'blogger'`; new route `/mentor/publishing`; mentor sidebar item "Scholarships & Processes" only when `isBlogger`.
- Admin and regional volunteer profile pages (previously two near-identical copies) now share `components/shared/VolunteerProfileView.tsx`, which adds the "Publishing Access (Blogger)" switch and a BLOGGER chip.
- "PRD" references removed from the admin announcement form labels and from code comments in the touched files.
- Public scholarship list/detail show and filter multiple degrees/subjects.

### Verification
- `pnpm lint` (backend tsc) clean; frontend `tsc --noEmit` clean, `pnpm build` succeeds, eslint error count on touched files equal to `main` (all pre-existing).
- API smoke test, 36/36 passing: toggle permissions (master, regional own/other region), toggle keeps approval, audit entry, blogger create/edit/delete own, category and degree validation, cross-blogger isolation (list/get/edit/delete), admin edits blogger posts, regional admin cannot, public filters on arrays, no author data on public/reader endpoints, toggle off/on behaviour, admin regression.
- UI walkthrough (headless Chrome), 9/9 checks + 14 screenshots.
- Test data left on the dev DB: volunteers `blogger.a.test@example.com`, `blogger.b.test@example.com` (password `Blogger@12345`), regional admin `ra.egypt.test@example.com` (`Regional@12345`, Egypt), one scholarship + one process by Blogger A. Their emails were marked verified directly in the dev DB so they could pass the email-verification gate.

### Known pre-existing issues seen (not changed)
- Volunteer profile "Regional Assignment" reads `regionalAdminProfile.region`, so volunteers always show "Global / Unassigned" even when assigned (e.g. Egypt).
- Volunteer profile "Assigned Students" links to `/regional-admin/students/:id`, which has no page (regional view only).

## 2026-12-13 - Shared Rich-Text Cleaner And Test Runner

### Backend
- `src/shared/rich-text.ts` added: `sanitizeRichText(html, { allowImages? })`, `PUBLIC_MEDIA_SRC`, `SanitizeOptions`. One allowlist cleaner intended for all rich-text fields.
- Keeps headings, inline marks, lists, blockquote, code blocks, links, coloured/highlighted spans, text alignment, spacer divs; images (figure/img/figcaption) only when `allowImages` is set and only from our own media URL.
- Drops scripts, event handlers, classes, unknown styles and pasted-office formatting; bare-domain links get `https://`; web links open in a new tab; runs of empty paragraphs collapse to one.
- The older cleaner in `site-content/html-sanitizer.ts` is untouched for now.
- `vitest` added with `pnpm test`; first tests in `tests/rich-text.test.ts`.
- Hardening: `mark` keeps `data-color` only when it is a plain hex or rgb colour; xmp, iframe, noembed, noframes, noscript, title and template are dropped together with their contents.

## 2026-12-13 - Rich Text Cleaned On Every Write

### Backend
- `richTextBody(max, opts)` added to `src/shared/rich-text.ts`: a zod string that is length-capped, cleaned by `sanitizeRichText`, then rejected with "Content is empty after removing unsupported formatting" when no text and no image is left. `allowEmpty` option skips the rejection.
- Announcement `body` (create, and update through `.partial()`), About block `html` (empty still allowed, no images), story `journey` (images allowed) now use it.
- `src/modules/config/homepage-faqs.ts` added with `homepageFaqsSchema` (max 50 items, question 1 to 300 chars, cleaned non-empty answer). The `homepage_faqs` config update validates with it, answers 400 with the first issue on failure and stores the cleaned value.
- The announcement body no longer has the old 3-character minimum; it only needs some content after cleaning.
- `site-content/html-sanitizer.ts` removed; nothing imports it.
- Tests: `tests/announcement-body.test.ts`, `tests/homepage-faqs.test.ts`.

## 2026-12-13 - Quill To Tiptap HTML Converter

### Backend
- `src/shared/quill-to-tiptap.ts` added: `convertQuillHtml(html)`, a pure, idempotent converter (uses `node-html-parser`, newly added) that does not sanitise; callers compose it with `sanitizeRichText`.
- Quill's single `<ol>` of `data-list` items is rebuilt into nested `ul`/`ol` lists (checklists become bullets, indent jumps are clamped one level at a time, a non-list node ends the run). `ql-ui` spans are removed, `ql-align-*` becomes `style="text-align: ..."`, other `ql-*` classes, `contenteditable` and `spellcheck` are dropped, `pre.ql-syntax` becomes `<pre><code>`, and runs of empty paragraphs collapse to one.
- Tests: `tests/quill-to-tiptap.test.ts`.
- Fix: list-item `ql-align-*` now carries over as `style="text-align: ..."` on the `<li>`; Quill 2 live-editor code blocks (`div.ql-code-block-container` with one `div.ql-code-block` per line) become `<pre><code>` with lines joined by newlines.

## 2026-12-13 - One-Off Rich-Text Conversion Script

### Backend
- `scripts/convert-rich-text.ts` added (`pnpm content:convert-rich-text [--apply]`): one-off Quill to Tiptap conversion of saved rich text; run before the frontend deploy. Dry run by default.
- Converts announcement bodies, `homepage_faqs` answers, About page `draft` and `published` block html (no images) and story `journey` (images allowed) with `sanitizeRichText(convertQuillHtml(old))`; writes only changed values.
- Prints `scanned/changed/images removed` per collection and a WARNING with row ids when an image would be dropped. Dry run shows 200-character excerpts for the first 3 changes; apply mode never prints content.
- Backfills `bodyMediaIds: []` on story documents that lack it (raw command, apply only).

## 2026-12-13 - Story Title And Consent-Gated Inline Photos

### Backend
- `StudentStory` gains `title String?` and `bodyMediaIds String[] @db.ObjectId @default([])` (pushed to the dev DB). Story create/update accept `title` (max 160) and both admin and public DTOs return `title`.
- `site-content/story-media.ts`: `extractStoryMediaIds(html)` returns unique media ids from `img src` values that match `/api/public/media/:id`, in first-seen order. Tests: `tests/story-media.test.ts`.
- `media.service.ts`: `setManyMediaPublic(ids, isPublic)`, one `updateMany` (no-op for an empty list).
- `stories.service.ts`: `syncPhotoVisibility` became `syncStoryMediaVisibility`; the main photo and every `bodyMediaIds` image are public only while the story is published with granted consent and photo consent (create, update, consent, publish, unpublish all call it). On create/update with `journey`, ids are extracted, checked to exist (else 400 `MEDIA_NOT_FOUND`) and stored; images removed from the journey become private; delete makes the photo and all body images private.
- Public DTO: without photo consent the journey is re-sanitised with images disallowed, so no `<figure>` is exposed.
- Postman: `scripts/update-postman-collection.ps1` adds `title` to Admin Create Story and an Admin Update Story request.

### Fix: story media fails closed
- `stories.service.ts`: every step that hides story images now runs before the story write (removed body ids and replaced photo on update, all media on delete, unpublish, and consent changes that cannot show photos), so a failure can only leave an image wrongly hidden, never public. Publishing and granting photo consent still sync after the write. The photo and body images are changed in one `setManyMediaPublic` call. A missing `bodyMediaIds` on older documents is read as `[]`.

## 2026-12-16 - Hidden Regions Can Be Added Again, One Contact Address, Gaza1st Naming

### Backend
- `config.service.ts` `createRegion`: adding a region whose name matches a hidden one (soft-deleted, or saved without a `deletedAt` field) brings it back under the same id. A listed duplicate, or a code held by a different hidden region, answers 409 with a message naming that region. `createRegionSchema` trims `code` and `name`.
- `csv-import.service.ts`: region rows go through `createRegion`; university rows are saved with `deletedAt: null`, so imported rows show up in the lists.
- `shared/contact.ts` added with `CONTACT_EMAIL`; used by the profile-rejected email and the default About page button. `ADMIN_CONTACT_EMAIL` is no longer read. Profile review emails link to `env.FRONTEND_URL`.
- Product name changed from the old name to Gaza1st in docs, scripts, the email logo id, the package name and the Postman collection (file renamed). Repo, server, database, bucket and container names are unchanged.
- Tests: `tests/region-restore.test.ts`.

### Frontend
- `lib/contact.ts` added with `CONTACT_EMAIL`, replacing every hard-coded address and `NEXT_PUBLIC_ADMIN_CONTACT_EMAIL`. Session cache key is now `gaza1st_session_user`.
- Partnership wording removed from scholarships, processes and the announcement templates.

## 2026-12-16 - University Lists Show Every University

### Backend
- `config.service.ts` `listUniversities` (`GET /api/config/universities`): removed the 50-row limit. Dropdowns load this list once and search inside it, so universities after the first 50 names could not be found. Response shape is unchanged.
- Tests: `tests/university-list.test.ts`.

### Frontend (branch `fix/incomplete-lists`)
- `lib/fetchAllPages.ts` loads every page of a paged endpoint. Used by the mentor pickers (admin and regional offers and queries, approved volunteers only), mentor offers and students, and every student offers list.
- `paginationFrom` in `lib/apiAdapters.ts` reads page info from the nested `/api/admin/offers` response. The admin and regional offer screens read it from the wrong level, so they never showed a second page.
- Regional students and volunteers are paged and searched on the server (`components/shared/PaginationBar.tsx`); regional offer search also runs on the server.
- `useUrlSelector` takes an optional `loadMissing`, so a linked offer opens even when it is not on the loaded page.
- The notification dropdown has a "Show older" button.

## 2026-12-16 - Public Posts Can Have A Region

### Backend
- `announcement.service.ts`: a public post's region only describes it. `buildRegionFilter`, `ensureAnnouncementViewAccess` and the regional admin list let everyone see public posts whatever their region. Portal-only regional posts are still restricted.
- `applyBloggerConstraints` no longer clears `regionId`, so mentors who publish can set a region. Their posts are still always public.
- Tests: `tests/announcement-region.test.ts`.

### Frontend (branch `fix/incomplete-lists`)
- `AnnouncementsManager`: the region picker also shows for public posts (empty means all regions), and the badge names the region. Scholarships now save their associated university; before, only university processes did.
- Mentor offers: the details panel sits beside the list on wide screens again.
- `AnnouncementsManager`: a Regional (Portal) post cannot be saved without a region; before, it was saved as global.
- `getDeadlineInfo` in `lib/scholarshipConstants.ts` replaces `getDeadlineDisplay` and is the only rule for scholarship deadlines (label, badge, count, filters). Open through the whole deadline day (UTC), closed automatically afterwards, and never "closing soon" when closed, paused or opening soon.
- "Closing soon" now starts 30 days before the deadline (was 14), on the website and in the `deadlineStatus` query of `GET /api/announcements/public`, which also counts whole UTC days now.
- `getApplyLink` hides the Apply button of closed scholarships on the public pages and the portal detail page. The Open filter lists only scholarships taking applications (not paused or opening soon).

## 2026-12-20 - Emails Use The New Logo

### Backend (branch `fix/email-logo`)
- `LOGO.png` (repo root) replaced with the new Gaza1st logo, a copy of the frontend's `public/LOGO.png` (light version, for the dark email header). The 2026-12-11 redesign changed the logo only in the frontend, so every email (verification, welcome, password reset, reviews, offers, queries, chat, regional admin invites) still attached the old emblem.
- `email.ts`: comment saying the file must be replaced whenever the frontend logo changes.
- `email-templates.ts`: `TEMPLATE_COLORS` now uses the website palette from the frontend's `src/lib/theme.config.ts` (maroon `#582F31` header and buttons, tan accents, warm text, background and borders) instead of the old teal and grey. The regional admin credentials box is light tan instead of green. Every colour in the emails now comes from `TEMPLATE_COLORS`.
- Email greetings. `emailTemplates.notification` takes `name: string | null`; null greets with "Hello," and is used for one email shared by several admins. `adminNewVolunteer` also says "Hello," (was "Hello Admin,").
- `query.service.ts`: `notifyAssignee` and `notifyStudent` take the recipient (`EmailRecipient`: email and full name) and greet them by name; before, they said "Hello Mentor," and "Hello Student,". `createQuery` keeps the auto-assignee's name (`autoAssignee`), and every assignee lookup selects `fullName`. The new-query and escalation emails to admins say "Hello," (was "Hello Admin," / "Hello Regional Admin,").
- Tests: `tests/email-greeting.test.ts`.

## 2026-12-20 - Announcement Deadline Validation

### Backend (branch `fix/announcement-deadline-validation`)
- `announcement.validation.ts`: `deadline` (create and update) must be a real date with a UTC year from 2000 to 2100; anything else is a 400 "Deadline must be a real date between the years 2000 and 2100" (in `error.fields`). Before, any string was turned into a Date: a typo in the date picker's year (82027) and unparseable text reached Prisma, which cannot store them, and the request failed with a 500 "Internal server error" (seen in production on 2026-12-20, three failed publishes of an Italy scholarship).
- Tests: `tests/announcement-deadline.test.ts`.

### Frontend (branch `fix/scholarship-form-and-official-link`)
- `AnnouncementsManager`: the deadline input has `min`/`max` 2000-01-01 to 2100-12-31 and `validate` checks the year; the PDF guide must be a PDF of at most 5 MB (same limit as the backend upload) before anything is saved; a note beside the Publish button points to field errors above. After a successful save the form switches to editing that post, so if the guide upload then fails the error says the post was saved and Update retries (PATCH) instead of creating a duplicate. Server field errors (`error.fields`) are shown via `apiErrorMessage`.
- `PublishedAnnouncementDetail` (portal announcement page for every role): "Official Webpage" button for `officialUrl`; before, only the public `/scholarships/[id]` page showed it.

## 2026-12-20 - Bad Input No Longer Causes 500s (Production Logs Of 2026-12-18)

### Backend (branch `fix/prisma-bad-input-500s`)
- University search (`GET /api/universities/search`). Prisma's MongoDB connector sends `contains` to the server as an unescaped regex, so a name with an unbalanced bracket ("Roma Tre University (Uni", "Università degli Studi Roma Tre)") failed with P2010 and returned 500, and "." or "*" acted as wildcards. New `shared/search.ts` `escapeRegex` escapes the term in `searchUniversities`. New `university.validation.ts` `universitySearchQuerySchema` validates the query (`q`, `regionId` must be an ObjectId, `limit` a positive integer, default 20, still capped at 50 in the service); a malformed `regionId` is now a 400 instead of a P2023 500.
- `mentor-student.controller.ts` (`GET /api/mentor/students/:id`): the id is validated with `objectIdSchema`, so a non-ObjectId such as `ex-st` is a 400 instead of a P2023 500 from `offer.findMany`.
- Socket `mark_read`. A master admin can open any group without being a member, so `conversationMember.update` found no row and logged P2025. New `chat.service.ts` `markConversationRead` validates the conversation id (400), uses `updateMany`, does nothing for a non-member master admin (no read position to keep, no broadcast), and refuses other non-members (403). `chat.socket.ts` sends these back as the socket `error` event, as `send_message` does; other failures still log and now also send an `error` event.
- Every other search and filter also escapes user text with `escapeRegex`. Tested against MongoDB: Prisma treats `startsWith` and case-insensitive `equals` as unescaped regexes too, not only `contains`. Fixed in `admin-student-grid.service.ts` and `admin-volunteer-grid.service.ts` (grid search), `announcement.service.ts` (public scholarship and announcement search), `chat.service.ts` (user search by name, email and university), `config.service.ts` (university lists), `csv-query-builder.ts` (scholarship name), `offer.service.ts` (admin offer search and the offer type, university, field and level filters, and the `universityCountry` region lookup when creating or editing an offer), `query.service.ts` (admin and mentor title and assignee filters) and `csv-import.service.ts` (region and duplicate-university lookups; a "." in a name could match a different university and report a false duplicate). Escaped `equals` is still an exact, case-insensitive match.
- `chat.service.ts` imports `getAppConfig` statically instead of with an inline `require` (there is no import cycle), so the chat search can be tested.
- No route, payload or success response changed, so the Postman collection is unchanged.
- Tests: `tests/university-search.test.ts`, `tests/mentor-student-id.test.ts`, `tests/chat-mark-read.test.ts`, `tests/search-term-escaping.test.ts`.

## 2026-12-31 - Partners Section On The Home Page

### Backend
- New `GET /api/public/partners` and `GET`/`PUT /api/admin/site/partners` (master_admin). The section (heading, subheading, ordered partners) is one `AppConfig` value, `homepage_partners`, so there is no schema change. Each partner has a logo (`mediaId`, uploaded through `/api/admin/site/media`) and an optional name and http(s) link. Tests: `tests/partners.test.ts`.

### Frontend
- Settings > Public Website > Partners edits the whole section. The home page shows it below the impact numbers, and hides it while there are no partners. A name appears below a logo only when one is set.
