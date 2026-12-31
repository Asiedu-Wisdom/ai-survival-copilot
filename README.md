# 🧭 Survival Copilot

A free web app that helps new international students in France (especially from Africa and English-speaking countries) get through the admin maze: visa validation, CVEC, bank account, health insurance, CAF, titre de séjour renewal, housing scams. First local focus: **Lille and Roubaix**.

- **Ask** (`/`): chat in English or French. Answers come with ordered steps, documents, official links and scam warnings, grounded only in the [`knowledge/`](knowledge/) base.
- **Ask** answers end with a **Sources** list. Links from the knowledge base or city guides get a ✓ badge; any other link is marked ⚠ "not in our checked sources" and logged on the server (`chat: sources not in knowledge base`). Amounts and deadlines come with the date they were last checked. If a rule isn't in the knowledge base, the AI says "I don't know this for sure" and links the official page.
- **Checklist** (`/timeline`): a 4-step onboarding (city, nationality, visa/permit type, housing, bank, dates) builds a branched to-do list. Tasks unlock in order (e.g. CAF needs a bank account and a validated visa), each task has a required-documents tracker, and everything is saved on the device and in a shareable link. Calendar export works on iPhone and Google Calendar. No AI cost.
- **Scam Checker** (`/scam`): add up to 3 screenshots (file picker, Ctrl/Cmd+V or drag and drop) or paste a landlord message or listing, get a Low/Medium/High risk score with the red flags quoted, in the app language. Screenshots are redrawn in the browser as JPEG (`lib/screenshot.ts`: at most 2000 px and about 900 KB, hidden data such as GPS removed) and sent with the text in one AI call; the server checks count, size and JPEG bytes first (`checkImages` in `lib/scam.ts`) and never stores or logs them. The AI also returns what it read (names, phones and IBANs masked), shown under "What we read in your screenshot"; the keyword scan runs on that plus the typed text and can only raise the risk. An unreadable or non-housing screenshot, a failed AI call on a screenshot, or a link alone gives a plain message, never "No warning signs found". The device keeps the last result for 7 days, never the image.
- **The app** (`/home` and the tool pages): a sidebar and top bar on a computer, bottom tabs on a phone (Dashboard · Journey · Documents · Ask · Explore). The top bar has a reminders bell (deadlines, permit end date, late steps, worked out from the journey on the device) and a profile icon with My profile (`/profile`, the onboarding answers) and Settings (`/settings`: account, sign-in, theme (light by default, or dark, or same as device), language). Everything works without an account.
- **City selector** (Lille, Paris, Lyon, Marseille, Toulouse, other): local préfecture, Crous, CAF, transport and rent-cap info, injected into the AI prompt and the checklist. Data lives in `lib/cities.ts`; only add facts you can source.

> Practical guidance, not legal advice. Every answer points to the official source.

## Run it locally

Requires Node.js 22+.

```bash
npm install
cp .env.example .env.local     # then paste your Anthropic API key into .env.local
npm run dev                    # open http://localhost:3000
```

Get an API key at https://console.anthropic.com (Settings → API keys). The checklist page works without a key.

## Deploy for free (Vercel)

1. Push this repo to GitHub.
2. On https://vercel.com, "Add New Project" → import the repo (the free Hobby plan is enough for testing).
3. In Project Settings → Environment Variables, add `ANTHROPIC_API_KEY` (and optionally `CLAUDE_MODEL`, `RATE_LIMIT_PER_HOUR`, `DAILY_AI_LIMIT`).
4. Recommended: add Upstash Redis from the Vercel Marketplace (free tier). It sets `KV_REST_API_URL` / `KV_REST_API_TOKEN`, and the rate limits then hold across all server instances.
5. Deploy and share the URL with your testers.

## Cost control

- Default model: `claude-haiku-5-5` (about 40× cheaper per token than Opus 5.5). Set `CLAUDE_MODEL=claude-sonnet-5-5` or `claude-opus-5-5` for stronger answers. Haiku has no server-side refusal fallback; the app only sends that option to models that support it.
- The knowledge base is sent with prompt caching, so repeated questions reuse it cheaply.
- Each visitor gets `RATE_LIMIT_PER_HOUR` AI requests per tool (default 30), and the whole site gets `DAILY_AI_LIMIT` per day (default 2000). Over the limit, the Scam Checker still returns its free keyword scan.
- Without Upstash Redis the limits are counted per server instance, which is weak on Vercel. Set a monthly spend limit in the Anthropic Console too.

## Accounts (optional)

Students can sign in at `/login` with Google or a code sent by email. Signing in is optional: it saves the checklist and document ticks to their account so they follow them to any device (the newer copy wins when a device and the account differ). Without the Supabase variables, the app runs exactly as before and the sign-in links are hidden.

