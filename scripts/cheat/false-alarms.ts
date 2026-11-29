/** Run: npx tsx --conditions=react-server scripts/cheat/false-alarms.ts — honest situations that must NOT be flagged. */
import { analyzeContest, type Sub } from "../../src/lib/server/cheat";
import * as S from "./samples";

const start = Date.parse("2026-12-01T10:00:00Z");
const at = (min: number) => new Date(start + min * 60_000).toISOString();
let id = 1;
const sub = (user: string, problem: number, code: string, min: number, extra: Partial<Sub> = {}): Sub =>
  ({ id: id++, user_id: user, problem_id: problem, code, created_at: at(min), language: "python", verdict: "OK", ...extra });

// 1. Small round, short easy problem: three people write the same natural solution.
const evenSum = (v: string, s: string) => `n = int(input())\n${v} = list(map(int, input().split()))\n${s} = 0\nfor x in ${v}:\n    if x % 2 == 0:\n        ${s} += x\nprint(${s})\n`;
// 2. Medium problem where honest solutions are naturally alike (prefix sums), written independently.
const prefix = (a: string, p: string) => `n, q = map(int, input().split())\n${a} = list(map(int, input().split()))\n${p} = [0] * (n + 1)\nfor i in range(n):\n    ${p}[i + 1] = ${p}[i] + ${a}[i]\nfor _ in range(q):\n    l, r = map(int, input().split())\n    print(${p}[r] - ${p}[l - 1])\n`;
const prefixAlt = `import sys\ninput = sys.stdin.readline\nn, q = map(int, input().split())\nvals = list(map(int, input().split()))\nacc = [0]\nfor v in vals:\n    acc.append(acc[-1] + v)\nout = []\nfor _ in range(q):\n    l, r = map(int, input().split())\n    out.append(acc[r] - acc[l - 1])\nprint("\\n".join(map(str, out)))\n`;
const all: Sub[] = [
  sub("ana", 1, evenSum("arr", "total"), 4), sub("ben", 1, evenSum("nums", "s"), 6), sub("cy", 1, evenSum("a", "res"), 7),
  sub("ana", 2, prefix("a", "pre"), 20), sub("ben", 2, prefix("arr", "ps"), 24), sub("dee", 2, prefixAlt, 26), sub("cy", 2, prefix("nums", "pref"), 31),
  // 3. A strong player solving a hard problem fast
  sub("pro1900", 3, S.HUMAN_LONG_BUT_PLAIN, 3),
  // 4. Writes in their own editor and pastes; the code looks just like their usual code
  sub("ide_user", 4, S.HUMAN_LONG_BUT_PLAIN.replace(/\bcheck\b/g, "fits"), 25, { telemetry: { typed: 10, pasted: 520, pastes: 1, lastPaste: 520, lastPasteAgoMs: 30_000, awayMs: 90_000, awayCount: 1, editMs: 60_000 } }),
  // control: a real copy of an easy problem, pasted in one go — must still be caught
  sub("paster", 1, evenSum("arr", "total"), 9, { telemetry: { typed: 0, pasted: 140, pastes: 1, lastPaste: 140, lastPasteAgoMs: 8_000, awayMs: 120_000, awayCount: 1, editMs: 10_000 } }),
].sort((a, b) => a.created_at.localeCompare(b.created_at));
const history = new Map([["ide_user", [S.HUMAN_LONG_BUT_PLAIN, S.HUMAN_CP, S.HUMAN_LONG_BUT_PLAIN.replace("lo, hi", "low, high")].map((code) => ({ code, language: "python" }))]]);
const flags = analyzeContest({
  contestId: 9, start, all, history, name: new Map(["ana", "ben", "cy", "dee", "pro1900", "ide_user"].map((u) => [u, u])),
  rating: new Map([[1, { rating: 800, letter: "A" }], [2, { rating: 1200, letter: "B" }], [3, { rating: 1500, letter: "C" }], [4, { rating: 1400, letter: "D" }]]),
  ratingOf: new Map([["pro1900", 1900], ["ana", 1200], ["ben", 1100], ["cy", 1000], ["dee", 1300], ["ide_user", 1350]]),
});
for (const f of flags) console.log(`[${f.severity}] ${f.kind} @${f.user_id}${f.other_user_id ? ` ~ @${f.other_user_id}` : ""}\n   ${f.details.replace(/\n/g, "\n   ")}`);
const bad = flags.filter((f) => f.user_id !== "paster" && f.severity !== "low");
const caught = flags.some((f) => f.user_id === "paster" && f.kind === "similar_code" && f.severity !== "low");
console.log(bad.length ? `\n✗ ${bad.length} honest situation(s) flagged medium/high` : "\n✓ no medium/high flags on honest contestants");
console.log(caught ? "✓ the pasted copy of an easy problem is still caught" : "✗ pasted copy of an easy problem not caught");
if (bad.length || !caught) process.exit(1);
