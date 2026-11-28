# OMWANDI Timekeeper — Project Guide

Time-tracking & project-management PWA for OMWANDI (marine outfitting / engineering).

## Tech Stack
- **Backend:** Node.js + Express (`server.js`, single file). Entry: `node server.js`, port `8080` (or `process.env.PORT`).
- **Frontend:** Vanilla JS **ES modules** (no framework, no build step). Served statically from `public/`.
- **Database:** Firebase **Realtime Database** (not Firestore).
- **Auth:** Custom JWT (`jsonwebtoken`) + `bcrypt` password hashing. **Not** Firebase Auth.
- **Validation:** `zod` schemas (with `.passthrough()` so extra fields persist).
- **Local config:** `dotenv` loads `.env`.

## Hosting & Cloud IDs
- **Firebase project ID:** `omwandi-timekeeping`
- **App Hosting backend:** `omwandi-timekeeping` (region **us-east4**)
- **RTDB URL:** `https://omwandi-timekeeping-default-rtdb.firebaseio.com`
- **Live URL:** `https://omwandi-timekeeping--omwandi-timekeeping.us-east4.hosted.app`
- **GitHub repo:** `ValentinoPunzul/OMWANDI-TIMEKEEPER` (⚠️ renamed from `OMWANDI-TIMEKEEPING` — old name redirects).
- **Deploy flow:** push to `main` → App Hosting auto-rollout. Developer Connect link: `gitRepositoryLinks/ValentinoPunzul-OMWANDI-TIMEKEEPER` under connection `apphosting-github-conn-uzxm73v`.

## Environment Variables
Set in **App Hosting** (Firebase Console → App Hosting → env), and locally in `.env`:
- `JWT_SECRET` — signs/verifies session JWTs. **Must match** between prod and any env issuing tokens. Falls back to an insecure default if unset.
- `FIREBASE_API_KEY` — Firebase Web API key, served to client via `GET /api/config` (public, safe).
- `FIREBASE_DATABASE_URL` — defaults to the RTDB URL above if unset.
- `FIREBASE_SERVICE_ACCOUNT` — service account JSON (prod). **Locally:** place `firebase-service-account.json` in project root instead (gitignored). Without it, the server cannot reach the DB.

**Secrets are gitignored:** `.env`, `firebase-service-account.json`, `.claude/`, `node_modules/`, `*.log`, `data/hr_dispatched/`.

## Auth & Roles
- Login: **employee number + password** → `POST /api/auth/login` → returns JWT (`idToken`) + employee object. Client stores token in `localStorage` (`chronos_id_token`, `chronos_user_id`, `chronos_user_role`).
- `authMiddleware` verifies the JWT on all `/api/*` routes (except `/api/config`, `/api/auth/login`, and `/webhook`).
- **Roles:** `Administrator`, `Foreman`, `Employee`. **Team Leaders** are detected by *designation* containing "team leader" (their role field is usually `Employee`).
- **Access rules:**
  - Admin → full access, lands on Dashboard.
  - Foreman / Team Leader → team-timer view; can start/stop timers for team members (+ "My Timer"). Other foremen/team leaders are excluded from the selectable list.
  - Regular team members → **only Live Timer + Projects** tabs; land on Live Timer.
- ⚠️ Role/designation is baked into the JWT at login — **a promoted user must log out & back in** to gain new tabs.
- **Default seeded password:** `omwandi2024` (bcrypt-hashed in DB).

## Frontend Architecture (`public/`)
- `app.js` — orchestrator: boot, auth, nav (`switchView`), data loading, permission gating.
- `state.js` — shared in-memory state (employees, projects, timeEntries, timeRules, holidays, etc.).
- `api.js` — `apiRequest()` wrapper (adds Bearer token).
- `utils.js` — `escapeHtml` (XSS guard — used on all interpolated values), `formatDMY`.
- `timer.js` — dashboard clock.
- `timeRules.js` — `classifyEntry()`: splits a time entry minute-by-minute into Normal / Overtime / Double / Break per Time Rules + holidays.
- `views/` — `dashboard.js`, `header.js`, `timer.js`, `projects.js`, `team.js`, `timesheets.js`, `settings.js`.

