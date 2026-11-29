"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Ban, Bot, Check, Code2, History, Loader2, ScanSearch, ShieldAlert, UserX } from "lucide-react";
import { matchingLines } from "@/lib/arena/plagiarism";
import { rankFor } from "@/lib/arena/rank";

interface U { id: string; username: string; rating: number | null }
interface Flag {
  id: number; kind: "similar_code" | "fast_solve" | "ai_suspect"; severity: "low" | "medium" | "high"; contest_id: number | null; problem_id: number | null;
  submission_id: number | null; other_submission_id: number | null; score: number; details: string; status: string; created_at: string;
  user: U | null; other: U | null; code: string | null; otherCode: string | null; contest: string | null;
}
const SEV = { high: "bg-danger text-white", medium: "bg-warn/20 text-warn", low: "bg-elevated text-muted" };
const SEV_RANK = { high: 3, medium: 2, low: 1 } as const;
const KIND_LABEL = { similar_code: "copied code", ai_suspect: "AI-written", fast_solve: "very fast solve" } as const;

/** Two programs side by side; lines with the same shape (names, spacing and comments ignored) are highlighted. */
function CodeCompare({ a, b, aTitle, bTitle }: { a: string; b: string | null; aTitle: React.ReactNode; bTitle?: React.ReactNode }) {
  const m = b ? matchingLines(a, b) : null;
  const Pane = ({ code, marks, title, share }: { code: string; marks: boolean[] | null; title: React.ReactNode; share?: number }) => (
    <div className="min-w-0">
      <p className="mb-1 flex items-center justify-between gap-2 text-xs text-muted"><span>{title}</span>{share !== undefined && <span className="font-semibold text-warn">{share}% of its lines match</span>}</p>
      <pre className="code-block max-h-96 overflow-auto !p-0 text-xs">{code.split("\n").map((line, i) => (
        <div key={i} className={`flex ${marks?.[i] ? "bg-warn/20" : ""}`}><span className="w-8 shrink-0 select-none pr-2 text-right text-muted/60">{i + 1}</span><span className="whitespace-pre pr-3">{line || " "}</span></div>
      ))}</pre>
    </div>
  );
  return (
    <div className={`mt-3 grid gap-2 ${b ? "md:grid-cols-2" : ""}`}>
      <Pane code={a} marks={m?.a ?? null} title={aTitle} share={m?.shareA} />
      {b && <Pane code={b} marks={m?.b ?? null} title={bTitle} share={m?.shareB} />}
      {m && <p className="text-xs text-muted md:col-span-2">Highlighted: lines with the same shape in both programs (renamed names, spacing and comments ignored; trivial lines don&apos;t count).</p>}
    </div>
  );
}

function Who({ u }: { u: U | null }) {
  if (!u) return <span className="text-muted">deleted user</span>;
  return <Link href={`/profile/${u.username}`} className={`font-semibold hover:underline ${rankFor(u.rating).className}`}>{u.username}</Link>;
}

/** One card per person per round, strongest first. */
function groups(flags: Flag[]) {
  const map = new Map<string, { key: string; user: U | null; contest_id: number | null; contest: string | null; flags: Flag[] }>();
  for (const f of flags) {
    const key = `${f.contest_id ?? "practice"}:${f.user?.id ?? f.id}`;
    const g = map.get(key) ?? { key, user: f.user, contest_id: f.contest_id, contest: f.contest, flags: [] };
    g.flags.push(f);
    map.set(key, g);
  }
  const strength = (g: { flags: Flag[] }) => Math.max(...g.flags.map((f) => SEV_RANK[f.severity])) * 10 + new Set(g.flags.map((f) => f.kind)).size;
  return [...map.values()].sort((a, b) => strength(b) - strength(a));
}

