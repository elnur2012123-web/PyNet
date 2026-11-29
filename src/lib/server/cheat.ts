import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { findCopies, type CodeSub, type CopyMatch } from "@/lib/arena/copyScan";
import { chatLeftovers, combine, editorEvidence, speedEvidence, styleEvidence, styleOf, styleShift, type Evidence, type Telemetry } from "@/lib/arena/aiSignals";

export interface Sub { id: number; user_id: string; problem_id: number; code: string; created_at: string; language: string; verdict: string; failed_test?: number | null; contest_id?: number | null; telemetry?: Telemetry | null }
export interface Flag {
  kind: "similar_code" | "fast_solve" | "ai_suspect"; severity: "low" | "medium" | "high"; contest_id: number; problem_id: number;
  user_id: string; other_user_id?: string | null; submission_id: number; other_submission_id?: number | null; score: number; details: string;
}

/** Copy thresholds: very similar overall, or most of one program found inside the other. */
const SIMILAR_AT = 85;
const CONTAINED_AT = 90;

/**
 * Scans one round and stores new flags. Returns how many were added.
 *  1. Copies, compared with everyone's code for the problem: other contestants (any verdict),
 *     practice solutions and earlier rounds. Renamed names, spacing, comments or junk code don't
 *     hide them; boilerplate most people share is ignored. Shared unusual names, the same wrong
 *     answer and the same pair on several problems are strong extra evidence.
 *  2. Hard problems accepted impossibly fast.
 *  3. Solutions that look AI-written: chat leftovers, chatbot style, a style unlike the person's
 *     own earlier code, pasted code after leaving the tab, impossible typing speed. Strong flags
 *     need several independent kinds of evidence.
 */
export async function scanContest(admin: SupabaseClient, contestId: number, markChecked: boolean, replaceOpen = false) {
  const { data: c } = await admin.from("contests").select("id, starts_at").eq("id", contestId).maybeSingle();
  if (!c) return 0;
  const cols = "id, user_id, problem_id, code, created_at, language, verdict, failed_test, contest_id";
  const [{ data: cps }, withTelemetry] = await Promise.all([
    admin.from("contest_problems").select("letter, problem_id, problems(rating)").eq("contest_id", contestId),
    admin.from("submissions").select(`${cols}, telemetry`).eq("contest_id", contestId).order("created_at"),
  ]);
  const all = (withTelemetry.error
    ? (await admin.from("submissions").select(cols).eq("contest_id", contestId).order("created_at")).data // before migration 0031
    : withTelemetry.data) as Sub[] | null ?? [];
  const rating = new Map(((cps ?? []) as unknown as { letter: string; problem_id: number; problems: { rating: number } }[]).map((p) => [p.problem_id, { rating: p.problems?.rating ?? 800, letter: p.letter }]));
  // Everyone's other code for these problems (practice, earlier rounds), newest 3000, to catch copies of old solutions.
  const { data: outsideRows } = rating.size
    ? await admin.from("submissions").select("id, user_id, problem_id, code, created_at, language, verdict, failed_test, contest_id")
        .in("problem_id", [...rating.keys()]).or(`contest_id.is.null,contest_id.neq.${contestId}`).neq("verdict", "CE")
        .order("created_at", { ascending: false }).limit(3000)
    : { data: [] };
  const outside = (outsideRows ?? []) as Sub[];

  // first Accepted per contestant per problem
  const first = new Map<string, Sub>();
  for (const s of all) if (s.verdict === "OK" && !first.has(`${s.user_id}:${s.problem_id}`)) first.set(`${s.user_id}:${s.problem_id}`, s);
  const ids = [...new Set([...first.values()].map((s) => s.user_id))];
  const allIds = [...new Set([...all, ...outside].map((s) => s.user_id))];
  const [{ data: profs }, { data: past }] = await Promise.all([
    allIds.length ? admin.from("profiles").select("id, username, rating").in("id", allIds.slice(0, 1000)) : Promise.resolve({ data: [] }),
    // each contestant's own earlier accepted code, as their personal style baseline
    ids.length ? admin.from("submissions").select("user_id, code, language").in("user_id", ids).eq("verdict", "OK").lt("created_at", c.starts_at).order("created_at", { ascending: false }).limit(600) : Promise.resolve({ data: [] }),
  ]);
  const name = new Map(((profs ?? []) as { id: string; username: string }[]).map((p) => [p.id, p.username]));
  const ratingOf = new Map(((profs ?? []) as { id: string; rating: number | null }[]).map((p) => [p.id, p.rating]));
  const history = new Map<string, { code: string; language: string }[]>();
  for (const h of (past ?? []) as { user_id: string; code: string; language: string }[]) {
    const list = history.get(h.user_id) ?? [];
    if (list.length < 15) history.set(h.user_id, [...list, h]);
  }
  const flags = analyzeContest({ contestId, start: new Date(c.starts_at).getTime(), rating, all, name, history, outside, ratingOf });
  // A manual re-scan replaces this round's OPEN flags with fresh results, so flags the improved
  // detector no longer agrees with disappear. Reviewed flags (dismissed / actioned) are kept.
  if (replaceOpen) await admin.from("cheat_flags").delete().eq("contest_id", contestId).eq("status", "open");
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
  /** Everyone's other code for these problems: practice and other rounds (to catch copies of old solutions). */
  outside?: Sub[];
  /** Each contestant's rating before the round (a strong player solving fast is normal). */
  ratingOf?: Map<string, number | null>;
}

