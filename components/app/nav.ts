// The app's navigation, in one list: the computer sidebar, the phone tab bar, the website
// footer and the landing menu all read it. Plain module (no React) so tests can import it.
import { COPY } from "./shell.copy.ts";

export type NavId = keyof typeof COPY.en.nav;
export type TabId = keyof typeof COPY.en.tabs;

export interface NavItem {
  id: NavId;
  href: string;
  /** Other paths that count as this item (sub-pages). */
  match: string[];
  /** The phone tab this item belongs to. Scam Checker and Resources share "Explore". */
  tab: TabId;
}

export const APP_NAV: NavItem[] = [
  { id: "home", href: "/home", match: [], tab: "home" },
  { id: "journey", href: "/journey", match: ["/journey/", "/timeline"], tab: "journey" },
  { id: "documents", href: "/documents", match: [], tab: "documents" },
  { id: "ask", href: "/ask", match: [], tab: "ask" },
  { id: "scam", href: "/scam", match: [], tab: "explore" },
  { id: "resources", href: "/resources", match: [], tab: "explore" },
];

/** Where each phone tab goes: its own page, or Resources for "Explore". */
const TAB_HREF: Record<TabId, string> = { home: "/home", journey: "/journey", documents: "/documents", ask: "/ask", explore: "/resources" };

export function isActive(pathname: string, item: Pick<NavItem, "href" | "match">): boolean {
  return pathname === item.href || item.match.some((m) => pathname.startsWith(m));
}

/** The phone tabs, in order, each with the nav items that keep it highlighted. */
export function navTabs(): { id: TabId; href: string; items: NavItem[] }[] {
  const out: { id: TabId; href: string; items: NavItem[] }[] = [];
  for (const item of APP_NAV) {
    const tab = out.find((t) => t.id === item.tab);
    if (tab) tab.items.push(item);
    else out.push({ id: item.tab, href: TAB_HREF[item.tab], items: [item] });
  }
  return out;
}

export type PageKey = NavId | keyof typeof COPY.en.pages;

/** Which name the top bar shows for a path. */
export function pageKey(pathname: string): PageKey {
  const item = APP_NAV.find((i) => isActive(pathname, i));
  if (item) return item.id;
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname.startsWith("/settings") || pathname.startsWith("/account")) return "settings";
  if (pathname.startsWith("/start")) return "start";
  return "app";
}
