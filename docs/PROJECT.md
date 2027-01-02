# Survival Copilot: project description

**Live app:** https://ai-survival-copilot.vercel.app
**Source code:** https://github.com/Asiedu-Wisdom/ai-survival-copilot
**Status:** live and in active development (December 2026)

---

## 1. In one sentence

Survival Copilot is a free, bilingual (English and French) web app that installs on a phone. It helps international students through their move to France: it builds a personal checklist of admin steps with real deadlines, answers questions using official French sources only, warns students about housing scams, and points them to free food, affordable shops and admin help nearby.

---

## 2. The problem

Every year, hundreds of thousands of international students arrive in France. In their first weeks they have to complete a long series of admin steps, many with strict deadlines and many depending on each other:

- **Visa:** validate their long-stay student visa (VLS-TS) online within three months of arrival, or lose the right to stay.
- **CVEC:** pay the student life contribution before they can finish enrolling at university.
- **Health insurance:** register with French health insurance (Assurance Maladie) and get a carte Vitale.
- **Bank account:** open one, which often requires proof of address and a French phone number first.
- **Housing aid:** apply to CAF for help with rent (APL/ALS). It only pays from the month the application is made, so a late application means money lost for good.
- **Residence permit:** renew it on the government's ANEF website months before it expires.
- **Work rules:** respect them (a 964-hour yearly limit for most non-EU students, and different rules for Algerian students).

The information exists, but it is spread across many government websites, mostly in French and written in administrative language. The right order depends on the student's nationality, city and arrival date. Students usually piece it together from WhatsApp groups and word of mouth, which is often out of date or wrong.

At the same time, new students are a favourite target of **housing scams**: fake landlords "abroad" who ask for a deposit by Western Union before any visit, then disappear. Students arriving from abroad, under pressure to find a room quickly, lose money and sometimes their identity documents.

Many students also arrive with little money and don't know where to find free food parcels, €1 Crous meals, or shops selling familiar food at fair prices.

Survival Copilot brings all of this into one simple, trustworthy place.

---

## 3. Who it is for

- **Main users:** international students moving to France or newly arrived, especially non-EU students on a VLS-TS visa.
- **Nationalities handled specifically:**
  - Non-EU students (the general case).
  - **Algerian** students, who follow the Franco-Algerian agreement: a *certificat de résidence* instead of visa validation, and different work rules.
  - **Students coming from any country:** before they leave, the country where they live decides the steps. Études en France countries (75, plus Macau) go through Campus France; other countries apply to schools directly; Niger, where official sources disagree, is told to ask Campus France first. Ghana, where the project started, keeps its own detailed steps. Sources: `docs/research/PRE_DEPARTURE_ALL_COUNTRIES.md`.
  - **EU / EEA / Swiss** students, who need no visa and no Études en France file, and use their European Health Insurance Card.
- **Cities with local details:** Lille / Roubaix / Tourcoing, Paris, Lyon / Villeurbanne, and Marseille / Aix-en-Provence. Each city has its own préfecture, Crous, CAF and transport network.
- **Resources page:** follows the city chosen in the app. Lille / Roubaix / Tourcoing has the most places; Paris, Lyon, Marseille and Toulouse have their own food aid, shops and markets; "Other city" shows what works everywhere in France.
- **Secondary users:** student associations, university international offices and community groups, who can share the app or a student's checklist link.

---

## 4. What the app does

The app has four tools behind a campaign-style landing page.

### 4.1 My checklist: a personal timeline with deadlines

The student answers **four quick questions**: where they live and their nationality, which visa or residence permit they hold, their housing and bank situation, and key dates (arrival, and the expiry date printed on their visa or card). The app then builds their own checklist, in the right order, with **real dates calculated from those dates**.

Steps include (depending on the profile):

