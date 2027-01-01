# Survival Copilot: V2 implementation plan

**Status:** approved. M0–M4 done; M5 in progress, Ghana before-departure steps built (see each milestone).
**Inputs:** `docs/V1_AUDIT.md` (evidence base), the V2 brief.
**Approach:** incremental, modular monolith, on the existing Next.js + Supabase stack. No rewrite. Each milestone ships on its own and leaves the app working.

---

## 0. Decisions taken (12 December 2026)

| Question | Decision |
|---|---|
| Milestone order | Approved as written (M0 → M8) |
| Privacy policy work | **Deferred**: the M0 privacy items are on hold until the owner asks for them |
| Ghana pathway | First pathway to model: the **JUNIA (Lille) – KNUST (Kumasi) "3+2" exchange**. Its exact structure, steps, dates and requirements must be confirmed from official JUNIA / KNUST / Campus France Ghana / France-Visas sources before any content is written (M5) |
| Navigation | Approved: Home · Journey · Ask · Explore · Profile |
| Still open | Upstash/KV configured on Vercel? · confirmation of no uploads / no booking in V2 |

## 1. Guiding decisions

| Decision | Choice | Why |
|---|---|---|
| Architecture | Keep the **modular monolith** (Next.js app + Supabase). Add `modules/` gradually, starting with the journey | V1 is small and coherent; services would add cost with no benefit |
| Journey rules | **Code-defined, versioned journey templates** (TypeScript + Markdown content in Git), not a database CMS at first | Rules are legal and time-sensitive: Git gives review (pull requests), history and tests for free. The V1 engine (`lib/timeline.ts`) is already this pattern and is tested |
| Student progress | **Structured Supabase tables** (profile, journey, task progress), replacing the opaque `state` string for signed-in users | Enables a dashboard, statuses, notes and "upcoming deadlines" |
| Guests | Keep **full use without an account**; same structures in `localStorage`; share link v4 | Core V1 principle |
| Content governance | Front-matter on every procedure/article: `applies_to`, `sources`, `last_checked`, `review_due`, `status`, `reviewer` | Stale-content detection in CI before any CMS |
| Documents | **Status tracking only, no uploads** | Storing passports/visas is a major risk and isn't needed to guide students |
| Travel | **Guidance + outbound links** only; no booking or provider API until one is verified (coverage Ghana → France, terms, cost) | Brief rule 5 |
| AI | Same grounded design; add **student context** and **per-stage knowledge selection** | Better answers, controlled cost |
| i18n | **One app-wide language setting** with a single dictionary per module; `<html lang>` follows it | Fixes the V1 fragmentation |
| Navigation | Bottom tabs: **Home · Journey · Ask · Explore · Profile** (installed app and mobile); same structure as a top/side nav on desktop | Matches the brief; reuses the V1 tab bar. **Changed in the app shell (Dec 2026):** phone tabs are Dashboard · Journey · Documents · Ask · Explore; Profile and Settings moved to the profile icon in the top bar. See "App shell and Settings" after M4. |

---

## 2. Information architecture

### 2.1 Target routes (new routes in bold)

