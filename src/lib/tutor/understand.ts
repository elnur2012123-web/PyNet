import { latinToCyrillic } from "@/i18n/translit";
import { GLOSSARY } from "./glossary";
import { HOWTOS } from "./howtos";
import { REFERENCE } from "./reference";

/** English/Python words PyBuddy knows (from its own topics), kept when typed inside an Uzbek sentence. */
const KNOWN = new Set(
  [...GLOSSARY, ...HOWTOS, ...REFERENCE].flatMap((g) => [g.title, ...g.keywords]).join(" ").toLowerCase().match(/[a-z_][a-z0-9_]*/g) ?? [],
);
for (const w of ["python", "pythonda", "and", "or", "not", "in", "is", "def", "class", "self", "json", "csv", "api", "fizzbuzz", "comprehension", "dict", "list", "tuple", "set", "string", "loop", "function", "variable", "array"]) KNOWN.add(w);

/**
 * PyBuddy Lite matches English keywords. This turns a question written in Uzbek (Latin or
 * Cyrillic) or Russian into the English words the engine understands, e.g.
 *   "oʻzgaruvchi nima?"       → "what is variable"
 *   "tushunmadim"             → "I didn't understand"
 *   "что такое список"        → "what is list"
 * Code, error names and Python words already in the message are kept.
 * English messages are returned unchanged.
 */

