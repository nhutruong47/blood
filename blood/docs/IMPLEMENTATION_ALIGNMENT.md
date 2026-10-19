# Implementation Alignment

This note tracks code changes made to align the application with the architecture, ERD, and workflow documents.

## Implemented

- Added `identity.domain.UserProfile` as a separate profile table linked one-to-one with `users`.
- Added profile fields from the ERD/business docs:
  - `phone`
  - `birthDate`
  - `gender`
  - `address`
  - `latitude`
  - `longitude`
  - `emergencyAlertOptIn`
  - `lastDonationDate`
  - `nextEligibleDate`
- Added `GET /api/profile` and `PUT /api/profile` for authenticated users.
- New donor registration now creates a default profile.
- Local H2 seed data now includes donation locations, schedules, and user profiles.
- Test profile now runs with H2 and Flyway disabled so backend tests do not require SQL Server.
- Public donation centers have local seed data for Ho Chi Minh City and Ha Noi.
- Frontend profile page now reads real profile data from the backend.
- Frontend eligibility check now matches the backend eligibility DTO.

## Phase 1 - Foundation & Security Hardening

Implements the must-fix items S-1 to S-10 from `docs/PRODUCTION_LAUNCH_ROADMAP.md` section 2.1.

| Item | Status | Change |
| --- | --- | --- |
| S-1 | Done | `SecurityConfig` permit list covers `/api/login`, `/api/register`, `/api/refresh`, `/api/logout` is authenticated, `/api/forgot-password`; everything else is deny-by-default. Added explicit 401/403 JSON handlers. |
| S-2 | Done | `SessionUser` and all `HttpSession` usage deleted; controllers use `@AuthenticationPrincipal` plus `@PreAuthorize`. |
| S-3 | Done | Refresh-token rotation on every `/api/refresh`; a replayed (already-rotated) token revokes the whole family. `RefreshToken.revokedAt` records consumption instead of deleting the row. |
| S-4 | Done | `/api/logout` revokes the refresh-token family and denies the presented access token via `TokenDenyList` until its natural expiry. |
| S-5 | Done | Single compatibility policy: `ReservationService.compatibleDonorGroupsFor` / `countAvailable` are the only path used by both `canReserve` and `reserve`. |
| S-6 | Not started | MFA for staff/admin is its own workstream. |
| S-7 | Done | `SecurityPropertiesValidator` fails startup in production on a missing, short, or documented-example `app.jwt-secret`. `JwtTokenProvider` no longer materialises a random per-restart fallback. |
| S-8 | Done | `GlobalExceptionHandler` only exposes the exception class name outside production. |
| S-9 | Done | Forwarding headers are honoured only from `app.security.trusted-proxies` (`ClientIpResolver`), used by both rate limiting and audit. The duplicate naive `RateLimitFilter` was deleted. |
| S-10 | Not started | Password reset / email verification delivery. |

Supporting changes:

- Access-token lifetime reduced from 24h to 15m, with a 30-day refresh token.
- `AuditService` now persists `ipAddress` and `deviceId`, captured by `AuditContextFilter`.
- `JwtAuthenticationFilter` rejects deny-listed tokens and no longer 500s for a deleted account.
- `AbstractIntegrationTest` resets the schema via H2 `TRUNCATE` with referential integrity suspended, replacing per-class FK-ordered `deleteAll()` chains that broke whenever a new FK to `users` was added.
- Frontend: `axios-instance` refreshes on 401 and replays the request (one shared in-flight refresh), `VITE_API_BASE_URL` replaces the hardcoded `localhost:8080`, `MainLayout` logout now calls the server instead of only clearing `localStorage`.

## Frontend Correctness Fixes (browser-verified follow-up)

Found by driving the running app in a real browser (build/lint alone did not surface these):