| Route | Screen | Replaces / reuses |
|---|---|---|
| `/` | Landing for new visitors; redirects returning users to `/home` | V1 landing |
| `/login` | Choice + sign-in | V1, unchanged |
| **`/start`** | Onboarding: language → nationality + residence → pathway → destination + institution → dates (each with "not sure yet") → journey preview | Replaces checklist onboarding + Welcome popup |
| **`/home`** | Dashboard: current stage, next task, deadlines, blocked items, quick actions | New |
| **`/journey`** | Stages with progress | New; V1 checklist becomes the "Settle in" stage |
| **`/journey/[stage]`** | Stage detail: tasks in order | New |
| **`/journey/task/[id]`** | Task detail: why, applies to, when, prerequisites, documents, steps, sources, last checked, status, notes, Ask about this | New |
| **`/documents`** | Document centre: needed / ready / missing / expiring | Built from V1 per-task docs |
| `/ask` | AI, now aware of the student's profile and stage | V1 |
| `/scam` | Scam checker (reachable from the housing tasks and Explore) | V1 |
| **`/explore`** | City hub: resources, transport, student services, emergency contacts | Wraps V1 `/resources` |
| `/resources` | Kept as an alias of `/explore/resources` | V1 |
| **`/profile`** | Profile editor: the onboarding answers, grouped, each editable on its own | Account and language moved to `/settings` |
| **`/settings`** | Account (name, sign-out, delete), security (sign-in method, passkeys when switched on), appearance (theme, language), about | Replaces `/account`, which now redirects here |
| `/timeline#s=…` | Old share links keep working (decoded and redirected to `/journey`) | V1 compatibility |

### 2.2 V2 first-time flow

```mermaid
flowchart TD
  A[First visit] --> B[/login: account or continue/]
  B --> C[/start: language/]
  C --> D[Nationality + country of residence]
  D --> E[Pathway: exchange · independent admission · already in France · not sure]
  E --> F[Destination city + institution, optional]
  F --> G[Key dates: start of studies / arrival / permit expiry, optional]
  G --> H[Journey preview: stages that apply and why]
  H --> I[/home dashboard/]
  I --> J[/journey/] --> K[/journey/task/id/]
  I --> L[/ask/] & M[/explore/] & N[/profile/]
```

The "already in France" pathway skips straight to the arrival and settle-in stages, which is exactly today's V1 checklist. Existing users therefore land where they are now.

---

## 3. Journey engine design

### 3.1 Concepts

```
JourneyTemplate (versioned, in code)
  └─ Stage[] (explore, apply, campus-france, admission, visa, pre-departure, travel, arrival, settle-in, student-life)
       └─ TaskDefinition[]
            ├─ appliesTo(profile) → boolean + reason   (pure function, tested)
            ├─ dependsOn: taskId[]
            ├─ due?(profile) → { recommended, hardDeadline }   (only where an official rule exists)
            ├─ documents: DocumentId[]
            ├─ contentRef: knowledge/procedures/<id>.md          (bilingual copy, sources, last_checked, review_due)
            └─ notApplicableAllowed?: boolean
```

- **Template selection:** pathway + nationality group (EU/EEA/Swiss, Algerian, other non-EU with country-specific notes such as Ghana) → template id + version.
- **Instance:** `buildJourney(profile, template)` is a pure function that returns stages, applicable tasks, reasons, due dates and the dependency graph. It is the V1 `buildTimeline` generalised. The V1 settle-in tasks are moved, not rewritten, and the V1 tests are kept as regression tests.
- **Statuses:** `not_started | in_progress | done | blocked | not_applicable` (with an optional reason). "Blocked" is **computed** from dependencies, not stored.
- **Progress** is computed from real task states per stage, never hardcoded.

### 3.2 Template versioning and safe updates

- Each template has a `version`. Task ids are **stable and never reused**.
- Progress is stored **per task id**, not per position. When a template changes:
  - a task that still applies → its progress is kept;
  - a task removed or no longer applicable → its progress is kept but hidden ("archived"), never deleted;
  - a new task → `not_started`.
- A test asserts that every id in previous template versions is either still present or listed in `retiredTaskIds`.

### 3.3 Where rules live

Legal and administrative rules (fees, deadlines, eligibility) live **only** in `knowledge/procedures/*.md` front-matter and the task definitions, each with sources and dates. UI components never contain rule text.

---

## 4. Data model (Supabase)

### 4.1 New tables (signed-in users only)

