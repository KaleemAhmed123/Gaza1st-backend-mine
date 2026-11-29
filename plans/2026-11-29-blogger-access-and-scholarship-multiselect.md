# Plan — Blogger access, multi-select Degree/Subject, remove PRD labels

Branch (both repos): `feature/blogger-access-multiselect-scholarships`
Status: **decisions confirmed — awaiting go-ahead to implement**

---

## What I found in the real code (drives every decision below)

- Public **Scholarships** (`/scholarships`) and **Processes** (`/processes`) are not separate models. Both are
  `Announcement` rows: `category = "scholarships"` / `"university_process"`, `isPublic = true`, `isPublished = true`.
  Public pages read `GET /api/announcements/public?category=…` (no login).
- Admin CRUD lives in `/api/admin/announcements` (master + regional admin) and one 1268-line page
  `app/admin/announcements/page.tsx` (regional admin re-exports the same page).
- **Ownership rule already exists**: `ensureAuthorOrAdmin()` in `announcement.service.ts` lets only the author or a
  master admin edit/delete/upload-guide. Bloggers will reuse it — no new permission engine.
- `degreeLevel` and `subject` are **single `String`** fields in Mongo. Existing scholarships hold a string value.
- The dropdown is `components/ui/SearchableSelect.tsx` (single value only, used in ~59 places). No multi-select exists.
- Volunteer profile page already updates via `PATCH /api/admin/volunteers/:id/assignment` (audit-logged).
- Frontend user has a single `role` (derived from the `roles[]` array by priority in `apiAdapters.mapBackendRole`).

---

## Feature 1 — Degree Level & Subject Area become multi-select with “Select all”

### Backend
1. `prisma/schema.prisma` (Announcement): replace `degreeLevel String?` / `subject String?` with
   `degreeLevels String[] @default([])` / `subjects String[] @default([])` (+ indexes).
2. **One-off migration script** `scripts/migrate-scholarship-multiselect.ts` (pattern of the existing
   `scripts/backfill-*.ts`): for every announcement with old string `degreeLevel`/`subject`, write it as a
   one-element array into the new field and `$unset` the old field. Idempotent; prints counts. Must run **before**
   the new backend is deployed (otherwise old rows just show no degree/subject — no crash, but data looks lost).
3. `announcement.validation.ts`: `degreeLevels: z.array(z.string()).optional()`, `subjects: …`. Public list query
   keeps a single `degreeLevel`/`subject` filter param.
4. `announcement.service.ts`: create/update map the arrays; public filter uses `{ degreeLevels: { has: x } }`.

### Frontend
5. **Extend `SearchableSelect` with a `multiple` mode** (discriminated props: `value: string[]`,
   `onChange(string[])`) instead of a new component — search, outside-click, keyboard and styling stay in one place
   (DRY). Multi mode adds: checkbox per row, a **“Select all / Clear all”** row at the top (acts on the filtered
   list when searching), the dropdown stays open while picking, and the trigger shows
   `Master's, PhD` → `3 selected` → `All selected`. Single mode is untouched, so the other ~59 usages are unaffected.
6. Admin form: Degree Level / Subject Area use `multiple`; at least one required (validated client- and
   server-side for scholarships).
7. `apiAdapters.normalizeAnnouncement`: expose `degreeLevels: string[]`, `subjects: string[]`.
8. Public `/scholarships` list: filter = “scholarship's list contains the selected value”; cards show up to 2 badges
   + “+N more”. `/scholarships/[id]`: shows all labels.

**My call (tell me if wrong):** “Select all” stores the explicit list of currently-configured options. If an admin
later adds a new subject in Settings, old scholarships don't automatically include it.

## Feature 2 — Remove PRD references from the UI

Remove “(PRD Compliant)”, “(PRD 6.6)” ×2, “(PRD 6.4)” from visible labels in `app/admin/announcements/page.tsx`.
These are the only user-visible ones (checked both repos + locales). I'll also strip the `PRD x.x` code comments in
the same files since I'm touching them anyway (zero risk).

## Feature 3 — “Blogger” toggle for volunteers

Not a new role: a **capability flag** on the volunteer.

### Why a flag and not a `blogger` entry in `roles[]`
- `roles[]` is copied into the JWT and the frontend collapses it to one primary role — adding a role risks changing
  routing/home page and leaves stale permissions in issued tokens until refresh.
- A DB flag is checked on every request, so toggling **off** takes effect immediately.

