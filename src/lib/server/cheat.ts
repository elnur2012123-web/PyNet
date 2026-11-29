import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { compareInGroup, fingerprint, gramFrequency, MIN_TOKENS } from "@/lib/arena/plagiarism";
import { chatLeftovers, combine, editorEvidence, speedEvidence, styleEvidence, styleOf, styleShift, type Evidence, type Telemetry } from "@/lib/arena/aiSignals";

export interface Sub { id: number; user_id: string; problem_id: number; code: string; created_at: string; language: string; verdict: string; telemetry?: Telemetry | null }
export interface Flag {
  kind: "similar_code" | "fast_solve" | "ai_suspect"; severity: "low" | "medium" | "high"; contest_id: number; problem_id: number;
  user_id: string; other_user_id?: string | null; submission_id: number; other_submission_id?: number | null; score: number; details: string;
}

/** Copy thresholds: very similar overall, or most of one program found inside the other. */
const SIMILAR_AT = 85;
const CONTAINED_AT = 90;

/**
 * Scans one round and stores new flags. Returns how many were added.
 *  1. Copies between contestants (renamed variables, changed spacing, added comments or junk
 *     code don't hide them; code that most contestants share is ignored).
 *  2. Hard problems accepted impossibly fast.
 *  3. Solutions that look AI-written: chat leftovers, chatbot style, a style unlike the person's
 *     own earlier code, pasted code after leaving the tab, impossible typing speed. Strong flags
 *     need several independent kinds of evidence.
 */
export async function scanContest(admin: SupabaseClient, contestId: number, markChecked: boolean) {
  const { data: c } = await admin.from("contests").select("id, starts_at").eq("id", contestId).maybeSingle();
  if (!c) return 0;
  const cols = "id, user_id, problem_id, code, created_at, language, verdict";
  const [{ data: cps }, withTelemetry] = await Promise.all([
    admin.from("contest_problems").select("letter, problem_id, problems(rating)").eq("contest_id", contestId),
    admin.from("submissions").select(`${cols}, telemetry`).eq("contest_id", contestId).order("created_at"),
  ]);
  const all = (withTelemetry.error
    ? (await admin.from("submissions").select(cols).eq("contest_id", contestId).order("created_at")).data // before migration 0031
    : withTelemetry.data) as Sub[] | null ?? [];
  const rating = new Map(((cps ?? []) as unknown as { letter: string; problem_id: number; problems: { rating: number } }[]).map((p) => [p.problem_id, { rating: p.problems?.rating ?? 800, letter: p.letter }]));

  // first Accepted per contestant per problem
  const first = new Map<string, Sub>();
  for (const s of all) if (s.verdict === "OK" && !first.has(`${s.user_id}:${s.problem_id}`)) first.set(`${s.user_id}:${s.problem_id}`, s);
  const ids = [...new Set([...first.values()].map((s) => s.user_id))];
  const [{ data: profs }, { data: past }] = await Promise.all([
    ids.length ? admin.from("profiles").select("id, username").in("id", ids) : Promise.resolve({ data: [] }),
    // each contestant's own earlier accepted code, as their personal style baseline
    ids.length ? admin.from("submissions").select("user_id, code, language").in("user_id", ids).eq("verdict", "OK").lt("created_at", c.starts_at).order("created_at", { ascending: false }).limit(600) : Promise.resolve({ data: [] }),
  ]);
  const name = new Map(((profs ?? []) as { id: string; username: string }[]).map((p) => [p.id, p.username]));
  const history = new Map<string, { code: string; language: string }[]>();
  for (const h of (past ?? []) as { user_id: string; code: string; language: string }[]) {
    const list = history.get(h.user_id) ?? [];
    if (list.length < 15) history.set(h.user_id, [...list, h]);
  }
  const flags = analyzeContest({ contestId, start: new Date(c.starts_at).getTime(), rating, all, name, history });
  let added = 0;
  for (const f of flags) {
    const { error } = await admin.from("cheat_flags").insert(f);
    if (!error) added++; // duplicates (already flagged) are ignored by the unique index
  }
  if (markChecked) await admin.from("contests").update({ checked_at: new Date().toISOString() }).eq("id", contestId);
  return added;
}

export interface ScanInput {
  contestId: number;
  start: number;
  rating: Map<number, { rating: number; letter: string }>;
  all: Sub[];                                            // every submission of the round, oldest first
  name: Map<string, string>;                             // user id → username
  history: Map<string, { code: string; language: string }[]>; // each user's earlier accepted code
}