```sql
student_profiles (
  user_id uuid primary key references auth.users on delete cascade,
  language text check (language in ('en','fr')),
  nationality text, residence_country text,       -- ISO codes
  pathway text,                                   -- exchange | independent | in_france | unsure
  destination_city text, institution text,        -- free text, optional
  study_start date, arrival_date date, permit_expiry date,
  housing text, has_bank boolean, crous_scholarship boolean,
  updated_at timestamptz not null default now()
)

student_journeys (
  user_id uuid primary key references auth.users on delete cascade,
  template_id text not null, template_version int not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
)

student_task_progress (
  user_id uuid references auth.users on delete cascade,
  task_id text not null,
  status text not null check (status in ('not_started','in_progress','done','not_applicable')),
  na_reason text check (char_length(na_reason) <= 200),
  note text check (char_length(note) <= 1000),
  completed_at timestamptz, updated_at timestamptz not null default now(),
  primary key (user_id, task_id)
)

student_documents (
  user_id uuid references auth.users on delete cascade,
  document_id text not null,
  status text not null check (status in ('needed','ready','not_needed')),
  expires_on date,
  updated_at timestamptz not null default now(),
  primary key (user_id, document_id)
)
```

Every table:
- **RLS:** select/insert/update/delete `to authenticated` with `(select auth.uid()) = user_id`, using the V1 pattern.
- **`updated_at`:** set by trigger.
- **Deletion:** cascades from `auth.users`, so the existing `delete_my_account()` covers it automatically.

Not stored: passport/visa numbers, files, bank details, free-text questions.

### 4.2 Migration from V1

1. **Add the tables.** Leave `checklists` in place.
2. **On a signed-in user's first V2 load,** decode `checklists.state` with the existing `decodeState` (v3) and write a profile plus `done` task progress. Also carry over `docs` ticks to `student_documents`.
3. **Keep the old row for 90 days** as a rollback path, then drop `checklists` in a later migration.
4. **Guests:** the same conversion from `localStorage`. Share links get a **v4** format, and the decoder keeps reading v3.

Acceptance: a V1 user (guest or signed in) opens V2 and sees the same ticked tasks.

### 4.3 Deferred tables

Content tables (`knowledge_articles`, `content_reviews`, `admin_roles`, `audit_logs`) are only needed if a web CMS is built (P2+). Git-based content with pull-request review covers governance until then.

Travel and notification tables wait for their features.

---

## 5. Prioritised milestones

Each milestone lists scope, files, acceptance criteria and risks. **Implementation starts only after approval, one milestone at a time.**

### M0: Stabilise V1 (P0)

**Status (12 Dec 2026):** code items done, see the table. Waiting on the owner: Upstash check, Resend SMTP, Google publish, device test. Privacy items deferred.


| Item | Change | Files | Acceptance |
|---|---|---|---|
| CI ✅ | GitHub Actions: `npm ci`, secret check on committed `.env*` files, typecheck, test, build on every push/PR | `.github/workflows/ci.yml` | Red build visible on every push (to *block* merges, turn on branch protection for `main` in GitHub settings) |
| Rate-limit safety ✅ (partly) | Production without a Redis store now logs a clear error once per instance. **Not** fail-closed: it is unknown whether production has a store, and failing closed could switch off Ask on the live site. Revisit once the Vercel settings are confirmed | `lib/rateLimit.ts` | Error visible in Vercel logs when the store is missing |
| Privacy policy | **Deferred by owner decision.** Owner details; add saved Ask/scam history (7 days, device only), OSM tiles; fix or implement 2-year rule | `app/privacy/page.tsx` | Policy matches the audit's data lifecycle table |
| Device data on deletion ✅ | Personal keys cleared after account deletion; sign-out has an opt-in "also remove from this device"; preferences kept | `lib/deviceData.ts`, `app/account/page.tsx`, `tests/deviceData.test.ts` | Unit tests; a test fails if a new storage key isn't classified |
| Suggest-place email | **Deferred with the privacy items** (the default address was a deliberate choice) | `data/resources.ts` | — |
| Scam wording ✅ | Low result says "No warning signs found" (was "Looks safe"); AI told never to call a listing a scam or safe | `app/(tools)/scam/page.tsx`, `app/api/scam/route.ts` | Copy review |
| Ops (owner) | Verify Upstash on Vercel; Resend SMTP + code template; Google publish; device install test | — | Checklist in the README |

