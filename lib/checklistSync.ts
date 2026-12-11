// Decides which copy of the checklist to keep when a signed-in student opens it:
// the one on this device or the one saved in their account. The newer one wins.

export interface RemoteChecklist {
  state: string;
  docs: Record<string, boolean>;
  updated_at: string;
}

export interface LocalChecklist {
  code: string | null; // encoded state stored on this device (null: never set up here)
  updated: number; // ms timestamp of the last local change (0: unknown)
}

export function chooseSource(local: LocalChecklist, remote: RemoteChecklist | null): "remote" | "local" | "none" {
  if (remote && (!local.code || Date.parse(remote.updated_at) > local.updated)) return "remote";
  if (local.code) return "local";
  return "none";
}

/** Keeps only `key: true` pairs with sane keys, so a bad row can't break the page. */
export function cleanDocs(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw as Record<string, unknown>)
      .filter(([k, v]) => v === true && k.length <= 100)
      .slice(0, 500),
  ) as Record<string, boolean>;
}
