import { localTutorAnswer } from "../../src/lib/tutor/local";
import { withLocale } from "../../src/lib/tutor/i18n";
import { understand } from "../../src/lib/tutor/understand";
import type { Locale } from "../../src/i18n/locales";
// usage: q.ts <locale> "msg1" "msg2" ...   (prints the last answer, first 12 lines)
const [loc, ...msgs] = process.argv.slice(2);
const turns: { role: "user" | "assistant"; content: string }[] = [];
let a = "";
for (const m of msgs) {
  turns.push({ role: "user", content: m });
  a = withLocale(loc as Locale, () => localTutorAnswer(turns.map((t) => (t.role === "user" ? { ...t, content: understand(t.content) } : t)), "chat"));
  turns.push({ role: "assistant", content: a });
}
console.log(`[${loc}] ${msgs.at(-1)} → ${understand(msgs.at(-1)!).replace(/\n/g, " ⏎ ")}\n` + a.split("\n").slice(0, Number(process.env.N ?? 6)).join("\n"));
