import { T } from "@/components/i18n/T";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Eye, Users } from "lucide-react";
import { ContestantsCard } from "@/components/arena/ContestantsCard";
import { getStaff } from "@/lib/server/moderation";
import { loadContest } from "./data";
import { contestPhase } from "@/lib/server/arena";
import { RichText } from "@/components/arena/Statement";
import { LocalTime } from "@/components/arena/Countdown";
import { DivisionChip } from "@/components/arena/DivisionChip";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const d = await loadContest(Number((await params).id));
  return { title: d?.contest.title ?? "Contest" };
}

export default async function ContestPage({ params }: { params: Promise<{ id: string }> }) {
  const data = (await loadContest(Number((await params).id)))!;
  const { contest: c, problems, standings, me } = data;
  const phase = contestPhase(c);
  const staff = data.isStaff ? await getStaff().catch(() => null) : null;
  const canGhost = Boolean(staff?.can("host_contests") || staff?.can("review_cheating"));
  const myRow = standings.find((r) => r.user_id === me);
  const solvedCount = (letter: string) => standings.filter((r) => !r.disqualified && !r.ghost && r.cells[letter]?.ok).length;

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h1 className="text-2xl font-semibold">{c.title}</h1>
        <div className="mt-2"><DivisionChip division={c.division} long /></div>
        <p className="mt-2 text-sm text-muted"><T k="Starts" />{" "}<LocalTime iso={c.starts_at} withWeekday /> · {c.duration_minutes} <T k="minutes ·" />{" "}{c.rated ? "rated" : "unrated"}</p>
        {c.description && <div className="mt-3 space-y-2 text-sm"><RichText text={c.description} /></div>}
      </div>

      {phase === "upcoming" && data.isStaff && (
        <p className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm">
          <Eye className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
          <span><b><T k="Staff preview." /></b>{" "}<T k="Only staff can see these problems before the round starts. Contestants see them at the start time. Submitting opens when the round starts." /></span>
        </p>
      )}
      {data.kicked && phase !== "finished" ? (
        <div className="card border-danger/40 p-8 text-center">
          <p className="text-lg font-semibold text-danger"><T k="You were removed from this round." /></p>
          <p className="mt-1 text-sm text-muted"><T k="The organisers removed you from this contest, so you can't take part or appear in its standings. After it ends you can still practise its problems. If you think this is a mistake, write to us through the Suggestions page." /></p>
        </div>
      ) : data.problemsHidden ? (
        <div className="card p-8 text-center">
          <p className="text-lg font-semibold"><T k="The round is running. Register to see the problems." /></p>
          <p className="mt-1 text-sm text-muted"><T k="Use the Register button on the right — you can still join now. After the round ends, everyone can open the problems for practice." /></p>
        </div>
      ) : phase === "upcoming" && !data.isStaff ? (
        <div className="card p-8 text-center">
          <p className="text-lg font-semibold"><T k="The problems will appear here when the round starts." /></p>
          <p className="mt-1 text-sm text-muted"><T k="Register now so you don't miss it. While you wait, warm up in the" />{" "}<Link href="/problemset" className="link"><T k="problemset" /></Link>.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-elevated/60 text-xs text-muted"><tr><th className="w-12 px-4 py-2.5 text-left">#</th><th className="px-2 py-2.5 text-left"><T k="Name" /></th><th className="px-4 py-2.5 text-right"><T k="Solved" /></th></tr></thead>
            <tbody>
              {problems.map((p) => {
                const mine = myRow?.cells[p.letter];
                return (
                  <tr key={p.letter} className={`border-t border-border/60 ${mine?.ok ? "bg-success/10" : mine ? "bg-danger/5" : ""}`}>
                    <td className="px-4 py-3 font-semibold"><Link href={`/contests/${c.id}/problem/${p.letter}`} className="link">{p.letter}</Link></td>
                    <td className="px-2 py-3">
                      <Link href={`/contests/${c.id}/problem/${p.letter}`} className="font-medium hover:underline">{p.title}</Link> {mine?.ok && <Check className="inline h-4 w-4 text-success" />}
                      <p className="text-xs text-muted"><T k="time limit" />{" "}{p.time_limit_ms / 1000} s{phase === "finished" ? ` · *${p.rating}` : ""}</p>
                    </td>
                    <td className="px-4 py-3 text-right"><span className="inline-flex items-center gap-1 text-muted"><Users className="h-3.5 w-3.5" />x{solvedCount(p.letter)}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data.isStaff && <ContestantsCard contestId={c.id} registrants={data.registrants} kicked={data.kickedList} canGhost={canGhost} />}
      {phase === "finished" && <p className="text-sm text-muted"><T k="The round is over. You can still solve the problems for practice — practice submissions don't change the standings or your rating." /></p>}
    </div>
  );
}
