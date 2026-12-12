// Language basics shared by the whole app (pure functions, no React: also used in tests).

export type Lang = "en" | "fr";
export const LANGS: readonly Lang[] = ["en", "fr"];
/** Where the chosen language is kept on the device. */
export const LANG_KEY = "sc-lang";

/** A piece of text in both languages. */
export type L = Record<Lang, string>;

export function isLang(x: unknown): x is Lang {
  return x === "en" || x === "fr";
}

/** The saved choice wins; otherwise French for French-language browsers, else English. */
export function detectLang(saved: string | null | undefined, browserLang?: string): Lang {
  if (isLang(saved)) return saved;
  return browserLang?.toLowerCase().startsWith("fr") ? "fr" : "en";
}

/**
 * Compares two copies of the same text structure (e.g. COPY.en and COPY.fr) and lists every
 * key or array item present in one but not the other. Used by tests so no screen is half-translated.
 */
export function missingKeys(a: unknown, b: unknown, path = ""): string[] {
  const out: string[] = [];
  const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return [path || "(root)"];
    if (a.length !== b.length) out.push(`${path} (length ${a.length} vs ${b.length})`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) out.push(...missingKeys(a[i], b[i], `${path}[${i}]`));
    return out;
  }
  if (isObj(a) || isObj(b)) {
    if (!isObj(a) || !isObj(b)) return [path || "(root)"];
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const p = path ? `${path}.${k}` : k;
      if (!(k in a) || !(k in b)) out.push(p);
      else out.push(...missingKeys(a[k], b[k], p));
    }
    return out;
  }
  // Leaves: both must be the same kind (string vs function vs number).
  if (typeof a !== typeof b) out.push(path || "(root)");
  else if (typeof a === "string" && (!a.trim() || !(b as string).trim())) out.push(`${path} (empty)`);
  return out;
}
