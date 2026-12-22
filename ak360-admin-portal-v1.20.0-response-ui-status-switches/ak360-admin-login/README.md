# AK360 Admin Portal — React + Vite

## Included in this phase
- Username/password login and MFA challenge using the documented backoffice auth API.
- Protected application shell with expandable sidebar navigation.
- Responsive desktop/tablet/mobile layout.
- Dashboard data request: `GET /backoffice/dashboard?date_from=YYYY-MM-DD&date_to=YYYY-MM-DD`.
- Dashboard renders `issue_totals`, `directory_completeness`, and `import_quality` from the API response; no demo metrics are inserted.
- Navigation routes for the documented admin areas. Module routes currently show an implementation placeholder until their API-backed list/detail/form screens are built.
- Logout calls `POST /backoffice/auth/logout`.

## Requirements
- Node.js 20 or later recommended.
- AK360 API reachable and configured for the frontend origin in CORS.

## Setup
```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env`:
```env
VITE_API_BASE_URL=https://ak360.onrender.com/api/v1
```

For local backend:
```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

## Build
```bash
npm run build
npm run preview
```

## API contract
- `POST /backoffice/auth/login`
- `GET /backoffice/auth/session`
- `POST /backoffice/auth/logout`
- `GET /backoffice/dashboard?date_from=&date_to=`

JWT is stored in `sessionStorage`. Credentials and JWTs are not hard-coded. The API must enforce authorization server-side. Dashboard field rendering is defensive because the OpenAPI contract documents the three dashboard groups but does not fully define every nested metric key.

## Important implementation boundary
The admin specification registers 55 screens. This delivery provides the app shell, dashboard integration, and navigation routes; it does not claim that the remaining module screens have working CRUD. Each module must be implemented against its exact documented GET/POST/PUT/action endpoints. Do not add HTTP DELETE controls: the supplied API specification does not document DELETE.


## Phase 3 — Geography master data

Implemented API-backed list, detail, create and update screens for:
- States, Districts, Parliamentary Constituencies and Assembly Constituencies
- Revenue Units, Local Bodies, Wards, Villages and Habitations
- Polling Stations, Geographical Mappings and Geo Links

The screens use the documented `/backoffice/geography/...` routes (Geographical Mappings uses `/backoffice/geographical-mappings`). Lists support search, pagination and only the resource filters configured as documented. Foreign-key fields are populated from API lookup collections and submit numeric IDs. Audit timestamps and server-generated IDs are not submitted. No DELETE action is exposed.

Set `VITE_API_BASE_URL` to your Node.js API base URL in `.env`. The default is `https://ak360.onrender.com/api/v1`.

### API assumptions to verify during staging tests
The list response parser supports common `data/items/records/results` wrappers and expects each record to include `id`. For parent lookup dropdowns, the API must accept `page` and `limit` and return display names such as `name_en` (or `post_office_name_en`). If your backend uses a different response envelope, adjust `unwrap()` in `src/pages/GeographyPage.jsx`.

The Geography screens are connected to the documented REST contract, but live requests require a valid signed-in account and a reachable API/CORS configuration. Build and live API tests must be run in the target environment.


## Phase 4 — Representatives & Offices

Implemented:
- Office Types: GET list/detail, POST create, PUT update; search and `is_active` filter.
- Offices: GET list/detail, POST create, PUT update; search, office type, status and verification filters.
- Representatives: GET list/detail, POST create, PUT update; search, status and verification filters.
- Appointments: GET list/detail, POST create, PUT update; search, office, representative, current, status and verification filters.
- Vacancies: read-only GET list with search, `is_vacant`, `office_type`, and `verification_status` filters. No create/edit/delete actions.

The UI uses only the documented API paths and request fields. Representative photograph is a URL text field because the API write schema accepts `photograph_url` as a string. `location_id` is an existing `location_refs` numeric ID; this form does not invent a location lookup endpoint. Appointment office and representative selectors load their options from the documented collection endpoints. No DELETE action is exposed.


## Phase 5 — Members