### M1: Foundations: i18n and the module skeleton (P1)

- **Language:** one `LanguageProvider` (cookie + `localStorage`), so `<html lang>` is correct. Shell components (header, footer, tab bar, landing, offline) become bilingual. Per-page `lang` state is removed. Copy moves into `modules/*/copy.ts` dictionaries.
- **Modules:** create `modules/journey/` and move `lib/timeline.ts` into it unchanged, with its tests.
- **Acceptance:**
  - switching the language anywhere changes the whole app and persists;
  - a test fails if any dictionary is missing a key in either language;
  - V1 tests still pass.
- **Risk:** large copy diff. Mitigation: move copy without rewording it.

**Status (12 Dec 2026):** done on branch `v2-m1`.
- One `LanguageProvider` (`lib/useLang.tsx`) saved in `localStorage` (`sc-lang`). A small script in `<head>` sets `<html lang>` before the page paints, so no cookie was needed. An EN | FR switch is in the header, the mobile menu and on the checklist and resources pages (shown only where the header has none).
- Landing, header, footer, tool tabs, bottom tab bar, welcome screen, login, account, Ask, scam checker, checklist and resources follow the one setting. Stacked "English / Français" text is gone from those pages, and a test fails if it comes back.
- Copy lives in `*.copy.ts` files next to the page that uses them, not under `modules/*/copy.ts`. That is easier to find while pages are still in `app/`. `tests/i18n.test.ts` checks EN/FR key parity for each file and fails if a new copy file isn't tested.
- `lib/timeline.ts` moved unchanged to `modules/journey/timeline.ts`.
- Small wording changes: the welcome screen subtitle, and the scam checker no longer guesses the language from the pasted text.
- Still bilingual stacked, on purpose: `/privacy` (privacy work deferred), `/offline` (shown before the app knows the language) and the API rate-limit messages.

### M2: Journey engine and settle-in parity (P1)

- `buildJourney`, the task status model, computed "blocked" state and progress.
- The V1 checklist becomes the **arrival + settle-in** stages.
- Share link v4.
- Supabase tables and RLS.
- The V1 → V2 migration.
- **Acceptance:**
  - all V1 timeline tests pass against the new engine;
  - the migration tests (v3 link → v4, `checklists` row → progress rows) pass;
  - the RLS matrix is verified with anon / other-user / owner requests.
- **Risk:** progress loss. Mitigation: keep the old row for 90 days and use idempotent migration.

**Status (13 Dec 2026):** done on branch `v2-m2`. Nothing visible changes yet: the screens that use it come in M3.
- **Engine:** `modules/journey/engine.ts`. `buildJourney(profile, progress)` returns the V1 tasks grouped into stages, with a status for each and progress per stage and overall. It also provides `nextTask` and `upcoming`.
  - "Blocked" is computed, never saved: a task is blocked while a prerequisite is neither done nor marked not applicable.
  - Progress for tasks a profile no longer has is reported as `archived`, never dropped.
- **Template:** `modules/journey/stages.ts`, template `in-france` v1.
  - The V1 tasks fall into three stages: **arrival**, **settle-in** and **student-life**. Renewal and the APS change of status sit in student-life, since they come a year later.
  - All ten V2 stage ids and their EN/FR labels are defined.
  - `TEMPLATE_HISTORY` and `retiredTaskIds` exist, and a test enforces that no task id is lost or reused.
