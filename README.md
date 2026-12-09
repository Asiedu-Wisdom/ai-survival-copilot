# 🧭 Survival Copilot

A free web app that helps new international students in France (especially from Africa and English-speaking countries) get through the admin maze: visa validation, CVEC, bank account, health insurance, CAF, titre de séjour renewal, housing scams. First local focus: **Lille and Roubaix**.

- **Ask** (`/`): chat in English or French. Answers come with ordered steps, documents, official links and scam warnings, grounded only in the [`knowledge/`](knowledge/) base.
- **Ask** answers end with a **Sources** list (official links get a ✓ badge). If a rule isn't in the knowledge base, the AI says "I don't know this for sure" and links the official page.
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
3. In Project Settings → Environment Variables, add `ANTHROPIC_API_KEY` (and optionally `CLAUDE_MODEL`, `RATE_LIMIT_PER_HOUR`).
4. Deploy and share the URL with your testers.

## Cost control

- Default model: `claude-opus-5-5`. Set `CLAUDE_MODEL=claude-haiku-5-5` for a much cheaper test phase (roughly 40× cheaper per token), then compare answer quality.
- The knowledge base is sent with prompt caching, so repeated questions reuse it cheaply.
- Each visitor is limited to `RATE_LIMIT_PER_HOUR` questions (default 30). Set a monthly spend limit in the Anthropic Console too.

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
