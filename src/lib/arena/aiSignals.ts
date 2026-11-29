/**
 * Signals that a contest solution may have been written by an AI chatbot rather than by the
 * contestant. None of these proves anything alone — the scanner combines them and only raises a
 * strong flag when several independent kinds of evidence agree. Everything here is pure (no I/O)
 * so it can be tested.
 */

export interface Evidence { points: number; text: string; strong?: boolean }

const lines = (code: string) => code.replace(/\r\n?/g, "\n").split("\n");
const codeLines = (code: string) => lines(code).filter((l) => l.trim());

// ------------------------------------------------------------------ 1. text in the code
/** Leftovers from a chat answer: these essentially never appear in hand-written contest code. */
const CHAT_LEFTOVERS: [RegExp, string][] = [
  [/^\s*```/m, "a Markdown code fence (```) left in the code"],
  [/\b(here('| i)s (the|a|an|my) (complete |full |python |c\+\+ |optimi[sz]ed |updated )?(code|solution|implementation|program|version))\b/i, "the phrase “here is the solution/code”"],
  [/\b(this (code|solution|program|function|approach) (will |works|uses|reads|first|efficiently|solves|computes|handles))/i, "a sentence describing “this code/solution”"],
  [/\b(time complexity|space complexity)\s*[:=]?\s*O\(/i, "a “Time/Space complexity: O(…)” note"],
  [/^\s*(#|\/\/)\s*(approach|explanation|algorithm|intuition|key (idea|insight|observation))\s*:/im, "an “Approach:/Explanation:” comment"],
  [/^\s*(#|\/\/)\s*example usage\b/im, "an “Example usage” comment"],
  [/\b(as an ai|i hope this helps|let me know if|feel free to)\b/i, "chatbot phrasing"],
];

/** Comments that narrate each step ("# Read input", "# Initialize variables") — typical of AI answers. */
const NARRATION = /^\s*(#|\/\/)\s*(step\s*\d+|read(ing)?\s+(the\s+)?(input|number|data|test)|initiali[sz]e|calculate|compute|check (if|whether)|update|iterate|loop (through|over)|return the|store|create (a|an|the)|edge case|base case|output the|print the|handle|helper function|function to|driver code|main function|now |finally,?|first,?|then,?|we )/i;

export function chatLeftovers(code: string): Evidence[] {
  return CHAT_LEFTOVERS.filter(([re]) => re.test(code)).map(([, text]) => ({ points: 30, text: `Contains ${text}.`, strong: true }));
}

// ------------------------------------------------------------------ 2. style
export interface Style {
  lines: number;
  commentRatio: number;     // comment lines / code lines
  narration: number;        // comments that narrate steps
  docstrings: number;
  typeHints: number;        // annotated parameters / return types
  mainGuard: boolean;       // if __name__ == "__main__" or a main() wrapper
  avgName: number;          // average length of names the author chose
  longNames: number;        // chosen names with 8+ characters
  shortNames: number;       // chosen names with 1–2 characters
  fstrings: number;
}

const PY_BUILTIN = new Set("print input int str float list dict set tuple len range sum min max sorted enumerate zip map filter abs open any all round True False None self sys math".split(" "));

export function styleOf(code: string, language = "python"): Style {
  const all = codeLines(code);
  const comment = language === "cpp" ? /^\s*\/\// : /^\s*#/;
  const comments = all.filter((l) => comment.test(l));
  const names = new Set<string>();
  if (language === "cpp") {
    for (const m of code.matchAll(/\b(?:int|long long|long|double|string|bool|char|auto|vector<[^>]+>)\s+([A-Za-z_]\w*)/g)) names.add(m[1]);
  } else {
    for (const m of code.matchAll(/^\s*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(?::[^=]+)?=(?!=)/gm)) m[1].split(",").forEach((n) => names.add(n.trim()));
    for (const m of code.matchAll(/\bfor\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+in\b/g)) m[1].split(",").forEach((n) => names.add(n.trim()));
    for (const m of code.matchAll(/\bdef\s+\w+\s*\(([^)]*)\)/g)) m[1].split(",").forEach((p) => { const n = p.split(/[:=]/)[0].replace(/\*/g, "").trim(); if (n) names.add(n); });
  }
  const chosen = [...names].filter((n) => n && !PY_BUILTIN.has(n) && n !== "_");
  return {
    lines: all.length,
    commentRatio: all.length ? comments.length / all.length : 0,
    narration: comments.filter((l) => NARRATION.test(l)).length,
    docstrings: language === "cpp" ? (code.match(/\/\*\*[\s\S]*?\*\//g) ?? []).length : (code.match(/^\s*(?:def|class)\b[^\n]*:\s*\n\s*("""|''')/gm) ?? []).length + (/^\s*("""|''')/.test(code) ? 1 : 0),
    typeHints: language === "cpp" ? 0 : (code.match(/\bdef\s+\w+\s*\([^)]*:\s*[A-Za-z[]|\)\s*->/g) ?? []).length,
    mainGuard: /if\s+__name__\s*==\s*["']__main__["']/.test(code) || (language === "python" && /^def\s+main\s*\(/m.test(code) && /^main\(\)/m.test(code)),
    avgName: chosen.length ? chosen.reduce((a, n) => a + n.length, 0) / chosen.length : 0,
    longNames: chosen.filter((n) => n.length >= 8).length,
    shortNames: chosen.filter((n) => n.length <= 2).length,
    fstrings: (code.match(/\bf["']/g) ?? []).length,
  };
}

/** How "chatbot-like" the style is, on its own (0–50 points) with the reasons. */
export function styleEvidence(s: Style): Evidence[] {
  if (s.lines < 8) return []; // too short to judge
  const ev: Evidence[] = [];
  if (s.narration >= 3) ev.push({ points: Math.min(18, 6 + s.narration * 2), text: `${s.narration} comments narrate each step (“# Read input”, “# Initialize …”).` });
  else if (s.commentRatio >= 0.3 && s.lines >= 12) ev.push({ points: 8, text: `${Math.round(s.commentRatio * 100)}% of the lines are comments.` });
  if (s.docstrings >= 1) ev.push({ points: Math.min(12, 6 * s.docstrings), text: `${s.docstrings} docstring${s.docstrings > 1 ? "s" : ""} (rare in contest code).` });
  if (s.typeHints >= 1) ev.push({ points: Math.min(10, 5 * s.typeHints), text: `Type hints on ${s.typeHints} function${s.typeHints > 1 ? "s" : ""}.` });
  if (s.mainGuard) ev.push({ points: 4, text: "A main() function / if __name__ == \"__main__\" guard." });
  if (s.longNames >= 4 && s.avgName >= 8) ev.push({ points: 8, text: `Long descriptive names (average ${s.avgName.toFixed(1)} letters, e.g. typical of generated code).` });
  return ev;
}

// ------------------------------------------------------------------ 3. change from the person's own habits
/** Compares a solution with the contestant's earlier code. Needs at least 3 earlier solutions. */
export function styleShift(now: Style, history: Style[]): Evidence[] {
  const past = history.filter((h) => h.lines >= 5);
  if (past.length < 3 || now.lines < 8) return [];
  const median = (xs: number[]) => { const a = [...xs].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
  const ev: Evidence[] = [];
  const pastDoc = past.filter((h) => h.docstrings > 0 || h.typeHints > 0).length;
  if ((now.docstrings > 0 || now.typeHints > 0) && pastDoc === 0) ev.push({ points: 14, text: `Uses docstrings/type hints, which none of their ${past.length} earlier solutions did.` });
  const pastNarr = median(past.map((h) => h.narration));
  if (now.narration >= 3 && pastNarr === 0) ev.push({ points: 12, text: `Narrating comments, while their earlier solutions have almost none.` });
  const pastName = median(past.map((h) => h.avgName));
  if (pastName > 0 && now.avgName >= 7 && now.avgName >= pastName * 2.2) ev.push({ points: 12, text: `Names are much longer than usual for them (${now.avgName.toFixed(1)} vs about ${pastName.toFixed(1)} letters).` });
  const pastMain = past.filter((h) => h.mainGuard).length;
  if (now.mainGuard && pastMain === 0) ev.push({ points: 5, text: "A main() wrapper they never used before." });
  return ev;
}

// ------------------------------------------------------------------ 4. how the code got into the editor
export interface Telemetry { typed: number; pasted: number; pastes: number; lastPaste: number; lastPasteAgoMs: number; awayMs: number; awayCount: number; editMs: number }

/** Paste and tab-switch evidence from the contest editor. */
export function editorEvidence(t: Telemetry | null, codeLength: number): Evidence[] {
  if (!t || codeLength < 150) return [];
  const ev: Evidence[] = [];
  const pastedShare = Math.min(1, t.pasted / Math.max(1, codeLength));
  // A template pasted at the very start is normal; what matters is the code pasted close to submitting.
  const lateBigPaste = t.lastPaste >= Math.max(120, codeLength * 0.5) && t.lastPasteAgoMs < 5 * 60_000;
  if (pastedShare >= 0.6 && t.typed < codeLength * 0.3) {
    ev.push({ points: lateBigPaste ? 28 : 16, text: `About ${Math.round(pastedShare * 100)}% of the code was pasted (${t.pasted} pasted vs ${t.typed} typed characters)${lateBigPaste ? `, the last paste ${Math.round(t.lastPasteAgoMs / 1000)} s before submitting` : ""}.` });
  }
  if (t.awayMs >= 60_000 && (pastedShare >= 0.4 || lateBigPaste)) {
    ev.push({ points: Math.min(20, 8 + Math.round(t.awayMs / 60_000) * 3), text: `Left the contest tab ${t.awayCount} time${t.awayCount === 1 ? "" : "s"} for ${Math.round(t.awayMs / 60_000)} min, then pasted the code.` });
  }
  return ev;
}

/** Far more code than a person types in the time available (only when nothing says it was pasted). */
export function speedEvidence(codeLength: number, minutes: number, pastedKnown: boolean): Evidence[] {
  if (pastedKnown || codeLength < 400 || minutes <= 0) return [];
  const cpm = codeLength / minutes;
  if (cpm < 450) return [];
  return [{ points: cpm >= 900 ? 18 : 10, text: `${codeLength} characters written in ${minutes < 1 ? "under a minute" : `${Math.round(minutes)} min`} since their previous submission (${Math.round(cpm)} characters a minute).` }];
}

// ------------------------------------------------------------------ combine
export interface Verdict { score: number; severity: "low" | "medium" | "high" | null; reasons: string[]; kinds: number }

/**
 * Adds the evidence up. "Kinds" are independent sources (chat text, style, own-history,
 * editor, speed); a high flag needs at least two of them, so one quirk never condemns anyone.
 */
export function combine(groups: Evidence[][], boost: Evidence[] = []): Verdict {
  const used = groups.filter((g) => g.length);
  // Each source counts at most 40 points (60 for chat leftovers, which are near-certain).
  const cap = (g: Evidence[]) => (g.some((e) => e.strong) ? 60 : 40);
  const score = Math.min(100, used.reduce((a, g) => a + Math.min(cap(g), g.reduce((x, e) => x + e.points, 0)), 0) + (used.length ? boost.reduce((a, e) => a + e.points, 0) : 0));
  const strong = used.some((g) => g.some((e) => e.strong));
  let severity: Verdict["severity"] = score >= 75 ? "high" : score >= 50 ? "medium" : score >= 32 ? "low" : null;
  if (severity === "high" && used.length < 2 && !strong) severity = "medium";
  if (severity && used.length === 1 && !strong && score < 50) severity = "low";
  return { score, severity, reasons: [...used.flat(), ...(used.length ? boost : [])].map((e) => e.text), kinds: used.length };
}