- **Share link v4:** v3 plus in-progress and not-applicable lists (`lib/share.ts`). v3 is still written when those lists are empty, so links stay readable by older cached copies of the app. v3 and earlier links still decode.
- **Tables:** `supabase/migrations/20261213000000_journey.sql` creates the four tables in §4.1, with RLS, `updated_at` triggers and cascade deletion. Two additions to §4.1:
  - `student_profiles` also has `immigration_status` (the V1 `status`). `destination_city` holds the city id.
  - Anonymous access is revoked outright.
- **V1 → V2 migration:** `modules/journey/rows.ts` (pure mapping) and `store.ts` (`migrateFromV1`, `loadJourney`, `saveTaskProgress`, `saveProfile`, `setDocumentStatus`).
  - Rows are inserted with "ignore duplicates", and the journey row goes in last as the "finished" marker. Running it twice, or after a half-finished run, never overwrites newer V2 changes.
  - The `checklists` row is read but never changed.
  - V1 per-task document ticks become one "ready" status per document.
- **Verified:**
  - 22 engine/share/migration unit tests. The 12 V1 timeline tests still pass, and a parity test compares the V1 and V2 tasks for all 320 form combinations.
  - The RLS matrix (owner / other signed-in user / anonymous, every table, plus account deletion) was run on a local Supabase Postgres: `supabase/tests/journey_rls.sql`, method in the README.
  - The migration code ran through PostgREST as two users. A deliberately broken policy was caught.
  - CI has a static guard (`tests/migrations.test.ts`) that fails if a table lacks RLS or owner-only policies.
- **Owner action:** run the new migration in the Supabase SQL Editor before M3 ships (README step 8).
- **Not done here, moved to M3:**
  - Calling `migrateFromV1` and the guest `localStorage` conversion, which run when the V2 screens first load.
  - The privacy policy, which needs to mention notes and institution once the screens collect them (privacy work is deferred).

### M3: Dashboard, journey and task screens (P1)

- `/home`, `/journey`, `/journey/[stage]`, `/journey/task/[id]` using the standard detail pattern from the brief (§6.6).
- "Ask about this task" opens `/ask` with the task id as context.
- `/documents` built from task documents.
- Bottom nav becomes **Home · Journey · Ask · Explore · Profile**.
- **Acceptance:** brief §15 criteria 1, 5, 6, 10 and 11 met for the settle-in stage.

**Status (12 Dec 2026):** done on branch `v2-m3`.
- **Screens.** `/home`, `/journey`, `/journey/[stage]` and `/journey/task/[id]` are prebuilt per stage and task, so unknown ids return 404. `/documents` is new.
  - Home shows overall progress, the current stage, the next step, the next 30 days (overdue included), steps that are waiting, and quick actions (Ask, scam check, documents, places).
  - Task detail follows §6.6: explanation, why you see this (`modules/journey/reasons.ts`), dates and calendar links, prerequisites with their status, documents, official source, status control (including not applicable with a reason), private notes, "Ask about this step" (pre-fills `/ask`, never sends) and the next step.
  - Documents lists each document once with the steps that need it: needed / ready / not needed. Status only, no uploads.
- **One store.** `modules/journey/useJourney.tsx` serves every screen.
  - Guests are saved on the device (`modules/journey/local.ts`). V1 device data, document ticks included, opens with the same progress.
  - Signed-in students run `migrateFromV1` once, then the newer copy wins (device or account), and every change is saved to the V2 tables.
  - Tabs stay in step: a change or a device clear in one tab is picked up by the others, and a language switch never writes an older copy back.
  - The V1 `checklists` row is no longer written (kept as the rollback copy).
- **`/timeline`** is now the setup questions only, until M4's `/start`.
  - Old links still work: `/timeline` opens the journey, `?task=` opens that task, and shared `#s=` links are imported.
  - `?edit=1` edits the answers, with progress kept per task.
- **Navigation:** bottom tabs Home · Journey · Ask · Explore (`/resources`, scam check inside) · Profile (`/account`). The browser tool tabs gain Home and My journey. The installed app opens on `/home`.
  - The offline worker (v2) saves the new pages. Their HTML holds no personal data: the journey is filled in from device storage.
