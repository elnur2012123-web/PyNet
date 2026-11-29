/** Run: npx tsx scripts/rating/beta2.ts — PyNest Beta Round 2 (from the standings) with the new rating. */
import { computePerformanceRatings, type Cell } from "../../src/lib/arena/rating";
const ok = (minute: number, wrong = 0): Cell => ({ ok: true, wrong, minute });
const no = (wrong: number): Cell => ({ ok: false, wrong, minute: null });
const rows = [
  { userId: "Yahyobek", rank: 1, cells: { A: ok(4), B: ok(6), C: ok(8), D: ok(14), E: ok(23, 1), F: ok(29), G: ok(44), H: ok(47), I: ok(52) }, old: 30 },
  { userId: "Jasurbek", rank: 2, cells: { A: ok(14), B: ok(35), C: ok(38), D: ok(44), H: no(1) }, old: 13 },
  { userId: "Tillo", rank: 3, cells: { A: ok(6, 1), B: ok(10, 1), C: ok(56), D: no(6), F: ok(42, 2) }, old: 11 },
  { userId: "Mohinur", rank: 4, cells: { A: ok(5), B: ok(8), C: no(1), D: no(1), E: ok(30), F: no(1) }, old: -11 },
  { userId: "Ulugbek_132", rank: 5, cells: { A: ok(9), B: ok(21), C: ok(29, 1) }, old: -13 },
  { userId: "Saodatkhan", rank: 6, cells: { A: ok(27, 1) }, old: -30 },
];
const ch = computePerformanceRatings(rows.map((r) => ({ ...r, rating: 1450, rounds: 1 })), 120);
console.log("                old   new");
for (const r of rows) { const c = ch.find((x) => x.user_id === r.userId)!; console.log(`${r.userId.padEnd(14)} ${String(r.old).padStart(4)}  ${String(c.new_rating - c.old_rating).padStart(4)}`); }
