/**
 * Code-similarity for Python solutions.
 * Copies are usually disguised by renaming variables, changing spacing, adding
 * comments or swapping string text, so all of those are normalised away before
 * comparing. What's left is the "shape" of the program.
 */
const KEYWORDS = new Set(("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case " +
  // builtins and common methods keep their names: they are part of the program's shape
  "print input int str float list dict set tuple len range sum min max sorted reversed enumerate zip map filter abs open any all round divmod pow ord chr bin hex " +
  "append extend pop insert remove sort split join strip rstrip lstrip read readline readlines write get items keys values add update count index find replace " +
  "sys stdin stdout buffer math gcd sqrt collections deque Counter defaultdict heapq heappush heappop bisect bisect_left bisect_right itertools functools reduce lru_cache cache").split(" "));

const TOKEN = /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*|[A-Za-z_][A-Za-z_0-9]*|\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?|\*\*=?|\/\/=?|==|!=|<=|>=|->|[-+*/%&|^<>]=?|:=|[()[\]{}:,.;=@~])/g;

const CPP_KEYWORDS = new Set(("auto bool break case char class const constexpr continue default delete do double else enum explicit false float for " +
  "if inline int long namespace new nullptr operator private protected public return short signed sizeof static struct switch template " +
  "this true typedef typename unsigned using void while std cin cout cerr endl getline vector string map set unordered_map unordered_set " +
  "pair make_pair queue priority_queue stack deque array bitset sort reverse min max swap abs lower_bound upper_bound accumulate " +
  "push_back pop_back emplace_back push pop top front back begin end size empty insert erase find count clear first second " +
  "memset fill iota gcd lcm printf scanf ios sync_with_stdio tie").split(" "));
const CPP_TOKEN = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|^[ \t]*#[^\n]*|[A-Za-z_][A-Za-z_0-9]*|\d[\d']*(?:\.\d*)?(?:[eE][+-]?\d+)?[uUlLfF]*|::|->|<<=?|>>=?|\+\+|--|&&|\|\||[-+*/%&|^<>!=]=?|[()[\]{}:,.;?~])/gm;

/** Normalised token list (comments dropped, names → ID, strings → S, numbers → N). */
export function normalize(code: string, language: string = "python"): string[] {
  const out: string[] = [];
  if (language === "cpp") {
    for (const m of code.matchAll(CPP_TOKEN)) {
      const t = m[0];
      if (t.startsWith("//") || t.startsWith("/*") || /^[ \t]*#/.test(t)) continue; // comments, #include / #define lines
      if (t[0] === '"' || t[0] === "'") out.push("S");
      else if (/^\d/.test(t)) out.push("N");
      else if (/^[A-Za-z_]/.test(t)) out.push(CPP_KEYWORDS.has(t) ? t : "ID");
      else out.push(t);
    }
    return out;
  }
  for (const m of code.matchAll(TOKEN)) {
    const t = m[0];
    if (t.startsWith("#")) continue;
    if (t[0] === '"' || t[0] === "'") out.push("S");
    else if (/^\d/.test(t)) out.push("N");
    else if (/^[A-Za-z_]/.test(t)) out.push(KEYWORDS.has(t) ? t : "ID");
    else out.push(t);
  }
  return out;
}

const K = 5;
function grams(tokens: string[]) {
  const s = new Set<string>();
  for (let i = 0; i + K <= tokens.length; i++) s.add(tokens.slice(i, i + K).join(" "));
  return s;
}

export interface Fingerprint { tokens: number; grams: Set<string>; flat: string }
export function fingerprint(code: string, language: string = "python"): Fingerprint {
  const t = normalize(code, language);
  return { tokens: t.length, grams: grams(t), flat: t.join(" ") };
}

/** 0–100. 100 = the same program apart from names, spacing and comments. */
export function similarity(a: Fingerprint, b: Fingerprint) {
  if (a.flat === b.flat) return 100;
  if (!a.grams.size || !b.grams.size) return 0;
  let common = 0;
  for (const g of a.grams) if (b.grams.has(g)) common++;
  return Math.round((100 * common) / (a.grams.size + b.grams.size - common));
}

/** Programs shorter than this are too small to judge (everyone writes `print(a + b)` the same way). */
export const MIN_TOKENS = 30;
export const SIMILAR_AT = 85;

/** How many of a problem's solutions contain each 5-gram (to tell boilerplate from real overlap). */
export function gramFrequency(fps: Fingerprint[]) {
  const df = new Map<string, number>();
  for (const f of fps) for (const g of f.grams) df.set(g, (df.get(g) ?? 0) + 1);
  return df;
}

/**
 * Smarter comparison for one problem's solutions:
 *  - pieces that most solutions share (fast-input templates, the natural loop) are ignored,
 *    and rarer shared pieces count more;
 *  - containment catches a copy padded with junk code: if most of the smaller program
 *    appears inside the bigger one, the padding doesn't hide it.
 * Returns 0–100 for each, plus how many distinctive pieces were shared.
 */
export function compareInGroup(a: Fingerprint, b: Fingerprint, df: Map<string, number>, total: number) {
  if (a.flat === b.flat) return { score: 100, containment: 100, shared: a.grams.size };
  const boiler = (g: string) => total >= 4 && (df.get(g) ?? 0) / total >= 0.6;
  const weight = (g: string) => Math.log(1 + total / Math.max(1, df.get(g) ?? 1));
  let common = 0, wCommon = 0, wA = 0, wB = 0, sizeA = 0, sizeB = 0;
  for (const g of a.grams) if (!boiler(g)) { sizeA++; wA += weight(g); if (b.grams.has(g)) { common++; wCommon += weight(g); } }
  for (const g of b.grams) if (!boiler(g)) { sizeB++; wB += weight(g); }
  if (!sizeA || !sizeB) return { score: 0, containment: 0, shared: 0 };
  const score = Math.round((100 * wCommon) / Math.max(1e-9, wA + wB - wCommon));
  const containment = Math.round((100 * common) / Math.min(sizeA, sizeB));
  return { score, containment, shared: common };
}

/**
 * Which lines of two programs match, ignoring names, spacing, comments and numbers — for showing
 * copied parts side by side. Trivial lines (`else:`, a lone bracket, `print(x)`) don't count.
 */
export function matchingLines(a: string, b: string, language = "python") {
  const shape = (line: string) => normalize(line, language).join(" ");
  const meaningful = (sh: string) => sh.split(" ").length >= 4;
  const linesA = a.split("\n"), linesB = b.split("\n");
  const shapesA = linesA.map(shape), shapesB = linesB.map(shape);
  const inB = new Set(shapesB.filter(meaningful)), inA = new Set(shapesA.filter(meaningful));
  const a2 = shapesA.map((sh) => meaningful(sh) && inB.has(sh));
  const b2 = shapesB.map((sh) => meaningful(sh) && inA.has(sh));
  const count = (xs: boolean[], ls: string[]) => xs.filter(Boolean).length / Math.max(1, ls.filter((l) => l.trim()).length);
  return { a: a2, b: b2, shareA: Math.round(count(a2, linesA) * 100), shareB: Math.round(count(b2, linesB) * 100) };
}
