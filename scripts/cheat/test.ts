/** Run: npx tsx scripts/cheat/test.ts — checks the AI signals on honest and generated code. */
import { chatLeftovers, combine, editorEvidence, speedEvidence, styleEvidence, styleOf, styleShift } from "../../src/lib/arena/aiSignals";
import * as S from "./samples";
const show = (name: string, code: string, extra: Parameters<typeof combine>[0] = [], history: string[] = []) => {
  const st = styleOf(code);
  const v = combine([chatLeftovers(code), styleEvidence(st), styleShift(st, history.map((h) => styleOf(h))), ...extra]);
  console.log(`${name.padEnd(28)} score ${String(v.score).padStart(3)}  ${v.severity ?? "—"}  (${v.kinds} kinds)${v.reasons.length ? "\n   - " + v.reasons.join("\n   - ") : ""}`);
  return v;
};
const hist = [S.HUMAN_CP, S.HUMAN_LONG_BUT_PLAIN, S.HUMAN_CP.replace("s=0", "t=0")];
const r = {
  cp: show("human, contest style", S.HUMAN_CP),
  tidy: show("human, tidy + a comment", S.HUMAN_TIDY),
  plain: show("human, long but plain", S.HUMAN_LONG_BUT_PLAIN),
  aiAlone: show("AI style, no history", S.AI_CLEAN),
  aiShift: show("AI style vs own history", S.AI_CLEAN, [], hist),
  aiPaste: show("AI style + pasted after away", S.AI_CLEAN, [editorEvidence({ typed: 20, pasted: S.AI_CLEAN.length, pastes: 1, lastPaste: S.AI_CLEAN.length, lastPasteAgoMs: 40_000, awayMs: 180_000, awayCount: 2, editMs: 60_000 }, S.AI_CLEAN.length)], hist),
  leftover: show("chat leftovers (fence)", S.AI_LEFTOVER),
  humanPasteTemplate: show("human pasted own template", S.HUMAN_LONG_BUT_PLAIN, [editorEvidence({ typed: 300, pasted: 120, pastes: 1, lastPaste: 120, lastPasteAgoMs: 20 * 60_000, awayMs: 0, awayCount: 0, editMs: 600_000 }, S.HUMAN_LONG_BUT_PLAIN.length)]),
  humanFastTyper: show("human, fast but plausible", S.HUMAN_LONG_BUT_PLAIN, [speedEvidence(S.HUMAN_LONG_BUT_PLAIN.length, 3, false)]),
};
const fail: string[] = [];
if (r.cp.severity || r.tidy.severity || r.plain.severity || r.humanPasteTemplate.severity || r.humanFastTyper.severity) fail.push("an honest solution was flagged");
if (r.aiAlone.severity === "high") fail.push("style alone gave a high flag");
if (r.aiShift.severity !== "medium" && r.aiShift.severity !== "high") fail.push("AI style unlike own history not flagged");
if (r.aiPaste.severity !== "high") fail.push("AI style + paste after leaving the tab not high");
if (r.leftover.severity !== "medium" && r.leftover.severity !== "high") fail.push("chat leftovers not at least medium");
console.log(fail.length ? `\n✗ ${fail.join("; ")}` : "\n✓ honest code passes, generated code is caught");
if (fail.length) process.exit(1);

// ---- copy detection
import { compareInGroup, fingerprint, gramFrequency } from "../../src/lib/arena/plagiarism";
{
  const original = S.HUMAN_LONG_BUT_PLAIN;
  const renamed = original.replace(/\bcheck\b/g, "ok").replace(/\bcnt\b/g, "c").replace(/\blast\b/g, "prev").replace(/\bmid\b/g, "m").replace(/\blo\b/g, "l").replace(/\bhi\b/g, "r");
  const padded = "import sys\nunused = [i * i for i in range(10)]\ndef helper(z):\n    return z + 1\n" + renamed + "\nx = helper(3)\ny = x * 2\n";
  const other1 = `n, k = map(int, input().split())
a = sorted(map(int, input().split()))
def can(d):
    taken, prev = 1, a[0]
    for v in a[1:]:
        if v - prev >= d:
            taken += 1
            prev = v
    return taken >= k
low, high = 0, 10**9
while high - low > 1:
    d = (low + high) // 2
    if can(d): low = d
    else: high = d
print(low)
`;
  const group = [original, renamed, padded, other1, S.HUMAN_CP, S.HUMAN_TIDY].map((c) => fingerprint(c));
  const df = gramFrequency(group);
  const cmp = (i: number, j: number) => compareInGroup(group[i], group[j], df, group.length);
  const ren = cmp(0, 1), pad = cmp(0, 2), ind = cmp(0, 3);
  console.log(`renamed copy: ${ren.score}% / contained ${ren.containment}%\npadded copy: ${pad.score}% / contained ${pad.containment}%\nindependent: ${ind.score}% / contained ${ind.containment}%`);
  const f2: string[] = [];
  if (ren.score < 90) f2.push("renamed copy not caught");
  if (pad.containment < 85) f2.push("padded copy not caught");
  if (ind.score >= 70 || ind.containment >= 70) f2.push("independent solutions look like a copy");
  console.log(f2.length ? `✗ ${f2.join("; ")}` : "✓ copies caught, independent solutions not");
  if (f2.length) process.exit(1);
}
