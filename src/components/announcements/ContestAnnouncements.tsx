"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Loader2, Lock, Megaphone, Send, Trash2, X } from "lucide-react";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";
import { LOCALES } from "@/i18n/locales";

interface A { id: string; body: string; created_at: string; scheduled?: boolean; privateTo?: string | null }
const seenKey = (id: number) => `pynest-contest-ann-${id}`;
const readSeen = (id: number) => { try { return localStorage.getItem(seenKey(id)) ?? ""; } catch { return ""; } };
const writeSeen = (id: number, v: string) => { try { localStorage.setItem(seenKey(id), v); } catch { /* ignore */ } };

/**
 * Announcements of one round, on every page of it. While the round runs, new ones are
 * fetched every 20 seconds and pop up so contestants on a problem page notice them.
 */
export function ContestAnnouncements({ contestId, running, canPost }: { contestId: number; running: boolean; canPost: boolean }) {
  const tx = useT();
  const locale = useLocale();
  const [list, setList] = useState<A[]>([]);
  const [seen, setSeen] = useState<string>("");
  const [toast, setToast] = useState<A | null>(null);
  const [all, setAll] = useState(false);
  const first = useRef(true);

  const load = useCallback(async () => {
    const r = await fetch(`/api/announcements?contest=${contestId}&lang=${locale}`, { cache: "no-store" }).catch(() => null);
    if (!r?.ok) return;
    const items = ((await r.json()).announcements ?? []) as A[];
    setList((old) => {
      const fresh = items.find((a) => !a.scheduled);
      if (!first.current && fresh && !old.some((o) => o.id === fresh.id && !o.scheduled)) setToast(fresh);
      return items;
    });
    first.current = false;
  }, [contestId, locale]);

  useEffect(() => {
    setSeen(readSeen(contestId));
    load();
    if (!running) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 20_000);
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(t); window.removeEventListener("focus", onFocus); };
  }, [contestId, running, load]);

  // Whatever is on screen counts as read next time (scheduled ones, which only staff see, don't count).
  useEffect(() => { const top = list.find((a) => !a.scheduled); if (top) writeSeen(contestId, top.created_at); }, [list, contestId]);

  // ---- staff
  const [text, setText] = useState("");
  const [lang, setLang] = useState<string>(locale);
  const [later, setLater] = useState(false);
  const [to, setTo] = useState(""); // empty = everyone in the round
  const [at, setAt] = useState(() => { const d = new Date(Date.now() + 3600e3); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const send = async (body: Record<string, unknown>) => {
    setBusy(true); setErr("");
    const r = await fetch("/api/admin/announcements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error || "Request failed"); return false; }
    first.current = true; // don't pop up your own post
    await load();
    return true;
  };
  const post = async () => { if (text.trim() && (await send({ action: "contest_post", contestId, body: text, lang, publishAt: later ? new Date(at).toISOString() : null, to: to.trim() || null }))) { setText(""); setLater(false); setTo(""); } };
  const remove = (id: string) => { if (confirm("Delete this announcement?")) send({ action: "contest_delete", id }); };

  if (!list.length && !canPost) return null;
  const shown = all ? list : list.slice(0, 3);
  return (
    <>
      <section className="card border-accent/30 p-4" aria-label={tx("Announcements")}>
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Megaphone className="h-4 w-4 text-accent" /> {tx("Announcements")}</h2>
        {list.length > 0 && (
          <ul className="mt-2 space-y-2">
            {shown.map((a) => (
              <li key={a.id} className={`flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${a.scheduled ? "border border-dashed border-warn/50 bg-warn/5" : a.privateTo ? "border border-accent2/40 bg-accent2/5" : "bg-accent/5"}`}>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-line break-words">{a.body}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {new Date(a.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                    {a.privateTo && <span className="chip ml-2 !py-0 text-accent2"><Lock className="h-3 w-3" /> {a.privateTo === "you" ? tx("Only for you") : `private · only @${a.privateTo} sees it`}</span>}
                    {a.scheduled && <span className="chip ml-2 !py-0 text-warn">scheduled · only staff see it until then</span>}
                    {!a.scheduled && seen && a.created_at > seen && <span className="chip ml-2 !py-0 text-accent">{tx("New")}</span>}
                  </p>
                </div>
                {canPost && <button onClick={() => remove(a.id)} className="text-muted hover:text-danger" aria-label="Delete announcement" title="Delete"><Trash2 className="h-4 w-4" /></button>}
              </li>
            ))}
          </ul>
        )}
        {list.length > 3 && <button onClick={() => setAll(!all)} className="link mt-2 text-xs">{all ? tx("Show less") : `${tx("Show all")} (${list.length})`}</button>}
        {canPost && (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            <textarea className="input min-h-16 w-full text-sm" maxLength={1000} placeholder="Write to everyone in this round, e.g. “Problem C: n can be 0. The tests are fixed.”" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs text-muted">Written in
                <select className="input !py-1 text-xs" value={lang} onChange={(e) => setLang(e.target.value)}>
                  {LOCALES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-1.5 text-xs text-muted">To
                <input className="input !py-1 w-36 text-xs" placeholder="everyone (or @username)" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Send to one contestant only" />
              </label>
              <label className="flex items-center gap-1.5 text-xs text-muted"><input type="checkbox" checked={later} onChange={(e) => setLater(e.target.checked)} /> Schedule</label>
              {later && <input type="datetime-local" className="input !py-1 text-xs" value={at} onChange={(e) => setAt(e.target.value)} aria-label="Publish at" />}
              <button className="btn-primary btn-sm ml-auto" disabled={busy || !text.trim()} onClick={post}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} {later ? "Schedule" : to.trim() ? `Send to @${to.trim().replace(/^@/, "")}` : "Post to the round"}</button>
            </div>
            {err && <p className="text-xs text-danger">{err}</p>}
            <p className="text-xs text-muted">Only staff who can host contests see this box. Contestants see new posts within 20 seconds. Put a @username in “To” for a private message (a warning, for example): only that contestant and staff can read it — nobody else sees it, or who it was for.</p>
          </div>
        )}
      </section>

      {toast && (
        <div role="alert" className="fixed bottom-20 right-4 z-[62] w-[min(24rem,calc(100vw-2rem))] animate-fade-up sm:right-6 rounded-2xl border border-accent/40 bg-surface p-4 shadow-xl">
          <div className="flex items-start gap-3">
            <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.privateTo === "you" ? tx("A message for you") : tx("New announcement")}</p>
              <p className="mt-1 whitespace-pre-line break-words text-sm">{toast.body}</p>
            </div>
            <button onClick={() => setToast(null)} className="text-muted hover:text-fg" aria-label={tx("Close")}><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </>
  );
}
