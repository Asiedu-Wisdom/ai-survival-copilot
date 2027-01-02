// Helpers shared by the before-departure steps: Ghana (predeparture.ts) and every other country (abroad.ts).
type L = { en: string; fr: string };

const DAY = 24 * 60 * 60 * 1000;
const parse = (d: string) => new Date(d + "T00:00:00Z");
const fmt = (d: Date) => d.toISOString().slice(0, 10);
/** `days` days before the date (YYYY-MM-DD). */
export const before = (d: string, days: number) => fmt(new Date(parse(d).getTime() - days * DAY));
/** `days` days after the date (YYYY-MM-DD). */
export const after = (d: string, days: number) => before(d, -days);

/** The 2027/2028 Études en France calendar applies to arrivals for that academic year. */
export const intake2027 = (arrival: string) => arrival >= "2027-06-01" && arrival <= "2028-02-28";

/** Joins the parts that are set, in both languages, or undefined when none is. */
export function join(...parts: (L | undefined)[]): L | undefined {
  const list = parts.filter(Boolean) as L[];
  return list.length ? { en: list.map((x) => x.en).join(" "), fr: list.map((x) => x.fr).join(" ") } : undefined;
}
