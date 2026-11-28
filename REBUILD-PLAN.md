# OMWANDI TIMEKEEPER — Rebuild Plan (Next.js consolidation)

Goal: rebuild the current Express + vanilla-JS PWA (Realtime DB, custom JWT) as a
**Next.js app on the shared OMWANDI stack** so it's consistent with and integrated
into the other apps (QMS, Appraisals, VesselCare). The app is **not in production
yet**, so there is **no data or user migration** — build clean, port the logic.

## Target stack (match the sibling apps)
- Next.js 14 App Router + TypeScript
- Tailwind + shadcn/ui
- Firebase **Auth** (replaces custom JWT/bcrypt) — reuse the shared employee-login
  model (`{employeeNumber}@emp.internal`) so one login works across OMWANDI apps
- Firebase **Firestore** (replaces Realtime Database)
- Firebase **App Hosting** deploy (apphosting.yaml), push-to-main auto-deploy
- Admin-only server actions / route handlers via `firebase-admin` (as in QMS)

## Data model: Realtime DB → Firestore
| Current (RTDB)                         | New (Firestore)                    | Notes |
|----------------------------------------|------------------------------------|-------|
| `employees/{id}`                       | `employees/{id}`                   | Align shape with QMS/HR employees (emp_no, designation, department, subDepartment, reportsTo, role, color). Consider SHARING this collection/app with HR. No bcrypt password field — Firebase Auth owns credentials. |
| `projects/{id}`                        | `projects/{id}`                    | proj_no, client, vessel_name, budget_hours, open_project, status, project_foreman, scoro_id, updated_from_scoro |
| `time_entries/{pushKey}`               | `time_entries/{id}`                | employee_id, project_id, start_time, end_time, total_hours (+ classification). Enforce one active timer/employee. Index on employee_id, start_time. |
| `settings/time_rules`                  | `settings/time_rules` (doc)        | normalStart/End, fridayEnd, tea/lunch windows, saturday/sunday/holiday/afterHours rates |
| `settings/holidays/{id}`               | `holidays/{id}`                    | {date, name} |
| `settings/ref/{designations,departments,roles}` | `ref_{type}/{id}`         | or reuse QMS dropdown options if shared |
| `settings/scoro_field_map`             | `settings/scoro_field_map` (doc)   | standard + custom field mappings |
| `webhook_logs/{id}`                    | `webhook_logs/{id}`                | keep last ~50 |

## Pages / routes (App Router)
- `/login` — Firebase Auth (emp number + password), SSO-compatible with other apps
- `/` dashboard — daily hours (normal vs NPT), active timers overview
- `/timer` — start/stop timer (one active per employee), pick project
- `/timesheets` — entries list (paginated), per-employee, classified hours
- `/projects` — CRUD + Scoro-linked projects
- `/team` — employees CRUD (admin/foreman)
- `/settings` — time rules, holidays, reference lists, Scoro field map, webhook logs
- `/api/webhooks/scoro` — Route Handler (firebase-admin): port the field-map →
  project upsert + log pruning. Add a shared-secret header check (current one logs
  `x-scoro-token`/`x-webhook-secret` but does NOT verify — fix on rebuild).

## Core business logic to PORT (do not change behavior)
`classifyEntry(entry)` → `{ normal, overtime, double, brk }` decimal hours, per-minute
bucketing. Rules (defaults): normal 07:00–17:00; Friday ends 16:00 and has no lunch;
tea 10:00–10:15; lunch 13:00–14:00; Saturday=overtime; Sunday & holidays=double;
after-hours=overtime; total capped at 36h. All thresholds/rates come from
`settings/time_rules` + `holidays`. Port to a typed `lib/timeRules.ts` with unit tests.

## Feature parity checklist
- [ ] Auth (Firebase Auth; roles: Admin / Foreman / Employee — map from old role/access_role)
- [ ] Employees CRUD (+ cascade: deleting an employee removes their time_entries)
- [ ] Projects CRUD (+ Scoro fields)
- [ ] Time entries CRUD, pagination, name hydration, one-active-timer rule
- [ ] Timer start/stop UI
- [ ] Time classification (normal/OT/double/break) + daily report
- [ ] Holidays, reference lists (designations/departments/roles), time-rules editor
- [ ] Scoro webhook (project upsert + field map + log pruning) + webhook-logs viewer + field-map editor
- [ ] Config (expose only public Firebase config client-side; no secrets)
- [ ] PWA/offline timer (optional — decide: next-pwa, or drop offline for v1)

## Decisions (confirmed by Tino, 2026-11-28)

