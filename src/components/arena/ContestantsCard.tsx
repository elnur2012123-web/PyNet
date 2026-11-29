"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ghost, Loader2, Users } from "lucide-react";
import { T } from "@/components/i18n/T";
import { Handle } from "./Handle";
import { LocalTime } from "./Countdown";

interface Registrant { username: string; rating: number | null; country: string | null; registered_at: string; ghost?: boolean }

/**
 * Staff list of everyone registered for a round. With permission, staff can make someone a
 * ghost: they keep competing, but nobody else sees them in the standings and they aren't rated.
 */
export function ContestantsCard({ contestId, registrants, canGhost }: { contestId: number; registrants: Registrant[]; canGhost: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [who, setWho] = useState("");
  const ghosts = registrants.filter((r) => r.ghost).length;

  const toggle = async (username: string, ghost: boolean) => {
    const name = username.trim().replace(/^@/, "");
    if (!name) return;
    const reason = ghost ? prompt(`Ghost @${name} in this round?\n\nThey can keep solving, but nobody else will see them in the standings and they won't be rated. They won't be told.\n\nReason (only staff see it):`, "") : "";
    if (reason === null) return;
    setBusy(name); setMsg(null);
    const r = await fetch("/api/admin/arena", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: ghost ? "ghost_add" : "ghost_remove", contestId, username: name, reason }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) { setMsg({ ok: false, text: j.error || "Request failed" }); return; }
    setMsg({ ok: true, text: ghost ? `@${j.username} is now a ghost in this round.` : `@${j.username} is visible in the standings again.` });
    setWho("");
    router.refresh();
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4" /> <T k="Contestants" /> ({registrants.length}){ghosts > 0 && <span className="chip !py-0 text-muted"><Ghost className="h-3 w-3" /> {ghosts}</span>}</h2>
        <span className="text-xs text-muted"><T k="Only staff see this list." /></span>
      </div>
      {canGhost && (
        <form className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2 text-sm" onSubmit={(e) => { e.preventDefault(); toggle(who, true); }}>
          <Ghost className="h-4 w-4 text-muted" />
          <input className="input !py-1 w-48 text-sm" placeholder="@username" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Username to ghost" />
          <button className="btn-secondary btn-sm" disabled={!who.trim() || busy !== null}>Ghost</button>
          <span className="text-xs text-muted">They can still solve, but are hidden from everyone else&apos;s standings and not rated.</span>
        </form>
      )}
      {msg && <p className={`px-4 pt-2 text-xs ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
      {registrants.length ? (
        <div className="thin-scroll max-h-80 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-elevated/60 text-xs text-muted"><tr><th className="w-12 px-4 py-2 text-left">#</th><th className="px-2 py-2 text-left"><T k="Name" /></th><th className="px-2 py-2 text-right"><T k="Rating" /></th><th className="px-2 py-2 text-right"><T k="Registered" /></th>{canGhost && <th className="px-4 py-2" />}</tr></thead>
            <tbody>
              {registrants.map((r, i) => (
                <tr key={r.username} className={`border-t border-border/60 ${r.ghost ? "opacity-60" : ""}`}>
                  <td className="px-4 py-2 text-muted">{i + 1}</td>
                  <td className="px-2 py-2"><Handle username={r.username} rating={r.rating} />{r.country && <span className="ml-2 text-xs text-muted">{r.country}</span>}{r.ghost && <span className="chip ml-2 !py-0 text-muted"><Ghost className="h-3 w-3" /> ghost</span>}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{r.rating ?? "—"}</td>
                  <td className="px-2 py-2 text-right text-xs text-muted"><LocalTime iso={r.registered_at} /></td>
                  {canGhost && <td className="px-4 py-2 text-right">
                    <button onClick={() => toggle(r.username, !r.ghost)} disabled={busy !== null} className="text-xs text-muted hover:text-fg" title={r.ghost ? "Show in the standings again" : "Ghost: hide from the standings"}>
                      {busy === r.username ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : r.ghost ? "Unghost" : <Ghost className="h-4 w-4" />}
                    </button>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="px-4 py-6 text-center text-sm text-muted"><T k="Nobody has registered yet." /></p>}
    </div>
  );
}
