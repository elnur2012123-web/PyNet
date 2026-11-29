"use client";
import { useCallback, useEffect, useState } from "react";
import { Loader2, Megaphone, Trash2 } from "lucide-react";
import { LOCALES } from "@/i18n/locales";

interface Row { id: string; title: string; body: string; link: string | null; kind: string; lang: string; published: boolean; banner: boolean; banner_until: string | null; created_at: string }

async function call(body: Record<string, unknown>) {
  const r = await fetch("/api/admin/announcements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Request failed");
  return j;
}
/** datetime-local value for "now + days", in the browser's time zone. */
const inDays = (days: number) => {
  const d = new Date(Date.now() + days * 86400e3);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const EMPTY = { title: "", body: "", link: "", kind: "update", lang: "en", inBell: true, banner: false, until: inDays(3) };

/** Global announcements: in everyone's bell, and optionally a banner on every page. */
export function AnnouncementsManager() {
  const [f, setF] = useState(EMPTY);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/announcements", { cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setRows(j.announcements ?? []); else setMsg({ ok: false, text: j.error || "Could not load announcements." });
  }, []);
  useEffect(() => { load(); }, [load]);

  const act = async (body: Record<string, unknown>, ok: string) => {
    setBusy(true); setMsg(null);
    try { await call(body); setMsg({ ok: true, text: ok }); await load(); return true; }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); return false; }
    finally { setBusy(false); }
  };
  const post = async () => {
    if (!f.inBell && !f.banner) { setMsg({ ok: false, text: "Choose at least one place to show it: the bell or the banner." }); return; }
    const done = await act({ action: "create", title: f.title, body: f.body, link: f.link, kind: f.kind, lang: f.lang, inBell: f.inBell, banner: f.banner, bannerUntil: f.banner ? new Date(f.until).toISOString() : null },
      f.banner ? "Posted. The banner shows on every page (within about a minute)." : "Posted. Everyone sees it in the bell (within about a minute).");
    if (done) setF({ ...EMPTY, lang: f.lang });
  };
  const live = (r: Row) => r.banner && r.banner_until && new Date(r.banner_until) > new Date();

  return (
    <section className="card space-y-4 p-5">
      <div>
        <h2 className="flex items-center gap-2 font-semibold"><Megaphone className="h-4 w-4 text-accent" /> Announcements</h2>
        <p className="mt-1 text-sm text-muted">News for everyone on PyNest. It appears in the 🔔 bell and on the What&apos;s new page, and can also be a banner at the top of every page. To talk to one round only, post on that round&apos;s page.</p>
      </div>
      {msg && <p className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); post(); }}>
          <input className="input w-full" maxLength={120} placeholder="Title, e.g. Hatchling Round #4 is this Saturday!" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <textarea className="input min-h-20 w-full" maxLength={2000} placeholder="Text (optional)" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
          <input className="input w-full" maxLength={500} placeholder="Link (optional): /contests/4 or https://…" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <label className="space-y-1"><span className="label">Written in</span>
              <select className="input w-full" value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value })}>{LOCALES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
            <label className="space-y-1"><span className="label">Type</span>
              <select className="input w-full" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
                <option value="update">Update</option><option value="feature">New feature</option><option value="event">News / event</option><option value="fix">Fix / warning (yellow banner)</option>
              </select></label>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.inBell} onChange={(e) => setF({ ...f, inBell: e.target.checked })} /> Show in the 🔔 bell and on What&apos;s new</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.banner} onChange={(e) => setF({ ...f, banner: e.target.checked })} /> Also show as a banner on every page</label>
          {f.banner && (
            <label className="block space-y-1 text-sm"><span className="label">Banner shows until (your time)</span>
              <input type="datetime-local" className="input w-full" value={f.until} onChange={(e) => setF({ ...f, until: e.target.value })} /></label>
          )}
          <p className="text-xs text-muted">Readers who use another language get it translated: English is translated automatically, Oʻzbekcha is also shown in Ўзбекча. Readers can close a banner.</p>
          <button className="btn-primary btn-sm" disabled={busy || !f.title.trim()}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Post announcement</button>
        </form>

        <div>
          <p className="label">Recent ({rows.length})</p>
          <div className="thin-scroll max-h-96 space-y-2 overflow-y-auto">
            {rows.map((r) => (
              <div key={r.id} className="rounded-xl border border-border p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{r.title}</p>
                  <button onClick={() => confirm(`Delete “${r.title}” for everyone?`) && act({ action: "delete", id: r.id }, "Deleted.")} className="text-muted hover:text-danger" aria-label="Delete" title="Delete"><Trash2 className="h-4 w-4" /></button>
                </div>
                {r.body && <p className="mt-0.5 line-clamp-2 text-muted">{r.body}</p>}
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  {when(r.created_at)} · {LOCALES.find((l) => l.id === r.lang)?.label ?? r.lang}
                  {r.published && <span className="chip !py-0">bell</span>}
                  {live(r) && <><span className="chip !py-0 text-accent">banner until {when(r.banner_until!)}</span>
                    <button className="link" onClick={() => act({ action: "end_banner", id: r.id }, "The banner is off.")}>end banner now</button></>}
                </p>
              </div>
            ))}
            {!rows.length && <p className="rounded-xl border border-border px-3 py-6 text-center text-sm text-muted">No announcements yet.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
