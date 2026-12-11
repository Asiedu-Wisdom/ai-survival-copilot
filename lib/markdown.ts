// Minimal, dependency-free Markdown for chat answers: bold, links, lists, headings.
// The output is inserted as HTML, so everything from the model is escaped first,
// including quotes: an unescaped `"` in a URL would break out of the href attribute.

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// A URL character, after escaping: never part of an escaped quote.
const U = String.raw`(?:(?!&quot;|&#39;)[^\s<)])`;
const MD_LINK = new RegExp(String.raw`\[([^\]]+)\]\((https?:\/\/${U}+)\)`, "g");
const BARE_URL = new RegExp(String.raw`(^|[\s(])(https?:\/\/${U}*(?:(?!&quot;|&#39;)[^\s<).,;:!?]))`, "g");

export function inline(s: string) {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(MD_LINK, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(BARE_URL, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
}

export function markdownToHtml(text: string): string {
  const html: string[] = [];
  let list: "ul" | "ol" | null = null;
  const close = () => {
    if (list) html.push(`</${list}>`);
    list = null;
  };
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const ol = line.match(/^\s*\d+[.)]\s+(.*)/);
    const ul = line.match(/^\s*[-*•]\s+(.*)/);
    const h = line.match(/^#{1,4}\s+(.*)/);
    if (ol || ul) {
      const kind = ol ? "ol" : "ul";
      if (list !== kind) {
        close();
        html.push(`<${kind}>`);
        list = kind;
      }
      html.push(`<li>${inline((ol ?? ul)![1])}</li>`);
    } else {
      close();
      if (h) html.push(`<h4>${inline(h[1])}</h4>`);
      else if (line.trim()) html.push(`<p>${inline(line)}</p>`);
    }
  }
  close();
  return html.join("");
}
