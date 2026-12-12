# Survival Copilot: V1 audit

**Audited:** 12 December 2026, `main` at commit `29c5cc9`
**Method:** read-only review of source code, migrations, tests and configuration. Live checks were limited to unauthenticated HTTP requests against the production site and Supabase.
**Brief:** `Survival_Copilot_V1_Audit_and_V2_Brief.md` (supplied by the project owner)

Status labels used throughout:

| Label | Meaning |
|---|---|
| ✅ Implemented and verified | Traced in code, and tested or checked live |
| 🟡 Partially implemented | Some of it exists; gaps listed |
| 📄 Documented but not verified | Claimed in docs/config; not provable from code alone |
| ❌ Missing | Not in the codebase |
| ⚠️ Technically problematic | Exists but has a defect or risk |
| — Not applicable | Out of scope for V1 |

Baseline checks at the audited commit: `tsc --noEmit` passes, **54/54 tests pass**, `next build` passes (18 routes). There is no CI: checks only run when someone runs them locally.

---

## 1. Summary

V1 is a coherent, small, well-scoped **post-arrival toolkit** with a strong privacy stance and good engineering hygiene for its size. The most valuable assets to keep are:

1. **The deterministic checklist engine** (`lib/timeline.ts`). It is rule-based (no AI), branches on nationality, status, housing, bank and dates, has task dependencies and per-task documents, and is covered by tests. It is the natural seed of a V2 journey engine.
2. **The grounded AI assistant** (`app/api/chat/route.ts`, `lib/prompt.ts`, `lib/sources.ts`). It answers only from a dated, sourced knowledge base, checks every link it outputs, and has cost and abuse limits.
3. **Privacy by design.** It works with no account, stores minimal data, has a verified RLS policy and self-service deletion.
4. **PWA.** It installs to the home screen, works offline for the checklist, and has an app-specific layout.

The main gaps against the V2 vision:

- **Journey coverage:** there is no journey before arrival. Pathways, Campus France, admission, visa application, pre-departure and travel are all missing.
- **The checklist is a single screen with no stable task pages.** Progress can only be "done" or "not done", and there is no dashboard.
- **Inconsistent bilingual UI.** Each tool manages its own language state; the header, tab bar, landing page and footer are English-only; and `<html lang>` is always `en`.
- **Content governance lives in code files.** There are no review-due dates, no reviewer record and no publish state.
- **Security and operations:**
  - rate limiting depends on a Redis store whose production configuration cannot be verified from the repo;
  - there is no CI;
  - observability is limited to console logs;
  - a few privacy-policy statements are out of date with features merged afterwards.

Nothing found is a critical data-exposure issue. The P0 items are correctness and policy alignment issues, not breaches.

---

## 2. Feature status