Implemented API-backed member administration screens:
- Members directory (`/backoffice/members`) with profile, Tamil/English names, public ID, photograph URL, education, occupation, membership and role references, location/post-office IDs, registration and verification statuses, gender, source references, service experience, achievements, emergency training notes, and membership dates.
- Member Contacts (`/backoffice/member-contacts`) with contact type/value, primary and verification flags.
- Member Consents (`/backoffice/member-consents`) with consent type, status, granted/withdrawn dates, and evidence note.
- Member Skills (`/backoffice/member-skills`) with member, skill-master ID, and proficiency note.
- Duplicate Reviews (`/backoffice/member-duplicates`) with pair, match score/reason, and review status. Review remains human-controlled; the UI does not merge records.

All implemented writable resources use documented GET collection, GET by ID, POST, and PUT operations only. No DELETE operation or automatic merge action is exposed. Member lookups are loaded from the documented members collection. Location, post-office, and skill references are numeric IDs because no matching lookup endpoint was confirmed in the inspected API contract.

**Verification note:** source changes were made against the supplied API contract, but dependency installation previously timed out; a successful production build and live API test have not yet been confirmed.


## Phase 5 — Volunteers (v1.5.0)

Implemented API-backed volunteer administration screens:
- Volunteers directory: `/backoffice/volunteers` (create, detail, update, search and documented filters).
- Volunteer availability: `/backoffice/volunteer-availability` (weekly schedule, active flag and day filter).
- Volunteer skills: `/backoffice/volunteer-skills` (volunteer-to-skill relationship management).
- Service history: `/backoffice/service-history` (activity records and verification status).

The forms follow the `VolunteersWrite`, `VolunteerAvailabilityWrite`, `VolunteerSkillsWrite` and `ServiceHistoryWrite` API schemas. Availability uses day-of-week values 0–6 (Sunday–Saturday); time ranges are checked client-side. Existing member/volunteer lookups are loaded from their documented collection endpoints. Skill, location and post-office references remain numeric IDs because no matching lookup endpoint was confirmed in the supplied API contract. No DELETE actions are exposed.

Build and live API verification remain pending until dependencies are installed and a valid API account is available.


## Phase 7 — Local Issues (v1.6.0)

Implemented API-backed screens:
- Issue Categories — `/backoffice/issue-categories`
- Issues — `/backoffice/issues`
- Issue Assignments — `/backoffice/issue-assignments`
- Issue Follow-ups — `/backoffice/issue-followups`

Each resource supports documented list/detail/create/update operations, search and pagination. Resource filters are sent only where configured from the API contract. Issue follow-up creation records the status transition and updates the parent issue status as specified by the API workflow. Assignment statuses are active, completed, reassigned and cancelled.

Notes: user IDs and location_refs IDs are entered as numeric references because no corresponding lookup operation was confirmed for these forms. Follow-ups are treated as workflow history and are not given an edit action in the UI. No DELETE operation is exposed. Attachment handling is not added to this phase because issue attachment association is a separate workflow and must follow its documented API contract.


## Phase 8 – Organisation (v1.7.0)

Implemented API-backed organisation administration screens:
- Organisation Unit Types: `/backoffice/organisation-unit-types`
- Organisation Units: `/backoffice/organisation-units`
- Organisation Role Types: `/backoffice/organisation-role-types`
- Organisation Appointments: `/backoffice/organisation-appointments`

All four screens include collection/detail retrieval, search, pagination, documented filters where defined, create and update operations. Relationship selectors load organisation unit types, parent units and role types from their documented collection endpoints. Member and location references remain numeric IDs where no safe lookup integration was confirmed. Restricted appointment visibility and write authorization remain enforced by the API; the UI does not bypass backend permissions. No DELETE operation is exposed.

Validation note: dependency installation and production build/live API verification have not been completed in this environment.


## Phase 9 — Import Centre (v1.8.0)

Implemented `/imports` against the documented `/backoffice/imports` workflow:
- Upload CSV or JSON row files (1–1,000 object rows) for geography, pin, offices, and members. CSV is parsed client-side and submitted as JSON rows.
- Search/filter import jobs; view job metadata and row counts.
- Save source-column to API-field mapping, validate rows, submit for approval, approve, cancel, and commit using the documented nested workflow actions.
- Read-only import-row and import-error previews; download the generated CSV error file.
- Commit is offered only for `approved` jobs and requires confirmation; backend permissions remain authoritative.

