# Knowledge base

One Markdown file per topic. The chat sends **all** of these files to Claude as its only source of truth, so:

- Keep every fact traceable: add the official URL under `Sources:`.
- Update `last_checked` (YYYY-MM-DD, required) when you re-verify a page. The model sees it and tells students when a figure was checked, and warns when it is over 12 months old.
- Every URL in these files becomes a "checked source" (✓ badge in answers). Only add URLs you have opened and verified.
- Write in simple English. Claude translates to French (or other languages) when answering.
- Add crowdsourced tips (from your interviews) in a clearly labelled section, e.g. `## Student tips (unverified)`.
- Never include personal data from interviews.

Facts that change every year (CVEC amount, resource minimum, fees) are marked as "check the official page".
