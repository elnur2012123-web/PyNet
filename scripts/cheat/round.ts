/** Run: npx tsx --conditions=react-server scripts/cheat/round.ts — a simulated round through the full scanner. */
import { analyzeContest, type Sub } from "../../src/lib/server/cheat";
import * as S from "./samples";

const start = Date.parse("2026-12-01T10:00:00Z");
const at = (min: number) => new Date(start + min * 60_000).toISOString();
let id = 1;
const sub = (user: string, code: string, min: number, verdict = "OK", telemetry: Sub["telemetry"] = null): Sub => ({ id: id++, user_id: user, problem_id: 7, code, created_at: at(min), language: "python", verdict, telemetry });
// an experienced player who has always written tidy, commented code
const TIDY_PRO = `import sys

def feasible(gap, positions, cows):
    # count how many cows fit with at least \`gap\` between them
    count, previous = 1, positions[0]
    for p in positions:
        if p - previous >= gap:
            count, previous = count + 1, p
    return count >= cows

data = sys.stdin.read().split()
n, cows = int(data[0]), int(data[1])
positions = sorted(int(x) for x in data[2:2 + n])
answer, step = 0, 1 << 30
while step:
    if feasible(answer + step, positions, cows):
        answer += step
    step //= 2
print(answer)
`;
const COPY = S.HUMAN_LONG_BUT_PLAIN.replace(/\bcheck\b/g, "f").replace(/\bcnt\b/g, "q").replace(/\blo\b/g, "L").replace(/\bhi\b/g, "R");
const OTHER = `n,k=map(int,input().split())
a=sorted(map(int,input().split()))
def g(d):
    c=1;p=a[0]
    for x in a:
        if x-p>=d:c+=1;p=x
    return c>=k
l,r=0,10**9+1
while r-l>1:
    m=(l+r)//2
    if g(m):l=m
    else:r=m
print(l)
`;
const all: Sub[] = [
  sub("alice", S.HUMAN_LONG_BUT_PLAIN, 20, "OK", { typed: 420, pasted: 0, pastes: 0, lastPaste: 0, lastPasteAgoMs: -1, awayMs: 0, awayCount: 0, editMs: 900_000 }),
  sub("bob", OTHER, 24),
  sub("pro", TIDY_PRO, 18, "OK", { typed: 560, pasted: 0, pastes: 0, lastPaste: 0, lastPasteAgoMs: -1, awayMs: 20_000, awayCount: 1, editMs: 700_000 }),
  sub("carol", S.HUMAN_CP.replace("s=0", "res=0").replace(/\bs\b/g, "res"), 30),
  sub("copier", COPY, 27),
  sub("aiuser", S.AI_CLEAN, 9, "OK", { typed: 15, pasted: S.AI_CLEAN.length, pastes: 1, lastPaste: S.AI_CLEAN.length, lastPasteAgoMs: 25_000, awayMs: 240_000, awayCount: 3, editMs: 40_000 }),
].sort((a, b) => a.created_at.localeCompare(b.created_at));
const history = new Map<string, { code: string; language: string }[]>([
  ["aiuser", [S.HUMAN_CP, OTHER, S.HUMAN_CP.replace("k-=a[i]", "k=k-a[i]")].map((code) => ({ code, language: "python" }))],
  ["pro", [TIDY_PRO, TIDY_PRO.replace("greedy", "greedy check"), S.HUMAN_TIDY].map((code) => ({ code, language: "python" }))],
]);
const flags = analyzeContest({ contestId: 1, start, rating: new Map([[7, { rating: 1700, letter: "C" }]]), all, name: new Map(["alice", "bob", "pro", "carol", "copier", "aiuser"].map((u) => [u, u])), history });
for (const f of flags) console.log(`[${f.severity}] ${f.kind} @${f.user_id}${f.other_user_id ? ` ~ @${f.other_user_id}` : ""}\n   ${f.details.replace(/\n/g, "\n   ")}`);
const flagged = (u: string, kind: string, sev?: string[]) => flags.some((f) => f.user_id === u && f.kind === kind && (!sev || sev.includes(f.severity)));
const bad: string[] = [];
for (const honest of ["alice", "bob", "pro", "carol"]) if (flags.some((f) => f.user_id === honest && f.severity !== "low")) bad.push(`honest @${honest} got a medium/high flag`);
if (!flagged("copier", "similar_code", ["high", "medium"])) bad.push("copier not caught");
if (!flagged("aiuser", "ai_suspect", ["high"])) bad.push("AI user not flagged high");
console.log(bad.length ? `\n✗ ${bad.join("; ")}` : "\n✓ round: copier and AI user caught, honest contestants (incl. the tidy pro) not flagged");
if (bad.length) process.exit(1);