export function CheatDetector({ canBan = true }: { canBan?: boolean }) {
  const [flags, setFlags] = useState<Flag[] | null>(null);
  const [record, setRecord] = useState<Record<string, { contest_id: number | null; title: string | null; kind: string }[]>>({});
  const [rounds, setRounds] = useState<{ id: number; title: string }[]>([]);
  const [status, setStatus] = useState("open");
  const [open, setOpen] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [scanId, setScanId] = useState("");
  const [duration, setDuration] = useState("30d");

  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/cheat?status=${status}`, { cache: "no-store" });
    const j = await r.json();
    setFlags(j.flags ?? []);
    setRecord(j.record ?? {});
    setRounds(j.rounds ?? []);
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const act = async (body: Record<string, unknown>, key: string) => {
    setBusy(key); setMsg(null);
    const r = await fetch("/api/admin/cheat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (!r.ok) setMsg({ ok: false, text: j.error || "Failed" });
    else setMsg({ ok: true, text: j.message ?? (j.added !== undefined ? `Scan finished: ${j.added} open flag${j.added === 1 ? "" : "s"} for this round (old open flags were replaced; reviewed ones are kept).` : "Done") });
    load();
  };

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold"><ShieldAlert className="h-4 w-4 text-danger" /> Cheat detector</h3>
          <p className="text-xs text-muted">Every round is scanned automatically when it ends. It compares every solution with everyone&apos;s code for that problem — other contestants (also their wrong attempts), practice solutions and earlier rounds — and finds copies even with renamed variables, changed spacing, comments or extra junk code (code most people share is ignored). Shared unusual names, the same wrong answer, and the same two people matching on several problems are strong extra evidence. It also finds impossibly fast solves, and solutions that look AI-written: chat leftovers, chatbot style, a style unlike the person&apos;s own earlier code, code pasted after leaving the tab, impossible typing speed. A high flag needs strong or several independent kinds of evidence. When code matches an old solution, the other person is the source — they may not have done anything wrong. Ratings wait until medium/high flags are reviewed (max 48 h).</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select className="input w-auto" value={scanId} onChange={(e) => setScanId(e.target.value)}>
            <option value="">Scan a round now…</option>
            {rounds.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
          <button className="btn-secondary btn-sm" disabled={!scanId || busy === "scan"} onClick={() => act({ action: "scan", contestId: Number(scanId) }, "scan")}>
            {busy === "scan" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />} Scan
          </button>
          <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="open">Open</option><option value="actioned">Actioned</option><option value="dismissed">Dismissed</option><option value="all">All</option>
          </select>
        </div>
      </div>
      {msg && <p className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
      {flags === null ? <p className="text-sm text-muted">Loading…</p> : flags.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">{status === "open" ? "No suspicious activity found. 🎉" : "Nothing here."}</p>
      ) : (
        <ul className="space-y-3">
          {groups(flags).map((g) => {
            const top = g.flags.reduce((a, f) => (SEV_RANK[f.severity] > SEV_RANK[a] ? f.severity : a), "low" as Flag["severity"]);
            const kinds = [...new Set(g.flags.map((f) => f.kind))];
            const past = g.user ? (record[g.user.id] ?? []).filter((r) => r.contest_id !== g.contest_id) : [];
            const openFlags = g.flags.filter((f) => f.status === "open");
            return (
              <li key={g.key} className={`rounded-xl border p-3 ${top === "high" ? "border-danger/40" : "border-border"}`}>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-semibold uppercase ${SEV[top]}`}>{top}</span>
                  <Who u={g.user} />
                  {g.contest && <Link href={`/contests/${g.contest_id}/standings`} className="link text-xs">{g.contest}</Link>}
                  <span className="text-xs text-muted">· {g.flags.length} flag{g.flags.length > 1 ? "s" : ""}: {kinds.map((k) => KIND_LABEL[k]).join(", ")}{kinds.length >= 2 ? " — different kinds of evidence agree" : ""}</span>
                  {openFlags.length > 1 && <button className="btn-ghost btn-sm ml-auto" disabled={!!busy} onClick={async () => { for (const f of openFlags) await act({ action: "dismiss", id: f.id }, `x${f.id}`); }}><Check className="h-4 w-4" /> Not cheating (all)</button>}
                </div>
                {past.length > 0 && (
                  <p className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-danger/10 px-2 py-1 text-xs text-danger">
                    <History className="h-3.5 w-3.5" /> Confirmed before in {past.map((p, k) => <span key={k}>{k > 0 && ", "}{p.contest_id ? <Link className="underline" href={`/contests/${p.contest_id}/standings`}>{p.title ?? `round #${p.contest_id}`}</Link> : "practice"} ({KIND_LABEL[p.kind as keyof typeof KIND_LABEL] ?? p.kind})</span>)}
                  </p>
                )}
                <ul className="mt-2 space-y-2">
                  {g.flags.map((f) => (
                    <li key={f.id} className="rounded-lg bg-elevated/40 p-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${SEV[f.severity]}`}>{f.severity}</span>
                        <span className="flex items-center gap-1 font-medium">{f.kind === "similar_code" ? `Same code · ${f.score}%` : f.kind === "ai_suspect" ? <><Bot className="h-4 w-4" /> May be AI-written · {f.score}/100</> : "Very fast solve"}</span>
                        {f.other && <span className="text-xs text-muted">with <Who u={f.other} /></span>}
                        <span className="ml-auto text-xs text-muted">{new Date(f.created_at).toLocaleString()}</span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-xs text-muted">{f.details}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {f.code && <button className="btn-ghost btn-sm" onClick={() => setOpen(open === f.id ? null : f.id)}><Code2 className="h-4 w-4" /> {open === f.id ? "Hide code" : f.otherCode ? "Compare code" : "Show code"}</button>}
                        {f.status === "open" && (
                          <>
                            <select className="input w-auto py-1 text-xs" value={duration} onChange={(e) => setDuration(e.target.value)} aria-label="Ban length">
                              <option value="7d">7 days</option><option value="30d">30 days</option><option value="perm">Permanent</option>
                            </select>
                            {canBan && <button className="btn-danger btn-sm" disabled={!!busy} onClick={() => act({ action: "ban", id: f.id, who: "user", duration }, `b${f.id}`)}><Ban className="h-4 w-4" /> Ban {f.user?.username}</button>}
                            {canBan && f.other && <button className="btn-danger btn-sm" disabled={!!busy} onClick={() => act({ action: "ban", id: f.id, who: "other", duration }, `o${f.id}`)}><Ban className="h-4 w-4" /> Ban {f.other.username}</button>}
                            {f.contest_id && <button className="btn-secondary btn-sm" disabled={!!busy} onClick={() => act({ action: "disqualify", id: f.id, who: "user" }, `d${f.id}`)}><UserX className="h-4 w-4" /> Disqualify {f.user?.username}</button>}
                            <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act({ action: "dismiss", id: f.id }, `x${f.id}`)}><Check className="h-4 w-4" /> Not cheating</button>
                          </>
                        )}
                        {f.status !== "open" && <span className="chip">{f.status}</span>}
                      </div>
                      {open === f.id && f.code && (
                        <CodeCompare a={f.code} b={f.otherCode}
                          aTitle={<>{f.user?.username} · <Link className="link" href={`/submissions/${f.submission_id}`}>#{f.submission_id}</Link></>}
                          bTitle={<>{f.other?.username} · <Link className="link" href={`/submissions/${f.other_submission_id}`}>#{f.other_submission_id}</Link></>} />
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted">Banning also removes the user from that round&apos;s standings. Flags are evidence, not proof: read the code and the reasons first. Two people can honestly write the same short solution, and some people simply write tidy code with comments — that&apos;s why one signal alone is never a high flag.</p>
    </section>
  );
}
