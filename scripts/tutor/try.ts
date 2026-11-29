/**
 * Try PyBuddy Lite from the command line in every language, and list any English that was
 * left untranslated. Run: TUTOR_I18N_CHECK=1 npx tsx --conditions=react-server scripts/tutor/try.ts
 */
import { localTutorAnswer } from "../../src/lib/tutor/local";
import { withLocale, missingPhrases } from "../../src/lib/tutor/i18n";
import { understand } from "../../src/lib/tutor/understand";
import type { Locale } from "../../src/i18n/locales";

type Turn = { role: "user" | "assistant"; content: string };
const CHATS: Record<string, string[][]> = {
  en: [["what is a variable?", "I didn't understand", "another example", "why would I use this?"], ["hi"], ["how do I reverse a string?"], ["quiz me on loops", "A", "B"], ["NameError: name 'x' is not defined"], ["what does zip() do"], ["difference between list and tuple"], ["x = 5\nif x = 5:\n    print(x)", "it doesn't work"], ["what's the weather today"]],
  uz: [["oʻzgaruvchi nima?", "tushunmadim", "yana misol", "bu nima uchun kerak?"], ["salom"], ["satrni qanday teskari qilaman?"], ["meni sikllar boʻyicha sinab koʻr", "A", "B"], ["NameError chiqyapti: name 'x' is not defined"], ["zip() nima qiladi"], ["roʻyxat va kortej farqi"], ["x = 5\nif x = 5:\n    print(x)", "ishlamayapti"], ["bugun ob-havo qanday"], ["lugʻat haqida tushuntir", "batafsil", "lugʻatlar boʻyicha mashq ber", "1-savol uchun maslahat"], ["rahmat"], ["nima qila olasan"]],
  "uz-Cyrl": [["ўзгарувчи нима?", "тушунмадим"], ["for сикли қандай ишлайди"], ["функциялар бўйича машқ бер"]],
  ru: [["что такое переменная?", "не понял", "ещё пример", "зачем это нужно?"], ["привет"], ["как перевернуть строку?"], ["проверь меня по циклам", "А", "Б"], ["почему NameError: name 'x' is not defined"], ["что делает zip()"], ["разница между списком и кортежем"], ["x = 5\nif x = 5:\n    print(x)", "не работает"], ["какая сегодня погода"], ["объясни словарь", "подробнее", "дай задачи по словарям", "подсказка к задаче 1"]],
};
const only = process.argv[2];
for (const [loc, chats] of Object.entries(CHATS)) {
  if (only && only !== loc) continue;
  for (const chat of chats) {
    const turns: Turn[] = [];
    for (const q of chat) {
      turns.push({ role: "user", content: q });
      const engineTurns = turns.map((t) => (t.role === "user" ? { ...t, content: understand(t.content) } : t));
      const a = withLocale(loc as Locale, () => localTutorAnswer(engineTurns, "chat"));
      turns.push({ role: "assistant", content: a });
      if (process.env.SHOW) console.log(`\n### [${loc}] ${q}  →  ${understand(q).replace(/\n/g, " ⏎ ")}\n${a}`);
    }
  }
}
const miss = missingPhrases();
console.log(`\n${miss.length} untranslated`);
for (const m of miss.slice(0, 40)) console.log(" -", m.replace(/\n/g, " ⏎ ").slice(0, 160));