| | Issue | Fix |
|---|---|---|
| F-1 | `AuthContext.login` read `response.data.data`, but `customInstance` already unwraps the Axios response — so it read one level too deep, got `undefined`, and the `if (data?.accessToken)` guard silently discarded it. **No token was ever stored after a successful login.** The same off-by-one broke `refreshToken` in the method directly below it. | Read `response.data` (the `ApiResponse` body). Confirmed against the live response shape `{success, message, data:{accessToken, refreshToken, user}}`. |
| F-2 | `/dashboard` was registered without `RoleGuard` even though its sibling route group had one. Because F-1 left every login unauthenticated, the app fell back to `/dashboard` and *appeared* to work — masking F-1. | Wrapped the authenticated route group in `RoleGuard`. Logged-out `/dashboard` now redirects to `/login`. |
| F-3 | `DonorDashboardPage` rendered a hardcoded `MOCK_USER`: a complete fabricated profile (name "Nguyen Van A", blood type, 5 donations, 15 lives saved, impact score 85, badges, appointments, next-eligible date) plus invented blood-inventory levels — shown to whoever opened the page, including logged-out visitors. It also implied fabricated emergency need ("urgent need for O+ blood"). | Profile now comes from the authenticated session; sections with no backing API show an honest empty state. Removed the false emergency claim. |
| F-4 | Login redirect read `user` from context immediately after `await login()`, before React committed the state update, so `user?.role` was always `undefined` and every role fell through to the fallback `/dashboard` instead of its own portal. | `login()` resolves with the authenticated user; `LoginPage` redirects using that value. Verified: a DONOR now lands on `/donor/dashboard`. |
| F-5 | Live inventory on the donor page was invented rather than fetched. | Replaced with an explicit "not available yet" state; wiring the real endpoint is follow-up work. |

