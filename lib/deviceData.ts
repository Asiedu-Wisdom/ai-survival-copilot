// What this app keeps in the browser's storage, split by whether it's about the student.
// Personal data is removed on request (sign-out on a shared computer, account deletion);
// preferences stay so the app still opens in the right language and city.

/** The checklist and journey (statuses, notes, documents), the 7-day Ask / Scam Checker history, and which reminders were read. */
export const PERSONAL_KEYS = ["sc-timeline-v2", "sc-timeline-updated", "sc-docs", "sc-journey", "sc-ask", "sc-scam", "sc-reminders-read"] as const;

/** Kept: language, city, sign-in choice, welcome already seen, light/dark appearance. */
export const PREFERENCE_KEYS = ["sc-lang", "sc-city", "sc-auth-choice", "sc-welcome-seen", "sc-theme"] as const;

/** Removes the student's personal data from this device. Returns the keys that were removed. */
export function clearPersonalDeviceData(storage: Pick<Storage, "getItem" | "removeItem"> = localStorage): string[] {
  const removed: string[] = [];
  for (const key of PERSONAL_KEYS) {
    try {
      if (storage.getItem(key) !== null) {
        storage.removeItem(key);
        removed.push(key);
      }
    } catch {
      /* storage blocked: nothing to clear */
    }
  }
  return removed;
}
