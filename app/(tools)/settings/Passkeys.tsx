"use client";

import { useCallback, useEffect, useState } from "react";
import { FingerprintIcon, Loader2Icon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSupabase } from "@/lib/supabase/client";
import { MAX_PASSKEY_NAME, cleanPasskeyName, passkeyErrorKind } from "@/lib/passkeys";
import { useLang } from "@/lib/useLang";
import { cn } from "@/lib/utils";
import { COPY } from "./settings.copy";

type Passkey = { id: string; friendly_name?: string; created_at: string; last_used_at?: string };
type Note = { tone: "ok" | "error"; text: string } | null;

const field = "h-11 w-full min-w-0 rounded-xl border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Settings > Security: add, rename and remove passkeys. Shown only to a signed-in person when
 * usePasskeys() is true (switch on + browser support). The page decides that; this card assumes it.
 */
export function PasskeysCard({ formatDate }: { formatDate: (iso: string) => string }) {
  const [lang] = useLang();
  const t = COPY[lang].passkeys;
  const supabase = getSupabase();
  const [items, setItems] = useState<Passkey[] | null>(null); // null = loading
  const [busy, setBusy] = useState(""); // "add", or the id being renamed / removed
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [confirming, setConfirming] = useState("");
  const [note, setNote] = useState<Note>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.auth.passkey.list();
    if (error) {
      console.warn("passkeys not loaded", error.message);
      setItems([]);
      setNote({ tone: "error", text: t.loadError });
      return;
    }
    setItems(data ?? []);
  }, [supabase, t.loadError]);

  useEffect(() => { load(); }, [load]);

  function fail(error: unknown) {
    const kind = passkeyErrorKind(error);
    if (kind === "cancelled") return setNote(null); // closing the prompt is not an error
    if (kind !== "failed") console.info("passkey", kind);
    else console.warn("passkey failed", error);
    setNote({ tone: "error", text: kind === "exists" ? t.exists : kind === "tooMany" ? t.tooMany : t.error });
  }

  async function add() {
    if (!supabase) return;
    setBusy("add");
    setNote(null);
    const { error } = await supabase.auth.registerPasskey();
    setBusy("");
    if (error) return fail(error);
    setNote({ tone: "ok", text: t.addedOk });
    await load();
  }

  async function rename(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !editing) return;
    const friendlyName = cleanPasskeyName(editing.name);
    if (!friendlyName) return;
    setBusy(editing.id);
    setNote(null);
    const { error } = await supabase.auth.passkey.update({ passkeyId: editing.id, friendlyName });
    setBusy("");
    if (error) return fail(error);
    setEditing(null);
    setNote({ tone: "ok", text: t.renamedOk });
    await load();
  }

  async function remove(id: string) {
    if (!supabase) return;
    setBusy(id);
    setNote(null);
    const { error } = await supabase.auth.passkey.delete({ passkeyId: id });
    setBusy("");
    setConfirming("");
    if (error) return fail(error);
    setNote({ tone: "ok", text: t.removedOk });
    await load();
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <FingerprintIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
        <div className="flex flex-col gap-1">
          <h3 className="font-medium">{t.title}</h3>
          <p className="text-sm text-muted-foreground">{t.text}</p>
        </div>
      </div>

      {items === null ? (
        <div className="h-12 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t.none}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
          {items.map((p) => {
            const name = p.friendly_name || t.unnamed;
            const rowBusy = busy === p.id;
            return (
              <li key={p.id} className="flex flex-col gap-3 p-3">
                {editing?.id === p.id ? (
                  <form onSubmit={rename} className="flex flex-col gap-2">
                    <label htmlFor={`pk-${p.id}`} className="text-sm font-medium">{t.nameLabel}</label>
                    <input
                      id={`pk-${p.id}`}
                      className={field}
                      value={editing.name}
                      maxLength={MAX_PASSKEY_NAME}
                      autoFocus
                      onChange={(e) => setEditing({ id: p.id, name: e.target.value })}
                      onKeyDown={(e) => { if (e.key === "Escape") setEditing(null); }}
                    />
                    <div className="flex gap-2">
                      <Button type="submit" size="lg" className="h-11 font-semibold" disabled={rowBusy || !cleanPasskeyName(editing.name)}>
                        {rowBusy && <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" />}
                        {t.save}
                      </Button>
                      <Button type="button" variant="ghost" size="lg" className="h-11" onClick={() => setEditing(null)} disabled={rowBusy}>{t.cancel}</Button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{name}</span>
                      <span className="text-xs text-muted-foreground">
                        {t.added(formatDate(p.created_at))}{p.last_used_at ? ` · ${t.lastUsed(formatDate(p.last_used_at))}` : ""}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="lg" className="h-11" aria-label={t.renameLabel(name)} onClick={() => { setConfirming(""); setEditing({ id: p.id, name: p.friendly_name ?? "" }); }} disabled={!!busy}>
                        <PencilIcon data-icon="inline-start" /><span className="max-sm:sr-only">{t.rename}</span>
                      </Button>
                      <Button variant="ghost" size="lg" className="h-11 text-destructive hover:bg-destructive/5 hover:text-destructive" aria-label={t.removeLabel(name)} onClick={() => { setEditing(null); setConfirming(p.id); }} disabled={!!busy}>
                        <Trash2Icon data-icon="inline-start" /><span className="max-sm:sr-only">{t.remove}</span>
                      </Button>
                    </div>
                  </div>
                )}
                {confirming === p.id && (
                  <div role="alertdialog" aria-label={t.confirm(name)} className="flex flex-col gap-3 rounded-xl border border-destructive/30 p-3">
                    <p className="text-sm">{t.confirm(name)}</p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button variant="destructive" size="lg" className="h-11" onClick={() => remove(p.id)} disabled={rowBusy} autoFocus>
                        {rowBusy ? <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" /> : <Trash2Icon data-icon="inline-start" />}
                        {t.confirmCta}
                      </Button>
                      <Button variant="ghost" size="lg" className="h-11" onClick={() => setConfirming("")} disabled={rowBusy}>{t.cancel}</Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Button variant="outline" size="lg" className="h-11 self-start font-semibold" onClick={add} disabled={!!busy || items === null}>
        {busy === "add" ? <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
        {t.add}
      </Button>

      <p role="status" className={cn("text-sm empty:hidden", note?.tone === "error" ? "text-destructive" : "text-green-700 dark:text-green-400")}>
        {note?.text ?? ""}
      </p>
    </div>
  );
}