**Outcome:** all four recommendations accepted:
- Build on the **QMS Firebase project** (`studio-9450480546-a2cc7`) and share its `employees` + `users`.
- **QMS must not be changed** (Tino, 2026-11-28): no QMS code, data shape or Firestore rules changes. Timekeeper adapts: it only READS `users`/`employees`, its own collections are prefixed `timekeeper_` (see `src/lib/collections.ts`), and they are accessed ONLY server-side via firebase-admin route handlers. QMS rules have no catch-all, so clients are denied on `timekeeper_*` by default; no rules deploy is ever needed from this repo.
- Timekeeper roles (Administrator / Foreman / Employee) live in `timekeeper_members/{uid}`, written only by Timekeeper admins through the server. QMS admins bootstrap as Administrator until a membership exists. Team Leader still detected from designation.
- Online-only v1 (installable manifest, no service worker).
- Scoro webhook requires a shared secret (`SCORO_WEBHOOK_SECRET`).

### Consequences of "QMS must not be changed" (Phase 2)
- **Employees are read-only in Timekeeper.** Adding/editing/deleting employees (name, designation, department, reportsTo, employee number) happens in QMS. Timekeeper's Team screen only assigns the Timekeeper role + colour, stored in `timekeeper_members/{employeeId}`. The old "delete employee cascades to time entries" no longer applies.
- **Reference lists (designations / departments / roles) are dropped.** They only fed the old employee edit form; QMS owns those values now.
- **Two composite indexes** are needed on `timekeeper_time_entries` (see `firestore.indexes.json`). They are additive and only cover Timekeeper's collection. Create them individually (Firebase console, or the link in the first "requires an index" error). Never run `firebase deploy --only firestore` from this repo against the QMS project.
- Old "HR Dispatch" settings tab is dropped: it had no server route; the Timesheets CSV export (Phase 6) covers it.
- Logged hours per project/employee come from `GET /api/stats/hours` over all entries (the old app summed only the last 100 loaded entries).
- **Scoro webhook** stays at `/webhook` (Scoro rejects multi-segment paths). It requires `SCORO_WEBHOOK_SECRET` via `x-webhook-secret` / `x-scoro-token` header or `?token=` (Scoro may not support custom headers) and fails closed if the secret is unset. Register `<url>/webhook?token=<secret>` in Scoro. Non-project events are logged and skipped. New projects get a deterministic id `scoro_<id>` so duplicate events cannot create duplicates. Payloads are stored as JSON text. `status` is now mapped by default from `entity.status_name`.
- **Employee ↔ Scoro user ID mapping is dropped**: nothing ever used it (no time sync existed).
- Time entries use `end_time: null` while running (old app used "").

### Original options
1. **Shared employees:** reuse/mirror the HR/QMS `employees` collection for one source
   of truth (recommended) vs keep a TIMEKEEPER-local copy. Default: align shape now,
   decide sharing with HR app owner.
2. **Roles:** map to QMS role model vs keep Admin/Foreman/Employee. Default: keep
   timekeeper-specific Admin/Foreman/Employee, gate admin screens accordingly.
3. **Offline PWA:** needed for field use? Default: ship v1 online-first; add next-pwa
   offline timer in a later phase if required.
4. **Scoro webhook security:** add shared-secret verification (recommended).

## Suggested build phases
1. ✅ Scaffold Next.js app on the stack (auth, firebase client/admin, layout, shadcn) —
   mirror the QMS project structure.
2. ✅ Data layer: server-side route handlers (firebase-admin) over `timekeeper_*` collections; no Firestore rules changes (QMS owns rules).
3. ✅ Core: timer + entries + classification (+ unit tests on classifyEntry).
4. ✅ Management: projects, team, settings (rules/holidays/ref).
5. ✅ Scoro webhook route + logs/field-map UI (with secret check).
6. ✅ Dashboard (live clock, active connections with stop, daily hours Normal/OT/DT/NPT) and Timesheets (filters, classified hours, load more, edit/delete, CSV export). Days are Namibian calendar days (the old report used UTC days). Online-only, so no PWA work.
7. Deploy to App Hosting; smoke test.

## Reference (old app, to read during build)
- Backend: `server.js` (Express routes, auth, Scoro webhook)
- Frontend: `public/` — `views/{dashboard,timer,timesheets,projects,team,settings,header}.js`,
  `timeRules.js`, `state.js`, `api.js`, `timer.js`, `utils.js`, `app.js`, `sw.js`
- `public/scoro.txt` — Scoro integration notes
- `firebase-service-account.json` — admin creds (gitignored; keep secret)