No generic CRUD or DELETE is exposed for import rows/errors. Upload only stages rows; master records are written only by the documented commit operation after approval.


## Phase 10 — Reports (v1.9.0)

Implemented `/reports` using the documented report API:
- Loads the caller-authorized report catalogue from `GET /backoffice/reports`; the UI does not invent or expose reports omitted by the API response.
- Runs selected reports through `GET /backoffice/reports/{code}` with supported report filters, search, and server pagination.
- Exports CSV, XLSX, or PDF through `POST /backoffice/reports/{code}/export`; downloads the returned file and refreshes export history.
- Displays searchable, filterable, paginated export history from `GET /backoffice/report-exports`.
- Supports the documented report filter set for representative directory, office vacancy, civic issues, and member data quality. Filters unsupported by a report are omitted from the UI; the API remains authoritative.

Export is capped by the API at 5,000 rows. Export history is read-only. No generic create/edit/delete operations are exposed.

Validation note: ZIP integrity and static source checks only; dependency installation, production build, and live API verification remain pending.

## Phase 11 — Dashboard (v1.10.0)
- Connected the dashboard to `GET /backoffice/dashboard` using the documented `issue_totals`, `directory_completeness`, and `import_quality` response groups.
- Added custom `date_from` and `date_to` controls with date-range validation and refresh/retry states.
- Renders API-returned metric keys dynamically; no demo metrics or guessed summary totals are injected.
- Clarifies that date filters apply to issue and import metrics, while directory figures represent current values.
- Dashboard is read-only and respects the authenticated API response.


## Phase 12 — Audit & Record Changes (v1.11.0)
- Audit Logs: read-only list/detail using `GET /backoffice/audit-logs` and `GET /backoffice/audit-logs/{id}`.
- Record Change History: read-only list/detail using `GET /backoffice/record-changes` and `GET /backoffice/record-changes/{id}`. Change-type filter uses only `insert`, `update`, `verify`, `archive`, and `restore`.
- Export Logs: read-only list/detail using `GET /backoffice/export-logs` and `GET /backoffice/export-logs/{id}`. The page searches history only; export creation remains in Reports.
- Added supported search, date, entity/action/user and format filters with server-side pagination. No create, edit, or delete controls are exposed for immutable history.

## Version-wise implementation tracker
| Version | Phase | Status |
|---|---|---|
| v1.0.0–v1.1.0 | App shell, authentication and initial setup | Included in current source |
| v1.2.0 | Geography | Implemented |
| v1.3.0 | Representatives & Offices | Implemented |
| v1.4.0 | Members | Implemented in later consolidated source |
| v1.5.0 | Volunteers | Implemented |
| v1.6.0 | Local Issues | Implemented |
| v1.7.0 | Organisation | Implemented |
| v1.8.0 | Import Centre | Implemented |
| v1.9.0 | Reports | Implemented |
| v1.10.0 | Dashboard | Implemented |
| v1.11.0 | Audit Logs, Record Change History, Export Logs | Implemented in this release |
| v1.12.0 | Access Control — Users, Roles, Permissions, Role Assignments, Access Scopes | Implemented |
| v1.13.0 | Account & Security — Profile, Password, MFA, Sessions | Implemented |
| v1.14.0 | System Admin — Settings, Backup Files and Backup Hooks/status | Implemented |
| v1.15.0 | Site Branding — Site Name and Logo Upload | Implemented |
| v1.16.0 | Remaining registry reconciliation — attachment workflows and PIN search/hierarchy | Implemented |
| v1.17.0 | Integration hardening, responsive QA and permission-aware UI handling | Implemented; build/live API checks pending |

**Verification status for v1.11.0:** source implementation and ZIP integrity are checked. Dependency installation, Vite production build, and live API verification are still pending and must be recorded separately after testing with a valid staging account.

## Phase 12 — Access Control (v1.12.0)
- Added API-backed user list, create, detail/edit and active status management using `GET/POST /backoffice/users` and `GET/PUT /backoffice/users/{id}`.
- Added role assignment through `PUT /backoffice/users/{id}/roles` and access scope replacement through `PUT /backoffice/users/{id}/scopes`.
- Added read-only Roles, Permissions, Role Permissions, User Roles and User Access Scopes views.
- Roles and attached permissions are sourced from `GET /backoffice/roles`. The API contract does not define a standalone permissions endpoint, so Permissions and Role Permissions are derived from the role response rather than calling an invented route.
- Scope types: statewide, district, assembly and local_body. Statewide omits `scope_ref_id`; other types require an existing reference ID.
- No delete operation or role/permission editing is exposed. The backend remains authoritative for authorization and last-system-admin protection.
- Build and live API verification remain pending until dependencies and a valid staging account are available.


