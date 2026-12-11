# 🧭 Survival Copilot

A free web app that helps new international students in France (especially from Africa and English-speaking countries) get through the admin maze: visa validation, CVEC, bank account, health insurance, CAF, titre de séjour renewal, housing scams. First local focus: **Lille and Roubaix**.

- **Ask** (`/`): chat in English or French. Answers come with ordered steps, documents, official links and scam warnings, grounded only in the [`knowledge/`](knowledge/) base.
- **Ask** answers end with a **Sources** list. Links from the knowledge base or city guides get a ✓ badge; any other link is marked ⚠ "not in our checked sources" and logged on the server (`chat: sources not in knowledge base`). Amounts and deadlines come with the date they were last checked. If a rule isn't in the knowledge base, the AI says "I don't know this for sure" and links the official page.
- **Checklist** (`/timeline`): a 4-step onboarding (city, nationality, visa/permit type, housing, bank, dates) builds a branched to-do list. Tasks unlock in order (e.g. CAF needs a bank account and a validated visa), each task has a required-documents tracker, and everything is saved on the device and in a shareable link. Calendar export works on iPhone and Google Calendar. No AI cost.
- **Scam Checker** (`/scam`): paste a landlord message or listing, get a Low/Medium/High risk score with the red flags quoted. A keyword scan runs too, so it still works if the AI is down.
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

## Updating the knowledge

Edit or add Markdown files in [`knowledge/`](knowledge/) (see its README). Each file needs an `id`, `title`, `last_checked` and a `Sources:` list of official URLs. The files are bundled automatically on `npm run dev` / `npm run build`.

## Project layout

```
app/page.tsx            chat UI
app/api/chat/route.ts   Claude API call (streaming)
app/timeline/page.tsx   personal checklist UI
lib/timeline.ts         deadline rules (tested in tests/)
lib/prompt.ts           system prompt + knowledge base
knowledge/              source-cited facts, one file per topic
docs/                   interview script and WhatsApp posts for user research
```

## Tests

```bash
npm test         # timeline rules
npm run typecheck
```

## UI components

The interface uses [shadcn/ui](https://ui.shadcn.com) (Tailwind CSS v4, `components/ui/`). Add more with `npx shadcn@latest add <component>`. `components/ui/shimmer.tsx` is a small local component (not in the shadcn registry) for loading text; the `shimmer-border` class in `app/globals.css` animates a field's border.