/** The analysis itself (no database): returns the flags for one round. */
export function analyzeContest({ contestId, start, rating, all, name, history, outside = [], ratingOf = new Map() }: ScanInput): Flag[] {
  const first = new Map<string, Sub>();
  for (const s of all) if (s.verdict === "OK" && !first.has(`${s.user_id}:${s.problem_id}`)) first.set(`${s.user_id}:${s.problem_id}`, s);
  const flags: Flag[] = [];

  const byProblem = new Map<number, Sub[]>();
  for (const s of first.values()) byProblem.set(s.problem_id, [...(byProblem.get(s.problem_id) ?? []), s]);
  const copies: (CopyMatch & { pid: number; letter: string })[] = [];
  for (const [pid, list] of byProblem) {
    const info = rating.get(pid) ?? { rating: 800, letter: "?" };

    // ---- 1. copies: against everyone's code for this problem, inside and outside the round
    const everyone: CodeSub[] = [
      ...all.filter((x) => x.problem_id === pid).map((x) => ({ ...x, inRound: true })),
      ...outside.filter((x) => x.problem_id === pid).map((x) => ({ ...x, inRound: false })),
    ];
    for (const m of findCopies(list.map((x) => ({ ...x, inRound: true })), everyone)) copies.push({ ...m, pid, letter: info.letter });

    // ---- 2. hard problem solved impossibly fast
    if (info.rating >= 1500) {
      for (const s of list) {
        const minute = (new Date(s.created_at).getTime() - start) / 60000;
        const limit = info.rating / 300;
        // Normal for someone already rated at (or near) the problem's level.
        const own = ratingOf.get(s.user_id);
        if (own !== null && own !== undefined && own >= info.rating - 100) continue;
        if (minute < limit) {
          flags.push({
            kind: "fast_solve", severity: minute < limit / 2 ? "medium" : "low", contest_id: contestId, problem_id: pid,
            user_id: s.user_id, submission_id: s.id, score: Math.max(0, Math.round(minute)),
            details: `Problem ${info.letter} (*${info.rating}) accepted ${minute < 1 ? "in under a minute" : `${Math.round(minute)} min`} after the start by a contestant rated ${own ?? "unrated"}.`,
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
      const leftovers = chatLeftovers(s.code), shift = styleShift(st, past);
      // Pasting code written in their own editor is common: if it looks just like their usual code, it counts half.
      const ownStyle = past.length >= 3 && !shift.length && !leftovers.length;
      const editor = editorEvidence(s.telemetry ?? null, s.code.length).map((e) => (ownStyle ? { ...e, points: Math.round(e.points / 2), text: `${e.text} (The code looks like their usual style, so this counts less.)` } : e));
      const v = combine([
        leftovers,
        styleEvidence(st),
        shift,
        editor,
        triedBefore ? [] : speedEvidence(s.code.length, minutes, Boolean(s.telemetry)),
      ], boost);
      if (!v.severity) continue;
      flags.push({
        kind: "ai_suspect", severity: v.severity, contest_id: contestId, problem_id: pid, user_id: s.user_id, submission_id: s.id, score: v.score,
        details: `Problem ${info.letter}: @${name.get(s.user_id)}'s solution may be AI-written (${v.score}/100, ${v.kinds} kind${v.kinds === 1 ? "" : "s"} of evidence${past.length >= 3 ? `, compared with ${past.length} of their earlier solutions` : ""}):\n` + v.reasons.map((r) => `• ${r}`).join("\n"),
      });
    }
  }
  // ---- copies → flags. The same pair matching on several problems is much stronger evidence.
  // Only matches that mean something by themselves count here: not short, not the problem's usual
  // similarity, not an easy problem — otherwise two honest people writing the natural solution of two
  // easy problems would "match on 2 problems".
  const easy = (pid: number) => (rating.get(pid)?.rating ?? 800) <= 1200;
  const meaningful = (m: CopyMatch & { pid: number }) => m.rareShared.length >= 2 || m.sameWrongAnswer || (!m.short && !m.common && !easy(m.pid));
  const pairProblems = new Map<string, Set<number>>();
  for (const m of copies) {
    if (!meaningful(m)) continue;
    const key = [m.sub.user_id, m.other.user_id].sort().join(":");
    (pairProblems.get(key) ?? pairProblems.set(key, new Set()).get(key)!).add(m.pid);
  }
  for (const m of copies) {
    const late = m.sub as Sub, early = m.other;
    const others = pairProblems.get([late.user_id, early.user_id].sort().join(":"))?.size ?? 0;
    const gap = Math.round((new Date(late.created_at).getTime() - new Date(early.created_at).getTime()) / 60000);
    const t = late.telemetry;
    // Typed it all in the editor (no big paste): retyping a friend's code is possible, but so is an honest standard solution.
    const typedItself = Boolean(t && t.typed >= late.code.length * 0.7 && t.lastPaste < late.code.length * 0.3);
    const near = m.score >= 95 || m.containment >= 97;
    // Pasted in one go and near-identical to another contestant's earlier code: proof even on an easy problem.
    const pastedCopy = Boolean(t && !typedItself && t.lastPaste >= late.code.length * 0.8 && near && early.inRound);
    // The standard solution most people wrote, with nothing else pointing to copying: not worth a flag.
    if (m.common && m.rareShared.length < 2 && !m.sameWrongAnswer && others < 2 && !pastedCopy) continue;
    const namesOnly = m.score < SIMILAR_AT && m.containment < CONTAINED_AT; // matched mainly through unusual names
    const proof = m.rareShared.length >= 3 || m.sameWrongAnswer || others >= 2 || pastedCopy; // evidence that survives "standard solution"
    // Short programs are often written the same way by honest people: only flag them with real proof.
    if (m.short && !proof && m.rareShared.length < 2) continue;
    // Easy problems: honest solutions are naturally alike, so without real proof it's only a note.
    if (easy(m.pid) && !proof && m.rareShared.length < 2) continue;
    let sev: Flag["severity"] = near ? "high" : "medium";
    if (typedItself && !proof) sev = "medium";
    if (m.score < SIMILAR_AT && m.containment < CONTAINED_AT && !proof) sev = "medium";
    if (m.common && !proof) sev = "low";
    if (proof && (near || m.rareShared.length >= 3 || others >= 2)) sev = "high";
    // Names alone (code reshaped) never give a high flag: two people *can* pick the same descriptive name.
    if (namesOnly && m.score < 40 && others < 2) sev = "medium";
    const source = early.inRound
      ? `@${name.get(early.user_id) ?? "?"}'s ${early.verdict === "OK" ? "" : "unfinished "}code in this round (${gap} min earlier)`
      : `code @${name.get(early.user_id) ?? "someone"} submitted ${early.contest_id ? `in round #${early.contest_id}` : "in practice"} on ${early.created_at.slice(0, 10)}`;
    const why = [
      m.score >= SIMILAR_AT ? `${m.score}% the same program (renamed names, spacing and comments don't count; shared boilerplate is ignored)` : m.containment >= CONTAINED_AT ? `${m.containment}% of the shorter program is inside the other (extra code was added)` : `the code was rearranged (${m.score}% similar structure), but it kept the same unusual names`,
      m.rareShared.length ? `shares ${m.rareShared.length} unusual name${m.rareShared.length > 1 ? "s" : ""} that almost nobody else used: ${m.rareShared.slice(0, 5).map((n) => `\`${n}\``).join(", ")}` : "",
      m.sameWrongAnswer ? "both failed the same test with near-identical code before (the bug was copied too)" : "",
      others >= 2 ? `the same two people match on ${others} problems of this round` : "",
      m.common && !proof ? "many contestants wrote similar code — may be the standard solution" : "",
      m.typical !== null ? `for comparison, two different people's solutions of this problem are usually up to ${m.typical}% alike` : "",
      typedItself ? "the editor shows it was typed, not pasted" : pastedCopy ? "the whole solution was pasted into the editor in one go" : t && t.lastPaste >= late.code.length * 0.5 ? "most of it was pasted in one go" : "",
    ].filter(Boolean);
    flags.push({
      kind: "similar_code", severity: sev, contest_id: contestId, problem_id: m.pid,
      user_id: late.user_id, other_user_id: early.user_id, submission_id: late.id, other_submission_id: early.id, score: Math.max(m.score, m.containment),
      details: `Problem ${m.letter}: @${name.get(late.user_id)}'s solution matches ${source}:\n` + why.map((w) => `• ${w}`).join("\n"),
    });
  }
  return flags;
}
