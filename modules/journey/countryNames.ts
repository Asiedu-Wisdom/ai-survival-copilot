// Country names in English and French (from the browser's own list, Intl.DisplayNames) and the
// search used by "Where do you live now?". The list of countries is COUNTRY_CODES (countries.ts).
import { ALIASES, COUNTRY_CODES } from "./countries.ts";

type Lang = "en" | "fr";
type L = { en: string; fr: string };

const display: Partial<Record<Lang, Intl.DisplayNames>> = {};
/** The country's name, or its code if this browser doesn't know it. */
export function countryName(code: string, lang: Lang): string {
  try {
    display[lang] ??= new Intl.DisplayNames([lang], { type: "region" });
    return display[lang]!.of(code) ?? code;
  } catch {
    return code;
  }
}
export const countryNames = (code: string): L => ({ en: countryName(code, "en"), fr: countryName(code, "fr") });

/** Lower case, no accents, straight apostrophes: "Côte d’Ivoire" and "cote d'ivoire" match. */
export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").toLowerCase().trim();

/** Every country, sorted by its name in `lang`. */
export function countryList(lang: Lang): { code: string; name: string }[] {
  return COUNTRY_CODES.map((code) => ({ code, name: countryName(code, lang) })).sort((a, b) => a.name.localeCompare(b.name, lang));
}

/** Countries whose English name, French name or other usual names contain the search. */
export function searchCountries(query: string, lang: Lang): { code: string; name: string }[] {
  const q = fold(query);
  const all = countryList(lang);
  if (!q) return all;
  return all.filter(({ code }) => fold(`${countryName(code, "en")} ${countryName(code, "fr")} ${ALIASES[code] ?? ""}`).includes(q));
}

/** EU, EEA and Swiss countries: a non-EU student living there may have EU mobility rules of their own. */
export const EU_EEA_CH = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "CH"];