/** [stems, English]. Uzbek stems are written in Latin with ' for ʻ/ʼ; Cyrillic forms are made automatically. */
const UZ_TERMS: [string[], string][] = [
  [["o'zgaruvchi"], "variable"], [["ro'yxat"], "list"], [["lug'at"], "dictionary"], [["kortej"], "tuple"],
  [["to'plam"], "set"], [["sikl", "tsikl", "takrorla", "aylanib chiq", "aylanish"], "loop"], [["aylantir", "o'tkaz"], "convert"], [["shart"], "if condition"],
  [["funksiya", "funktsiya"], "function"], [["qaytar"], "return"], [["argument"], "argument"], [["parametr"], "parameter"],
  [["satr", "matn"], "string"], [["butun son"], "integer"], [["kasr", "o'nli"], "float"], [["son", "raqam"], "number"],
  [["mantiqiy"], "boolean"], [["fayl"], "file"], [["sinf", "klass"], "class"], [["obyekt", "ob'ekt"], "object"],
  [["metod"], "method"], [["modul"], "module"], [["kutubxona"], "library"], [["istisno"], "exception"],
  [["xato", "xatolik", "bag"], "error"], [["kirit", "kiritish"], "input"], [["chiqar", "chop et", "ekranga"], "print"],
  [["indeks"], "index"], [["kesish", "kesim", "kesma"], "slicing"], [["saral", "tartibla"], "sort"], [["teskari"], "reverse"],
  [["rekursiya"], "recursion"], [["dekorator"], "decorator"], [["generator"], "generator"], [["meros"], "inheritance"],
  [["izoh", "kommentariy"], "comment"], [["operator"], "operator"], [["qoldiq"], "remainder modulus"], [["bo'lish"], "division"],
  [["daraja"], "power"], [["uzunlik", "uzunligi"], "length len"], [["oraliq"], "range"], [["tasodifiy"], "random"],
  [["sanani", "sanasi", "bugungi sana", "vaqt"], "datetime"], [["kalit"], "key"], [["qiymat"], "value"], [["qo'shish", "qo'shib", "qo'shsam", "qo'shaman", "qo'shing", "qo'shadi"], "add append"], [["o'chir"], "remove"],
  [["birlashtir"], "join"], [["ajrat"], "split"], [["almashtir"], "replace"], [["katta harf"], "upper"], [["kichik harf"], "lower"],
  [["chekinish", "otstup"], "indentation"], [["ikki nuqta"], "colon"], [["qo'shtirnoq"], "quotes"], [["f-satr"], "f-string"],
  [["faylni o'qi", "fayldan o'qi", "o'qib ol"], "read"], [["faylga yoz", "yozib qo'y"], "write"], [["sanash", "sanab", "sanay", "sanasa", "nechta"], "count"], [["yig'indi"], "sum"], [["eng katta", "maksimum"], "max"],
  [["eng kichik", "minimum"], "min"], [["yaxlitla"], "round"], [["juft", "toq"], "even odd"], [["algoritm"], "algorithm"],
  [["sintaksis"], "syntax"], [["interpretator"], "interpreter"], [["kompilyator"], "compiler"], [["o'rnat"], "install"],
  [["psevdokod"], "pseudocode"], [["ko'rinish soha"], "scope"], [["inkapsulyatsiya"], "encapsulation"], [["polimorfizm"], "polymorphism"],
  [["tub son", "tub ekan", "tubmi", "tub"], "prime"], [["palindrom"], "palindrome"], [["kalkulyator"], "calculator"],
  [["karra", "ko'paytirish jadval"], "multiplication table"], [["fizzbuzz"], "fizzbuzz"], [["faktorial"], "factorial"],
  [["fibonachchi", "fibonachi", "fibonacci"], "fibonacci"], [["teskari sana", "orqaga sana"], "countdown"], [["parol"], "password"],
  [["o'yin"], "game"], [["o'rtacha"], "average"], [["unli"], "vowels"], [["so'zlarni sana", "so'zlar soni"], "count words"],
  [["juft sonlar", "toq sonlar"], "even numbers"], [["o'rnini almashtir", "almashtiraman", "almashtirish"], "swap"],
  [["oxirgi"], "last"], [["birinchi"], "first"], [["bo'sh joy"], "spaces"], [["bo'shligini", "bo'sh ekan", "bo'shmi"], "empty"],
  [["yangi qatorsiz", "bir qatorda"], "no new line"], [["kut", "kutdir", "to'xtab tur", "pauza"], "sleep wait"],
  [["dasturdan chiq", "dasturni to'xtat", "chiqib ket"], "exit program"], [["cheksiz"], "infinite loop"], [["ichma-ich", "ichki sikl"], "nested loop"],
  [["gacha"], "numbers from 1 to"], [["xona", "xonagacha"], "round decimal"], [["ildiz"], "sqrt"], [["sonlar ro'yxat"], "list of numbers"],
  [["qoldiqsiz bo'lin"], "divisible"], [["raqamlar yig'indi", "raqamlari yig'indi"], "sum of digits"], [["teskari son", "sonni teskari"], "reverse number"],
  [["ikki son", "ikkita son"], "add two numbers"], [["standart qiymat"], "default value"], [["qayerdan boshla", "nimadan boshla", "boshlasam", "boshlay"], "where to start"],
  [["izohlar", "ko'p qatorli izoh"], "multiline comment"], [["kalit bor", "kalit mavjud"], "key exists"],
  [["ekub"], "gcd"], [["ekuk"], "lcm"], [["ikkilik qidiruv", "binar qidiruv"], "binary search"], [["kabisa"], "leap year"], [["anagramma"], "anagram"],
  [["matritsa"], "matrix"], [["ikki o'lchamli"], "2d grid"], [["transponir"], "transpose"], [["boshiga nol", "nollar"], "leading zeros"],
  [["sanalar orasi", "kunlar soni", "necha kun"], "days between dates"], [["stek"], "stack"], [["navbat"], "queue"],
  [["bitta qatorda if", "qisqa if", "ternar"], "ternary one line if"], [["piramida"], "pyramid"], [["shifr", "sezar"], "caesar cipher"],
  [["chastota", "necha marta uchra"], "frequency count each"], [["yuqori", "pastki"], "case"], [["hafta kuni"], "weekday"], [["foiz"], "percentage"],
  [["vergul bilan", "minglik"], "thousands separator"], [["vaqtini o'lcha", "qancha vaqt oladi"], "measure time"], [["ikkilik", "o'nlik"], "binary decimal"],
  [["stek va navbat"], "stack vs queue"], [["nusxa", "nusxala"], "copy"], [["meros"], "inheritance super"],
  [["dasturlash", "dastur"], "programming"], [["kompyuter"], "computer"], [["matematika"], "math"], [["ishga kir", "ish top"], "job"],
];
const RU_TERMS: [string[], string][] = [
  [["переменн"], "variable"], [["списк", "список"], "list"], [["словар"], "dictionary"], [["кортеж"], "tuple"],
  [["множеств"], "set"], [["цикл", "повтор", "перебр", "перебор"], "loop"], [["услови"], "if condition"],
  [["функци"], "function"], [["возвра"], "return"], [["аргумент"], "argument"], [["параметр"], "parameter"],
  [["строк", "текст"], "string"], [["целое", "целых", "целым"], "integer"], [["дробн", "вещественн"], "float"], [["числ"], "number"],
  [["логическ", "булев"], "boolean"], [["файл"], "file"], [["класс"], "class"], [["объект"], "object"], [["метод"], "method"],
  [["модул"], "module"], [["библиотек"], "library"], [["исключени"], "exception"], [["ошибк", "ошибок", "баг"], "error"],
  [["ввод", "ввест", "ввел"], "input"], [["вывод", "вывест", "печат", "напечат"], "print"], [["индекс"], "index"], [["срез"], "slicing"],
  [["сортир", "отсортир"], "sort"], [["перевер", "обратн"], "reverse"], [["рекурси"], "recursion"], [["декоратор"], "decorator"],
  [["генератор"], "generator"], [["наследов"], "inheritance"], [["коммент"], "comment"], [["оператор"], "operator"],
  [["остат"], "remainder modulus"], [["делени", "делит"], "division"], [["степен"], "power"], [["длин"], "length len"],
  [["диапазон"], "range"], [["случайн"], "random"], [["дату", "даты", "дата", "датой", "время", "времени"], "datetime"], [["ключ"], "key"], [["значени"], "value"],
  [["добав"], "add append"], [["удал"], "remove"], [["объедин", "соедин"], "join"], [["раздел", "разби"], "split"],
  [["замен"], "replace"], [["заглавн", "верхн"], "upper"], [["строчн", "нижн"], "lower"], [["отступ"], "indentation"],
  [["двоеточ"], "colon"], [["кавычк"], "quotes"], [["f-строк"], "f-string"], [["чтени", "прочит", "читат"], "read"],
  [["запис"], "write"], [["посчит", "подсчит", "сосчит"], "count"], [["сумм"], "sum"], [["максим", "наибольш", "самое большое"], "max"],
  [["миним", "наименьш", "самое маленькое"], "min"], [["округл"], "round"], [["чётн", "четн", "нечётн", "нечетн"], "even odd"],
  [["алгоритм"], "algorithm"], [["синтаксис"], "syntax"], [["интерпретатор"], "interpreter"], [["компилятор"], "compiler"],
  [["установ"], "install"], [["псевдокод"], "pseudocode"], [["область видимост"], "scope"], [["инкапсуляц"], "encapsulation"],
  [["полиморфизм"], "polymorphism"], [["прост"], "prime"], [["палиндром"], "palindrome"], [["калькулятор"], "calculator"],
  [["таблиц умнож", "таблицу умнож", "умножени"], "multiplication table"], [["факториал"], "factorial"], [["фибоначчи"], "fibonacci"],
  [["обратный отсчёт", "обратный отсчет"], "countdown"], [["парол"], "password"], [["игр"], "game"], [["средн"], "average"],
  [["гласн"], "vowels"], [["посчитать слова", "количество слов", "слова в предложении"], "count words"], [["чётные числа", "четные числа", "нечётные числа"], "even numbers"],
  [["поменять местами", "поменять значения"], "swap"], [["последн"], "last"], [["перв"], "first"], [["пробел"], "spaces"], [["пуст"], "empty"],
  [["без перевода строки", "в одну строку", "на одной строке"], "no new line"], [["пауз", "подожд", "задержк", "ждать"], "sleep wait"],
  [["выйти из программ", "завершить программ", "остановить программ"], "exit program"], [["бесконечн"], "infinite loop"], [["вложенн"], "nested loop"],
  [["корень"], "sqrt"], [["лямбд"], "lambda"], [["генератор списк", "списковое включение"], "list comprehension"], [["по значению"], "sort by value"],
  [["сумма цифр", "сумму цифр"], "sum of digits"], [["перевернуть число"], "reverse number"], [["два числа", "двух чисел"], "add two numbers"],
  [["по умолчанию"], "default value"], [["с чего начать"], "where to start"], [["многострочн"], "multiline comment"], [["ключ есть", "есть ли ключ"], "key exists"],
  [["json"], "json"], [["csv"], "csv"],
  [["нод"], "gcd"], [["нок"], "lcm"], [["бинарн", "двоичный поиск", "двоичного поиска"], "binary search"], [["високосн"], "leap year"], [["анаграмм"], "anagram"],
  [["матриц"], "matrix"], [["двумерн"], "2d grid"], [["транспон"], "transpose"], [["ведущ", "нули"], "leading zeros"], [["стек"], "stack"], [["очеред"], "queue"],
  [["тернарн", "в одну строку if"], "ternary one line if"], [["пирамид"], "pyramid"], [["шифр", "цезар"], "caesar cipher"], [["частот"], "frequency"],
  [["несколько чисел", "числа в одной строке", "в одной строке"], "numbers on one line map int input split"], [["день недели"], "weekday"], [["процент"], "percentage"],
  [["разделител", "запятыми"], "thousands separator"], [["замер", "сколько времени"], "measure time"], [["копи"], "copy"], [["глубок"], "deep copy"], [["программир", "программ"], "programming"], [["математик"], "math"], [["найти работу", "устроиться"], "job"],
];

