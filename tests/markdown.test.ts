import { test } from "node:test";
import assert from "node:assert/strict";
import { markdownToHtml } from "../lib/markdown.ts";

const LINK = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

test("a quote in a markdown link URL can't break out of the href", () => {
  const html = markdownToHtml('[x](https://a"onmouseover="alert(1))');
  // Not a valid link any more: at most the bare URL before the quote is linked.
  assert.doesNotMatch(html, /"onmouseover/);
  assert.match(html, /href="https:\/\/a"/);
  assert.match(html, /&quot;onmouseover=&quot;/);
});

test("a quote after a bare URL can't break out of the href", () => {
  const html = markdownToHtml(`see https://a.fr"onmouseover="alert(1) and https://b.fr'x`);
  assert.doesNotMatch(html, /"onmouseover/);
  assert.match(html, new RegExp(`href="https://a.fr"`));
  assert.match(html, new RegExp(`href="https://b.fr"`));
});

test("HTML from the model is shown as text, not run", () => {
  const html = markdownToHtml('<img src=x onerror="alert(1)">');
  assert.equal(html, "<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>");
});

test("javascript: links are never created", () => {
  assert.doesNotMatch(markdownToHtml("[click](javascript:alert(1))"), /<a /);
});

test("normal links, bold, lists and headings still render", () => {
  assert.equal(
    markdownToHtml("## Steps\n1. Go to [ANEF](https://administration-etrangers-en-france.interieur.gouv.fr)\n2. **Pay** the tax\n- see https://www.service-public.gouv.fr."),
    "<h4>Steps</h4><ol><li>Go to " +
      LINK("https://administration-etrangers-en-france.interieur.gouv.fr", "ANEF") +
      "</li><li><strong>Pay</strong> the tax</li></ol><ul><li>see " +
      LINK("https://www.service-public.gouv.fr", "https://www.service-public.gouv.fr") +
      ".</li></ul>",
  );
});

test("query strings keep their & (escaped as &amp; in the attribute)", () => {
  assert.match(markdownToHtml("[q](https://x.fr/?a=1&b=2)"), /href="https:\/\/x\.fr\/\?a=1&amp;b=2"/);
});

test("apostrophes in normal text are fine", () => {
  assert.equal(markdownToHtml("Don't pay"), "<p>Don&#39;t pay</p>");
});
