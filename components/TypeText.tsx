/**
 * Text that types itself out, letter by letter, then leaves a blinking caret (with `caret`).
 * CSS only: the letters are in the HTML from the start, so it works before JavaScript loads and
 * search engines see the full text. Screen readers get the plain text once, not letter by letter.
 * People who ask for reduced motion see the text straight away. To type it again (for example
 * after a language change), give the parent a new `key`.
 */
export function TypeText({ text, start = 0, step = 55, caret = false }: { text: string; start?: number; step?: number; caret?: boolean }) {
  let i = 0;
  const words = text.split(" ");
  const end = start + text.replace(/ /g, "").length * step;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, w) => (
          <span key={w}>
            {w > 0 && " "}
            {/* Keep each word on one line. */}
            <span className="whitespace-nowrap">
              {Array.from(word).map((ch, c) => (
                <span key={c} className="type-ch" style={{ ["--d" as string]: `${start + i++ * step}ms`, ["--s" as string]: `${step}ms` }}>{ch}</span>
              ))}
              {caret && w === words.length - 1 && <span className="type-caret" style={{ ["--d" as string]: `${end}ms` }} />}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

/** How long `text` takes to type, so a second line can start when the first one ends. */
export const typeDuration = (text: string, step = 55) => text.replace(/ /g, "").length * step;
