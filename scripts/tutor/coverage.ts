/**
 * Asks PyBuddy Lite many real beginner questions and reports which ones it couldn't answer
 * (off-topic reply, "not sure", "did you mean") or answered with the wrong topic.
 * Run: npx tsx --conditions=react-server scripts/tutor/coverage.ts [--all]
 */
import { localTutorAnswer } from "../../src/lib/tutor/local";
import { withLocale } from "../../src/lib/tutor/i18n";
import { understand } from "../../src/lib/tutor/understand";
import { QUESTIONS } from "./questions";
import type { Locale } from "../../src/i18n/locales";

const FAIL = /(I'm your Python tutor, so I stick|I'm not sure I understood|I want to make sure I answer the right thing|Men Python oʻqituvchingizman|Savolingizni tushunganimga|Toʻgʻri javob berayotganimga|Я ваш репетитор|Я не уверен, что понял|Хочу убедиться)/;
let bad = 0, wrong = 0;
for (const [loc, q, expect] of QUESTIONS) {
  const a = withLocale(loc as Locale, () => localTutorAnswer([{ role: "user", content: understand(q) }], "chat"));
  const head = a.split("\n").find((l) => l.trim())!.slice(0, 90);
  const failed = FAIL.test(a);
  const miss = !failed && expect && !new RegExp(expect, "i").test(a.slice(0, 600));
  if (failed) bad++; else if (miss) wrong++;
  if (failed || miss || process.argv.includes("--all")) console.log(`${failed ? "✗" : miss ? "≠" : "✓"} [${loc}] ${q}  →  ${understand(q).replace(/\n/g, " ")}\n     ${head}`);
}
console.log(`\n${QUESTIONS.length} questions: ${bad} unanswered, ${wrong} wrong topic, ${QUESTIONS.length - bad - wrong} ok`);