/** The analysis itself (no database): returns the flags for one round. */
export function analyzeContest({ contestId, start, rating, all, name, history }: ScanInput): Flag[] {
  const first = new Map<string, Sub>();
  for (const s of all) if (s.verdict === "OK" && !first.has(`${s.user_id}:${s.problem_id}`)) first.set(`${s.user_id}:${s.problem_id}`, s);
  const flags: Flag[] = [];

  const byProblem = new Map<number, Sub[]>();
  for (const s of first.values()) byProblem.set(s.problem_id, [...(byProblem.get(s.problem_id) ?? []), s]);
  for (const [pid, list] of byProblem) {
    const info = rating.get(pid) ?? { rating: 800, letter: "?" };

    // ---- 1. copies
    const fps = list.map((s) => fingerprint(s.code, s.language));
    const df = gramFrequency(fps);
    const pairs: { i: number; j: number; sim: number; contained: number }[] = [];
    let total = 0;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      total++;
      if (list[i].language !== list[j].language) continue; // only compare the same language
      if (fps[i].tokens < MIN_TOKENS || fps[j].tokens < MIN_TOKENS) continue;
      const r = compareInGroup(fps[i], fps[j], df, list.length);
      if (r.score >= SIMILAR_AT || (r.containment >= CONTAINED_AT && r.shared >= 25)) pairs.push({ i, j, sim: r.score, contained: r.containment });
    }
    // When most contestants wrote the same thing, it's probably just the natural solution.
    const common = list.length >= 4 && pairs.length / Math.max(1, total) > 0.5;
    for (const { i, j, sim, contained } of pairs) {
      const [early, late] = list[i].created_at <= list[j].created_at ? [list[i], list[j]] : [list[j], list[i]];
      const gap = Math.round((new Date(late.created_at).getTime() - new Date(early.created_at).getTime()) / 60000);
      const padded = sim < SIMILAR_AT;
      // If the editor shows the later one typed it all themselves (no big paste), it's at most medium:
      // retyping a friend's code is still possible, but so is an honest standard solution.
      const t = late.telemetry;
      const typedItself = Boolean(t && t.typed >= late.code.length * 0.7 && t.lastPaste < late.code.length * 0.3);
      const sev: Flag["severity"] = common ? "low" : (sim >= 95 || contained >= 97) && !typedItself ? "high" : "medium";
      flags.push({
        kind: "similar_code", severity: sev, contest_id: contestId, problem_id: pid,
        user_id: late.user_id, other_user_id: early.user_id, submission_id: late.id, other_submission_id: early.id, score: Math.max(sim, contained),
        details: padded
          ? `Problem ${info.letter}: ${contained}% of the shorter program is inside the other — @${name.get(late.user_id)}'s code looks like @${name.get(early.user_id)}'s with extra code added (submitted ${gap} min later).`
          : `Problem ${info.letter}: @${name.get(late.user_id)}'s code is ${sim}% the same as @${name.get(early.user_id)}'s (submitted ${gap} min later). Shared boilerplate is ignored.${common ? " Many contestants wrote similar code — may be the standard solution." : ""}${typedItself ? " The editor shows it was typed, not pasted." : t && t.lastPaste >= late.code.length * 0.5 ? " Most of it was pasted in one go." : ""}`,
      });
    }

    // ---- 2. hard problem solved impossibly fast
    if (info.rating >= 1500) {
      for (const s of list) {
        const minute = (new Date(s.created_at).getTime() - start) / 60000;
        const limit = info.rating / 300;
        if (minute < limit) {
          flags.push({
            kind: "fast_solve", severity: minute < limit / 2 ? "medium" : "low", contest_id: contestId, problem_id: pid,
            user_id: s.user_id, submission_id: s.id, score: Math.max(0, Math.round(minute)),
            details: `Problem ${info.letter} (*${info.rating}) accepted ${minute < 1 ? "in under a minute" : `${Math.round(minute)} min`} after the start.`,
          });
        }
      }
    }

    // ---- 3. AI-written?
    for (const s of list) {
      if (s.code.length < 150) continue; // too short to say anything
      const mine = all.filter((x) => x.user_id === s.user_id && x.created_at < s.created_at);
      const triedBefore = mine.some((x) => x.problem_id === s.problem_id);
      const prev = mine.length ? new Date(mine[mine.length - 1].created_at).getTime() : start;
      const minutes = (new Date(s.created_at).getTime() - Math.max(prev, start)) / 60000;
      const st = styleOf(s.code, s.language);
      const past = (history.get(s.user_id) ?? []).filter((h) => h.language === s.language).map((h) => styleOf(h.code, h.language));
      const boost: Evidence[] = !triedBefore && info.rating >= 1600 ? [{ points: 8, text: `Accepted on the first try on a hard problem (*${info.rating}).` }] : [];
      const v = combine([
        chatLeftovers(s.code),
        styleEvidence(st),
        styleShift(st, past),
        editorEvidence(s.telemetry ?? null, s.code.length),
        triedBefore ? [] : speedEvidence(s.code.length, minutes, Boolean(s.telemetry)),
      ], boost);
      if (!v.severity) continue;
      flags.push({
        kind: "ai_suspect", severity: v.severity, contest_id: contestId, problem_id: pid, user_id: s.user_id, submission_id: s.id, score: v.score,
        details: `Problem ${info.letter}: @${name.get(s.user_id)}'s solution may be AI-written (${v.score}/100, ${v.kinds} kind${v.kinds === 1 ? "" : "s"} of evidence${past.length >= 3 ? `, compared with ${past.length} of their earlier solutions` : ""}):\n` + v.reasons.map((r) => `• ${r}`).join("\n"),
      });
    }
  }
  return flags;
}