| Step | What the app explains |
|---|---|
| Secure a place to live (even temporary) | Why an address is needed before most other steps |
| Attestation d'hébergement | The proof of address to ask a host for |
| French phone number | Needed for the bank and most online accounts |
| Transport pass | The local network (e.g. Ilévia in Lille) and student prices |
| Validate the VLS-TS visa online | The 100 € tax and the three-month deadline |
| Certificat de résidence (Algerian students) | Applying online instead of validating a visa |
| CVEC | Paying this year's CVEC (105 € for 2026-2027), or the exemption for scholarship holders. It comes back every academic year |
| Home insurance | Required for tenants (Crous rooms too); the "risques locatifs" minimum |
| Civil liability insurance | Strongly advised for internships; often already in home insurance |
| Health insurance | Free registration with Ameli, or the EHIC for EU students |
| Ameli account and carte Vitale | Ordering the card |
| Bank account and RIB | Including the legal *droit au compte* if banks refuse |
| CAF housing aid | Applying early, since aid isn't backdated |
| Work rights | The 964 h/year limit, or the Algerian authorisation rule |
| Residence permit renewal on ANEF | When to apply, before the card expires |
| Change of status | If the student finds a job before the card ends |
| Yearly tax declaration | Each spring, even with little or no income; the first one is the spring after arrival |

For each step the student sees **why it matters, how to do it, the deadline and a link to the official website**. Every step also lists the **documents to prepare** (passport, birth certificate, proof of address, RIB, etc.), with checkboxes, about twenty documents in total.

**Students already in France.** The permit question separates a first-year visa from a residence permit card (student or other). Card holders are "settled": they never get newcomer steps (phone, transport, visa validation, health insurance, carte Vitale), their steps sit in one stage, "This year in France", and their dates are planned from the day they say so. A last question, "What have you already done?", lists their steps to tick, so the journey only shows what is left. Settled students also see a short "You may also be entitled to" card (€1 Crous meal, Linkee in Lille, CAF, carte Vitale).

**Dates that don't nag.** Steps with a legal deadline keep the red "Deadline passed". A step with only a recommended date that passed more than 30 days ago says "When you can" instead, and the reminders bell stays quiet about it. Yearly steps come back on their own: a CVEC tick from before 1 May no longer counts from 1 July, and the tax declaration opens each April (it can't be ticked before).

Extra features:
- **Save link:** the whole checklist fits in a link. Opening it on any phone or computer brings the checklist back, with no account needed.
- **Add to calendar:** all deadlines are exported as a real calendar file (.ics). On iPhone this opens the native "Add All to Calendar" screen.
- **Print:** a clean printable version for students who like paper.
- **Saved to the account (optional):** signed-in students get the checklist and document ticks on all their devices automatically.

### 4.2 Ask a question: answers grounded in official sources

Students ask anything in **English or French**: "I just arrived with a student visa, no French bank account yet, and I want CAF. What do I do first?"

The answers come from an AI model (Claude, by Anthropic), but it is **only allowed to answer from a curated knowledge base**, not from general internet knowledge. The knowledge base is a set of topic files written and checked by hand:

1. The order to do things in your first weeks
2. Validating the VLS-TS student visa
3. CVEC
4. Health insurance (Ameli) and the carte Vitale
5. Opening a bank account and the *droit au compte*
6. CAF housing aid (APL / ALS)
7. Renewing the student residence permit
8. Working as a non-EU student
9. Finding housing and avoiding scams
10. Local guide: Lille, Roubaix and the Nord département
11. Free food, African, Asian and halal shops and cheap shopping: Lille and Roubaix (for the other cities, the assistant gets that city's Resources places with each question)

How the app keeps answers trustworthy:
- **Sources on every answer:** each answer ends with the official pages it relied on (service-public.fr, caf.fr, ameli.fr, etudiant.gouv.fr, France-Visas, préfecture websites).
- **Checked links:** the app checks every link in the answer against the knowledge base. Known official sources get a ✓. Any other link is marked ⚠ "not checked", so students know to verify it.
- **Freshness dates:** every knowledge file records when it was last checked against the official sources. The AI gives this date, and warns when information is more than 12 months old.
- **Local details:** the city the student picked adds local information (préfecture address, Crous, CAF office).
- **Admitting gaps:** when the knowledge base doesn't cover a question, the AI says so and points to the right official office instead of guessing.
- **Safe display:** answers are shown in a way that cannot run harmful code, even if the AI output were manipulated.
- **Ready-made questions:** example questions help students who don't know where to start, and recent answers stay on the device for 7 days so switching tabs doesn't lose them.

### 4.3 Scam Checker: is this landlord real?

The student adds up to three screenshots of a listing or a chat with the landlord (WhatsApp, Facebook, Leboncoin…), or pastes the text. Many students take a screenshot because they can't read the French, so the verdict is always written in the app language, with quotes left in the original. The app checks it in two layers:

1. **Instant pattern check** for the classic signs of rental fraud, in English and French:
   - asks for an untraceable payment (Western Union, MoneyGram, gift cards, crypto);
   - the landlord says they are abroad;
   - keys "sent by post" or courier;
   - money asked for before a visit;
   - a fake "secure payment" through Airbnb, Booking or Leboncoin;
   - pressure or urgency ("many other students are interested");
   - asks for a passport copy very early (identity theft risk);
   - payment to a foreign bank account.
2. **AI analysis:** the AI reads the whole message, or the screenshots and any added text in one request, and returns a structured verdict: a **risk level** (low, medium or high), a short **summary**, the **red flags** it found, and **next steps** (for example, never pay before visiting, how to report the advert). For screenshots it also returns **what it read**: the landlord's or the listing's words only (not the student's replies or the site's own buttons and badges), with names, phone numbers, emails and IBANs masked. The student can open it to spot a misreading, and the pattern check runs on it too.

If the AI is unavailable or the daily limit is reached, the student still gets the instant pattern check, so the tool never just fails. A screenshot nobody has read never gets a "no warning signs" answer: the student is asked to paste the text or try later. The same goes for a blurred screenshot, an image that isn't about housing, or a link on its own (the app can't open links).

Screenshots are redrawn on the phone before sending, which strips hidden data such as the location, and are never stored: only the result and the masked text stay on the device, for 7 days. Students are asked to crop out names and phone numbers first.

### 4.4 Resources: food, shops and help nearby (per city)

A list and an **interactive map** of practical places for students on a tight budget. The page follows the city chosen in the app: each place belongs to one or more cities, or to all of France (such as €1 Crous meals). A city's own places come first, and only the categories it has places in are shown. For "Other city", the page says we don't have local addresses yet and shows what works everywhere.

- **Free food:** food parcel distributions (e.g. Linkee), student grocery shops (*épiceries solidaires*), €1 Crous meals.
- **African markets and shops:** where to find familiar ingredients.
- **Asian and halal shops:** such as Paris Store and Triangle.
- **Budget groceries:** markets and cheap supermarkets. Chains with many stores (Aldi, E.Leclerc) have one card with a map search per town ("Aldi in Roubaix"), so no store address goes out of date.
- **Admin help:** places where students can get free help with paperwork.

Each place shows what it offers, **how to access it** (conditions, what to bring), **when** it is open, and a link to check before going. Students can filter by category and switch between list and map. A "Suggest a place" link lets the community propose new addresses.

### 4.5 Welcome screen

On a first visit, a short welcome asks **"What do you need?"** and sends the student straight to the right tool: papers and deadlines, a question, checking a housing offer, free food, or African and budget shops. It also explains in three lines why the app can be trusted.

---

## 5. Accounts: optional, by design

The app works **completely without an account**. On a first visit, students see a clear screen:

- **Continue with Google**
- **Continue with email:** a sign-in code is emailed, no password needed
- **Continue without an account:** everything stays on the phone

Why accounts are optional:
- **Fewer barriers:** many students are wary of creating yet another account and just want an answer now.
- **Less data held:** without an account, the project stores nothing about the student.
- **A real benefit for those who sign in:** the checklist follows them between their phone and a laptop or a university computer.

When both the phone and the account have a checklist, the most recently changed one wins, so nothing is lost when a student signs in on a new device.

The **Account page** shows the student's name, email and sign-in method, and when their checklist was last saved. It offers sign out and a **Delete account** button that permanently erases the account and its saved checklist on the spot, with no email to send.

---

## 6. An app on the phone (PWA)

Survival Copilot is a **Progressive Web App**:

- **Install without an app store:** on Android, "Install app"; on iPhone, Share → "Add to Home Screen". It gets its own icon and opens full screen, like a native app.
- **App layout:** once installed, it opens straight on the checklist. A bottom tab bar replaces the website menu: **Checklist · Ask · Scam check · Places · Account**.
- **Works offline:**
  - The checklist and the main pages are saved on the phone, which matters on arrival day, at the airport or before getting a French SIM card.
  - If the network is very slow, the saved version opens after a few seconds instead of a blank screen.
  - A notice says when the phone is offline. Asking questions and checking scams need a connection, and the app says so clearly.
- **Updates:** they arrive automatically, with nothing to download from a store.
- **Designed for phones first:** large touch targets, iPhone notch and home-bar spacing, and fast loading.

---

## 7. Privacy and data protection

Privacy is a core principle, not an afterthought. A full privacy policy in English and French is published at `/privacy` and follows the GDPR.

- **No ads, no tracking, no analytics, no selling of data.** No cookie banner is needed because the app only uses strictly necessary cookies (the sign-in session and the "continued without an account" choice).
- **Without an account:** the checklist, language and saved answers stay **only on the device**.
- **With an account:** the project stores only the **email address** and the **checklist** (the same data as the share link, plus document ticks). Nothing else.
- **Questions and pasted messages:** they are sent to the AI provider (Anthropic) to produce an answer and are **not stored by the project**. Students are reminded not to include passport or bank numbers.
- **Abuse protection:** a visitor's IP address is counted for about an hour to limit misuse, then discarded.
- **Database security:** every row of saved data is locked to its owner (row-level security). Tests confirmed that an anonymous visitor can neither read nor write anyone's checklist.
- **Rights:** students can delete their account themselves at any time, and the policy explains how to access, correct or export data and how to complain to the CNIL.
- **Under 15s:** the policy covers the French rule on parental consent for young users.

---

## 8. Accuracy and responsibility

- **Practical guidance, not legal advice.** This is stated on every page, and students are told to check the official link before acting.
- **Human-checked knowledge:** facts come from hand-written files based on official sources, each with a "last checked" date. Updating the app's knowledge means editing these files, not retraining anything.
- **Visible sources:** every answer shows where it comes from, and unknown links are flagged.
- **No invented links in the fallback:** if the AI fails to list its sources, the app adds only known official sources itself.

---

## 9. How it is built (technical overview)

| Part | Technology | Role |
|---|---|---|
| Web app | **Next.js 16** (React 19, TypeScript) | Pages, routing, server functions |
| Design | Tailwind CSS v4, shadcn/ui components, lucide icons | Consistent phone-first interface |
| AI | **Claude Haiku 5.5** by Anthropic (configurable) | Answers and scam analysis |
| Knowledge base | Markdown files in `knowledge/`, bundled at build time | The only facts the AI may use |
| Accounts and database | **Supabase** (authentication + PostgreSQL) | Google and email-code sign-in, saved checklists |
| Map | Leaflet | Resources map |
| Hosting | **Vercel** | Automatic deployment from GitHub |
| Offline and install | Web app manifest + service worker | Installable app, offline checklist |

**How an answer is produced:**
1. The student's question goes to the app's server, never directly from the browser to the AI.
2. The server sends the AI the knowledge base (with sources and checked dates), the student's city details and today's date.
3. The answer is streamed back word by word for a fast feel.
4. When it finishes, the app checks every link against the knowledge base and marks each one ✓ or ⚠.

**Cost control and protection against abuse:**
- **Per-visitor limit:** 30 requests per hour for each tool.
- **Site-wide limit:** 2,000 AI requests per day, so costs can never run away.
- **Shared counters:** limits are stored in a shared database (Upstash Redis) when available, so they hold across servers.
- **Low-cost model:** a fast, inexpensive AI model is the default, and the large knowledge base is cached between requests to cut costs further.