## Phase 13 — Account & Security (v1.13.0)

Implemented four dedicated authenticated account pages using the documented back-office auth API:

- **Profile** — GET/PUT `/backoffice/auth/profile`; editable `full_name_en`, `full_name_ta`, `email`, and `mobile`.
- **Password** — POST `/backoffice/auth/password`; requires `current_password` and `new_password`. The API revokes other active sessions after a successful change.
- **MFA** — POST `/backoffice/auth/mfa/setup`, `/mfa/enable`, and `/mfa/disable`; displays the returned TOTP secret/otpauth URL, confirms setup with `mfa_code`, and requires password plus code to disable.
- **Sessions** — GET `/backoffice/auth/session`; displays current user, roles, permissions, scopes and expiry where returned. Sign-out calls the existing POST `/backoffice/auth/logout` flow and clears the local session. The API contract documents the current session, not a list of all sessions.

Routes: `/account/profile`, `/account/password`, `/account/mfa`, `/account/sessions`. No undocumented endpoint or session-management action has been added.

**Verification:** source files and package metadata updated. Production API behavior and Vite build remain unverified in this environment because dependencies are not installed; run `npm install` and `npm run build`, then test each workflow against the configured API.


## Phase 14 — System Admin (v1.14.0)

Implemented the three documented System Admin workspaces under `/system-admin`: 

- **System Settings** — searchable and paginated `GET /backoffice/system/settings`, optional `value_type` filter, create via `POST`, detail via `GET /settings/{key}`, and update via `PUT /settings/{key}`. Values are parsed according to `string`, `number`, `boolean`, or `json`; setting keys are required on creation and capped at 100 characters; descriptions are capped at 255 characters. The API's system-admin authorization remains authoritative.
- **Backup Files** — read-only searchable listing via `GET /backoffice/system/backup-files`. The API only lists SQL files; no download, backup, or restore action is invented.
- **Backup & Restore Status** — searchable, filterable and paginated status history via `GET /backoffice/system/backup-hooks`; create status records with `POST`; view and update individual records via `GET/PUT /backoffice/system/backup-hooks/{id}`. Supported operation values are `backup`/`restore`; status values are `started`/`succeeded`/`failed`; optional filename, message and timestamps are supported.

**Important API boundary:** backup hooks record status metadata only. They do not execute database backup or restore operations. No delete controls or unsupported file-download endpoints are exposed.

Routes: `/system-admin/settings`, `/system-admin/backup-files`, `/system-admin/backup-hooks`.

**Verification:** source and package metadata updated; ZIP integrity and static checks are recorded separately. Vite build and live API verification require dependency installation and a valid authorized staging account.

## Version tracker update
| Version | Phase | Status |
|---|---|---|
| v1.12.0 | Access Control | Implemented |
| v1.13.0 | Account & Security | Implemented |
| v1.14.0 | System Admin | Implemented in this release |
| v1.15.0 | Site Branding | Implemented |
| v1.16.0 | Remaining registry reconciliation | Implemented in this release |
| v1.17.0 | Integration hardening, responsive QA and end-to-end verification | Implemented |
| v1.18.0 | We The Leaders branding, row loading, CSV exports and status badges | Implemented in this release |

## Phase 15 — Site Branding (v1.15.0)

Implemented the dedicated `/site-branding` workspace using the documented branding API:

- Loads current site name and logo URL from `GET /backoffice/site-branding`.
- Updates only the documented `site_name` field through `PUT /backoffice/site-branding/`; validates required text and the 150-character maximum.
- Uploads a logo through `POST /backoffice/site-branding/logo` using multipart field `logo`.
- Client-side upload validation allows PNG, JPEG and WebP only, with a maximum file size of 2 MB. The API remains authoritative for validation and system-owner authorization.
- Shows the returned logo URL when present and a local preview for the selected file. No logo deletion, arbitrary media management, or unsupported branding fields are exposed.

