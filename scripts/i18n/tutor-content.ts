/**
 * Content PyBuddy Lite shows through c(): lists what has no human translation yet.
 * `--todo` writes them to scripts/i18n/content-todo/tutor.json (then translate into
 * content-work/tutor.json and run content-merge.ts tutor).
 */
import { writeFileSync } from "node:fs";
import { MODULES } from "../../src/content/curriculum";
import { PY_ERRORS } from "../../src/content/errors";
import { EXERCISES } from "../../src/content/exercises";
import { GLOSSARY } from "../../src/lib/tutor/glossary";
import { HOWTOS } from "../../src/lib/tutor/howtos";
import { REFERENCE } from "../../src/lib/tutor/reference";
import { EXTRA_ERRORS } from "../../src/lib/tutor/reference/errors-extra";
import { ANALOGY_LIST } from "../../src/lib/tutor/analogies";
import { CONTENT } from "../../src/i18n/content/index";
import { UZ } from "../../src/i18n/dict/uz";
import { proseParagraphs } from "../../src/i18n/paragraphs";

const norm = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[ \t ]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[‘’]/g, "'").trim();
const have = new Set(CONTENT.map((t) => norm(t[0])));
const known = (s: string) => have.has(norm(s)) || Boolean(UZ[s]);
/** Code or a code name, not prose: `len()`, **help() and dir()**, print "Hi", else: */
const codeish = (s: string) => {
  const x = s.trim().replace(/^\*\*|\*\*$/g, "");
  if (/^[^A-Za-z]*$|^`[^`]+`$/.test(x)) return true;
  if (/^[\w.]*\(\)( and [\w.]*\(\))?$|^\.?[\w.]+\(\)( vs\.? \.?[\w.]+\(\))?$/.test(x)) return true;
  const words = x.replace(/(["'`]).*?\1/g, " ").match(/[A-Za-z]{3,}/g) ?? [];
  return words.length < 3 && /["'=():#\/\[\]]/.test(x);
};
const groups: Record<string, string[]> = {};
/** Whole string if it is known; otherwise each prose paragraph that is not known yet. */
const add = (g: string, s?: string | null) => {
  if (!s || !/[A-Za-z]{2}/.test(s) || codeish(s) || known(s)) return;
  for (const p of proseParagraphs(s)) if (!known(p) && !(groups[g] ??= []).includes(p)) groups[g].push(p);
};

for (const m of MODULES) { add("titles", m.title); for (const l of m.lessons) { add("titles", l.title); l.examples.forEach((e) => add("lessons", e.title)); l.mistakes.forEach((x) => { add("lessons", x.why); if (!/\n|[=(]/.test(x.wrong)) { add("lessons", x.wrong); add("lessons", x.right); } }); } }
EXERCISES.forEach((e) => { add("titles", e.title); e.hints.forEach((h) => add("lessons", h)); });
PY_ERRORS.forEach((e) => add("errors", e.summary));
for (const x of Object.values(EXTRA_ERRORS)) { add("tutor", x.meaning); add("tutor", x.fix); }
for (const g of [...GLOSSARY, ...HOWTOS, ...REFERENCE]) { add("tutor", g.title); add("tutor", g.answer); }
for (const a of ANALOGY_LIST) add("tutor", a);

for (const [g, list] of Object.entries(groups)) console.log(g.padEnd(8), list.length, "strings,", list.reduce((a, s) => a + s.length, 0), "chars");
if (process.argv.includes("--todo")) writeFileSync("scripts/i18n/content-todo/tutor.json", JSON.stringify(Object.values(groups).flat(), null, 1));