**Quality:**
- **Automated tests:** 179 tests cover deadline calculations, yearly steps (CVEC, tax declaration), settled students, the checklist share format, sign-in rules, scam patterns, safe display of answers, rate limits, source checking, saved history and the resources data (each place's cities, pins near their city, chain map searches).
- **Build checks:** every change is type-checked and built before it goes live.

**Security measures:**
- **Secrets:** the AI key and database secrets live only on the server.
- **Safe display:** answers are displayed safely, which prevents script injection.
- **Sign-in:** it uses secure, modern flows (PKCE for Google, one-time codes for email).
- **Redirects:** links after sign-in are checked so they can't send users to another website.
- **Service worker:** it never caches AI answers or sign-in pages.

---

## 10. A typical student journey

1. **Fatima, a student from Ghana**, receives the link in her university's WhatsApp group a month before leaving.
2. She opens it and chooses **Continue without an account**. The welcome screen asks what she needs, and she picks **Papers & deadlines**.
3. She answers four questions (Lille, Ghanaian, VLS-TS student visa, staying with a friend at first with no French bank account yet, arriving 1 September). Her checklist appears with exact dates: validate the visa by 30 November, apply to CAF as soon as she has her lease, and so on.
4. She taps **Add to calendar** so the deadlines appear on her phone, and **Save link** to send the checklist to herself.
5. A "landlord" on Facebook asks for a €600 deposit by Western Union because he is "working in London". She pastes the message into the **Scam Checker**: **high risk**, three red flags, and advice never to pay before a visit.
6. After arriving, she asks: *"Can I open a bank account before I have a permanent address?"* The answer explains the options and the *droit au compte*, with links to official pages.
7. Short on money in the first weeks, she opens **Places**, finds a free food distribution and an African grocery near her, and checks the opening times.
8. She installs the app on her home screen and later **signs in with Google** so her checklist also appears on the university computer. At the airport with no signal, the checklist still opens.

---

## 11. What makes it different

- **Personal, not generic:** the checklist is computed from the student's own nationality, city and arrival date.
- **Trust you can see:** official sources, "last checked" dates and warnings on unverified links.
- **Protection, not just information:** the scam checker tackles one of the most costly risks for new students.
- **Built for real conditions:** works on a cheap phone, offline, in two languages, with no account, at no cost.
- **Community roots:** shaped by interviews with students (the interview script and outreach posts are in `docs/`), with options such as the Ghanaian profile and the African shops guide coming directly from that research.
- **Respectful of privacy:** no ads, no tracking, minimal data, self-service deletion.

---

## 12. Current limitations

- **Before departure:** the steps before leaving cover applying, Études en France, money, housing for the first 3 months and the visa, for every country. Local fees are given only where a Campus France page was read (`LOCAL` in `modules/journey/countries.ts`); elsewhere the app says to check the local page.
- **Four cities:** local details cover four city areas. The Resources page has the most places for Lille; the other cities have fewer, and "Other city" has no local addresses.
- **Manual updates:** the knowledge base must be kept up to date by hand as rules change.
- **Email sign-in:** codes require a custom email sender to be configured. Until then, students receive a sign-in link that works in the same browser.
- **Google sign-in:** it is limited to test users until the Google app is published.
- **Practical help only:** it does not replace official advice, a lawyer or the university's international office.

---

## 13. Roadmap

- **Before departure:** local fees and visa centres for more countries, and what to pack and bring.
- **More cities:** more cities and Resources pages beyond Lille.
- **Reminders:** optional reminders before important deadlines (push notifications for the installed app).
- **Partners:** partnerships with student associations and university international offices to keep local information accurate.
- **More languages:** after English and French, likely Arabic, Spanish or Portuguese, based on demand.
- **Regular reviews:** a regular review cycle for every knowledge file, using the "last checked" dates.

---

## 14. Key facts at a glance

| | |
|---|---|
| **Name** | Survival Copilot |
| **Type** | Free web app, installable on phones (PWA) |
| **For** | International students moving to or newly arrived in France |
| **Languages** | English and French |
| **Tools** | Personal checklist with deadlines · Ask with official sources · Scam Checker · Food, shops and help (map) |
| **Cities** | Lille / Roubaix / Tourcoing, Paris, Lyon / Villeurbanne, Marseille / Aix-en-Provence (Resources follows the chosen city) |
| **Account** | Optional (Google or email code); full use without one |
| **Data** | None stored without an account; email and checklist only with one |
| **Cost to students** | Free, no ads |
| **Built with** | Next.js, Claude (Anthropic), Supabase, Vercel |
| **Link** | https://ai-survival-copilot.vercel.app |
