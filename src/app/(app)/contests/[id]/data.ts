import "server-only";
import { cache } from "react";
import { after } from "next/server";
import { getCurrentUser, getServerSupabase } from "@/lib/supabase/server";
import { finalizeFinishedContests, type ContestRow } from "@/lib/server/arena";
import { localizeProblemTitles, translateTexts } from "@/i18n/content";
import { getLocale } from "@/i18n/server";

export interface StandingRow { rank: number | null; disqualified?: boolean; ghost?: boolean; user_id: string; username: string; rating: number | null; country: string | null; solved: number; penalty: number; cells: Record<string, { ok: boolean; wrong: number; minute: number | null }> }
export interface Registrant { username: string; rating: number | null; country: string | null; registered_at: string; ghost?: boolean }
export interface ContestProblem { letter: string; problem_id: number; title: string; rating: number; tags: string[]; time_limit_ms: number }

export const loadContest = cache(async (id: number) => {
  const sb = await getServerSupabase();
  if (!sb || !Number.isInteger(id)) return null;
  // Ratings of finished rounds are applied after the page is sent, so nobody waits for it.
  after(() => finalizeFinishedContests().catch(() => null));
  const { data: c } = await sb.from("contests").select("*").eq("id", id).maybeSingle();
  if (!c) return null;
  const me = (await getCurrentUser())?.user.id ?? null;
  const [{ count }, reg, probs, stand, author, staff] = await Promise.all([
    sb.from("contest_registrations").select("user_id", { count: "exact", head: true }).eq("contest_id", id),
    me ? sb.from("contest_registrations").select("user_id").eq("contest_id", id).eq("user_id", me).maybeSingle() : Promise.resolve({ data: null }),
    sb.rpc("get_contest_problems", { p_contest: id }),
    sb.rpc("get_contest_standings", { p_contest: id }),
    sb.rpc("get_contests"),
    me ? sb.rpc("is_staff", { p_user: me }) : Promise.resolve({ data: false }),
  ]);
  const isStaff = Boolean(staff.data);
  const [regs, kickedList, kickedMe] = await Promise.all([
    isStaff ? sb.rpc("get_contest_registrants", { p_contest: id }) : Promise.resolve({ data: [] }),
    isStaff ? sb.rpc("get_contest_kicked", { p_contest: id }) : Promise.resolve({ data: [] }),
    me ? sb.rpc("kicked_from_contest", { p_contest: id }) : Promise.resolve({ data: false }),
  ]);
  const registrants = (regs.data ?? []) as Registrant[];
  let problems = (probs.data ?? []) as ContestProblem[];
  // During a round, only registered contestants (and staff) get the problems; others still see the letters.
  let problemsHidden = false;
  if (!problems.length && new Date(c.starts_at).getTime() <= Date.now()) {
    const { data: letters } = await sb.rpc("get_contest_letters", { p_contest: id });
    const list = ((letters ?? []) as unknown[]).map((x) => (typeof x === "string" ? x : String((x as { get_contest_letters?: string }).get_contest_letters ?? "")));
    if (list.length) {
      problemsHidden = true;
      problems = list.map((letter) => ({ letter, problem_id: 0, title: "", rating: 0, tags: [], time_limit_ms: 0 }));
    }
  }
  const contest = c as ContestRow & { description?: string | null };
  const locale = await getLocale();
  const [tr, titles] = await Promise.all([
    translateTexts(locale, [contest.title, contest.description ?? ""]),
    localizeProblemTitles(locale, problems.map((p) => ({ id: p.problem_id, title: p.title }))),
  ]);
  const localized = { ...contest, title: tr.get(contest.title) ?? contest.title, description: contest.description ? tr.get(contest.description) ?? contest.description : contest.description } as ContestRow;
  const authors = ((author.data ?? []) as { id: number; authors: string[] }[]).find((x) => x.id === id)?.authors ?? [];
  return {
    contest: localized,
    me,
    participants: count ?? 0,
    registered: Boolean(reg.data),
    problems: problems.map((p) => ({ ...p, title: titles.get(p.problem_id) ?? p.title })),
    // rank is null for disqualified contestants and ghosts (only staff get those rows)
    standings: ((stand.data ?? []) as StandingRow[]).map((r) => ({ ...r, rank: r.rank === null || r.rank === undefined ? null : Number(r.rank) })),
    authors,
    /** Any role other than a normal user: sees the problems and contestants before the start. */
    isStaff,
    registrants,
    /** The round is running and this visitor isn't registered: they see the letters but not the problems. */
    problemsHidden,
    /** The signed-in user was kicked from this round. */
    kicked: Boolean(kickedMe.data),
    /** Staff: who was kicked, with the reason. */
    kickedList: ((kickedList.data ?? []) as { username: string; rating: number | null; reason: string; kicked_at: string }[]),
  };
});