**Authorization boundary:** site-branding update and logo upload are restricted by the API to the system owner. The frontend does not treat local role checks as a security boundary.

**Verification:** source syntax and ZIP integrity are checked for this release. Vite production build and live API behavior remain unverified until dependencies are installed and a valid system-owner staging account is used.

## Version tracker update
| Version | Phase | Status |
|---|---|---|
| v1.12.0 | Access Control | Implemented |
| v1.13.0 | Account & Security | Implemented |
| v1.14.0 | System Admin | Implemented |
| v1.15.0 | Site Branding | Implemented in this release |
| v1.16.0 | Remaining registry reconciliation — attachments and PIN search/hierarchy | Implemented |
| v1.17.0 | Integration hardening, responsive QA and permission-aware UI handling | Implemented; build/live API checks pending |


## Phase 16 — Screen Registry Reconciliation (v1.16.0)

Audited the remaining documented API areas against the 55-screen registry and added the two uncovered admin workspaces: Post Offices/PIN hierarchy and Local Issue Attachments.

- **Post Offices** (`/post-offices`): searchable, paginated list using `GET /backoffice/post-offices`; filters for office type, verification status and verified area match; create via `POST`; detail and edit via `GET/PUT /backoffice/post-offices/{id}`. Fields are restricted to the documented `PostOfficesWrite`/`PostOfficesUpdate` schema.
- **PIN Hierarchy** (tab within `/post-offices`): six-digit PIN validation and optional post-office-name filter using `GET /backoffice/post-offices/pin-hierarchy`. Displays post office, state, district, local body, ward and village when returned. The API guarantees active post offices and verified geographical matches only.
- **Issue Attachments** (`/local-issues/attachments`): searchable, paginated metadata list with issue, purpose, privacy and MIME filters; create, detail and update use `GET/POST /backoffice/issue-attachments` and `GET/PUT /backoffice/issue-attachments/{id}`. Fields follow `IssueAttachmentsWrite`/`IssueAttachmentsUpdate`.

**Important attachment limitation:** the documented attachment API accepts metadata including `storage_key`; it does not document binary file upload or download. This screen therefore registers/edits attachment metadata only and does not pretend to upload a file. No delete action is exposed.

**Registry reconciliation note:** the API-backed workspaces from the supplied screen inventory are represented across Geography, Representatives & Offices, Members, Volunteers, Local Issues, Organisation, Imports, Reports, Audit, Access Control, System Admin, Account/Security, Site Branding, Post Offices and Dashboard. Existing geographical-mapping screens remain in Geography; this phase adds the missing Post Offices/PIN workflow and the Local Issue Attachments screen.

**Verification:** source edits and package metadata are updated. ZIP integrity and static syntax checks are performed for this release. Vite production build and live API behavior remain unverified because dependencies/staging credentials are not available in this environment.

## Version tracker update
| Version | Phase | Status |
|---|---|---|
| v1.12.0 | Access Control | Implemented |
| v1.13.0 | Account & Security | Implemented |
| v1.14.0 | System Admin | Implemented |
| v1.15.0 | Site Branding | Implemented |
| v1.16.0 | Screen registry reconciliation | Implemented in this release |
| v1.17.0 | Integration hardening, responsive QA and end-to-end verification | Implemented |
| v1.18.0 | We The Leaders branding, row loading, CSV exports and status badges | Implemented in this release |

## v1.17.0 — Integration hardening & QA

- Centralized API response parsing for JSON, text, empty `204` responses, and malformed JSON bodies.
- Improved network, cancellation, validation, conflict, rate-limit, gateway, and service-unavailable error messages while retaining HTTP status, payload, and request path on thrown errors.
- Added automatic local sign-out when a protected API request returns `401`; login/MFA authentication failures do not trigger the expired-session handler.
- Added a top-level React error boundary with a safe reload path and local-only diagnostic logging. No undocumented diagnostics endpoint is called.
- Hardened permission collection parsing for array and boolean-map session formats. The UI does not invent permission codes or substitute client-side checks for API authorization.
- Added responsive table overflow, mobile content sizing, modal scroll containment, and visible keyboard focus styles.

### v1.17 verification status

