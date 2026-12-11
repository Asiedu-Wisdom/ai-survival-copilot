import { AlertTriangleIcon, CheckIcon, ExternalLinkIcon } from "lucide-react";
import { Markdown } from "./Markdown";
import { cn } from "@/lib/utils";
import { SOURCES_HEADING, isKnownSource } from "@/lib/sources";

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

function domainOf(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}

export function Answer({ text, streaming }: { text: string; streaming: boolean }) {
  const m = SOURCES_HEADING.exec(text);
  const body = m ? text.slice(0, m.index) : text;
  const sources = m ? parseSources(text.slice(m.index + m[0].length)) : [];
  // While streaming, the last URL may still be half-written, so only judge links once the answer is complete.
  const unchecked = streaming ? [] : sources.filter((s) => !isKnownSource(s.url));
  return (
    <>
      <Markdown text={body} />
      {sources.length > 0 && (
        <ul className="mt-1 flex flex-wrap gap-x-1.5" aria-label="Sources">
          {sources.map((s) => {
            const checked = isKnownSource(s.url);
            const warn = unchecked.includes(s);
            // Short link text reads better than a domain; long text falls back to the domain.
            const label = s.label.length <= 28 && !/^https?:/.test(s.label) ? s.label : domainOf(s.url);
            return (
              <li key={s.url} className="max-w-full">
                {/* 44px tap area around a 32px chip */}
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={warn ? `Not one of our checked sources: ${s.url}` : s.url}
                  className="group/chip inline-flex min-h-11 max-w-full items-center outline-none"
                >
                  <span
                    className={cn(
                      "inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors group-hover/chip:border-brand group-focus-visible/chip:ring-3 group-focus-visible/chip:ring-ring/50",
                      checked
                        ? "border-transparent bg-secondary text-secondary-foreground"
                        : warn
                          ? "border-amber-500/60 bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"
                          : "border-border",
                    )}
                  >
                    {checked && <CheckIcon aria-label="Checked source" className="size-3.5 shrink-0 text-brand" />}
                    {warn && <AlertTriangleIcon aria-label="Unchecked link" className="size-3.5 shrink-0 text-amber-600 dark:text-amber-300" />}
                    <span className="max-w-[14rem] truncate sm:max-w-[20rem]">{label}</span>
                    <ExternalLinkIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {unchecked.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Links marked ⚠ are not in our checked sources. Verify them before relying on them. / Les liens marqués ⚠ ne font pas partie de nos sources vérifiées.
        </p>
      )}
      {!streaming && !m && body.trim() && (
        <p className="text-xs text-muted-foreground">
          No source given for this answer. Please check{" "}
          <a className="underline" href="https://www.service-public.gouv.fr" target="_blank" rel="noopener noreferrer">service-public.gouv.fr</a>.
        </p>
      )}
    </>
  );
}