1. Create a free project at https://supabase.com.
2. **Database:** open SQL Editor, paste [`supabase/migrations/20261211000000_checklists.sql`](supabase/migrations/20261211000000_checklists.sql) and run it. It creates the `checklists` table with Row Level Security (each student can only read and write their own row).
3. **URLs:** Authentication → URL Configuration. Set *Site URL* to your live site (e.g. `https://your-app.vercel.app`) and add both `http://localhost:3000/**` and `https://your-app.vercel.app/**` to *Redirect URLs*.
4. **Google:** in Google Cloud Console create an OAuth client (type *Web application*) with the authorized redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`. Paste its client ID and secret in Supabase → Authentication → Sign In / Providers → Google, and enable it.
5. **Email code:** the sign-in page asks for the code from the email, because an app installed on an iPhone's home screen doesn't share its storage with Safari, where email links open. Supabase's built-in email sender is limited to a few emails per hour and its templates can't be edited, so first add your own SMTP (e.g. Resend's free tier) under Authentication → Emails → SMTP Settings. Then, in Authentication → Email Templates, edit both *Magic Link* and *Confirm signup* so the email shows the code, keeping a link as a backup for desktop browsers:

   ```html
   <h2>Your Survival Copilot sign-in code</h2>
   <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
   <p>Enter this code in the app. It expires in one hour.</p>
   <p>On a computer you can also <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/timeline">sign in with this link</a>.</p>
   ```
6. **Keys:** from Project Settings → API, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the older *anon* key also works, as `NEXT_PUBLIC_SUPABASE_ANON_KEY`) in `.env.local` for development. Production builds read them from the committed [`.env.production`](.env.production) (public values only; Vercel dashboard variables override it). Restart `npm run dev` after changing them.

What's stored: the student's email (by Supabase Auth) and their checklist (the same data as the share link, plus document ticks). Deleting a user in Supabase deletes their checklist too.

7. **Self-service deletion:** run [`supabase/migrations/20261212000000_delete_account.sql`](supabase/migrations/20261212000000_delete_account.sql) in the SQL Editor. It powers the *Delete my account* button in Settings (`/settings`).
8. **V2 journey tables:** run [`supabase/migrations/20261213000000_journey.sql`](supabase/migrations/20261213000000_journey.sql) in the SQL Editor. It adds `student_profiles`, `student_journeys`, `student_task_progress` and `student_documents`, each limited to the student's own rows. It is safe to run twice and doesn't touch `checklists`. **Run it before deploying the V2 screens (M3):** signed-in students' journeys are saved there. Without it, they are kept on the device only and the app shows "Couldn't reach your account".
9. **Passkeys (optional, off by default):** a signed-in student can add a passkey in Settings → Security, then use *Sign in with a passkey* on `/login` (fingerprint, face or device PIN instead of the email code). A passkey only signs them in to their account: it doesn't lock the app or the data on the device. It needs no database change. To turn it on:
   1. Choose the production domain first. A passkey is tied to the *Relying Party ID*, and changing it later makes every existing passkey stop working.
   2. In Supabase → Authentication → Passkeys, enable passkey authentication. Set *Relying Party ID* to that domain (no `https://`, no path), the display name to *Survival Copilot*, and the origins to `https://<that domain>`.
   3. In Vercel → Settings → Environment Variables, set `NEXT_PUBLIC_PASSKEYS_ENABLED=1` for **Production only** (preview URLs are different domains, so passkeys can't work there), then redeploy.
   4. Test on production: Safari on iPhone, the app installed on an iPhone home screen, Chrome on Android, and a computer.

   Without the variable, or in a browser without `PublicKeyCredential`, nothing about passkeys is shown. Passkey support in Supabase is marked experimental, so check the [guide](https://supabase.com/docs/guides/auth/passkeys) if something changes.

## Installable app (PWA)

The site installs to the home screen (Android: *Install app*; iPhone: Share → *Add to Home Screen*). Installed, it opens on the Dashboard (`/home`); on a phone it shows the bottom tabs, on a computer the sidebar.

- `app/manifest.ts`: name, icons (`public/icons/`, `app/apple-icon.png`), start page.
- `public/sw.js`: the service worker (production only). App pages and build files are saved so the checklist opens offline; `/api` and `/auth` are never cached. Bump `VERSION` in it to clear old caches.
- `app:` Tailwind variant (in `app/globals.css`) styles the public pages when shown inside the app installed on a phone (e.g. a back link to the Dashboard). In development, add `?pwa` to a URL to preview it in a normal tab.

## Photos, the hero and the clips

Photos live in [`data/photos.ts`](data/photos.ts), one entry per slot (`hero`, `street`, `ask`, `welcome`, `food`, `market`, `papers`, `closing`) or per place in `data/resources.ts` (its id, e.g. `wazemmes`). A slot without a photo keeps its old design.

1. Put the original in `photos-in/` (git-ignored) and run `node scripts/photos.mjs`: it applies the rotation, removes GPS and all other metadata, fits it in 2000 px and saves `assets/photos/<name>.jpg`.
2. Add the entry with English and French alt text. A photo of someone recognisable needs their written consent. A stock photo needs the photographer, page link and licence (listed under *Photo credits* on `/privacy`), and must never be captioned as Lille or Roubaix unless it really was taken there (then set `place`). A photo edited with AI gets `aiEdited: true`, which shows an "AI-edited photo" label while it is on screen. `tests/photos.test.ts` checks this.

The landing hero (`components/landing/Hero.tsx`) is a full-width picture that changes every 7 seconds (pictures only, no video), with the text centred over it; the slide names sit at the bottom left from md up, with a bar beside the active one that fills in 7 seconds. The texts and pictures are `HERO_SLIDES` in `components/landing/content.ts`: `photo` is a slot in `data/photos.ts`, `phonePosition` crops it differently on phones (to keep a face away from the text), and `extraDark` adds a dark layer for a very bright photo. Only the first slide's photo loads early; the next one loads after the page has finished loading.

The status card (`components/StoryCard.tsx`, directly under the hero and on the phone welcome page `/login?welcome=1`) plays four landscape clips from `public/media/`, each an `.mp4` with a `-poster.jpg`: `questions-wide`, `steps-wide`, `scam-wide` and `food-wide` (1280x800, 16:10, no sound). Each is one entry in `STORIES` in `components/landing/content.ts`, with its text in `stories.items` (English and French): to replace a clip with a student's video, change its `src`, `poster` and `seconds` and its text. Only the visible clip loads, and the next one once it plays. They start by themselves, muted, once the card is on screen; paused, or with reduced motion or data saver, the card shows the poster with a large Play button. The offline worker never saves them.

The hero and the card each run their own `useRotation` (`components/useRotation.ts`), so pausing one never pauses the other: the progress bar (or the clip) is the clock, and it pauses when the tab is hidden, while a finger holds the card's video on a phone, or on Pause. The hero never pauses because of scrolling: it keeps changing wherever the page is. The card plays while any part of it is on screen and pauses only once it is completely off screen. The mouse resting on it never pauses it, and clicking a slide name or a dot shows that item and carries on from it. Keyboard focus (not a mouse click) stops it until Play.

## Updating the knowledge

Edit or add Markdown files in [`knowledge/`](knowledge/) (see its README). Each file needs an `id`, `title`, `last_checked` and a `Sources:` list of official URLs. The files are bundled automatically on `npm run dev` / `npm run build`.

## Project layout

```
app/(site)/             public pages with the site header and footer: landing, privacy, offline
app/(tools)/            the app: Home, Journey (stages, tasks), Documents, setup (/start), Profile, Settings, Ask, Scam Checker, Resources
components/app/         app shell (sidebar, top bar, bottom tabs), nav.ts (the one list of pages), reminders bell, profile menu
app/login/              optional sign-in (Supabase; passkeys behind a switch); app/auth/* finish the sign-in; /account redirects to /settings
app/manifest.ts         installable app; public/sw.js offline support; components/pwa/ offline notice
proxy.ts                refreshes the login session on each page request
app/api/chat/route.ts   Claude API call (streaming)
supabase/migrations/    database tables (V1 checklists, V2 journey) and account deletion
supabase/tests/         access-rule (RLS) test for a throwaway local database
modules/journey/        timeline.ts deadline rules; stages.ts, engine.ts the V2 journey; useJourney.tsx the shared store
                        (local.ts on the device, rows.ts + store.ts in Supabase); reasons.ts, documents.ts, reminders.ts
lib/prompt.ts           system prompt + knowledge base
knowledge/              source-cited facts, one file per topic
docs/                   interview script and WhatsApp posts for user research
```

## Tests

```bash
npm test         # rules, journey engine, share links, copy, migrations
npm run typecheck
```

### Testing the database rules

`npm test` checks the migration files, but not a real database. To test the access rules for real (needs Docker), start a **throwaway** local Supabase database, never your production one:

```bash
docker run -d --rm --name sc-rls-test -e POSTGRES_PASSWORD=localtest public.ecr.aws/supabase/postgres:17.12.0.006
# wait a few seconds, then apply the migrations in order and run the test:
for f in supabase/migrations/*.sql; do docker exec -i sc-rls-test psql -U postgres -v ON_ERROR_STOP=1 -q < "$f"; done
docker exec -i sc-rls-test psql -U postgres -v ON_ERROR_STOP=1 -q < supabase/tests/journey_rls.sql
docker stop sc-rls-test
```

It ends with `ALL RLS CHECKS PASSED`, or stops at the first check that fails. It covers the owner, another signed-in user and an anonymous visitor on every table, plus account deletion.

## UI components

The interface uses [shadcn/ui](https://ui.shadcn.com) (Tailwind CSS v4, `components/ui/`). Add more with `npx shadcn@latest add <component>`. `components/ui/shimmer.tsx` is a small local component (not in the shadcn registry) for loading text; the `shimmer-border` class in `app/globals.css` animates a field's border.