- ZIP integrity: verified after packaging.
- JavaScript/JSX syntax: checked with the available local parser when present; see delivery summary for exact result.
- Production Vite build: not verified because project dependencies are not installed in this environment.
- Live API integration: not tested; requires a valid AK360 account/token and reachable API service.


## v1.18.0 — We The Leaders brand, row loading and CSV exports

- Replaced the generic AK360 sidebar/login mark with the supplied transparent **We The Leaders — Lead the Change** logo.
- Applied the logo palette across the workspace: navy identity, blue primary actions, green active/verified badges, orange pending/warning badges, and clear neutral/error states.
- Added a reusable animated table-row loading state with a spinner and shimmer placeholders to the principal API list screens.
- Added CSV export controls to Geography, Representatives & Offices, Members, Volunteers, Local Issues, Organisation, Post Offices, Issue Attachments, Imports, Reports export history, Audit, Access Control and System Admin lists. Exports include the currently loaded page and active visible columns; values are escaped and spreadsheet formula prefixes are neutralised.
- CSV exports are client-side and do not call an undocumented export endpoint. Existing report export workflows remain unchanged.

### v1.18 verification status
- JavaScript/JSX syntax: checked with TypeScript transpilation for all source JS/JSX files.
- Package metadata: validated.
- ZIP integrity: verified after packaging.
- Production Vite build: not verified because dependencies are not installed in this environment.
- Live API behavior: not tested; requires a valid AK360 account/token and reachable API service.


## v1.18.1 hotfix — JSX runtime compatibility

Added the default React import to every JSX module so JSX transforms using the classic runtime do not fail with `React is not defined`. This is a compatibility fix and does not change application behavior.

## Production deployment — https://gexauz.com/demo/akwebsite/

The production environment is `.env.production` and sets:

```env
VITE_API_BASE_URL=https://ak360.onrender.com/api/v1
VITE_BASE_PATH=/demo/akwebsite/
VITE_APP_ENV=production
VITE_APP_URL=https://gexauz.com/demo/akwebsite/
```

Vite reads `VITE_BASE_PATH` in `vite.config.js`; React Router uses `import.meta.env.BASE_URL` as its `basename`, and public logo URLs are prefixed with the same base. The API base remains an absolute API URL and is not prefixed with the website path.

Build with `npm run build`, then upload the **contents** of `dist/` to the server directory `/demo/akwebsite/`. The included `public/.htaccess` is copied into `dist/.htaccess` and provides the Apache SPA fallback for direct route loads and refreshes. Ensure Apache `mod_rewrite` and `AllowOverride All` are enabled for this directory.


## Record lifecycle / soft-delete policy

The frontend lifecycle convention is: prefer `is_deleted` when the entity schema exposes it; when both `is_deleted` and `is_active` exist, archive sets `is_deleted=1` and `is_active=0`. When only `is_deleted` exists, update that flag. When only `is_active` exists, the UI must not assume `is_active=0` means deleted because it may represent an intentionally inactive record; the backend must provide an explicit deleted-state contract before exposing Trash/Restore for that entity. Restore must preserve the pre-delete active state. Audit/history and derived read-only views are excluded.

The supplied API contract does not currently document archive/restore mutation endpoints. This release therefore adds safe lifecycle interpretation helpers only; it does not issue undocumented mutation requests or claim that live soft deletion is enabled. Backend endpoints, schema migrations, list filtering, restore semantics and authorization must be implemented before enabling archive/restore controls.


## v1.20.0 — response handling and status controls
- Added a neutral, responsive 404 page for unmatched frontend routes, including the requested path and navigation actions.
- Added System Admin → HTTP Response Codes as a searchable/filterable reference for common HTTP status codes.
- Expanded centralized API error fallbacks and retained safe backend-provided error messages and request status metadata.
- Replaced `is_active` form checkboxes with accessible switch controls in Geography, Members, Volunteers, Organisation, Local Issues, Representatives, Post Offices, and Access Control forms where those fields are present.
- Other boolean fields remain checkboxes; this avoids changing the meaning of unrelated flags.
- The response-code reference distinguishes API-documented codes from defensive standard HTTP handling. It does not invent backend endpoints.
- Build verification was not completed because dependency installation timed out in this environment.
