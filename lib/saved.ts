// Keeps a tool's last results on this device for a while, so switching tabs or closing the
// app doesn't lose them. Nothing is sent to a server. Entries expire after SAVED_DAYS.
export const SAVED_DAYS = 7;
const TTL_MS = SAVED_DAYS * 24 * 60 * 60 * 1000;

type Entry<T> = { v: 1; at: number; data: T };

/** Wraps data with the time it was saved. */
export function packSaved<T>(data: T, now = Date.now()): string {
  return JSON.stringify({ v: 1, at: now, data } satisfies Entry<T>);
}

/** Returns the saved data, or null if missing, broken, from the future or older than SAVED_DAYS. */
export function unpackSaved<T>(raw: string | null | undefined, now = Date.now()): T | null {
  if (!raw) return null;
  try {
    const e = JSON.parse(raw) as Partial<Entry<T>>;
    if (e?.v !== 1 || typeof e.at !== "number" || e.at > now + 60_000 || now - e.at > TTL_MS) return null;
    return (e.data ?? null) as T | null;
  } catch {
    return null;
  }
}

/**
 * SYNC HOOK for signed-in users (not wired yet, no database table exists for it).
 *
 * History lives only on this device today. To sync it to a student's account later:
 * 1. Create a table (e.g. `history`: user_id, key, data jsonb, updated_at) with row-level security,
 *    like the checklist table used in app/(tools)/timeline/page.tsx.
 * 2. In a client component that knows the user (lib/useUser.ts), call
 *    `setSavedSync({ save: (key, entry) => upsert..., remove: (key) => delete... })` when signed in
 *    and `setSavedSync(null)` on sign-out. Every storeSaved() then also calls it.
 * 3. On sign-in, pull the account copy and keep the newer one (compare `at`, like lib/checklistSync.ts).
 */
export interface SavedSync {
  save(key: string, entry: string): void;
  remove(key: string): void;
}
let sync: SavedSync | null = null;
export function setSavedSync(s: SavedSync | null) {
  sync = s;
}

/** Keys used by the tools, so a "clear everything" action can find them all. */
export const SAVED_KEYS = { ask: "sc-ask", scam: "sc-scam" } as const;

export function loadSaved<T>(key: string): T | null {
  try {
    const data = unpackSaved<T>(localStorage.getItem(key));
    if (data === null) localStorage.removeItem(key);
    return data;
  } catch {
    return null;
  }
}

/** Saves data, or deletes the entry when data is null. Storage errors (private mode, full) are ignored. */
export function storeSaved<T>(key: string, data: T | null) {
  try {
    if (data === null) {
      localStorage.removeItem(key);
      sync?.remove(key);
    } else {
      const entry = packSaved(data);
      localStorage.setItem(key, entry);
      sync?.save(key, entry);
    }
  } catch {
    /* the tool still works, it just won't remember */
  }
}
