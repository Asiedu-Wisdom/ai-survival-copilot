import { test } from "node:test";
import assert from "node:assert/strict";
import { extractUrls, isKnownSource, normalizeUrl, unknownSourcesIn } from "../lib/sources.ts";
import { SYSTEM_PROMPT, sourcesFallback } from "../lib/prompt.ts";
import { KNOWLEDGE } from "../lib/knowledge.generated.ts";

test("URLs from the knowledge base and the city guides are known", () => {
  assert.ok(isKnownSource("https://www.etudiant.gouv.fr/cvec/")); // knowledge/20-cvec.md
  assert.ok(isKnownSource("https://www.ilevia.fr")); // lib/cities.ts (Lille transport)
  assert.ok(isKnownSource("https://www.service-public.gouv.fr")); // the "I don't know" fallback link
});

test("links of the Resources places are known", () => {
  assert.ok(isKnownSource("https://cop1.fr/ville/lyon/")); // data/resources.ts, Cop1 Lyon
  assert.ok(isKnownSource("https://cop1.fr/beneficier")); // Cop1, Other city, no trailing slash
  assert.ok(!isKnownSource("mailto:maison-internationale@univ-lille.fr"));
});

test("small differences in how a URL is written don't matter", () => {
  assert.ok(isKnownSource("https://etudiant.gouv.fr/cvec")); // no www, no trailing slash
  assert.ok(isKnownSource("http://www.etudiant.gouv.fr/cvec/#top")); // http, fragment
  assert.equal(normalizeUrl("https://WWW.Caf.fr/"), "caf.fr");
});

test("invented or look-alike URLs are not known", () => {
  assert.ok(!isKnownSource("https://www.etudiant.gouv.fr/cvec-payment"));
  assert.ok(!isKnownSource("https://cvec-gouv.fr"));
  assert.ok(!isKnownSource("https://www.caf.fr.evil.com"));
  assert.ok(!isKnownSource("javascript:alert(1)"));
  assert.ok(!isKnownSource("not a url"));
});

test("extractUrls drops trailing punctuation and Markdown bold markers", () => {
  assert.deepEqual(extractUrls("See **https://www.caf.fr**. Or https://www.caf.fr, again."), ["https://www.caf.fr"]);
});

test("unknownSourcesIn only looks at the Sources section", () => {
  const answer = "Body mentions https://made-up.example.\n\n**Sources**\n- [CVEC](https://www.etudiant.gouv.fr/cvec/)\n- [Fake](https://cvec-pay.fr)";
  assert.deepEqual(unknownSourcesIn(answer), ["https://cvec-pay.fr"]);
});

test("the Sources fallback never lists an invented URL", () => {
  assert.equal(sourcesFallback("Done.\n\n**Sources**\n- https://x.fr"), "");
  assert.equal(
    sourcesFallback("Pay on https://cvec-pay.fr or https://www.messervices.etudiant.gouv.fr."),
    "\n\n**Sources**\n- https://www.messervices.etudiant.gouv.fr",
  );
  assert.equal(sourcesFallback("Only https://made-up.fr here."), "\n\n**Sources**\n- https://www.service-public.gouv.fr");
});

test("every knowledge document reaches the model with its last_checked date", () => {
  for (const d of KNOWLEDGE) {
    assert.match(d.lastChecked, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(SYSTEM_PROMPT.includes(`<document id="${d.id}" title="${d.title}" last_checked="${d.lastChecked}">`), d.id);
  }
});

test("the cached system prompt contains no date that changes per request", () => {
  assert.doesNotMatch(SYSTEM_PROMPT, /Today's date/);
});