## Key Server Routes (`server.js`)
- `POST /api/auth/login`, `GET /api/config`
- `GET/POST/PUT/DELETE /api/employees`, `/api/projects`, `/api/entries`
- `GET/POST/PUT/DELETE /api/ref/:type` (designations, departments, roles dropdowns)
- `GET/POST /api/settings/time-rules`, `GET/POST/DELETE /api/holidays`
- `GET/POST /api/settings/mapping` (employee↔Scoro IDs), `/api/settings/scoro-field-map`
- `GET /api/webhook-logs`, `POST /webhook` (Scoro webhook — unauthenticated)

## Scoro Integration
- Webhook URL registered in Scoro: **`<live-url>/webhook`** (Scoro rejects multi-segment paths, hence `/webhook` not `/api/webhooks/scoro`).
- Incoming `project` events auto-create/update projects, matched by `scoro_id` or `proj_no`.
- Field paths from Scoro payload: ID `entity.project_id`, name `entity.project_name`, number `entity.no`, client `entity.company_name`, status `entity.status_name`, custom fields under `entity.custom_fields[].{id,value}` (e.g. `c_vesselname`, `c_foreman`, `c_openproject`).
- Settings → Scoro tab has a **visual field mapper** (standard + custom fields) and webhook logs.

## Time Rules (Settings → Time Rules)
- Working hours: Normal start, **Mon–Thu end** (07:00–17:00), **Friday end** (07:00–16:00, **no lunch**).
- Tea (10:00–10:15) and Lunch (13:00–14:00, Mon–Thu only) = unpaid breaks, excluded from paid totals.
- Editable rate classification (dropdowns): weekday after-hours, Saturday, Sunday, Public Holiday → Normal/Overtime/Double, with overtime/double multipliers.
- Public holidays = Double Time; managed (add/delete) in the same tab.
- Timesheets show Normal/OT/DT columns + Category badges; hours as **HH:MM**, dates as **DD/MM/YYYY**; Excel (CSV) export respects active filters.

## Notable Architectural Decisions (not obvious from code)
- **Firebase-only server:** the local `MockRef` JSON-DB fallback was removed (commit `f054588`). Server requires Firebase creds to run. `data/local_db.json` deleted from repo.
- **PUT routes return the full updated object** (not `{success:true}`) so client state stays consistent.
- **`GET /api/entries` hydrates `id` from the Firebase key** — prevents un-deletable rows from legacy entries saved without an `id`.
- **One active timer per employee** enforced server-side (`POST /api/entries` 409s if one is running).
- **Reference dropdowns** (designation/department/role) are unioned from Settings ref-data **and** existing employee values, and the edit modal always injects the current value as an option.

## Open Items / Known Limitations
- **Role change requires re-login** (JWT carries role) — see Auth section.
- **Native `<input type="date">`** pickers show the browser/OS locale format; only text date *displays* are forced to DD/MM/YYYY.
- **`short_name` is "Timekeeper"**, full PWA `name` is "OMWANDI Timekeeper". Login logo = `/icons/logo.png`; favicon/app icon = `/icons/Logo.svg` (case-sensitive paths matter on hosting).
- **App icon image** is a wide logo; not ideally square for Android maskable — revisit if the home-screen icon looks cropped.
- A **separate stale copy** historically existed at `D:\OneDrive\Apps\FIREBASE STUDIO\TIMEKEEPING` and another Firebase Studio workspace — this Antigravity folder is the source of truth, tracking `origin/main`.

## Local Dev / Preview
- `npm install`, place `firebase-service-account.json` in root, create `.env` (see `.env.example`).
- Preview runs `node server.js` on port 8080 (`.claude/launch.json`, gitignored). Connects to **live** Firebase data — be careful with destructive actions.
