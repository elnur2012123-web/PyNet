/** Run: npx tsx scripts/rating/test.ts — checks the performance-based rating behaves sensibly. */
import { computePerformanceRatings, type Cell, type PerfInput } from "../../src/lib/arena/rating";
const ok = (minute: number, wrong = 0): Cell => ({ ok: true, wrong, minute });
const no = (wrong: number): Cell => ({ ok: false, wrong, minute: null });
const D = 120;
const run = (title: string, rows: PerfInput[]) => {
  const ch = computePerformanceRatings(rows, D);
  console.log(`\n${title}`);
  for (const c of ch) console.log(`  ${c.user_id.padEnd(14)} ${String(c.old_rating).padStart(4)} → ${String(c.new_rating).padStart(4)}  (${c.new_rating - c.old_rating >= 0 ? "+" : ""}${c.new_rating - c.old_rating})`);
  return new Map(ch.map((c) => [c.user_id, c.new_rating - c.old_rating]));
};
const p = (userId: string, rank: number, cells: Record<string, Cell>, rating: number | null = 1500, rounds = 10): PerfInput => ({ userId, rank, rating, rounds, cells });
const bad: string[] = [];

// 1. Same problems solved: clean & fast vs slow with many wrong tries
const a = run("Same 3 solved — clean and fast vs slow with tries", [
  p("clean_fast", 1, { A: ok(5), B: ok(12), C: ok(25) }),
  p("bit_slower", 2, { A: ok(6), B: ok(14), C: ok(28) }),
  p("slow_tries", 3, { A: ok(30, 2), B: ok(70, 3), C: ok(115, 4) }),
]);
if (!(a.get("clean_fast")! >= a.get("bit_slower")! && a.get("bit_slower")! > a.get("slow_tries")!)) bad.push("order wrong for same solved");
if (Math.abs(a.get("clean_fast")! - a.get("bit_slower")!) > 8) bad.push("a few minutes apart should be close to a draw");
if (a.get("clean_fast")! - a.get("slow_tries")! < 15) bad.push("clean vs messy should be a clear gap");

// 2. More solved always beats fewer, even if slow and messy
const b = run("More solved beats fewer", [
  p("4_messy", 2, { A: ok(40, 3), B: ok(80, 2), C: ok(100, 2), D: ok(118, 5) }),
  p("3_perfect", 1, { A: ok(3), B: ok(6), C: ok(9) }),
]);
if (!(b.get("4_messy")! > b.get("3_perfect")!)) bad.push("more solved didn't win");

// 3. Wrong tries on an UNSOLVED problem don't hurt
const c = run("Trying an unsolved problem doesn't hurt", [
  p("tried_D_10x", 1, { A: ok(10), B: ok(20), D: no(10) }),
  p("never_tried", 2, { A: ok(10), B: ok(20) }),
]);
if (c.get("tried_D_10x") !== c.get("never_tried")) bad.push("tries on unsolved problems changed the rating");

// 4. Upset: a lower-rated player beating a higher one gains more
const d = run("Upset win is worth more", [
  p("underdog_1200", 1, { A: ok(5), B: ok(15) }, 1200),
  p("favourite_1800", 2, { A: ok(8) }, 1800),
  p("equal_1500a", 3, { A: ok(9) }, 1500),
]);
if (!(d.get("underdog_1200")! >= 30)) bad.push("upset win too small");
if (!(d.get("favourite_1800")! < 0)) bad.push("favourite losing to a weaker player should lose rating");

// 5. New players move faster than veterans, and nobody moves more than K
const e = run("New players move faster", [
  p("new_winner", 1, { A: ok(5), B: ok(10) }, null, 0),
  p("vet_winner", 2, { A: ok(5), B: ok(10) }, 1400, 20),
  p("loser", 3, {}, 1400, 20),
]);
if (!(e.get("new_winner")! > e.get("vet_winner")!)) bad.push("new player didn't move faster");
for (const [u, v] of [...a, ...b, ...c, ...d, ...e]) if (Math.abs(v) > 100) bad.push(`${u} moved more than K`);

// 6. A bigger round with ties
const f = run("8 players, two tied", [
  ...["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"].map((u, i) => p(u, i + 1, Object.fromEntries(["A", "B", "C", "D", "E"].slice(0, 5 - Math.floor(i / 2)).map((l, k) => [l, ok(10 + k * 10 + i)])))),
  p("tie_a", 9, { A: ok(30) }), p("tie_b", 9, { A: ok(30) }),
]);
if (f.get("tie_a") !== f.get("tie_b")) bad.push("identical results got different changes");
const order = ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "tie_a"].map((u) => f.get(u)!);
if (order.some((v, i) => i > 0 && v > order[i - 1])) bad.push("a lower place got more than a higher place (same starting rating)");

console.log(bad.length ? `\n✗ ${bad.join("\n✗ ")}` : "\n✓ rating behaves sensibly");
if (bad.length) process.exit(1);