- **Verified:**
  - Typecheck and the production build pass, and 112 unit tests pass.
  - 35 headless-browser checks at 390 px cover: V1 guest → V2 parity, every task section, status/note/document kept after reload, blocked explanation, documents, old-link forwarding, shared-link import, French, and new-guest setup.
  - Two-tab checks pass.
  - `saveAll`/`loadJourney` ran against a local Supabase database through PostgREST.
- **Gaps:**
  - From §6.6, "step-by-step instructions", "last verified date" and "estimated time" aren't shown. No reviewed per-task content exists for them yet, and they will come with the content front-matter (M5/M6) rather than be invented here.
  - The signed-in sync was tested at the database level. It also needs testing with a real account once the journey migration has been run in Supabase.
  - Document expiry dates aren't collected yet.

### M4: Onboarding v2 (P1)

- `/start` with "not sure yet" on every question and a journey preview.
- The Welcome popup and the checklist onboarding are retired. Their choices become dashboard quick actions.
- The profile is editable in `/profile`, and editing it re-builds the journey with progress kept.
- **Acceptance:** criteria 2, 3 and 4. An "already in France" user reaches today's checklist in ≤ 4 taps.

**Status (13 Dec 2026):** done on branch `v2-m4`. No database change: `student_profiles` already had the columns.

- **`/start`** (`app/(tools)/start/`): one question per screen; a tap answers and moves on. Where the student is (already in France / exchange / applied directly / not sure), nationality, where they live now (students coming soon), visa or permit (in France, non-EU), city, housing and bank (in France), dates and school. "Not sure yet" or "Skip the rest" is allowed everywhere; then a preview of the stages and first steps.
  - Already in France: Home in 3 taps (in France → Skip the rest → Start my journey). Checked in the browser.
  - Unanswered questions are recorded as **guessed** and shown on the preview and on Profile, so they can be corrected.
  - Students not in France yet get the in-France journey dated from their expected arrival, plus a "Steps before you leave" card that says those steps are being checked against official sources (M5). No before-departure content is invented.