/** Whole-message intents, checked in order. The English text is what the engine already understands. */
const INTENTS: [RegExp, string][] = [
  // greetings and thanks
  [/^(salom|assalomu|assalom|privet|привет|здравствуй|добрый (день|вечер)|доброе утро|hayrli (kun|tong))/, "hello"],
  [/^(rahmat|raxmat|tashakkur|katta rahmat|спасибо|благодарю)/, "thanks"],
  [/(nima qila olasan|nimalar qila olasan|sen kimsan|qanday yordam ber|что ты умеешь|кто ты|чем (ты )?можешь помочь)/, "what can you do"],
  // follow-ups
  [/(tushunmadim|tushunmayapman|tushunarsiz|tushunolmadim|soddaroq|oddiyroq|sodda qilib|не понял|не понимаю|непонятно|проще|попроще)/, "I didn't understand"],
  [/(yana (bir )?misol|boshqa misol|misol (ber|keltir|ko'rsat)|^misol|ещё пример|еще пример|другой пример|пример(ы)?$|покажи пример|приведи пример)/, "another example"],
  [/^(nega|nima uchun|nimaga|почему|зачем|для чего)\b|nima uchun kerak|nimaga kerak|qachon ishlatiladi|зачем (это|он|она|оно) нужн|когда (это )?использ/, "why would I use this"],
  [/(meni .*sina|test qil|testla|viktorina|проверь меня|протестируй|викторин|тест по)/, "quiz me on"],
  [/(maslahat|ishora|подсказк|намёк|намек)/, "hint"],
  [/(mashq|topshiriq|vazifa ber|masala ber|упражнен|задач|практик)/, "give me practice on"],
  [/(keng tarqalgan xato|qanday xato|xatolardan|частые ошибки|ошибки новичков|типичные ошибки)/, "common mistakes"],
  [/^(batafsil|davom et|yana$|ko'proq|chuqurroq|подробнее|ещё$|еще$|дальше|продолжай|глубже)/, "tell me more"],
  [/^(ha|xo'p|mayli|albatta|да|давай|хорошо|ок|ага)\b[.!]*$/, "yes"],
  [/(ishlamayapti|ishlamadi|ishlamaydi|xato beryapti|xato chiqyapti|xatoni top|tuzat|не работает|не запускается|выдаёт ошибку|выдает ошибку|исправь|найди ошибку)/, "it doesn't work, fix it"],
  [/(tushuntir|izohla|izoh ber|nima qiladi|объясни|растолкуй|что делает)/, "explain"],
  [/0[.,]1\s*\+\s*0[.,]2/, "why is 0.1 + 0.2 not 0.3 float precision"],
  [/(farqi|farq nima|solishtir|разница|отличие|отличается|сравни)/, "difference between"],
  [/(dastur\w* .*(chiq(aman|ish|ib|sam)|to'xtat)|выйти из|выход из программ)/, "exit program"],
  [/(so'z\w* .*sana|so'zlar soni|слов[а]? в предложени|количество слов)/, "count words"],
  [/(qanday|qilib|qilsa bo'ladi|как )/, "how do I"],
  [/(nima\b|nimadir|nima degani|что такое|что это|что значит)/, "what is"],
];

const APOS = /[ʻʼ‘’`´']/g;
const LOOKALIKE: Record<string, string> = { a: "а", c: "с", e: "е", k: "к", m: "м", o: "о", p: "р", t: "т", x: "х", y: "у", };
/** "фактoриал" typed with a Latin o: inside a Cyrillic word, Latin look-alike letters become Cyrillic. */
const fixMixed = (s: string) => s.replace(/[\p{L}]+/gu, (w) => (/[а-яўқғҳ]/.test(w) && /[a-z]/.test(w) ? w.replace(/[aceikmoptxy]/g, (ch) => LOOKALIKE[ch] ?? ch) : w));
const norm = (s: string) => fixMixed(s.toLowerCase()).replace(APOS, "'").replace(/ё/g, "е");
const variants = (stem: string) => {
  const s = stem.replace(/'/g, "ʻ");
  return [stem, norm(latinToCyrillic(s))];
};
const UZ_INDEX = UZ_TERMS.flatMap(([stems, en]) => stems.flatMap((st) => variants(st).map((v) => [v, en] as const)));
const RU_INDEX = RU_TERMS.flatMap(([stems, en]) => stems.map((st) => [norm(st), en] as const));
// Uzbek Cyrillic intents: the Latin patterns above, matched against the message turned to Latin.
const CYR2LAT: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", ъ: "'", ь: "", э: "e", ю: "yu", я: "ya", ў: "o'", қ: "q", ғ: "g'", ҳ: "h" };
const toLatin = (s: string) => s.replace(/[а-яўқғҳ]/g, (ch) => CYR2LAT[ch] ?? ch);
const UZ_CYR_ONLY = /[ўқғҳ]/;

const hasLatinWords = (s: string) => /[a-z]{3,}/i.test(s.replace(/`[^`]*`/g, ""));
/** Uzbek word endings: two or more such words mean the message is Uzbek even without a known keyword. */
const UZ_ENDINGS = /^[a-zʻʼ'‘’]{3,}(lar|lari|larni|ning|dagi|idagi|ni|ga|da|dan|lash|lish|ish|moq|yapti|aman|asiz|ingiz|imiz|mi)$/i;
const looksUzbek = (s: string) => (s.toLowerCase().match(/[a-zʻʼ'‘’]+/g) ?? []).filter((w) => UZ_ENDINGS.test(w)).length >= 2;
const isEnglish = (s: string) => !looksUzbek(s.replace(/```[\s\S]*?```|`[^`]*`/g, " ")) && !/[а-яёўқғҳ]/i.test(s) && !/\b(nima|qanday|qilib|uchun|bilan|emas|kerak|menga|nega|tushun|salom|rahmat|raxmat|misol|mashq|qilaman|qiladi|haqida|qachon|yana|batafsil|ishlamay|sikl|funksiya|satr|xato|maslahat|soddaroq|tushuntir|bitta|ikkita|uchta|qator|farq|orasida|navbat|stek\b|yaxlitla|xona|gacha|aylantir|tekshir|topaman|chiqar|yozaman|sanay|olaman|beraman|ishlat|yasa|qanaqa|qaysi|nechta|bormi|mumkinmi|qilsam|boshla|o'rgan)\w*|[oOgG][ʻ'‘’]/i.test(s.replace(/```[\s\S]*?```|`[^`]*`|(["']).*?\1/g, " "));

/** Quiz answers typed in Cyrillic: А, Б, В, С… → A, B, C */
const CYR_LETTER: Record<string, string> = { а: "A", б: "B", в: "B", с: "C", ц: "C", д: "D", е: "E" };

/** English words for the engine, or the message itself when it is already English. */
export function understand(message: string): string {
  const letter = /^\s*\(?([абвсцде])\)?[.)!]?\s*$/i.exec(message);
  if (letter) return CYR_LETTER[letter[1].toLowerCase()];
  if (!message.trim() || isEnglish(message)) return message;
  // Error messages are read as they are (the engine needs the exact text after the error name).
  if (/\b[A-Z][A-Za-z]*(Error|Exception)\b|Traceback/.test(message)) return message;
  const raw = norm(message);
  const cyrillic = /[а-яўқғҳ]/.test(raw);
  // Cyrillic can be Russian or Uzbek: Russian-only or Uzbek-only letters decide, otherwise both are tried.
  const russian = cyrillic && !UZ_CYR_ONLY.test(raw);
  const uzbek = !cyrillic || !/[ыщё]/.test(raw);
  const latin = toLatin(raw);
  const parts: string[] = [];
  for (const [re, en] of INTENTS) if (re.test(raw) || re.test(latin)) { parts.push(en); if (en === "hello" || en === "thanks") break; }
  const index = [...(russian ? RU_INDEX : []), ...(uzbek ? UZ_INDEX : [])];
  const words = new Set<string>();
  for (const [stem, en] of index) {
    const re = new RegExp(`(^|[^\\p{L}])${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u");
    if (re.test(raw)) en.split(" ").forEach((w) => words.add(w));
  }
  // Python/English words typed in the sentence ("enumerate nima", "что такое json").
  for (const w of message.toLowerCase().match(/[a-z_][a-z0-9_]*/g) ?? []) if (KNOWN.has(w) || (russian && w.length > 1)) words.add(w);
  // Keep code, Python names and error names that were typed as they are.
  const kept = message.match(/```[\s\S]*?```|`[^`]+`|\b[A-Z][A-Za-z]*(?:Error|Exception)\b|\.?[a-z_]+\(\)|\b(?:for|while|if|elif|else|def|class|return|lambda|import|print|input|range|len|list|dict|set|tuple|str|int|float|bool|try|except|break|continue|pass|yield|None|True|False)\b|\d+/g) ?? [];
  // Operators the learner asks about ("= va == farqi", "что значит //").
  const ops = message.replace(/```[\s\S]*?```/g, " ").match(/(?<![\w=!<>*\/%+-])(==|!=|<=|>=|\/\/|\*\*|\+=|-=|[=%<>*\/+-])(?![\w=!<>*\/%+-])/g) ?? [];
  // "satrni roʻyxatga aylantir", "превратить строку в список": keep the direction (string → list).
  const conv = /(\S+?)(?:ni)? (\S+?)(?:ga|ka|qa) (?:qanday )?(?:aylantir|o'tkaz)/.exec(latin) ?? /(?:преврат|преобраз|перевест|конверт)\S* (\S+) в (\S+)/.exec(raw);
  if (conv) {
    const termOf = (w: string) => index.find(([stem]) => w.startsWith(stem))?.[1].split(" ")[0];
    const from = termOf(conv[1]), to = termOf(conv[2]);
    if (from && to) return `how to convert ${from} to ${to}`;
  }
  if (parts.includes("difference between")) {
    const items = [...ops, ...[...words].filter((w) => !["what", "is"].includes(w))];
    if (items.length >= 2) return `difference between ${items[0]} and ${items[1]}`;
  }
  const english = [...parts, ...words, ...ops, ...kept].join(" ").trim();
  if (!english) return message;
  // A message with code keeps its code on its own lines so the code reader still finds it.
  return /```/.test(message) || (!hasLatinWords(message.replace(/[`'ʻʼ]/g, "")) && /\n/.test(message)) ? `${parts.join(" ")}\n${message}` : english;
}