Dependency hygiene: `axios` (the app's HTTP client, 5 advisories including a DoS) and `react-router-dom` were upgraded within their existing semver ranges; `npm audit fix` cleared the transitive `moment` and `fast-uri` advisories. Whole tree now reports **0 vulnerabilities**.

## Schema Ownership (deploy blocker resolved)

The empty `V1__Baseline.sql` made a fresh deploy impossible: Flyway applied nothing, then
`ddl-auto=validate` aborted startup on the first missing table (`audit_event`). Local runs hid it
because the `local` profile uses `create-drop` with Flyway disabled.

`V1__Baseline.sql` now contains the real schema — 22 tables, 30 foreign keys, 8 indexes, generated
from the entity model via `jakarta.persistence.schema-generation` with the SQL Server dialect (not
hand-written, so it cannot drift from the mappings). To change the schema, add a new migration;
never edit an applied one.

Regenerating after an entity change:

```bash
./mvnw spring-boot:run -Dspring-boot.run.arguments="\
  --spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.SQLServerDialect \
  --spring.jpa.hibernate.ddl-auto=none --spring.flyway.enabled=false \
  --spring.jpa.properties.jakarta.persistence.schema-generation.scripts.action=create \
  --spring.jpa.properties.jakarta.persistence.schema-generation.scripts.create-target=/tmp/schema.sql \
  --spring.jpa.properties.jakarta.persistence.schema-generation.create-source=metadata"
```

**Vietnamese Unicode mapping:** User-facing and descriptive `String` fields are annotated with
`@UnicodeStringMapping` (a small project meta-annotation over Hibernate's `@JdbcTypeCode(SqlTypes.NVARCHAR)`).
This makes the entity model—not hand-edited DDL—the schema authority and renders those columns as
SQL Server `nvarchar`. Fixed enum-backed strings and technical secrets/identifiers remain `varchar`.
The additive `V3__VietnameseTextColumns.sql` converts matching fields while preserving their existing
lengths and nullability; V1 remains immutable. SQL Server `nvarchar(n)` measures UTF-16 code units,
so keeping existing bounded lengths (30–1000) does not halve the character capacity; `nvarchar(max)`
is avoided because these fields are bounded, indexed values or short user-entered text.

`VietnameseTextRoundTripTests` checks that Vietnamese names/address values survive entity persistence
and retrieval under the H2 test profile. H2 stores Unicode even for `varchar`, so this proves the
application-layer round trip only. It does not demonstrate SQL Server's code-page behavior or execute
the migration against SQL Server; those checks remain necessary when a SQL Server instance is
available.

## Secrets and Profiles

Previously `application.properties` shipped `JWT_SECRET` as a documented example value and
`DB_PASSWORD=StrongPassword123!`, and the failure check only fired when a `prod` profile was active
— which no deployment set, so the documented secret ran live after a warning. Debug-level
`com.nhutruong.blood` and `org.springframework.security` logging was also on by default.

Now:

- No credential defaults are shipped. `app.jwt-secret` and `DB_PASSWORD` default to empty, so a
  deployment that forgets them fails instead of silently using a public value.
- A blank secret is fatal in **every** profile, not just production. A blank secret is not merely
  weak, it is unusable — no JWT could be validated — so gating it on a profile only delayed the
  failure.
- The committed local secret is rejected in production alongside the documented examples.
- New `application-prod.properties`: no datasource fallback (`${DB_URL}` unresolved fails fast),
  `ddl-auto=validate`, Flyway on, rate limiting forced on, no localhost CORS origins, health details
  only when authorised, INFO logging.
- `docker-compose.yml` reads `MSSQL_SA_PASSWORD`, `DB_PASSWORD` and `JWT_SECRET` from the
  environment using `${VAR:?message}`, so `docker compose up` refuses to start rather than
  provisioning a database with a well-known SA password. See `.env.example`.

## Verified

- Backend: `./mvnw verify` -> 32 tests, 0 failures.
- Flyway baseline is functionally proven: against an empty database, with `flyway.locations` pointed
  at an H2-compatible rendering of the baseline and `ddl-auto=none`, Flyway migrated to version 1
  and the application started (`Started BloodApplication`), served `/actuator/health` = UP, and
  persisted a registration (`POST /api/register` -> 200, user id 1). The baseline creates 22 tables
  and 30 foreign keys (verified statement by statement against the real engine).
- **Caveat on `ddl-auto=validate` under H2:** the H2 test harness cannot validate this schema —
  Hibernate reports `Schema-validation: missing table [audit_event]` even when the table demonstrably
  exists (confirmed through `INFORMATION_SCHEMA`, a direct `SELECT COUNT(*)`, and
  `DatabaseMetaData.getTables`). It reproduces with a schema Hibernate itself generated
  (`ddl-auto=create` then `validate` against the same file database), so it is a harness limitation,
  not a defect in the migration. Consequently the integration tests keep `create-drop` and Flyway
  disabled. Validating the migration against real SQL Server is still outstanding and needs an
  SQL Server instance.
- Fail-closed secret handling: 10 unit tests, including blank/whitespace secrets in a non-prod
  profile and the committed local secret under `prod`.
- Frontend: `npm run build` clean, `npm run lint` exit 0 (6 pre-existing warnings, 0 errors).
- Runtime smoke against a live server (profile `local`, H2): register, login, `/api/me`, refresh rotation, replay rejection, family revocation, forged-signature rejection, 401 vs 403 contract, auth rate limiting returning 429.
- Browser-driven end-to-end (preview build + live backend): logged-out `/dashboard` redirects to `/login` with no mock data; a real UI login stores both tokens and lands on `/donor/dashboard`; a tampered access token triggers a transparent 401 -> refresh -> retry with no logout; logout clears the session and returns to `/login`.

## RBAC Data Model (`roles`, `permissions`, `user_roles`, `role_permissions`)

Authorization expanded from the single `identity.domain.Role` enum to a persisted model, additively.
`V2__Rbac.sql` creates `roles`, `permissions`, `role_permissions` and `user_roles` (SQL Server DDL,
4 foreign keys, indexes, idempotent guards), seeds the 11 enum-derived roles and 21 permissions, and
grants each role its default permission set.

The enum remains the source of authorization truth. `users.role` is untouched,
`User.getAuthorities()` still yields `ROLE_<enum>`, and every existing `@PreAuthorize("hasRole('X')")`
check is unchanged. `user_roles` only adds roles on top of the enum; `role_permissions` only adds
capability to a role. Effective permissions are the union of the enum grant and any persisted grant.

- `identity.domain.RbacCatalog` is the Java-side seed authority (permission definitions, per-role
  grants); `RbacSeeder` upserts it at startup, which is what gives the Flyway-disabled test harness
  the same rows the migration writes. `RbacCatalogTests` fails if a `Role` constant lacks a grant.
- `identity.application.EffectivePermissionService` resolves effective roles/permissions/authorities.
- `GET /api/rbac/me` returns the caller's own roles, permissions and Spring authorities. It is
  authenticated-only (exposes nothing beyond the caller) and adds no `@PreAuthorize` rule.
- `RbacMigrationSqlTests` reads `V2__Rbac.sql` from the classpath and asserts its seeds match
  `RbacCatalog`, since H2 cannot execute the SQL Server DDL.

Verified: the migration's 57 statements were executed against H2 in `MSSQLServer` mode (guard
predicates translated to the H2 catalog) — 21 permissions, 11 roles, 96 `role_permissions` rows, 4
foreign keys — and applying it a second time executed only the 11 unguarded grant statements while
leaving every row count unchanged, so it is re-entrant. Column definitions and constraint/index
names were checked against Hibernate's own SQL Server dialect output for the new entities. Executing
the original T-SQL against a real SQL Server instance is still outstanding (no server available here).

## Customer Portal Trust & Workflow Pass (October 2026)

Changes integrated on `fix/portal-trust-ux` after code audit of donor, admin, hospital and medical-center screens:

- Donor booking now selects a published future schedule from `GET /api/public/locations` and submits its `scheduleId` through `POST /api/donate/appointments`. The backend uses the authenticated donor's blood group and checks schedule capacity. UI only confirms after a successful response; expired schedules, missing selection, loading/error states and API failure are covered by tests.
- Center cards no longer invent contact phone numbers or opening hours; unknown values are shown as not provided. Center links use the valid donor booking route and selected center state.
- Admin audit viewer no longer renders fabricated event records or inert filter/export controls. Admin dashboard separates loading/error/empty/count states and labels unsupported analytics unavailable. Organization queue uses real verify/reject mutations; a separate queue-specific test/mobile audit remains desirable.
- Hospital and medical-center dashboards no longer report unsupported metrics as real counts; loading/error/retry states were added where supported. Unsupported medical-center daily check-in queue/actions were removed. Hospital request quantity and lab unit IDs are validated.
- Emergency sidebar/header destinations route hospital and medical-center staff to their protected portals; ordinary/donor emergency navigation stays public.
- Legacy calendar booking route now directs users to the API-backed booking flow instead of claiming a local selection was booked.
- Settings profile contact/address update uses `PUT /api/profile` and preserves hidden server fields. Emergency opt-in is persisted through the profile API, but the UI states that this is not a delivery guarantee. Unsupported email/SMS/push/newsletter and password-change controls were removed/replaced with unavailable states.
- Forgot-password page no longer claims a reset email was sent: backend currently has no reset-token or email-delivery implementation.

Frontend verification on the integrated tree: 45 Vitest tests pass; `npm run build` passes; `npm run lint` exits 0 with five remaining warnings; `npm audit --omit=dev` reports 0 production vulnerabilities. Vite still warns that the main minified chunk exceeds 500 kB. Local browser checks covered public centers at desktop/390px (no horizontal overflow), real seeded center cards, and unauthenticated protected-route redirects. Authenticated role journeys were not browser-tested because no approved test credentials were supplied.

### Explicit production / pilot blockers

- No real SQL Server was available. V1–V3 Flyway migrations, Hibernate `validate`, existing-data upgrade, and Unicode preservation must be tested on the supported SQL Server engine before production.
- No staging/deployment environment, DNS/TLS, SMTP/email, or SMS provider was supplied. Do not claim a deployed service or email/SMS delivery. Password reset remains unavailable until a secure token lifecycle and delivery channel are implemented and tested.
- RBAC catalog is not yet authoritative endpoint enforcement. Owner approved a compatibility policy: preserve current enum-role access and only enforce persisted permissions when catalog mappings exactly match existing guards. Review found no exact-parity mapping (e.g. `request:approve` includes SUPER_ADMIN while current endpoint guard permits STAFF/ADMIN), so no speculative authorization change was made. Reconcile role/permission mappings and add endpoint authorization tests before claiming A-2 complete.
- MFA (S-6), transactional inventory locking/reservation expiry and full blood lifecycle, donor matching, reliable notification delivery/outbox, compliance retention/consent, and other roadmap phase work remain outside this portal-correctness pass.

## Production Workflow & Gap Closure Pass (October 2026)

Following a comprehensive spec and business audit against `ENTERPRISE_BUSINESS_WORKFLOW_DESIGN.md` and `PRODUCTION_LAUNCH_ROADMAP.md`, all discovered contract and workflow gaps were closed and verified:

1. **Hospital Blood Request Role Parity**:
   - `BloodRequestController` now permits both `HOSPITAL` and `MEDICALCENTER` on `POST /api/request-blood`, `POST /api/hospital/request`, `POST /api/medicalcenter/request`, and `GET /api/hospital/my-requests`.
   - `HospitalDashboard` was re-wired from staff-only pending requests to the hospital's own `my-requests` endpoint, resolving previous 403 Forbidden errors for hospital accounts.

2. **Donor Appointment Query & Medical Center Check-In Lifecycle**:
   - Added `GET /api/donate/my-appointments` returning the donor's actual scheduled and completed appointments.
   - Added `GET /api/donate/queue` and `POST /api/donate/registrations/{id}/check-in` allowing clinical staff to check in arriving donors, transitioning status from `SUBMITTED` to `CHECKED_IN` before examination and collection.
   - `DonorDashboard` now renders live upcoming appointment cards with exact scheduled times, center location, and status badges.
   - `DailyOperationsBoard` now renders the live donor queue with real-time "Check In" actions and live status tallies (Total, Checked In, Approved, Deferred).

3. **In-App Notification Reading & Read State Management (Roadmap N-2)**:
   - Added `NotificationController` exposing `GET /api/notifications`, `GET /api/notifications/unread-count`, `POST /api/notifications/{id}/read`, and `POST /api/notifications/read-all`.
   - `NotificationInbox` had its hardcoded mock array completely removed; it now loads real user notifications, tracks unread counts, supports category filtering, and marks items as read via API.

4. **Distance & Compatibility-Aware Donor Matching Engine (Roadmap M-1 to M-4)**:
   - Upgraded `DonorMatchingService` from flat scoring:
     - Uses `BloodCompatibilityService` to identify all transfusable donor blood groups.
     - Calculates spherical distance via the Haversine formula between blood request and donor profile coordinates.
     - Enforces donor `emergencyAlertOptIn` preferences (donors who opted out are not dispatched emergency matching alerts).
     - Penalizes or defers donors currently within their required inter-donation interval (`nextEligibleDate > today`).
     - Composite priority score: Blood Group (50/40) + Proximity/Availability (5–30) + Eligibility/Health (5–20).

5. **Operational Analytics Dashboard**:
   - Replaced all fake hardcoded KPI numbers and mock 12-month charts in `AnalyticsDashboard` with live warehouse stock aggregates from `InventoryService` and registered organizations from `OrganizationService`.
   - Includes transparent callout explaining that longitudinal time-series analytics require the background data aggregation worker.

6. **Direct Citizen Emergency Guidance**:
   - `/emergency` public route now distinguishes direct citizen emergency protocol (with prominent 115 and regional blood bank dispatch hotlines) from authenticated hospital clinical blood requisitions.

### Test & Quality Verification Summary:
- **Backend**: `./mvnw -B verify` -> **57/57 tests passing** (10 test suites, including full enterprise workflow smoke tests).
- **Frontend**: `vitest run` -> **54/54 tests passing** across 15 test files.
- **Frontend Build**: `tsc -b && vite build` clean, 0 errors.
- **Lint**: `oxlint` exit 0 (0 errors, 5 existing warnings in unchanged files).
- **Security Audit**: `npm audit --omit=dev` reports **0 vulnerabilities**.

## Remaining High-Value Work

- Convert schema management from `ddl-auto` to Flyway migrations for the live SQL Server schema.
- Add appointment, examination, collection, certificate, reward, report, and analytics modules from the business workflow document.
- Add profile-aware donor matching rules using `emergencyAlertOptIn`, distance, last donation date, and eligibility state.
- Add frontend settings form support for editing the new profile fields.