- **Onboarding answers** (`modules/journey/about.ts`): pathway, country of residence, school, study start and the guessed list. Kept on the device in `sc-journey` and in `student_profiles` (pathway, residence_country, institution, study_start). Guessed flags stay on the device. Share links are unchanged (they don't carry these answers).
- **`/profile`**: every answer in a list; tapping one opens just that question (`/start?edit=…`) and comes back. Changing answers rebuilds the journey with progress kept. Also language, account (link to `/account` for sign-out and deletion, or the sign-in card) and privacy. The tab bar's last tab is now Profile for everyone.
- **Retired:** the Welcome popup (its choices are Home quick actions, plus "Free food" and "African & budget shops") and the old setup form. `/timeline` only forwards: `#s=` links are imported, `?task=` opens the step (or setup first), `?edit=1` opens Profile.
- **Also:** Ask, Scam check and Resources headings use the app style (no poster font). Service worker v3 caches `/start` and `/profile`.
- **Tests:** `tests/about.test.ts` (answers cleaned, saved on the device, mapped to the profile row). Browser: the 25 onboarding and Profile checks pass, and the earlier journey and interaction checks still pass after updating the old setup steps.
- **Not done here:** `/explore` (M7) and the account page merge beyond linking to it.
- **Signed-in sync tested with a real account (21 Dec 2026):** a step ticked and the city changed on a phone (Google sign-in) showed the same on a second device.

### App shell and Settings (Dec 2026)

Done on branch `app-shell-and-settings`. No database change.

- **Navigation:** one list in `components/app/nav.ts` drives every menu.
  - **Computer (≥ 768 px):** sidebar with Dashboard, My journey, Documents, Ask, Scam check, Resources. A top bar shows the page name, the city picker (Ask, Scam check, Resources), the language switch, the reminders bell and the profile icon.
  - **Phone:** bottom tabs Dashboard · Journey · Documents · Ask · Explore (Explore opens `/resources`; Scam check is reached from there and from the housing steps).
  - **Profile icon menu:** My profile, Settings, Privacy, Sign out (or Sign in for guests).
  - The public pages (landing, privacy, offline) are in their own `(site)` group with the site header and footer; `/start` has a focused header.
- **`/profile`:** grouped (You / Visa and dates / Housing and money). Each row opens just its question; housing and bank are separate questions now (an old "situation" answer is split).
- **`/settings`:** display name (saved in the account), email and sign-in method, last save, sign-out with the "also remove from this device" option, account deletion; the sign-in method; theme (light by default; dark or same as device if chosen, kept in `sc-theme`; applied before the page paints and printed in light) and language; about and version. `/account` redirects here.
- **Passkeys (off):** add, rename and remove in Settings → Security, "Sign in with a passkey" on `/login`. Shown only when `NEXT_PUBLIC_PASSKEYS_ENABLED=1` and the browser supports WebAuthn. A passkey signs in to the account; it doesn't lock the app. Turning it on needs the Supabase and Vercel steps in the README (Accounts, step 9).
- **Passwords:** not added, by decision.
- **Tests:** `tests/userName.test.ts`, `tests/reminders.test.ts`, `tests/passkeys.test.ts`, plus nav and copy checks in `tests/i18n.test.ts`. Browser checks at 1440 / 1024 / 768 / 390 px in English and French, light and dark (axe colour contrast on 16 pages), the reminders bell, and passkeys with Supabase requests intercepted.
- **Not checked here:** signed-in flows against the real project, installed apps on real phones, and passkeys on real devices.

### M5: Pre-arrival content (P1): research first, then build

Content work, gated on official-source research. **Ghana first:**

| Stage | Content to research (official sources only) |
|---|---|
| Explore | Study pathways; exchange vs independent admission; costs ("Études en France" / Campus France Ghana) |
| Apply / Campus France | The Ghana procedure: platform, steps, interview, fees, timelines |
| Admission | Acceptance, enrolment, pre-registration requirements |
| Visa | VLS-TS application via France-Visas and the provider used in Accra; proof of funds; documents |
| Pre-departure | Housing from abroad (Crous, private, scams), insurance, money, packing, first-weeks budget |
| Travel and arrival | Getting from the airport or station to the city; first 24 hours; first week |

Each procedure file must have sources, `last_checked`, `review_due`, `applies_to` and reviewer.

- **Acceptance:** criterion 9. The CI content check passes (every procedure has sources and an unexpired `review_due`).
- **Risk:** wrong legal information. Mitigation: no task is mandatory unless it has an official source; otherwise it is shown as "guidance".

**Status (21 Dec 2026):** first part done on branch `v2-m5`: Apply, Admission and Visa for students coming from Ghana. Research and sources: `docs/research/M5_GHANA_PRE_DEPARTURE.md`.

- **Who gets it:** students who aren't in France yet (exchange, applying themselves, or not sure) and who live in Ghana, or are Ghanaian and gave no country. They get the `from-ghana` template: Apply → Admission → Student visa → the in-France stages. Everyone else keeps `in-france`, unchanged. Once a student says they're in France, the before-departure steps are archived with their progress kept.
- **Steps** (`modules/journey/predeparture.ts`): 9 steps. Each has an official link, the date the source was checked and a reason.
  - Applying themselves: Études en France file, the 700 GHS fee, interview, accept one offer.
  - Exchange: record the admission in Études en France instead (there's no accept-offer step).
  - Everyone: blocked account, first housing, France-Visas form, VFS appointment.
  - The 2027/28 intake uses the published calendar (file by 15 Jan 2027, deadline 31 Jan). Other intakes are estimates from the arrival date and are marked as such.
- **"To be confirmed":** an amber note on a step for open points: the amount to block (€615 vs €891.80), the date to accept an offer (31 May vs 7 June), the exchange route, the visa fee and address, and Crous/Visale from abroad. The fee rule (everyone pays except Erasmus+, French government or EU scholars and French bac holders) was confirmed by the owner on 21 Dec 2026.
- **Calendar:** share links (v5) now carry the pathway and whether the student lives in Ghana, so `/api/calendar` builds the same steps as the app (`timelineFor`) and puts the "To be confirmed" note in the event. Older links still open; v3/v4 are still written when neither answer is set.
- **Fixed:** the step and stage pages were built for the in-France template only. They now cover every template; otherwise the new pages were 404s.
- **Not yet:** the procedure-file format (front-matter, `review_due`, the CI content check), Explore, Pre-departure (insurance, money, packing) and Travel. Students from other countries still see the "Steps before you leave" card.

### M6: AI with context (P1/P2)

- Send a compact profile summary (nationality group, pathway, stage, city; no identifiers) and the relevant procedure files, selected by stage and tags instead of the whole base.
- Add a "feedback: was this helpful?" control that counts only and stores no text.
- **Acceptance:** evaluation set of ~30 questions per stage with expected sources. No unknown-source links. "I don't know" when out of scope.
- **Risk:** cost. Mitigation: keep the cached prefix and log token usage.

### M7: Explore and resources (P2)

- City-keyed resource files with `checked` / `source` (fields already present), plus a stale check in CI.
- Lille stays the first city, then others as researched.
- The tile provider is reviewed against usage policy and the privacy policy.

### M8: Reminders (P2)

- In-app reminders on `/home` (upcoming deadlines, renewals) computed from the journey.
- Push or email only after consent, opt-out, time zones and provider are designed (P3).

**Status (Dec 2026): in-app part done** (branch `app-shell-and-settings`).

- **Rules** (`modules/journey/reminders.ts`), most serious first: a legal deadline passed; a legal deadline within 30 days (also for steps waiting on another); the visa or permit ends within 90 days (non-EU students; links to the renewal step, or Ask); a recommended date passed; a recommended date within 7 days. Finished and "doesn't apply" steps are skipped, one reminder per step.
- **Bell** in the top bar on every app page: unread count, a popover on a computer and a bottom sheet on a phone, "Mark all as read", and an empty state. Read reminders are kept on the device (`sc-reminders-read`, personal data); a new date makes a reminder unread again.
- **Not done:** push and email (still P3).

### Later (P3)

- Web CMS for content.
- Travel search via a verified provider adapter, with booking handoff.
- More languages.
- Community features (with moderation).
- A native app only if the PWA hits limits.

---

## 6. Test strategy additions

| Layer | Added in | Tests |
|---|---|---|
| Journey engine | M2 | Applicability per profile, dependencies, due dates, template-version migration, retired ids |
| Migration | M2 | v3 → v4 links, `checklists` → progress rows, idempotency |
| RLS | M2 | Script against a Supabase branch/local instance: anon, other user, owner, for every table |
| API | M0/M6 | Route handlers with mocked Anthropic: validation, limits, fallbacks |
| i18n | M1 | Key parity between EN and FR dictionaries |
| Content | M5 | Front-matter schema, sources present, `review_due` not passed |
| E2E smoke | M3 | Headless run of first visit → onboarding → task done → reload (the headless approach used in the audit) |

---

## 7. Decisions needed from the project owner before M0/M1

1. Approve this milestone order (or reorder).
2. **Owner/controller details** for the privacy policy, and a project contact email.
3. **Vercel access, or confirmation** that Upstash/KV is configured (M0 rate-limit item).
4. **Ghana pathway scope:** which exchange programmes and partner institutions (for M5 research).
5. Confirm **no document uploads** and **no booking/payments** for V2.
6. Confirm the navigation: Home · Journey · Ask · Explore · Profile.
