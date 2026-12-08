# 🧭 Survival Copilot

A free web app that helps new international students in France (especially from Africa and English-speaking countries) get through the admin maze: visa validation, CVEC, bank account, health insurance, CAF, titre de séjour renewal, housing scams. First local focus: **Lille and Roubaix**.

- **Ask** (`/`): chat in English or French. Answers come with ordered steps, documents, official links and scam warnings, grounded only in the [`knowledge/`](knowledge/) base.
- **My checklist** (`/timeline`): a personal to-do list with deadlines from your arrival date and situation, exportable to your phone calendar (.ics). Runs fully in the browser, no AI cost.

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