| Feature | V1 status | Evidence (file/path) | Gap | Recommended action | Priority |
|---|---|---|---|---|---|
| Onboarding (checklist) | ✅ | `app/(tools)/timeline/page.tsx` (4 steps: city + nationality, visa status, housing + bank, key dates) | Only collects post-arrival data; no pathway, institution, residence country, "not sure yet" | Extend into a journey profile (V2 P1) | P1 |
| First-visit choice screen | ✅ | `proxy.ts` + `lib/supabase/config.ts` `shouldShowWelcome`; `app/login/page.tsx` | Combined with a second welcome popup = two intro steps | Merge into one entry flow | P1 |
| Welcome popup ("What do you need?") | ✅ | `components/Welcome.tsx` | Own language state; says "switch from the menu" (no menu in installed app) | Fold into onboarding | P1 |
| Dashboard | ❌ | n/a; `/` is a marketing landing page (`app/page.tsx`) | No "where am I / what next" view | Build dashboard | P1 |
| Checklist/timeline | ✅ | `lib/timeline.ts` (`buildTimeline`, 15 task definitions, 23 document types), `tests/timeline.test.ts` | Post-arrival only; tasks not addressable by URL | Becomes the "settlement" stage of V2 | P1 |
| Task dependencies | ✅ | `Task.dependencies` in `lib/timeline.ts`; locking + cascade-untick in `timeline/page.tsx:322-330` | No "blocked because…" detail page | Keep; expose in task detail | P1 |
| Task statuses | 🟡 | `done: string[]` only | No In progress / Blocked / Not applicable (with reason) | Add status model | P1 |
| Documents tracker | 🟡 | Per-task `documents`, ticks saved in `checklists.docs` (jsonb) | No central "document centre", no expiry, no translation/certification flags | Checklist-only document centre (no uploads) | P1 |
| Share link | ✅ | `lib/share.ts` (format version 3, in URL `#fragment`, never sent to server except `/api/calendar`) | Version bump needed when the profile grows | Keep; add v4 decoder that still reads v3 | P1 |
| Calendar export (.ics) | ✅ | `app/api/calendar/route.ts` | — | Keep | — |
| Print | ✅ | `window.print()` in `timeline/page.tsx:572`, `no-print` classes | — | Keep | — |
| Account sync | ✅ | `timeline/page.tsx:261-291`, `lib/checklistSync.ts` (`chooseSource`), `tests/account.test.ts` | `updated_at` is set by the client clock (conflict resolution trusts device time) | Set `updated_at` with a DB default/trigger | P2 |
| AI assistant | ✅ | `app/api/chat/route.ts`, `lib/prompt.ts` (10 rules), streaming, `max_tokens` handling | Whole knowledge base sent on every request (fine at 11 files, won't scale); no student context (nationality/pathway) passed | Pass profile context; retrieval when content grows | P1/P2 |
| Knowledge base | ✅ | `knowledge/*.md` (11 files), `scripts/build-knowledge.mjs` requires `last_checked` | No review-due date, reviewer, status, applicability tags; 10 of 11 checked 2026-12-08 | Add governance front-matter | P1 |
| Source checking | ✅ | `lib/sources.ts`, `components/Answer.tsx` (✓ / ⚠), `tests/sources.test.ts` | — | Keep | — |
| Scam checker | ✅ | `lib/scam.ts` (8 rules), `app/api/scam/route.ts` (structured output, keyword fallback), `tests/scam.test.ts` | Keyword hits can only raise risk (no false-positive handling); "urgent" / "Airbnb" alone escalate | Review wording/weights; show "why" per signal (already partly) | P2 |
| City resources | 🟡 | `data/resources.ts` (14 entries, Lille/Roubaix), `components/ResourceMap.tsx` | Each entry has `source`/`checked` fields; only 1 city; no verification workflow | City-structured resources | P2 |
| City selector | ✅ | `lib/cities.ts`: Lille/Roubaix/Tourcoing, Paris, Lyon/Villeurbanne, Marseille/Aix | Resources exist for Lille only | Document coverage per city | P2 |
| Authentication | ✅ | Supabase: Google OAuth (PKCE) + email OTP code (`app/login/page.tsx`), `app/auth/callback`, `app/auth/confirm`; live settings report `google:true`, `email:true` | Email template still sends a link until SMTP is set up (ops task) | Configure SMTP + template | P0 (ops) |
| Account deletion | ✅ | `supabase/migrations/20261212000000_delete_account.sql`; `app/account/page.tsx:107`; live: anon call → `permission denied` (function deployed, grant correct) | Deletes `auth.users` → cascades to `checklists` (the only user table). Local-device data (checklist, saved Ask/Scam history) is not cleared on deletion or sign-out | Clear local data on delete; offer on sign-out | P1 |
| PWA/offline | ✅ | `app/manifest.ts`, `public/sw.js`, `components/pwa/*`; production test: pages served offline, `/api` and `/auth` never cached | Real-device install not yet tested on iOS/Android | Device test | P0 (ops) |
| English/French | ⚠️ | Per-page `lang` state in 5 places (`timeline`, `ask` detects, `scam` detects, `resources`, `Welcome`), `lib/useLang.ts` for account pages | Landing, header, tab bar, tool tabs, footer, offline page are English-only; `<html lang="en">` fixed | One app-wide language setting | P1 |
| Campus France flow | ❌ | — | — | Research + content | P1 |
| Visa application flow | ❌ | Only post-arrival VLS-TS validation (`knowledge/10-visa-validation.md`) | — | Research + content | P1 |
| Pre-departure | ❌ | — | — | New journey stage | P1 |
| Travel search | ❌ | — | No provider verified | Defer; link-out only | P3 |
| Accommodation from abroad | 🟡 | `knowledge/80-housing-and-scams.md`, scam checker | No guided flow | Guide + checklist | P1 |
| Arrival flow | 🟡 | First tasks in `lib/timeline.ts` (housing, attestation, phone, transport) | No "first 24 h / first week" view | Stage in journey | P1 |
| Admin CMS | ❌ | Content edited in Git | — | Git-based governance first; CMS later | P2 |
| Notifications/reminders | 🟡 | Calendar export only | No in-app reminders, no push | In-app first | P2 |
| Privacy policy | ⚠️ | `app/privacy/page.tsx` | Owner name/email empty; local-storage list omits saved Ask conversations and pasted scam messages (7 days, `lib/saved.ts`); OpenStreetMap tile requests not listed as a recipient; "accounts inactive 2 years may be deleted" has no implementation | Update policy | P0 |

---

## 3. Frontend and UI

### 3.1 Route map

| Route | File | Type | Purpose |
|---|---|---|---|
| `/` | `app/page.tsx` | static | Marketing landing page (not the AI assistant, contrary to the brief's baseline) |
| `/timeline` | `app/(tools)/timeline/page.tsx` | static, client | Onboarding + checklist |
| `/ask` | `app/(tools)/ask/page.tsx` | static, client | AI chat |
| `/scam` | `app/(tools)/scam/page.tsx` | static, client | Scam checker |
| `/resources` | `app/(tools)/resources/page.tsx` | static, client | Food, shops, admin help + map |
| `/login` | `app/login/page.tsx` | static, client | First-visit choice + sign-in (Google / email code / guest) |
| `/account` | `app/account/page.tsx` | static, client | Profile, last saved, sign out, delete |
| `/privacy` | `app/privacy/page.tsx` | static | EN/FR privacy policy |
| `/offline` | `app/offline/page.tsx` | static | Service-worker fallback |
| `/manifest.webmanifest` | `app/manifest.ts` | static | PWA manifest |
| `/auth/callback` | `app/auth/callback/route.ts` | dynamic | OAuth/PKCE code exchange |
| `/auth/confirm` | `app/auth/confirm/route.ts` | dynamic | Email `token_hash` verification |
| `/api/chat` | `app/api/chat/route.ts` | dynamic | AI answers (streaming) |
| `/api/scam` | `app/api/scam/route.ts` | dynamic | Scam analysis |
| `/api/calendar` | `app/api/calendar/route.ts` | dynamic | `.ics` export |

Layouts: `app/layout.tsx` (header, offline banner, footer, bottom nav, welcome popup, PWA setup) → `app/(tools)/layout.tsx` (tool tabs + city selector).

### 3.2 Navigation map

```mermaid
flowchart LR
  subgraph Browser
    H[SiteHeader: logo, section anchors, Resources, How it works, Account, Start, mobile menu]
    T[ToolTabs: Ask · Checklist · Scam · Resources + city]
    F[SiteFooter: tools, sources, privacy]
  end
  subgraph Installed app
    B[BottomNav: Checklist · Ask · Scam check · Places · Account]
  end
  H --> L[/ landing/]
  H --> TL[/timeline/]
  T --> A[/ask/] & TL & S[/scam/] & R[/resources/]
  B --> TL & A & S & R & AC[/account or /login/]
```

### 3.3 Reusable components

- **UI primitives:** `components/ui/*` (shadcn on Base UI): button, card, checkbox, accordion, collapsible, sheet, progress, badge, textarea, skeleton, shimmer, bubble, message.
- **App components:** `Answer`, `Markdown`, `CitySelect`, `LocalGuide`, `ResourceMap`, `ToolHeading`, `ToolTabs`, `Reveal`, `SiteHeader`, `SiteFooter`, `AccountLink`, `Welcome`, `auth/AuthShell` (+ `LangSwitch`, `GoogleLogo`), `pwa/BottomNav`, `pwa/OfflineBanner`, `pwa/PwaSetup`.

### 3.4 UI findings

| # | Finding | Evidence | Severity |
|---|---|---|---|
| UI-1 | **Two separate intro steps on a first visit:** the choice screen (`/login?welcome=1`), then the "What do you need?" popup, then the checklist's own 4-step onboarding | `proxy.ts`, `components/Welcome.tsx`, `timeline/page.tsx` | Medium (UX) |
| UI-2 | **No app-wide language setting.** Five independent mechanisms; shell components English-only; `<html lang="en">` always | see §2 | Medium (a11y + i18n) |
| UI-3 | **Mixed bilingual strings** ("Describe your situation… / Décrivez votre situation…", "How it works / Mode d'emploi") instead of a single chosen language | `ask/page.tsx`, `Welcome.tsx` | Low |
| UI-4 | **Large single-file pages** (`timeline/page.tsx` 594 lines: copy, onboarding, sync, rendering) | file sizes | Low (maintainability) |
| UI-5 | **Checklist tasks are not addressable** (no `/journey/task/:id`), so there are no deep links from AI answers, reminders or a dashboard | route map | Medium for V2 |
| UI-6 | **The installed app hides "How it works"** (it is only in the header and menu, which are hidden there) | `SiteHeader.tsx` | Low |
| UI-7 | **Accessibility basics are present** (`aria-current`, `aria-invalid`, `role=status/alert`, 44 px targets, focus rings, `motion-reduce`). No automated a11y tests | grep across components | Info |

---

## 4. Backend and API

### 4.1 API inventory

| Endpoint | Method | Purpose | Auth | Validation | Data touched | Status |
|---|---|---|---|---|---|---|
| `/api/chat` | POST | Streamed AI answer | None (public) | Roles filtered, last turn must be user, `MAX_TURNS`, `MAX_CHARS` truncation, city id | Anthropic API; rate-limit counters | ✅ |
| `/api/scam` | POST | Risk verdict | None | `text` trimmed, ≥15 chars, `MAX_CHARS`; JSON-schema structured output; `refusal`/`max_tokens` → keyword-only fallback | Anthropic; counters | ✅ |
| `/api/calendar` | GET | `.ics` from share code | None | `decodeState` returns null on bad input → 400; empty → 404 | None (stateless) | ✅ |
| `/auth/callback` | GET | OAuth code exchange | Supabase PKCE | `safeNext()` blocks open redirects (`//`, `/\`, absolute URLs; tested) | Session cookies | ✅ |
| `/auth/confirm` | GET | Email `token_hash` verify | Supabase OTP | `safeNext()` | Session cookies | ✅ |
| Supabase REST `checklists` | select/upsert | Sync | JWT + RLS | DB `check` constraints (state ≤ 2000 chars, docs ≤ 20 kB) | `public.checklists` | ✅ (RLS verified live) |
| Supabase RPC `delete_my_account` | POST | Self-deletion | `authenticated` only | `auth.uid()` null check | `auth.users` (+ cascade) | ✅ (grant verified live) |

There are no server actions. Server-side Supabase use is limited to the proxy (session refresh) and the auth routes. All user data access goes from the browser through RLS.

### 4.2 AI request lifecycle

```mermaid
sequenceDiagram
  participant U as Browser (/ask)
  participant API as /api/chat
  participant RL as rateLimit (Upstash or memory)
  participant C as Anthropic (Claude Haiku 5.5)
  U->>API: POST {messages, city}
  API->>RL: allow("chat:"+ip) + daily site counter
  RL-->>API: ok / visitor / site
  API->>C: system[0]=rules+full knowledge (cached), system[1]=date+city facts
  C-->>API: stream text
  API-->>U: stream
  API->>API: end_turn → add Sources fallback if missing; warn on unknown URLs
  U->>U: Answer.tsx marks links ✓/⚠
```

### 4.3 Backend findings

| # | Finding | Evidence | Severity |
|---|---|---|---|
| BE-1 | **Rate limits fall back to in-memory counters** when no Redis variables are set. On Vercel serverless that is per-instance and resets, so it is weak protection. Whether Upstash/KV is configured in production cannot be verified from the repo | `lib/rateLimit.ts`; env names `UPSTASH_*`/`KV_*` | **High** if not configured (cost exposure, capped by Anthropic account limits only) |
| BE-2 | **IP taken from the first `x-forwarded-for` value.** Correct on Vercel (the platform sets it); spoofable if deployed elsewhere | `lib/rateLimit.ts:89` | Low |
| BE-3 | **No schema validation library.** Validation is hand-written but adequate for 3 endpoints. Adopting a schema validator would help as the API grows | route files | Low |
| BE-4 | **Observability is `console.*` only.** No error tracking or alerting; production failures go unnoticed | route files | Medium |
| BE-5 | **No student context reaches the AI** (nationality, status, arrival date), only the city. The assistant has to re-ask | `chat/route.ts` | Medium (V2) |
| BE-6 | **Whole-knowledge prompt:** simple and cache-friendly now, but cost and latency grow with each file; no retrieval/selection | `lib/prompt.ts` | Low now, Medium with V2 content |
| BE-7 | **The production model is configurable** via `CLAUDE_MODEL`; the server-side fallback parameter applies only to models that support it | `lib/model.ts` | Info |

---

## 5. Database and data model

### 5.1 Schema

| Table | Purpose | User-specific? | RLS enabled? | Policies verified? | Relationships | Notes |
|---|---|---|---|---|---|---|
| `public.checklists` | One saved checklist per user | Yes | Yes | Yes: select/insert/update/delete `to authenticated` with `(select auth.uid()) = user_id`; anon read → `[]`, anon write → 401 (tested 11 Dec) | `user_id` PK → `auth.users(id) on delete cascade` | `state` = share-code string (≤ 2000), `docs` jsonb (≤ 20 kB), `updated_at` client-set |
| `auth.*` | Supabase Auth | Yes | Managed | n/a | — | Email, provider identities |

| Function | Security | Grants | Verified |
|---|---|---|---|
| `public.delete_my_account()` | `security definer`, `search_path=''` | revoked from `public, anon`; granted to `authenticated` | Live anon call → `42501 permission denied` ✅ |

There are no storage buckets, triggers (other than defaults) or indexes beyond the primary key (sufficient: all reads are by PK).

### 5.2 Data lifecycle

| Data | Where | Retention | Deletion |
|---|---|---|---|
| Checklist + doc ticks (guest) | Browser `localStorage` (`sc-timeline-v2`, `sc-timeline-updated`) | Until cleared | User clears site data |
| Checklist (account) | `public.checklists` | Until deletion | Self-service RPC ✅ / cascade |
| Saved Ask conversation, pasted scam text | `localStorage` via `lib/saved.ts` | 7 days (expired on read) | Not cleared on sign-out/delete ⚠️ |
| Auth choice | Cookie + `localStorage` `sc-auth-choice` | 1 year | — |
| Questions / pasted messages | Sent to Anthropic, not stored by the project | Anthropic's policy | n/a |
| Rate-limit counters | Upstash or memory | ~1 h / 1 day | Automatic |
| Inactive accounts | — | Policy says 2 years | ❌ no job implements it |

### 5.3 Fitness for V2

The current model stores **one opaque, encoded profile string** per user. It cannot represent multiple stages, per-task statuses, notes, overrides, template versions or queries such as "upcoming deadlines". V2 needs structured tables (see the V2 plan), with a migration that decodes existing `state` strings, which is possible because `lib/share.ts` is versioned.

---

## 6. Architecture

### 6.1 Current architecture

```mermaid
flowchart TB
  subgraph Client [Browser / installed PWA]
    UI[Next.js client pages] --> LS[(localStorage)]
    UI --> SB[(Supabase JS: auth + checklists via RLS)]
    SW[Service worker: pages + static cache]
  end
  subgraph Vercel
    PX[proxy.ts: session refresh + first-visit gate]
    API1[/api/chat/] --> RL[rateLimit]
    API2[/api/scam/] --> RL
    API3[/api/calendar/]
    AUTH[/auth/*]
  end
  RL --> R[(Upstash Redis, optional)]
  API1 --> ANT[Anthropic]
  API2 --> ANT
  AUTH --> SBA[Supabase Auth]
  SB --> PG[(Supabase Postgres)]
  KB[knowledge/*.md] -- build script --> GEN[lib/knowledge.generated.ts] --> API1
  UI --> OSM[OpenStreetMap tiles]
```

### 6.2 Layering assessment

| Concern | Where it lives today | Assessment |
|---|---|---|
| Domain rules | `lib/timeline.ts`, `lib/scam.ts`, `lib/checklistSync.ts`, `lib/sources.ts` | Good: pure, tested, UI-independent |
| Content | `knowledge/*.md`, `data/resources.ts`, `lib/cities.ts`, task copy inside `lib/timeline.ts` | Mixed: checklist copy and rules are interleaved in code |
| UI copy / i18n | Per-page `COPY`/`T` objects | Fragmented (see UI-2) |
| Data access | Inline Supabase calls in pages | Acceptable at 1 table; needs a module for V2 |
| Integrations | Anthropic called directly from routes; `lib/model.ts` holds model choice | Thin but adequate; add an adapter when a 2nd provider appears |
| Config | Env vars + `.env.production` (public values) | OK; see SEC-1 |

### 6.3 Technical debt (ranked)

1. **No CI.** Type check, tests and build are not enforced before Vercel deploys `main`.
2. **Language state is fragmented** and the app shell is English-only.
3. **Checklist page monolith**, with copy and rules mixed in `lib/timeline.ts`.
4. **The profile is stored as an opaque string**, which blocks V2 queries.
5. **No error monitoring.**
6. **Hardcoded personal email fallback** for "Suggest a place" (`data/resources.ts:48`), published in client code.
7. **Two welcome mechanisms**: the proxy gate plus the popup.

---

## 7. UX and screen flow

### 7.1 Current first-time flow (verified in a headless browser, 12 Dec)

```mermaid
flowchart TD
  A[Any URL, first visit] -->|proxy 307| B[/login?welcome=1: Get started/]
  B -->|Google / email code| C[Signed in → next]
  B -->|Continue without an account| D[next page]
  C --> D
  D --> E{welcome popup seen?}
  E -->|no| F[Popup: What do you need?]
  F --> G[Tool page]
  E -->|yes| G
  G -->|/timeline, not onboarded| H[4-step onboarding] --> I[Checklist]
  X[Shared link /timeline#s=…] --> I
```

Exemptions: `/timeline` (browser gate, keeps share links), `/privacy`, `/offline`, bots and link previews, non-GET requests, signed-in users.

### 7.2 Flow trace: checklist task completion

| Step | Behaviour | Evidence |
|---|---|---|
| Entry | `/timeline` restores from `#s=` link → local storage → account (newest wins) | `timeline/page.tsx:192-291` |
| Input | Tick a task; locked if a dependency is open (shows "First complete: …") | lines 322-330 |
| Validation | Unticking cascades to dependents | line 328 |
| Saved | `localStorage` immediately; account upsert debounced 800 ms; status "Saving…/Saved/error" | lines 280-291 |
| Resume | Same device, link, or any signed-in device | ✅ |
| Edit profile | "Edit answers" returns to onboarding | `PencilIcon` button |
| Failure | Offline → local only; sync error text shown | ✅ |

### 7.3 Missing screens for the V2 vision

Dashboard, journey overview/stage, task detail (addressable), document centre, pathway selection, Campus France guide, admission, visa preparation, pre-departure, trip/arrival, notification settings, profile editor (separate from checklist onboarding), data export.

---

## 8. Security, privacy and reliability

### 8.1 Risk register

| ID | Risk | Evidence | Severity | Likelihood | Mitigation | Priority |
|---|---|---|---|---|---|---|
| SEC-1 | **Committed environment file.** `.env.production` holds the Supabase URL and **publishable** key (public by design); no secret present | `.env.production` | Low | — | Keep only `NEXT_PUBLIC_*` public values; add a CI check that fails on `service_role`/`sk_`/`ANTHROPIC` patterns in committed env files | P1 |
| SEC-2 | **Rate-limit store may be in-memory in production**, leaving AI cost exposed to scripted abuse | BE-1 | High | Medium | Verify Upstash/KV env on Vercel; fail closed for AI routes if the store is missing in production | **P0** |
| SEC-3 | **Privacy policy inaccurate or incomplete:** empty owner; omits saved Ask/scam text, OSM tile requests; promises 2-year inactive deletion that doesn't exist | §2, §5.2 | Medium (GDPR transparency) | Certain | Update policy text; implement or remove the 2-year promise | **P0** |
| SEC-4 | **Local data survives sign-out and account deletion** on shared devices (pasted scam messages may contain personal data) | `lib/saved.ts`, `account/page.tsx` | Medium | Medium | Clear `sc-*` keys on delete; offer "also clear this device" on sign-out | P1 |
| SEC-5 | **Personal email hardcoded** as the public suggestion address | `data/resources.ts:48` | Low | Certain | Use a project address via env only; no personal fallback | P1 |
| SEC-6 | **OpenStreetMap tile server** used directly: third-party IP disclosure; OSM's tile usage policy restricts heavy app use | `components/ResourceMap.tsx:50` | Low-Medium | Medium as traffic grows | List in the privacy policy; move to a provider with an allowed free tier when traffic grows | P2 |
| SEC-7 | **Client-set `updated_at`:** a wrong device clock can make an old copy win a sync conflict | `timeline/page.tsx:291` | Low | Low | DB default `now()` on update via trigger | P2 |
| SEC-8 | **No CI:** a broken build or failing tests can reach production | repo | Medium | Medium | GitHub Actions: typecheck, test, build | **P0** |
| SEC-9 | **Email sign-in still sends links** until SMTP and templates are configured (links fail in the iOS installed app) | ops | Medium | Certain | Resend SMTP + template from README | **P0 (ops)** |
| SEC-10 | **Google OAuth app in "Testing"**, so only listed test users can sign in | ops | Medium | Certain | Branding page + publish | **P0 (ops)** |
| SEC-11 | **AI prompt-injection via pasted scam text:** mitigated (structured JSON output, risk = max(AI, keywords), output rendered as text) | `api/scam/route.ts` | Low | Low | Keep; add tests with adversarial samples | P2 |
| SEC-12 | **Service worker caching:** only static HTML shells and hashed assets; never `/api`, `/auth`, cross-origin; redirects not cached. No private data in HTML (all user data client-side) | `public/sw.js`, offline test 11 Dec | Low | Low | Keep; bump `VERSION` on cache-shape changes | — |
| SEC-13 | **Markdown rendering XSS:** fixed in V1 (escaping + tempered URL regex, tested) | `lib/markdown.ts`, `tests/markdown.test.ts` | Low | Low | Keep tests | — |
| SEC-14 | **Scam checker wording:** a "high" verdict can come from keyword rules alone; the copy must not state that a listing *is* fraudulent | `lib/scam.ts`, `scam/page.tsx` | Medium (trust) | Medium | Review copy: "warning signs found", never "this is a scam" | P1 |

### 8.2 Test coverage summary

| Test file | Covers |
|---|---|
| `timeline.test.ts` | Date maths, branching by nationality/status, dependencies |
| `account.test.ts` | `chooseSource`, `cleanDocs`, `safeNext` (open-redirect), `shouldShowWelcome`, `isAuthCode` |
| `markdown.test.ts` | XSS-safe rendering |
| `rateLimit.test.ts` | Visitor/site limits, memory store |
| `sources.test.ts` | URL normalisation, known-source detection |
| `scam.test.ts` | Keyword rules |
| `saved.test.ts` | 7-day expiry, corrupt data |
| `resources.test.ts` | Resource data integrity |

**Not covered:** API route handlers (request → response), UI flows, the proxy redirect in integration, the service worker, RLS (verified manually only), i18n completeness, accessibility.

---

## 9. Unresolved questions (for the project owner)

1. **Rate limiting:** is Upstash/Vercel KV configured on the production Vercel project? This requires access to the Vercel dashboard (held by a contributor).
2. **Deployment ownership:** who owns the Vercel and Anthropic accounts, and the Supabase organisation? This matters for the privacy-policy "controller" and for incident handling.
3. **Ghana pathway:** which exchange programmes are in scope (university partnerships, Erasmus+ International Credit Mobility, government scholarships)? The Campus France "Études en France" procedure and the visa process for Ghana must be researched from official sources (Campus France Ghana, France-Visas, French Embassy in Accra) before any content is written.
4. **Document uploads:** are they wanted at all? The recommendation is status-tracking only (see the V2 plan).
5. **Travel booking:** is any commercial or affiliate arrangement intended? No provider has been evaluated.
6. **Legal entity:** individual, student project or association? This is needed for the privacy policy and for any partnerships.
