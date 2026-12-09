import { Markdown } from "./Markdown";

// Domains we treat as official or institutional. Anything else is shown without the badge.
const OFFICIAL = [
  "gouv.fr", "caf.fr", "ameli.fr", "lescrous.fr", "banque-france.fr", "visale.fr", "univ-lille.fr",
  "campusfrance.org", "france-visas.gouv.fr", "ilevia.fr", "tcl.fr", "rtm.fr", "tisseo.fr", "iledefrance-mobilites.fr",
];

function isOfficial(url: string) {
  try {
    const host = new URL(url).hostname;
    return OFFICIAL.some((d) => host === d || host.endsWith("." + d));
  } catch {
    return false;
  }
}

const SPLIT = /^\s*(?:\*\*|#+\s*)?(?:sources?|sources officielles)\s*:?\s*(?:\*\*)?\s*:?\s*$/im;

function parseSources(block: string) {
  const out: { label: string; url: string }[] = [];
  for (const line of block.split("\n")) {
    const md = line.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
    const bare = line.match(/https?:\/\/[^\s)>\]]+/);
    const url = (md?.[2] ?? bare?.[0])?.replace(/[.,;:]+$/, "");
    if (!url || out.some((s) => s.url === url)) continue;
    let label = md?.[1] ?? "";
    if (!label) {
      try { label = new URL(url).hostname.replace(/^www\./, ""); } catch { label = url; }
    }
    out.push({ label, url });
  }
  return out;
}

export function Answer({ text, streaming }: { text: string; streaming: boolean }) {
  const m = SPLIT.exec(text);
  const body = m ? text.slice(0, m.index) : text;
  const sources = m ? parseSources(text.slice(m.index + m[0].length)) : [];
  return (
    <>
      <Markdown text={body} />
      {sources.length > 0 && (
        <div className="sources">
          <div className="sources-title">📚 Sources</div>
          <ul>
            {sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
                {isOfficial(s.url) ? <span className="badge ok">✓ official</span> : <span className="badge">check</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!streaming && !m && body.trim() && (
        <p className="hint">No source given for this answer. Please check <a href="https://www.service-public.gouv.fr" target="_blank" rel="noopener noreferrer">service-public.gouv.fr</a>.</p>
      )}
    </>
  );
}
