/**
 * Copy detection for one problem, using everyone's code: the round's submissions (any verdict)
 * plus every earlier submission of the same problem outside the round (practice, past rounds).
 * Pure (no I/O), so it can be tested.
 */
import { compareInGroup, fingerprint, MIN_TOKENS, type Fingerprint } from "./plagiarism";

export interface CodeSub {
  id: number; user_id: string; problem_id: number; code: string; created_at: string; language: string; verdict: string;
  failed_test?: number | null; contest_id?: number | null; inRound: boolean;
}
export interface CopyMatch {
  sub: CodeSub; other: CodeSub; score: number; containment: number;
  rareShared: string[]; sameWrongAnswer: boolean; common: boolean;
  /** One of the two programs is short: honest people often write short solutions the same way. */
  short: boolean;
  /** How similar two independent solutions of this problem usually are (90th percentile), if known. */
  typical: number | null;
}

/** Programs shorter than this (in tokens) need real proof (unusual names, same wrong answer…). */
export const SHORT_TOKENS = 60;

const SIMILAR_AT = 85, CONTAINED_AT = 90;

// Names everybody uses: sharing them means nothing.
const COMMON = new Set(("ans answer res result results cnt count counter total temp tmp val value values num nums number numbers arr array lst list items item " +
  "data line lines text word words string strs char chars left right low high mid start end begin stop step size length len idx index pos " +
  "flag found done ok best curr current prev last first next node nodes edge edges graph adj dist dp memo cache seen visited queue stack " +
  "solve main test tests case cases query queries input output inp out read write print sum min max mx mn maxi mini maximum minimum " +
  "key keys pair pairs grid row rows col cols matrix board point points score scores price prices name names self other").split(" "));
const PY_WORDS = new Set(("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield " +
  "print input int str float list dict set tuple len range sum min max sorted reversed enumerate zip map filter abs open any all round divmod pow ord chr bin hex " +
  "append extend pop insert remove sort split join strip rstrip lstrip readline readlines get items keys values add update index find replace sys stdin math " +
  "collections deque Counter defaultdict heapq heappush heappop bisect itertools functools lru_cache cache setrecursionlimit").split(" "));
const CPP_WORDS = new Set(("auto bool break case char class const continue default do double else enum false float for if int long namespace return short signed static struct " +
  "switch this true typedef unsigned using void while std cin cout endl vector string map set pair queue stack deque sort reverse push_back size begin end main include bits stdc").split(" "));