### Backend
1. Schema: `VolunteerProfile.isBlogger Boolean @default(false)` (no migration needed; default false).
2. Toggle: add `bloggerEnabled: z.boolean().optional()` to the **existing** `updateVolunteerAssignmentSchema`;
   `updateVolunteerAssignment` writes `isBlogger`. master admin: any volunteer; regional admin: only volunteers in their region (see decision 6). It never touches
   `volunteerStatus`/roles, so toggling never rejects or removes the volunteer. Recorded in the existing audit log →
   shows in the profile's “Audit Logs” tab automatically.
3. Profile GET + `/api/auth/me` select `isBlogger`.
4. Middleware `requireActiveBlogger` (next to `requireActiveMentor`, DB-backed): account active, not deleted,
   volunteer **approved**, `isBlogger = true`.
5. New mount `/api/blogger/announcements` → **same controller handlers** as admin (list/get/create/update/delete,
   guide upload/remove). The service applies blogger rules when the caller is not an admin:
   - list & get: only rows they created;
   - create/update: category must be `scholarships` or `university_process`; forced `isPublic = true`,
     `regionId = null` (same as admin's “Public” scope);
   - edit/delete/guide: existing `ensureAuthorOrAdmin` → **only their own**. Master admin keeps full CRUD on
     everything (unchanged).

### Frontend
6. Volunteer profile page (`/admin/volunteers/[id]`, Overview tab): new full-width **“Publishing Access”** card
   under the two info cards — a switch “Blogger access: can publish & manage their own Scholarships and Processes
   on the public site”. Instant save, spinner while saving, success/error message reusing the page's existing banner,
   switch reverts on failure. If the volunteer isn't approved, a small note says the access only works while approved.
   Header also shows a small “BLOGGER” chip next to “APPROVED” when on.
7. User type gets `isBlogger`; mentor sidebar shows **“Scholarships & Processes”** only when `isBlogger`.
8. New route `/mentor/publishing` reusing the admin announcements screen. I'll extract the page body into a
   shared component `AnnouncementsManager` with a `mode: 'admin' | 'blogger'` prop:
   - admin mode: exactly today's behaviour (admin + regional admin pages become thin wrappers);
   - blogger mode: API base `/api/blogger/announcements`, category picker limited to Scholarship / University
     Process, scope controls hidden (always public), page title “My Scholarships & Processes”.

## Decisions confirmed by product owner (2026-11-29)

1. **DB:** local `.env` Atlas cluster is the dev DB — schema push + migration script run there.
2. **Personal data:** announcement responses currently include `createdBy { id, fullName, email }` + `createdByUserId`.
   Verified: the frontend never reads `createdBy` anywhere; `createdByUserId` is read only on the admin
   announcements screen (to show Edit/Delete). → Remove author data from the **public** endpoints and the
   logged-in student/mentor read endpoints. Keep `createdByUserId` only on admin/blogger management endpoints.
3. **Notifications:** no change to the notification service.
4. **Blogger access turned off:** their posts stay as they are; only (master) admin can edit/delete them. Turning
   access back on returns edit/delete power to the volunteer for their own posts. (Falls out naturally: ownership
   check + `requireActiveBlogger` on the blogger API.)
5. **Select all:** saves the explicit list of options existing at that moment (option A).
6. **Regional admin:** may toggle blogger access only for volunteers whose `preferredRegionId` equals their region
   (not unassigned, not other regions) — enforced in the service.
   - Correction to my earlier note: `/regional-admin/volunteers/[id]` **does exist** (added 2026-06-25, commit
     a299f4f). It is a near-identical copy of the admin profile page (only back-links/labels differ). Backend already
     scopes both the list and the profile to the regional admin's own region.
   - DRY: extract the shared body into one `VolunteerProfileView` component with a `basePath` prop; both routes become
     thin wrappers, and the Publishing Access card is written once.
   - The chat “profile link” concern is withdrawn — the route exists.

## Verification (local, screenshots sent to you)
- `pnpm lint` (backend typecheck) + frontend `pnpm lint` and `pnpm build`.
- Run backend :4000 + frontend :3000, use Playwright/headless browser for screenshots:
  1. Admin form: multi-select open with Select All; labels without PRD.
  2. Public `/scholarships` card + detail showing multiple degrees/subjects; filter works.
  3. Admin toggles blogger on a test volunteer (created via signup + approve); audit log entry.
  4. Blogger logs in → sees menu → creates scholarship + process → visible on public pages.
  5. Blogger A cannot edit Blogger B's post (API 403) and doesn't see it in their list; admin can edit both.
  6. Toggle off → menu gone, API 403, volunteer still Approved.
- Update `plans/changes_audit.md` + Postman script, commit, push both branches.
