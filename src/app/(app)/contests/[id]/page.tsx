import { T } from "@/components/i18n/T";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Eye, Users } from "lucide-react";
import { Handle } from "@/components/arena/Handle";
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
  const myRow = standings.find((r) => r.user_id === me);
  const solvedCount = (letter: string) => standings.filter((r) => r.cells[letter]?.ok).length;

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
      {data.problemsHidden ? (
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
      {data.isStaff && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Users className="h-4 w-4" /> <T k="Contestants" /> ({data.registrants.length})</h2>
            <span className="text-xs text-muted"><T k="Only staff see this list." /></span>
          </div>
          {data.registrants.length ? (
            <div className="thin-scroll max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-elevated/60 text-xs text-muted"><tr><th className="w-12 px-4 py-2 text-left">#</th><th className="px-2 py-2 text-left"><T k="Name" /></th><th className="px-2 py-2 text-right"><T k="Rating" /></th><th className="px-4 py-2 text-right"><T k="Registered" /></th></tr></thead>
                <tbody>
                  {data.registrants.map((r, i) => (
                    <tr key={r.username} className="border-t border-border/60">
                      <td className="px-4 py-2 text-muted">{i + 1}</td>
                      <td className="px-2 py-2"><Handle username={r.username} rating={r.rating} />{r.country && <span className="ml-2 text-xs text-muted">{r.country}</span>}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{r.rating ?? "—"}</td>
                      <td className="px-4 py-2 text-right text-xs text-muted"><LocalTime iso={r.registered_at} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="px-4 py-6 text-center text-sm text-muted"><T k="Nobody has registered yet." /></p>}
        </div>
      )}
      {phase === "finished" && <p className="text-sm text-muted"><T k="The round is over. You can still solve the problems for practice — practice submissions don't change the standings or your rating." /></p>}
    </div>
  );
}
