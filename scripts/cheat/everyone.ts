/** Run: npx tsx --conditions=react-server scripts/cheat/everyone.ts — copy detection with everyone's code. */
import { analyzeContest, type Sub } from "../../src/lib/server/cheat";

const start = Date.parse("2026-12-01T10:00:00Z");
const at = (min: number) => new Date(start + min * 60_000).toISOString();
let id = 1;
const sub = (user: string, problem: number, code: string, min: number, verdict = "OK", extra: Partial<Sub> = {}): Sub =>
  ({ id: id++, user_id: user, problem_id: problem, code, created_at: at(min), language: "python", verdict, ...extra });

// Problem 1: an old practice solution (by "veteran", months ago) that "leaker" copies in the round.
const OLD = `import sys
def main():
    data = sys.stdin.read().split()
    n = int(data[0])
    weights = list(map(int, data[1:1 + n]))
    zzbest = 0
    window_tot = 0
    left_ptr = 0
    for right_ptr in range(n):
        window_tot += weights[right_ptr]
        while window_tot > 100:
            window_tot -= weights[left_ptr]
            left_ptr += 1
        zzbest = max(zzbest, right_ptr - left_ptr + 1)
    print(zzbest)
main()
`;
const LEAKED = OLD.replace(/zzbest/g, "zzbest").replace("def main():", "def run():").replace("main()", "run()").replace("data = ", "tokens = ").replace(/data\[/g, "tokens[");
// Problem 2: restructured code that kept two unusual names from a friend.
const FRIEND = `n = int(input())
a = list(map(int, input().split()))
kek_cnt = {}
for v in a:
    kek_cnt[v] = kek_cnt.get(v, 0) + 1
lolmax = 0
for v in kek_cnt:
    lolmax = max(lolmax, kek_cnt[v])
print(n - lolmax)
`;
const RESHAPED = `n = int(input())
a = input().split()
kek_cnt = dict()
lolmax = 0
for v in a:
    if v not in kek_cnt:
        kek_cnt[v] = 0
    kek_cnt[v] += 1
    if kek_cnt[v] > lolmax:
        lolmax = kek_cnt[v]
print(n - lolmax)
`;
// Problem 3: the standard solution everyone writes the same way (no unusual names).
const STD = (v: string) => `n = int(input())
${v} = list(map(int, input().split()))
ans = 0
for x in ${v}:
    if x % 2 == 0:
        ans += x
print(ans)
`;
const all: Sub[] = [
  sub("leaker", 1, LEAKED, 12),
  sub("friend", 2, FRIEND, 15),
  sub("buddy", 2, FRIEND.replace("print(n - lolmax)", "print(n-lolmax+0)"), 18, "WA", { failed_test: 4 }),
  sub("friend", 1, OLD.replace(/zzbest/g, "best_w").replace(/window_tot/g, "acc").replace(/left_ptr/g, "l").replace(/right_ptr/g, "r"), 30),
  sub("buddy", 1, OLD.replace(/zzbest/g, "best_w").replace(/window_tot/g, "acc").replace(/left_ptr/g, "l").replace(/right_ptr/g, "r").replace("def main():", "def go():").replace("main()", "go()"), 33),
  sub("copycat", 2, RESHAPED, 22),
  ...["u1", "u2", "u3", "u4", "u5"].map((u, i) => sub(u, 3, STD(["arr", "nums", "a", "lst", "values"][i]), 5 + i)),
  // more honest people solving problem B, each in their own way (a real round has many solvers)
  sub("h1", 2, "n = int(input())\nxs = input().split()\nbest = max(xs.count(x) for x in set(xs))\nprint(n - best)\n", 16),
  sub("h2", 2, "n=int(input())\nl=sorted(input().split())\nm=c=1\nfor i in range(1,n):\n    c=c+1 if l[i]==l[i-1] else 1\n    m=max(m,c)\nprint(n-m)\n", 19),
  sub("h3", 2, "import collections\nn = int(input())\nfreq = collections.Counter(map(int, input().split()))\ntop = freq.most_common(1)[0][1]\nprint(n - top)\n", 21),
  sub("h4", 2, "n = int(input())\nseen = {}\nfor t in input().split():\n    seen[t] = seen.get(t, 0) + 1\nprint(n - max(seen.values()))\n", 24),
  sub("honest", 2, `from collections import Counter
n = int(input())
c = Counter(input().split())
print(n - max(c.values()))
`, 25),
].sort((a, b) => a.created_at.localeCompare(b.created_at));
const outside: Sub[] = [{ id: 9001, user_id: "veteran", problem_id: 1, code: OLD, created_at: "2026-05-02T12:00:00Z", language: "python", verdict: "OK", contest_id: null }];
const users = ["leaker", "friend", "buddy", "copycat", "honest", "veteran", "u1", "u2", "u3", "u4", "u5", "h1", "h2", "h3", "h4"];
const flags = analyzeContest({ contestId: 5, start, rating: new Map([[1, { rating: 1300, letter: "A" }], [2, { rating: 1000, letter: "B" }], [3, { rating: 800, letter: "C" }]]), all, name: new Map(users.map((u) => [u, u])), history: new Map(), outside })
  .filter((f) => f.kind === "similar_code");
for (const f of flags) console.log(`[${f.severity}] ${f.user_id} ~ ${f.other_user_id}\n   ${f.details.replace(/\n/g, "\n   ")}`);
const has = (u: string, o: string, sev: string[]) => flags.some((f) => f.user_id === u && f.other_user_id === o && sev.includes(f.severity));
const bad: string[] = [];
if (!has("leaker", "veteran", ["high", "medium"])) bad.push("copy of an old practice solution not caught");
if (!has("copycat", "friend", ["high", "medium"])) bad.push("reshaped code with shared unusual names not caught");
if (!has("buddy", "friend", ["high"])) bad.push("same pair on two problems not high");
if (flags.some((f) => f.user_id.startsWith("u") && f.severity !== "low")) bad.push("standard solution flagged above low");
if (flags.some((f) => ["honest", "h1", "h2", "h3", "h4"].includes(f.user_id))) bad.push("an honest solution of problem B was flagged");
console.log(bad.length ? `\n✗ ${bad.join("; ")}` : "\n✓ old copies, shared unusual names and repeat pairs caught; standard solutions left alone");
if (bad.length) process.exit(1);