/** The names the author picked (variables, functions), lower-cased, without the obvious ones. */
export function chosenNames(code: string, language: string) {
  const words = language === "cpp" ? CPP_WORDS : PY_WORDS;
  const stripped = code.replace(/("""|''')[\s\S]*?\1|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*|\/\/[^\n]*/g, " ");
  const out = new Set<string>();
  for (const m of stripped.matchAll(/[A-Za-z_][A-Za-z_0-9]*/g)) {
    const w = m[0];
    const lw = w.toLowerCase();
    if (w.length < 4 || words.has(w) || COMMON.has(lw)) continue;
    out.add(lw);
  }
  return out;
}

/**
 * Finds, for every contestant's first accepted solution, the earlier code (from anyone, inside
 * or outside the round) it was most likely copied from.
 */
export function findCopies(firstOk: CodeSub[], everyone: CodeSub[]): CopyMatch[] {
  const pool = everyone.filter((s) => s.verdict !== "CE" && s.code.trim());
  const fp = new Map<number, Fingerprint>();
  const fpOf = (s: CodeSub) => { let f = fp.get(s.id); if (!f) { f = fingerprint(s.code, s.language); fp.set(s.id, f); } return f; };

  // How many different people use each 5-gram and each chosen name (boilerplate and common names count less).
  const users = new Set(pool.map((s) => s.user_id));
  const totalUsers = users.size;
  const gramUsers = new Map<string, Set<string>>(), nameUsers = new Map<string, Set<string>>();
  for (const s of pool) {
    for (const g of fpOf(s).grams) (gramUsers.get(g) ?? gramUsers.set(g, new Set()).get(g)!).add(s.user_id);
    for (const n of chosenNames(s.code, s.language)) (nameUsers.get(n) ?? nameUsers.set(n, new Set()).get(n)!).add(s.user_id);
  }
  const df = new Map([...gramUsers].map(([g, u]) => [g, u.size]));
  // "Unusual" = used by very few people: at most 2 in a small group, at most a fifth of a bigger one.
  const rareLimit = totalUsers >= 6 ? Math.max(3, Math.ceil(totalUsers * 0.2)) : 2;
  const rare = (n: string) => totalUsers >= 3 && (nameUsers.get(n)?.size ?? 0) <= rareLimit;

  // Baseline: how similar are DIFFERENT people's solutions of this problem usually? For an easy
  // problem honest solutions can be 90% alike, so only a pair clearly above normal is suspicious.
  const reps = new Map<string, CodeSub>();
  for (const s of pool) if (s.verdict === "OK" && fpOf(s).tokens >= MIN_TOKENS) reps.set(`${s.user_id}:${s.language}`, s);
  const repList = [...reps.values()].slice(-60);
  const baseline: number[] = [];
  for (let i = 0; i < repList.length; i++) for (let j = i + 1; j < repList.length; j++) {
    if (repList[i].user_id === repList[j].user_id || repList[i].language !== repList[j].language) continue;
    const sc = compareInGroup(fpOf(repList[i]), fpOf(repList[j]), df, Math.max(totalUsers, 1)).score;
    // Near-identical pairs may be copies themselves; they mustn't raise the bar for other copies.
    if (sc < 97) baseline.push(sc);
  }
  baseline.sort((x, y) => x - y);
  const typical = baseline.length >= 6 ? baseline[Math.floor(baseline.length * 0.9)] : null;
  // Suspicious only above what's normal for this problem (at least 85, at most 98).
  const threshold = Math.min(98, Math.max(SIMILAR_AT, typical === null ? SIMILAR_AT : typical + 8));

  const matches: CopyMatch[] = [];
  let similarPairs = 0, comparedPairs = 0;
  for (const s of firstOk) {
    const a = fpOf(s);
    if (a.tokens < MIN_TOKENS) continue;
    const myNames = [...chosenNames(s.code, s.language)].filter(rare);
    const best = new Map<string, CopyMatch>();
    for (const o of pool) {
      if (o.user_id === s.user_id || o.language !== s.language || o.created_at >= s.created_at) continue; // a source must exist earlier
      const b = fpOf(o);
      if (b.tokens < MIN_TOKENS) continue;
      const r = compareInGroup(a, b, df, Math.max(totalUsers, 1));
      const otherNames = chosenNames(o.code, o.language);
      const rareShared = myNames.filter((n) => otherNames.has(n));
      const short = Math.min(a.tokens, b.tokens) < SHORT_TOKENS;
      const copied = r.score >= threshold || (!short && r.containment >= Math.max(CONTAINED_AT, threshold) && r.shared >= 25)
        // two or more unusual names in common (at least one distinctive): copied, even if the code was rearranged
        || (rareShared.length >= 2 && rareShared.some((n) => n.length >= 6))
        || (r.score >= 40 && rareShared.length >= 3);
      if (o.inRound) { comparedPairs++; if (r.score >= SIMILAR_AT) similarPairs++; }
      if (!copied) continue;
      const prev = best.get(o.user_id);
      const m: CopyMatch = { sub: s, other: o, score: r.score, containment: r.containment, rareShared, sameWrongAnswer: false, common: false, short, typical };
      if (!prev || m.score + m.rareShared.length * 5 > prev.score + prev.rareShared.length * 5) best.set(o.user_id, m);
    }
    // At most the 2 strongest sources per solution (several people may share one original).
    matches.push(...[...best.values()].sort((x, y) => (y.score + y.rareShared.length * 5) - (x.score + x.rareShared.length * 5)).slice(0, 2));
  }

  // Same wrong answer: both failed the same test with near-identical code (the bug was copied too).
  const wrong = pool.filter((s) => s.inRound && s.verdict === "WA" && (s.failed_test ?? 0) > 1);
  for (const m of matches) {
    const mine = wrong.filter((w) => w.user_id === m.sub.user_id);
    const theirs = wrong.filter((w) => w.user_id === m.other.user_id);
    m.sameWrongAnswer = mine.some((x) => theirs.some((y) => y.failed_test === x.failed_test && compareInGroup(fpOf(x), fpOf(y), df, Math.max(totalUsers, 1)).score >= 80));
  }

  // When most of the round wrote the same thing, it's probably the natural solution.
  // …or when independent solutions of this problem are usually this similar anyway.
  const common = (firstOk.length >= 4 && similarPairs / Math.max(1, comparedPairs) > 0.5) || (typical !== null && typical >= SIMILAR_AT);
  for (const m of matches) m.common = common && m.rareShared.length < 2;
  return matches;
}
