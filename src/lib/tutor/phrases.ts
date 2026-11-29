// PyBuddy Lite sentence templates: [English, Oʻzbekcha (lotin), Русский]. {0}, {1}… are filled in;
// `code` must stay exactly the same. Check with: npx tsx scripts/i18n/tutor-phrases.ts
export const PHRASES: [string, string, string][] = [
 [
  "👉 Full lesson: **{0}** — open it at `/learn/{1}`",
  "👉 Toʻliq dars: **{0}** — uni `/learn/{1}` da oching",
  "👉 Полный урок: **{0}** — откройте его по адресу `/learn/{1}`"
 ],
 [
  "A **comment** — Python ignores it. It's a note for humans.",
  "**Izoh** — Python uni eʼtiborsiz qoldiradi. Bu odamlar uchun yozilgan eslatma.",
  "**Комментарий** — Python его пропускает. Это заметка для людей."
 ],
 [
  "Loads the modules `{0}` so you can use their tools.",
  "`{0}` modullarini yuklaydi, shunda ularning vositalaridan foydalana olasiz.",
  "Подключает модули `{0}`, чтобы вы могли пользоваться их инструментами."
 ],
 [
  "Loads the module `{0}` so you can use its tools.",
  "`{0}` modulini yuklaydi, shunda uning vositalaridan foydalana olasiz.",
  "Подключает модуль `{0}`, чтобы вы могли пользоваться его инструментами."
 ],
 [
  "Its nickname here is `{0}`.",
  "Bu yerda uning qisqa nomi — `{0}`.",
  "Здесь у него короткое имя `{0}`."
 ],
 [
  "Takes `{0}` out of the `{1}` module so you can use it directly.",
  "`{1}` modulidan `{0}` ni olib chiqadi, shunda uni toʻgʻridan-toʻgʻri ishlatishingiz mumkin.",
  "Берёт `{0}` из модуля `{1}`, чтобы им можно было пользоваться напрямую."
 ],
 [
  "Defines a **function** named `{0}` that takes {1}.",
  "`{0}` nomli **funksiya**ni eʼlon qiladi, u {1} ni qabul qiladi.",
  "Объявляет **функцию** с именем `{0}`, которая принимает {1}."
 ],
 [
  "Defines a **function** named `{0}` with no inputs.",
  "`{0}` nomli, hech narsa qabul qilmaydigan **funksiya**ni eʼlon qiladi.",
  "Объявляет **функцию** с именем `{0}` без входных данных."
 ],
 [
  "The indented lines below are its body; they run only when the function is called.",
  "Pastdagi chekinish bilan yozilgan qatorlar uning tanasi; ular faqat funksiya chaqirilganda ishlaydi.",
  "Строки ниже с отступом — её тело; они выполняются только при вызове функции."
 ],
 [
  "Defines a **class** (a blueprint) called `{0}` that inherits from `{1}`.",
  "`{1}` dan meros oladigan `{0}` nomli **sinf** (andoza)ni eʼlon qiladi.",
  "Объявляет **класс** (чертёж) с именем `{0}`, который наследует от `{1}`."
 ],
 [
  "Defines a **class** (a blueprint) called `{0}`.",
  "`{0}` nomli **sinf** (andoza)ni eʼlon qiladi.",
  "Объявляет **класс** (чертёж) с именем `{0}`."
 ],
 [
  "A **for loop**: repeats the indented lines once for each item in `{0}`, storing the current item in `{1}`.",
  "**for sikli**: chekinish bilan yozilgan qatorlarni `{0}` dagi har bir element uchun bir martadan takrorlaydi va joriy elementni `{1}` ga saqlaydi.",
  "**Цикл for**: повторяет строки с отступом по одному разу для каждого элемента в `{0}` и сохраняет текущий элемент в `{1}`."
 ],
 [
  "`range({0})` produces a sequence of numbers (the stop value is not included).",
  "`range({0})` sonlar ketma-ketligini hosil qiladi (toʻxtash qiymati kirmaydi).",
  "`range({0})` создаёт последовательность чисел (конечное значение не включается)."
 ],
 [
  "An endless **while loop** — it runs until a `break` stops it.",
  "Cheksiz **while sikli** — uni `break` toʻxtatmaguncha ishlayveradi.",
  "Бесконечный **цикл while** — он работает, пока его не остановит `break`."
 ],
 [
  "A **while loop**: keeps repeating the indented lines as long as `{0}` is True.",
  "**while sikli**: `{0}` True boʻlib turguncha chekinish bilan yozilgan qatorlarni takrorlayveradi.",
  "**Цикл while**: повторяет строки с отступом, пока `{0}` равно True."
 ],
 [
  "Checks the condition `{0}`. The indented lines run only if it is **True**.",
  "`{0}` shartini tekshiradi. Chekinish bilan yozilgan qatorlar faqat u **True** boʻlsa ishlaydi.",
  "Проверяет условие `{0}`. Строки с отступом выполняются, только если оно **True**."
 ],
 [
  "\"Else if\": checked only when the conditions above were False. Runs its block if `{0}` is True.",
  "«Aks holda, agar»: faqat yuqoridagi shartlar False boʻlganda tekshiriladi. `{0}` True boʻlsa, oʻz blokini bajaradi.",
  "«Иначе если»: проверяется, только когда условия выше были False. Выполняет свой блок, если `{0}` равно True."
 ],
 [
  "Runs its indented block when none of the conditions above were True.",
  "Yuqoridagi shartlarning hech biri True boʻlmaganda, oʻzining chekinish bilan yozilgan blokini bajaradi.",
  "Выполняет свой блок с отступом, когда ни одно из условий выше не было True."
 ],
 [
  "Starts a **try** block: Python attempts the indented code and watches for errors.",
  "**try** blokini boshlaydi: Python chekinish bilan yozilgan kodni bajarib koʻradi va xatolarni kuzatib turadi.",
  "Начинает блок **try**: Python пробует выполнить код с отступом и следит за ошибками."
 ],
 [
  "Runs if a `{0}` happens in the try block.",
  "try blokida `{0}` yuz bersa ishlaydi.",
  "Выполняется, если в блоке try возникает `{0}`."
 ],
 [
  "Runs if any error happens in the try block.",
  "try blokida istalgan xato yuz bersa ishlaydi.",
  "Выполняется, если в блоке try возникает любая ошибка."
 ],
 [
  "The error is stored in `{0}`.",
  "Xato `{0}` ga saqlanadi.",
  "Ошибка сохраняется в `{0}`."
 ],
 [
  "The **finally** block always runs — error or not.",
  "**finally** bloki har doim ishlaydi — xato boʻlsa ham, boʻlmasa ham.",
  "Блок **finally** выполняется всегда — с ошибкой или без."
 ],
 [
  "Opens a file (`open({0})`) and calls it `{1}`. The file is closed automatically when the indented block ends.",
  "Faylni ochadi (`open({0})`) va uni `{1}` deb ataydi. Chekinish bilan yozilgan blok tugashi bilan fayl avtomatik yopiladi.",
  "Открывает файл (`open({0})`) и называет его `{1}`. Файл закрывается автоматически, когда блок с отступом заканчивается."
 ],
 [
  "Sends the value of `{0}` back to whoever called the function, and ends the function.",
  "`{0}` qiymatini funksiyani chaqirgan joyga qaytaradi va funksiyani tugatadi.",
  "Возвращает значение `{0}` туда, откуда вызвали функцию, и завершает функцию."
 ],
 [
  "Ends the function (returns `None`).",
  "Funksiyani tugatadi (`None` qaytaradi).",
  "Завершает функцию (возвращает `None`)."
 ],
 [
  "**break** — leaves the loop immediately.",
  "**break** — sikldan darhol chiqadi.",
  "**break** — сразу выходит из цикла."
 ],
 [
  "**continue** — skips the rest of this loop round and goes to the next one.",
  "**continue** — siklning shu aylanishining qolgan qismini oʻtkazib yuborib, keyingisiga oʻtadi.",
  "**continue** — пропускает остаток этого прохода цикла и переходит к следующему."
 ],
 [
  "**pass** — does nothing; a placeholder where Python requires a line.",
  "**pass** — hech narsa qilmaydi; Python qator talab qilgan joyda oʻrinbosar vazifasini bajaradi.",
  "**pass** — ничего не делает; это заглушка там, где Python требует строку."
 ],
 [
  "Deliberately creates a `{0}` error to stop the program with a message.",
  "Dasturni xabar bilan toʻxtatish uchun ataylab `{0}` xatosini hosil qiladi.",
  "Намеренно создаёт ошибку `{0}`, чтобы остановить программу с сообщением."
 ],
 [
  "Shows `{0}` on the screen.",
  "Ekranga `{0}` ni chiqaradi.",
  "Выводит `{0}` на экран."
 ],
 [
  "Prints an empty line.",
  "Boʻsh qator chiqaradi.",
  "Выводит пустую строку."
 ],
 [
  "The `f` before the quotes makes it an **f-string**: values inside `{ }` are filled in.",
  "Qoʻshtirnoqdan oldingi `f` uni **f-satr**ga aylantiradi: `{ }` ichidagi qiymatlar oʻz joyiga qoʻyiladi.",
  "Буква `f` перед кавычками делает её **f-строкой**: значения внутри `{ }` подставляются."
 ],
 [
  "Asks the user `{0}`, converts the answer to a whole number with `int()`, and stores it in `{1}`.",
  "Foydalanuvchidan `{0}` deb soʻraydi, javobni `int()` bilan butun songa aylantiradi va `{1}` ga saqlaydi.",
  "Спрашивает у пользователя `{0}`, превращает ответ в целое число с помощью `int()` и сохраняет его в `{1}`."
 ],
 [
  "Asks the user for input, converts the answer to a whole number with `int()`, and stores it in `{0}`.",
  "Foydalanuvchidan maʼlumot soʻraydi, javobni `int()` bilan butun songa aylantiradi va `{0}` ga saqlaydi.",
  "Просит пользователя ввести данные, превращает ответ в целое число с помощью `int()` и сохраняет его в `{0}`."
 ],
 [
  "Asks the user `{0}`, converts the answer to a decimal number, and stores it in `{1}`.",
  "Foydalanuvchidan `{0}` deb soʻraydi, javobni oʻnli kasr songa aylantiradi va `{1}` ga saqlaydi.",
  "Спрашивает у пользователя `{0}`, превращает ответ в дробное число и сохраняет его в `{1}`."
 ],
 [
  "Asks the user for input, converts the answer to a decimal number, and stores it in `{0}`.",
  "Foydalanuvchidan maʼlumot soʻraydi, javobni oʻnli kasr songa aylantiradi va `{0}` ga saqlaydi.",
  "Просит пользователя ввести данные, превращает ответ в дробное число и сохраняет его в `{0}`."
 ],
 [
  "Asks the user `{0}` and stores their answer (always text/a string) in `{1}`.",
  "Foydalanuvchidan `{0}` deb soʻraydi va uning javobini (u har doim matn, yaʼni satr boʻladi) `{1}` ga saqlaydi.",
  "Спрашивает у пользователя `{0}` и сохраняет его ответ (это всегда текст, то есть строка) в `{1}`."
 ],
 [
  "Asks the user to type something and stores their answer (always text/a string) in `{0}`.",
  "Foydalanuvchidan biror narsa yozishni soʻraydi va uning javobini (u har doim matn, yaʼni satr boʻladi) `{0}` ga saqlaydi.",
  "Просит пользователя что-нибудь ввести и сохраняет его ответ (это всегда текст, то есть строка) в `{0}`."
 ],
 [
  "Updates `{0}`: it becomes `{1} {2} {3}`.",
  "`{0}` ni yangilaydi: u `{1} {2} {3}` ga teng boʻladi.",
  "Обновляет `{0}`: теперь это `{1} {2} {3}`."
 ],
 [
  "Adds `{0}` to the end of the list `{1}`.",
  "`{0}` ni `{1}` roʻyxatining oxiriga qoʻshadi.",
  "Добавляет `{0}` в конец списка `{1}`."
 ],
 [
  "Inserts ({0}) into the list `{1}`.",
  "`{1}` roʻyxatiga ({0}) ni qoʻyadi.",
  "Вставляет ({0}) в список `{1}`."
 ],
 [
  "Removes the first `{0}` from the list `{1}`.",
  "`{1}` roʻyxatidan birinchi `{0}` ni oʻchiradi.",
  "Удаляет первое `{0}` из списка `{1}`."
 ],
 [
  "Removes (and gives back) an item from the list `{0}`.",
  "`{0}` roʻyxatidan bitta elementni oʻchiradi (va uni qaytaradi).",
  "Удаляет (и возвращает) элемент из списка `{0}`."
 ],
 [
  "Sorts the list `{0}`.",
  "`{0}` roʻyxatini saralaydi.",
  "Сортирует список `{0}`."
 ],
 [
  "Reverses the order of the list `{0}`.",
  "`{0}` roʻyxatining tartibini teskari qiladi.",
  "Переворачивает порядок элементов списка `{0}`."
 ],
 [
  "Adds all items of `{0}` to the list `{1}`.",
  "`{0}` ning barcha elementlarini `{1}` roʻyxatiga qoʻshadi.",
  "Добавляет все элементы `{0}` в список `{1}`."
 ],
 [
  "Empties the list `{0}`.",
  "`{0}` roʻyxatini boʻshatadi.",
  "Очищает список `{0}`."
 ],
 [
  "text / a string",
  "matn / satr",
  "текст / строка"
 ],
 [
  "a whole number",
  "butun son",
  "целое число"
 ],
 [
  "a decimal number",
  "oʻnli kasr son",
  "дробное число"
 ],
 [
  "a list",
  "roʻyxat",
  "список"
 ],
 [
  "a dictionary",
  "lugʻat",
  "словарь"
 ],
 [
  "a set",
  "toʻplam",
  "множество"
 ],
 [
  "a tuple",
  "kortej",
  "кортеж"
 ],
 [
  "a boolean",
  "mantiqiy qiymat",
  "логическое значение"
 ],
 [
  "Stores several values at once: {0} get the values from `{1}`.",
  "Bir nechta qiymatni birdaniga saqlaydi: {0} qiymatlarini `{1}` dan oladi.",
  "Сохраняет сразу несколько значений: {0} получают значения из `{1}`."
 ],
 [
  "Creates/updates the variable `{0}` and stores `{1}` ({2}) in it.",
  "`{0}` oʻzgaruvchisini yaratadi yoki yangilaydi va unga `{1}` ni ({2}) saqlaydi.",
  "Создаёт или обновляет переменную `{0}` и сохраняет в неё `{1}` ({2})."
 ],
 [
  "Creates/updates the variable `{0}` and stores `{1}` in it.",
  "`{0}` oʻzgaruvchisini yaratadi yoki yangilaydi va unga `{1}` ni saqlaydi.",
  "Создаёт или обновляет переменную `{0}` и сохраняет в неё `{1}`."
 ],
 [
  "Calls (runs) the function `{0}` with `{1}`.",
  "`{0}` funksiyasini `{1}` bilan chaqiradi (ishga tushiradi).",
  "Вызывает (запускает) функцию `{0}` с `{1}`."
 ],
 [
  "Calls (runs) the function `{0}`.",
  "`{0}` funksiyasini chaqiradi (ishga tushiradi).",
  "Вызывает (запускает) функцию `{0}`."
 ],
 [
  "Here's what your code does, line by line:",
  "Kodingiz qatorma-qator nima qilishi:",
  "Вот что делает ваш код, строка за строкой:"
 ],
 [
  "Runs this statement.",
  "Bu buyruqni bajaradi.",
  "Выполняет эту инструкцию."
 ],
 [
  "I couldn't find any code in your message. Paste it inside the box and I'll explain it.",
  "Xabaringizda kod topmadim. Uni oynaga joylashtiring, men tushuntirib beraman.",
  "Я не нашёл кода в вашем сообщении. Вставьте его в поле, и я объясню."
 ],
 [
  "**Things to double-check:**",
  "**Qayta tekshirib koʻring:**",
  "**Стоит перепроверить:**"
 ],
 [
  "Tip: paste this into the **Playground** and press Run to see it in action.",
  "Maslahat: buni **Sinov maydoni**ga joylashtiring va natijani koʻrish uchun «Ishga tushirish»ni bosing.",
  "Совет: вставьте это в **Песочницу** и нажмите «Запустить», чтобы увидеть результат."
 ],
 [
  "Line {0}: lines starting with `{1}` must end with a colon `:` (otherwise: SyntaxError).",
  "{0}-qator: `{1}` bilan boshlanadigan qatorlar ikki nuqta `:` bilan tugashi kerak (aks holda SyntaxError chiqadi).",
  "Строка {0}: строки, которые начинаются с `{1}`, должны заканчиваться двоеточием `:` (иначе будет SyntaxError)."
 ],
 [
  "Line {0}: a single `=` stores a value. To **compare**, use `==`.",
  "{0}-qator: bitta `=` qiymatni saqlaydi. **Solishtirish** uchun `==` dan foydalaning.",
  "Строка {0}: один знак `=` сохраняет значение. Чтобы **сравнить**, используйте `==`."
 ],
 [
  "Line {0}: in Python 3, print needs brackets: `print(...)`.",
  "{0}-qator: Python 3 da print qavslarni talab qiladi: `print(...)`.",
  "Строка {0}: в Python 3 у print должны быть скобки: `print(...)`."
 ],
 [
  "Line {0}: Python is case-sensitive — use lowercase `{1}`.",
  "{0}-qator: Python katta-kichik harflarni farqlaydi — kichik harflar bilan `{1}` deb yozing.",
  "Строка {0}: Python различает большие и маленькие буквы — пишите строчными: `{1}`."
 ],
 [
  "Line {0}: Python writes `True`, `False` and `None` with a capital letter (and there is no `null`).",
  "{0}-qator: Python `True`, `False` va `None` ni bosh harf bilan yozadi (`null` esa umuman yoʻq).",
  "Строка {0}: в Python `True`, `False` и `None` пишутся с большой буквы (а `null` вообще нет)."
 ],
 [
  "Line {0}: brackets don't match ({1} opening vs {2} closing).",
  "{0}-qator: qavslar mos kelmayapti ({1} ta ochuvchi va {2} ta yopuvchi).",
  "Строка {0}: скобки не совпадают (открывающих — {1}, закрывающих — {2})."
 ],
 [
  "Line {0}: a double quote `\"` is not closed.",
  "{0}-qator: qoʻshtirnoq `\"` yopilmagan.",
  "Строка {0}: двойная кавычка `\"` не закрыта."
 ],
 [
  "Line {0}: if you're joining text with a number using `+`, convert the number with `str()` or use an f-string — otherwise TypeError.",
  "{0}-qator: agar matnni songa `+` bilan qoʻshayotgan boʻlsangiz, sonni `str()` bilan aylantiring yoki f-satrdan foydalaning — aks holda TypeError chiqadi.",
  "Строка {0}: если вы соединяете текст с числом через `+`, превратите число с помощью `str()` или используйте f-строку — иначе будет TypeError."
 ],
 [
  "Line {0}: lists don't have `{1}()`. Use `.append()` to add, `len(x)` for the length.",
  "{0}-qator: roʻyxatlarda `{1}()` yoʻq. Qoʻshish uchun `.append()` dan, uzunlik uchun `len(x)` dan foydalaning.",
  "Строка {0}: у списков нет `{1}()`. Чтобы добавить элемент, используйте `.append()`, для длины — `len(x)`."
 ],
 [
  "Line {0}: dividing by 0 raises ZeroDivisionError.",
  "{0}-qator: 0 ga boʻlish ZeroDivisionError beradi.",
  "Строка {0}: деление на 0 вызывает ZeroDivisionError."
 ],
 [
  "Line {0}: `while True` with no `break` runs forever (infinite loop).",
  "{0}-qator: `break` boʻlmagan `while True` toʻxtovsiz ishlaydi (cheksiz sikl).",
  "Строка {0}: `while True` без `break` работает бесконечно (бесконечный цикл)."
 ],
 [
  "Line {0}: should be indented (4 spaces) because line {1} ends with a colon — otherwise IndentationError.",
  "{0}-qator: chekinish bilan yozilishi kerak (4 ta boʻsh joy), chunki {1}-qator ikki nuqta bilan tugagan — aks holda IndentationError chiqadi.",
  "Строка {0}: нужен отступ (4 пробела), потому что строка {1} заканчивается двоеточием — иначе будет IndentationError."
 ],
 [
  "Line {0}: mixes tabs and spaces for indentation. Use 4 spaces.",
  "{0}-qator: chekinishda tab va boʻsh joylar aralashib ketgan. 4 ta boʻsh joydan foydalaning.",
  "Строка {0}: в отступе смешаны табуляция и пробелы. Используйте 4 пробела."
 ],
 [
  "Line {0}: `{1}` is used but I can't see where it was created — if it's a typo or created later, you'll get **NameError**.",
  "{0}-qator: `{1}` ishlatilgan, lekin u qayerda yaratilganini koʻrmayapman — agar bu xato yozilgan boʻlsa yoki keyinroq yaratilsa, **NameError** chiqadi.",
  "Строка {0}: `{1}` используется, но я не вижу, где оно создано — если это опечатка или оно создаётся позже, будет **NameError**."
 ],
 [
  "Python doesn't know `{0}`. Check the spelling (capital letters matter), make sure you created `{1}` **before** this line, or add quotes if it's meant to be text: `\"{2}\"`.",
  "Python `{0}` ni bilmaydi. Yozilishini tekshiring (katta-kichik harflar muhim), `{1}` ni shu qatordan **oldin** yaratganingizga ishonch hosil qiling yoki bu matn boʻlishi kerak boʻlsa, qoʻshtirnoqqa oling: `\"{2}\"`.",
  "Python не знает `{0}`. Проверьте написание (большие буквы важны), убедитесь, что вы создали `{1}` **до** этой строки, или возьмите в кавычки, если это должен быть текст: `\"{2}\"`."
 ],
 [
  "You're joining text and a number with `+`. Wrap the number in `str()` — or, easier, use an f-string: `f\"Age: {age}\"`.",
  "Siz matn va sonni `+` bilan qoʻshyapsiz. Sonni `str()` ichiga oling — yoki osonroq yoʻli, f-satrdan foydalaning: `f\"Age: {age}\"`.",
  "Вы соединяете текст и число через `+`. Оберните число в `str()` — или, проще, используйте f-строку: `f\"Age: {age}\"`."
 ],
 [
  "You're doing math with values of different types (often a string from `input()`). Convert with `int()` or `float()` first.",
  "Siz har xil turdagi qiymatlar bilan hisob-kitob qilyapsiz (koʻpincha `input()` dan kelgan satr bilan). Avval `int()` yoki `float()` bilan aylantiring.",
  "Вы выполняете вычисления со значениями разных типов (часто это строка из `input()`). Сначала превратите её с помощью `int()` или `float()`."
 ],
 [
  "`int()` can't turn `'{0}'` into a whole number. Check what was typed, or use `float()` for decimals.",
  "`int()` `'{0}'` ni butun songa aylantira olmaydi. Nima yozilganini tekshiring yoki oʻnli kasrlar uchun `float()` dan foydalaning.",
  "`int()` не может превратить `'{0}'` в целое число. Проверьте, что было введено, или используйте `float()` для дробных чисел."
 ],
 [
  "You asked for a position that doesn't exist. Indexes start at 0 and the last one is `len(...) - 1` (or use `[-1]`).",
  "Siz mavjud boʻlmagan oʻrinni soʻradingiz. Indekslar 0 dan boshlanadi, oxirgisi esa `len(...) - 1` (yoki `[-1]` dan foydalaning).",
  "Вы обратились к позиции, которой нет. Индексы начинаются с 0, а последний — `len(...) - 1` (или используйте `[-1]`)."
 ],
 [
  "That value has no `.{0}`. Check the spelling of the method, and the type of the value (it might be `None`).",
  "Bu qiymatda `.{0}` yoʻq. Metod nomining yozilishini va qiymat turini tekshiring (u `None` boʻlishi mumkin).",
  "У этого значения нет `.{0}`. Проверьте написание метода и тип значения (возможно, это `None`)."
 ],
 [
  "Add a colon `:` at the end of the `if`/`for`/`while`/`def` line.",
  "`if`/`for`/`while`/`def` qatorining oxiriga ikki nuqta `:` qoʻying.",
  "Поставьте двоеточие `:` в конце строки с `if`/`for`/`while`/`def`."
 ],
 [
  "The line after a colon must be indented by 4 spaces.",
  "Ikki nuqtadan keyingi qator 4 ta boʻsh joy bilan chekinib yozilishi kerak.",
  "Строка после двоеточия должна иметь отступ в 4 пробела."
 ],
 [
  "You called a function with fewer arguments than it needs. Compare the call with the `def` line.",
  "Siz funksiyani kerakli argumentlardan kamroq bilan chaqirdingiz. Chaqiruvni `def` qatori bilan solishtiring.",
  "Вы вызвали функцию с меньшим числом аргументов, чем ей нужно. Сравните вызов со строкой `def`."
 ],
 [
  "Check the number you divide by before dividing: `if count != 0:`.",
  "Boʻlishdan oldin boʻluvchi sonni tekshiring: `if count != 0:`.",
  "Перед делением проверьте делитель: `if count != 0:`."
 ],
 [
  "**In your case:**",
  "**Sizning holatingizda:**",
  "**В вашем случае:**"
 ],
 [
  "the problem is on **line {0}**.",
  "muammo **{0}-qator**da.",
  "проблема в **строке {0}**."
 ],
 [
  "**Common causes:**",
  "**Keng tarqalgan sabablar:**",
  "**Частые причины:**"
 ],
 [
  "**Example — broken:**",
  "**Misol — xato:**",
  "**Пример — с ошибкой:**"
 ],
 [
  "**Fixed:**",
  "**Toʻgʻrisi:**",
  "**Исправлено:**"
 ],
 [
  "**How to avoid it:**",
  "**Bunga qanday yoʻl qoʻymaslik kerak:**",
  "**Как этого избежать:**"
 ],
 [
  "👉 More practice: open `/errors/{0}` in the Error Explorer.",
  "👉 Koʻproq mashq: Xatolar qoʻllanmasida `/errors/{0}` ni oching.",
  "👉 Больше практики: откройте `/errors/{0}` в Справочнике ошибок."
 ],
 [
  "**What it means:**",
  "**Bu nimani anglatadi:**",
  "**Что это значит:**"
 ],
 [
  "**How to fix it:**",
  "**Qanday tuzatiladi:**",
  "**Как исправить:**"
 ],
 [
  "The problem is on **line {0}** — look at that line and the one just before it.",
  "Muammo **{0}-qator**da — shu qatorni va undan oldingi qatorni koʻring.",
  "Проблема в **строке {0}** — посмотрите на эту строку и на строку перед ней."
 ],
 [
  "Read the last line of the error: it names the problem. The `line N` part shows where it happened. Check that line and the one before it.",
  "Xatoning oxirgi qatorini oʻqing: unda muammoning nomi yozilgan. `line N` qismi u qayerda yuz berganini koʻrsatadi. Shu qatorni va undan oldingisini tekshiring.",
  "Прочитайте последнюю строку ошибки: в ней названа проблема. Часть `line N` показывает, где она возникла. Проверьте эту строку и строку перед ней."
 ],
 [
  "If you paste your code together with the full error, I can point at the exact problem.",
  "Kodingizni toʻliq xato matni bilan birga joylashtirsangiz, muammo aynan qayerdaligini koʻrsatib bera olaman.",
  "Если вы вставите код вместе с полным текстом ошибки, я покажу, где именно проблема."
 ],
 [
  "**I also noticed in your code:**",
  "**Kodingizda yana shularni koʻrdim:**",
  "**Ещё я заметил в вашем коде:**"
 ],
 [
  "Here are 3 practice questions about **{0}**:",
  "**{0}** boʻyicha 3 ta mashq:",
  "3 задачи по теме **{0}**:"
 ],
 [
  "(example input: `{0}`)",
  "(kiritish misoli: `{0}`)",
  "(пример ввода: `{0}`)"
 ],
 [
  "expected output:",
  "kutilgan natija:",
  "ожидаемый вывод:"
 ],
 [
  "(nothing)",
  "(hech narsa)",
  "(ничего)"
 ],
 [
  "Try them in the **Practice** section of the lesson `/learn/{0}` — it checks your answers automatically. Stuck? Ask me for a **hint** on question 1, 2 or 3.",
  "Ularni `/learn/{0}` darsining **Mashqlar** boʻlimida bajaring — u javoblaringizni avtomatik tekshiradi. Qiynalsangiz, 1, 2 yoki 3-savol uchun mendan **maslahat** soʻrang.",
  "Решайте их в разделе **Практика** урока `/learn/{0}` — там ответы проверяются автоматически. Застряли? Попросите у меня **подсказку** к задаче 1, 2 или 3."
 ],
 [
  "Let's work through **{0}** together — I'll give hints, not the answer. 🙂",
  "Keling, **{0}** masalasini birga bajaramiz — men javobni emas, maslahat beraman. 🙂",
  "Давайте разберём задачу **{0}** вместе — я дам подсказки, а не ответ. 🙂"
 ],
 [
  "**Hint 1:**",
  "**1-maslahat:**",
  "**Подсказка 1:**"
 ],
 [
  "**Hint 2 (only if you're still stuck):**",
  "**2-maslahat (faqat hali ham qiynalsangiz):**",
  "**Подсказка 2 (только если всё ещё не получается):**"
 ],
 [
  "Plan it in small steps: 1) read the input, 2) do the calculation, 3) print exactly the expected output. Press **Run** often to check each step.",
  "Uni kichik qadamlarga boʻling: 1) kiritilgan maʼlumotni oʻqing, 2) hisoblang, 3) aynan kutilgan natijani chiqaring. Har bir qadamni tekshirish uchun «Ishga tushirish»ni tez-tez bosing.",
  "Разбейте задачу на маленькие шаги: 1) прочитайте ввод, 2) сделайте вычисление, 3) выведите ровно то, что ожидается. Чаще нажимайте «Запустить», чтобы проверять каждый шаг."
 ],
 [
  "Good question! Let's compare them one at a time.",
  "Yaxshi savol! Keling, ularni birma-bir solishtiramiz.",
  "Хороший вопрос! Давайте сравним их по очереди."
 ],
 [
  "**What next?** You can reply with:",
  "**Keyin nima?** Shunday deb javob yozishingiz mumkin:",
  "**Что дальше?** Можно ответить так:"
 ],
 [
  "\"explain it simpler\" — if something wasn't clear",
  "«soddaroq tushuntir» — biror narsa tushunarsiz boʻlsa",
  "«объясни проще» — если что-то было непонятно"
 ],
 [
  "\"another example\"",
  "«yana misol»",
  "«ещё пример»"
 ],
 [
  "\"why would I use this?\"",
  "«bu nima uchun kerak?»",
  "«зачем это нужно?»"
 ],
 [
  "\"give me practice on this topic\"",
  "«shu mavzu boʻyicha mashq ber»",
  "«дай задачи по этой теме»"
 ],
 [
  "❌ Wrong:",
  "❌ Xato:",
  "❌ Неправильно:"
 ],
 [
  "✅ Right:",
  "✅ Toʻgʻri:",
  "✅ Правильно:"
 ],
 [
  "**Think of it like this:**",
  "**Buni shunday tasavvur qiling:**",
  "**Представьте это так:**"
 ],
 [
  "**The basic pattern:**",
  "**Asosiy koʻrinishi:**",
  "**Основной шаблон:**"
 ],
 [
  "**Example {0} — {1}:**",
  "**{0}-misol — {1}:**",
  "**Пример {0} — {1}:**"
 ],
 [
  "**Where you'll see this in real life:**",
  "**Buni hayotda qayerda uchratasiz:**",
  "**Где это встречается в жизни:**"
 ],
 [
  "**A mistake almost everyone makes at first:**",
  "**Deyarli hamma boshida qiladigan xato:**",
  "**Ошибка, которую поначалу делают почти все:**"
 ],
 [
  "**Try it yourself** — paste this into the Playground, run it, then change something and run it again:",
  "**Oʻzingiz sinab koʻring** — buni Sinov maydoniga joylashtiring, ishga tushiring, keyin biror narsani oʻzgartirib, yana ishga tushiring:",
  "**Попробуйте сами** — вставьте это в Песочницу, запустите, потом что-нибудь измените и запустите снова:"
 ],
 [
  "Module: {0}",
  "Modul: {0}",
  "Модуль: {0}"
 ],
 [
  "No problem — let's slow down and go step by step through **{0}**. 🙂",
  "Hech qisi yoʻq — keling, sekinlashamiz va **{0}** mavzusini qadamma-qadam koʻrib chiqamiz. 🙂",
  "Ничего страшного — давайте помедленнее и разберём тему **{0}** шаг за шагом. 🙂"
 ],
 [
  "**Picture it like this:**",
  "**Buni shunday tasavvur qiling:**",
  "**Представьте это так:**"
 ],
 [
  "**The idea in small steps:**",
  "**Gʻoya kichik qadamlarda:**",
  "**Идея по маленьким шагам:**"
 ],
 [
  "**Now a tiny example, one line at a time:**",
  "**Endi kichkina misol, qatorma-qator:**",
  "**Теперь маленький пример, строка за строкой:**"
 ],
 [
  "**What you'll see:**",
  "**Nimani koʻrasiz:**",
  "**Что вы увидите:**"
 ],
 [
  "**In one sentence:**",
  "**Bir gap bilan aytganda:**",
  "**Если одним предложением:**"
 ],
 [
  "Still fuzzy? Tell me **which word or line** confuses you (for example \"what does the `=` do here?\") and I'll explain just that part.",
  "Hali ham tushunarsizmi? Qaysi **soʻz yoki qator** sizni chalkashtirayotganini ayting (masalan, «bu yerda `=` nima qiladi?»), men aynan shu qismini tushuntiraman.",
  "Всё ещё непонятно? Скажите, **какое слово или строка** вас смущает (например, «что здесь делает `=`?»), и я объясню именно эту часть."
 ],
 [
  "Let's go deeper into **{0}**.",
  "Keling, **{0}** mavzusini chuqurroq oʻrganamiz.",
  "Давайте глубже разберём тему **{0}**."
 ],
 [
  "**Common mistakes to watch for:**",
  "**Ehtiyot boʻlish kerak boʻlgan keng tarqalgan xatolar:**",
  "**Частые ошибки, которых стоит остерегаться:**"
 ],
 [
  "**What comes next:** after this, learners usually study **{0}** (`/learn/{1}`).",
  "**Keyin nima oʻrganiladi:** bundan keyin odatda **{0}** oʻrganiladi (`/learn/{1}`).",
  "**Что дальше:** после этого обычно изучают тему **{0}** (`/learn/{1}`)."
 ],
 [
  "Here are more examples of **{0}** — run each one and look at the output.",
  "**{0}** mavzusiga yana misollar — har birini ishga tushirib, natijasiga qarang.",
  "Ещё примеры по теме **{0}** — запустите каждый и посмотрите на результат."
 ],
 [
  "**And one to play with:**",
  "**Va mana bu bilan oʻynab koʻring:**",
  "**И один, чтобы поиграть:**"
 ],
 [
  "Change a value, run it again, and see what changes — that's the fastest way to learn.",
  "Biror qiymatni oʻzgartiring, yana ishga tushiring va nima oʻzgarganini koʻring — oʻrganishning eng tez yoʻli shu.",
  "Измените значение, запустите снова и посмотрите, что поменялось, — это самый быстрый способ учиться."
 ],
 [
  "Good question — knowing **why** makes it stick. Here's why **{0}** matters:",
  "Yaxshi savol — **nima uchun** ekanini bilsangiz, yaxshiroq eslab qolasiz. **{0}** mana shuning uchun muhim:",
  "Хороший вопрос — когда знаешь, **зачем**, лучше запоминается. Вот почему тема **{0}** важна:"
 ],
 [
  "Without it, you'd have to repeat yourself, write much longer code, or your program would break in situations it doesn't expect.",
  "Busiz bir narsani qayta-qayta yozishingiz, ancha uzun kod yozishingiz kerak boʻlardi yoki dasturingiz kutilmagan vaziyatlarda buzilib qolardi.",
  "Без этого вам пришлось бы повторяться, писать гораздо более длинный код, или программа ломалась бы в неожиданных ситуациях."
 ],
 [
  "It also helps you avoid problems like this:",
  "U shunday muammolardan ham saqlaydi:",
  "Это также помогает избежать таких проблем:"
 ],
 [
  "Here's some practice on **{0}**. Try each one before looking anything up:",
  "**{0}** boʻyicha mashqlar. Hech narsaga qaramasdan, har birini oʻzingiz bajarib koʻring:",
  "Задачи по теме **{0}**. Попробуйте решить каждую, ничего не подглядывая:"
 ],
 [
  "Example input:",
  "Kiritish misoli:",
  "Пример ввода:"
 ],
 [
  "Expected output:",
  "Kutilgan natija:",
  "Ожидаемый вывод:"
 ],
 [
  "**Quick check {0}:**",
  "**Tezkor tekshiruv {0}:**",
  "**Быстрая проверка {0}:**"
 ],
 [
  "The practice tasks are checked automatically in the lesson: `/learn/{0}`. Stuck on one? Say **\"hint for question 1\"**.",
  "Mashqlar darsda avtomatik tekshiriladi: `/learn/{0}`. Birortasida qiynalsangiz, **«1-savol uchun maslahat»** deb yozing.",
  "Задачи проверяются автоматически в уроке: `/learn/{0}`. Застряли на какой-то? Напишите **«подсказка к задаче 1»**."
 ],
 [
  "**Hint for question {0}:**",
  "**{0}-savol uchun maslahat:**",
  "**Подсказка к задаче {0}:**"
 ],
 [
  "Try it now. If it still doesn't work, paste your code here and I'll check it with you.",
  "Hozir sinab koʻring. Baribir ishlamasa, kodingizni shu yerga joylashtiring, birga tekshiramiz.",
  "Попробуйте сейчас. Если всё равно не работает, вставьте сюда свой код, и мы проверим его вместе."
 ],
 [
  "I'm your Python tutor, so I stick to **Python and programming** — that's where I can really help. 🐍\n\nHere are some things you can ask me:\n- \"What is a variable?\"\n- \"How does a for loop work?\"\n- \"Why do I get NameError?\"\n- \"How do I reverse a string?\"\n- Paste your code and ask \"explain this\" or \"why doesn't this work?\"\n- \"Give me practice questions about lists\"",
  "Men Python oʻqituvchingizman, shuning uchun faqat **Python va dasturlash** haqida gaplashaman — aynan shu sohada sizga haqiqatan yordam bera olaman. 🐍\n\nMendan mana bularni soʻrashingiz mumkin:\n- «Oʻzgaruvchi nima?»\n- «for sikli qanday ishlaydi?»\n- «Nega NameError chiqyapti?»\n- «Satrni qanday teskari qilaman?»\n- Kodingizni joylashtirib, «buni tushuntir» yoki «nega bu ishlamayapti?» deb soʻrang\n- «Roʻyxatlar boʻyicha mashq ber»",
  "Я ваш репетитор по Python, поэтому говорю только о **Python и программировании** — здесь я действительно могу помочь. 🐍\n\nВот что можно у меня спросить:\n- «Что такое переменная?»\n- «Как работает цикл for?»\n- «Почему появляется NameError?»\n- «Как перевернуть строку?»\n- Вставьте код и спросите «объясни это» или «почему это не работает?»\n- «Дай задачи по спискам»"
 ],
 [
  "I'm **PyBuddy**, your Python tutor. Here's how I can help:\n\n- **Explain any topic** — \"what is a dictionary?\", \"how does `range()` work?\"\n- **Go at your pace** — say \"I didn't understand\" or \"explain it simpler\" and I'll slow down; say \"another example\" or \"more\" to go deeper\n- **Read your errors** — paste the error message and I'll tell you what it means and how to fix it\n- **Read your code** — paste it and I'll explain it line by line, or say \"it doesn't work\" and I'll look for bugs\n- **How-to questions** — \"how do I sort a list?\", \"how do I read a file?\"\n- **Practice** — \"give me practice on loops\", and I'll give hints instead of answers\n\nWhat would you like to learn first?",
  "Men **PyBuddy**, sizning Python oʻqituvchingizman. Mana qanday yordam bera olaman:\n\n- **Istalgan mavzuni tushuntiraman** — «lugʻat nima?», «`range()` qanday ishlaydi?»\n- **Sizning surʼatingizda** — «tushunmadim» yoki «soddaroq tushuntir» desangiz, sekinlashaman; «yana misol» yoki «batafsil» desangiz, chuqurroq tushuntiraman\n- **Xatolaringizni oʻqiyman** — xato xabarini joylashtiring, men uning maʼnosini va qanday tuzatishni aytaman\n- **Kodingizni oʻqiyman** — uni joylashtiring, men qatorma-qator tushuntiraman yoki «ishlamayapti» desangiz, xatoni qidiraman\n- **«Qanday qilaman?» savollari** — «roʻyxatni qanday saralayman?», «faylni qanday oʻqiyman?»\n- **Mashq** — «sikllar boʻyicha mashq ber» deng, men javob emas, maslahat beraman\n\nNimani oʻrganishdan boshlaymiz?",
  "Я **PyBuddy**, ваш репетитор по Python. Вот чем я могу помочь:\n\n- **Объясню любую тему** — «что такое словарь?», «как работает `range()`?»\n- **В вашем темпе** — скажите «не понял» или «объясни проще», и я замедлюсь; скажите «ещё пример» или «подробнее», чтобы пойти глубже\n- **Прочитаю ваши ошибки** — вставьте сообщение об ошибке, и я объясню, что оно значит и как это исправить\n- **Прочитаю ваш код** — вставьте его, и я объясню его строка за строкой, а если скажете «не работает», поищу ошибки\n- **Вопросы «как сделать»** — «как отсортировать список?», «как прочитать файл?»\n- **Практика** — скажите «дай задачи по циклам», и я буду давать подсказки, а не ответы\n\nС чего начнём?"
 ],
 [
  "Use descriptive variable names (`total_price` instead of `t`) — your future self will thank you.",
  "Oʻzgaruvchilarga tushunarli nom bering (`t` oʻrniga `total_price`) — keyinchalik oʻzingiz rahmat aytasiz.",
  "Давайте переменным понятные имена (`total_price` вместо `t`) — потом сами себе скажете спасибо."
 ],
 [
  "Joining text with `+ str(...)` works, but an f-string is cleaner: `f\"Total: {total}\"`.",
  "Matnni `+ str(...)` bilan qoʻshish ishlaydi, lekin f-satr tozaroq: `f\"Total: {total}\"`.",
  "Соединять текст через `+ str(...)` можно, но f-строка понятнее: `f\"Total: {total}\"`."
 ],
 [
  "`for i in range(len(items))` can usually be `for item in items` (or `enumerate(items)` if you need the index).",
  "`for i in range(len(items))` ni odatda `for item in items` deb yozish mumkin (indeks kerak boʻlsa, `enumerate(items)`).",
  "`for i in range(len(items))` обычно можно заменить на `for item in items` (или `enumerate(items)`, если нужен индекс)."
 ],
 [
  "You can write `if done:` instead of `if done == True:`.",
  "`if done == True:` oʻrniga `if done:` deb yozishingiz mumkin.",
  "Вместо `if done == True:` можно писать `if done:`."
 ],
 [
  "Add a short comment above tricky parts to explain *why* the code does something.",
  "Murakkab joylar ustiga kod nima *uchun* shunday qilishini tushuntiruvchi qisqa izoh yozing.",
  "Добавьте короткий комментарий над сложными местами и объясните, *зачем* код это делает."
 ],
 [
  "Catch a specific error (`except ValueError:`) instead of a bare `except:` so real bugs aren't hidden.",
  "Oddiy `except:` oʻrniga aniq xatoni ushlang (`except ValueError:`), shunda haqiqiy xatolar yashirinib qolmaydi.",
  "Ловите конкретную ошибку (`except ValueError:`), а не пустой `except:`, чтобы не скрывать настоящие ошибки."
 ],
 [
  "Use `with open(...) as f:` so the file closes automatically.",
  "Fayl avtomatik yopilishi uchun `with open(...) as f:` dan foydalaning.",
  "Используйте `with open(...) as f:`, чтобы файл закрывался автоматически."
 ],
 [
  "**Quiz: {0}** — question {1} of {2}",
  "**Test: {0}** — {1}-savol, jami {2} ta",
  "**Тест: {0}** — вопрос {1} из {2}"
 ],
 [
  "Reply with **{0}**.",
  "Harflardan birini yozib javob bering: **{0}**.",
  "Ответьте одной буквой: **{0}**."
 ],
 [
  "Let's see what you remember about **{0}**. No pressure — wrong answers are how you learn. 🙂",
  "Keling, **{0}** mavzusidan nimalarni eslab qolganingizni koʻramiz. Hayajonlanmang — notoʻgʻri javoblar ham oʻrgatadi. 🙂",
  "Давайте посмотрим, что вы помните по теме **{0}**. Не волнуйтесь — на ошибках учатся. 🙂"
 ],
 [
  "**Correct!**",
  "**Toʻgʻri!**",
  "**Верно!**"
 ],
 [
  "**Not quite** — the answer is **{0}) {1}**.",
  "**Unchalik emas** — toʻgʻri javob: **{0}) {1}**.",
  "**Не совсем** — правильный ответ: **{0}) {1}**."
 ],
 [
  "Perfect score! 🏆",
  "Aʼlo natija! 🏆",
  "Отличный результат! 🏆"
 ],
 [
  "Nice work! 👏",
  "Barakalla! 👏",
  "Хорошая работа! 👏"
 ],
 [
  "Good effort — let's review it together.",
  "Yaxshi harakat — keling, birga takrorlaymiz.",
  "Хорошая попытка — давайте повторим вместе."
 ],
 [
  "**You got {0} out of {1}** ({2}%).",
  "**{1} tadan {0} tasini topdingiz** ({2}%).",
  "**Правильных ответов: {0} из {1}** ({2}%)."
 ],
 [
  "Want me to explain **{0}** again in a simpler way? Just say \"explain it simpler\".",
  "**{0}** mavzusini soddaroq qilib qayta tushuntiraymi? Shunchaki «soddaroq tushuntir» deb yozing.",
  "Объяснить тему **{0}** ещё раз, попроще? Просто напишите «объясни проще»."
 ],
 [
  "Ready for the full module quiz? It's at `/quizzes/{0}` and gives you XP. Or say \"quiz me\" again for another round.",
  "Modul boʻyicha toʻliq testga tayyormisiz? U `/quizzes/{0}` da va XP beradi. Yoki yana bir bor «meni sinab koʻr» deb yozing.",
  "Готовы к полному тесту по модулю? Он находится в `/quizzes/{0}` и даёт XP. Или снова напишите «проверь меня», чтобы пройти ещё один раунд."
 ],
 [
  "Lesson: `/learn/{0}`",
  "Dars: `/learn/{0}`",
  "Урок: `/learn/{0}`"
 ],
 [
  "Hi! 👋 I'm **PyBuddy**, your Python tutor.",
  "Salom! 👋 Men **PyBuddy**, sizning Python oʻqituvchingizman.",
  "Привет! 👋 Я **PyBuddy**, ваш репетитор по Python."
 ],
 [
  "You can ask me about any Python topic, paste an error message, or paste your code and I'll walk through it with you. If anything I say isn't clear, just tell me \"I didn't understand\" and I'll explain it another way.",
  "Mendan Python boʻyicha istalgan mavzuni soʻrashingiz, xato xabarini yoki kodingizni joylashtirishingiz mumkin — men uni siz bilan birga koʻrib chiqaman. Aytganlarimdan biror narsa tushunarsiz boʻlsa, shunchaki «tushunmadim» deng, men boshqacha tushuntiraman.",
  "Спрашивайте меня о любой теме Python, вставляйте сообщения об ошибках или свой код — я разберу его вместе с вами. Если что-то из сказанного мной непонятно, просто напишите «не понял», и я объясню по-другому."
 ],
 [
  "What are you learning right now?",
  "Hozir nimani oʻrganyapsiz?",
  "Что вы сейчас изучаете?"
 ],
 [
  "You're welcome! 😊 Keep going — every bug you fix makes you a better programmer. Ask me anything else whenever you're ready.",
  "Arzimaydi! 😊 Davom eting — tuzatgan har bir xatoingiz sizni yaxshiroq dasturchi qiladi. Tayyor boʻlganingizda yana istalgan narsani soʻrang.",
  "Пожалуйста! 😊 Продолжайте — каждая исправленная ошибка делает вас лучше как программиста. Спрашивайте что угодно, когда будете готовы."
 ],
 [
  "Sure! Which topic should I quiz you on? For example: \"quiz me on loops\", \"quiz me on strings\" or \"quiz me on functions\".",
  "Albatta! Qaysi mavzu boʻyicha sinab koʻray? Masalan: «meni sikllar boʻyicha sinab koʻr», «meni satrlar boʻyicha sinab koʻr» yoki «meni funksiyalar boʻyicha sinab koʻr».",
  "Конечно! По какой теме вас проверить? Например: «проверь меня по циклам», «проверь меня по строкам» или «проверь меня по функциям»."
 ],
 [
  "I went through your code carefully. Here's what looks wrong:",
  "Kodingizni diqqat bilan koʻrib chiqdim. Mana nimalar notoʻgʻri koʻrinadi:",
  "Я внимательно просмотрел ваш код. Вот что выглядит неправильно:"
 ],
 [
  "Fix them **one at a time** and press **Run** after each fix — that way you'll know exactly which change helped.",
  "Ularni **birma-bir** tuzating va har bir tuzatishdan keyin «Ishga tushirish»ni bosing — shunda aynan qaysi oʻzgarish yordam berganini bilasiz.",
  "Исправляйте **по одному** и после каждого исправления нажимайте «Запустить» — так вы точно узнаете, какое изменение помогло."
 ],
 [
  "If there's still an error, paste the **full error message** (especially the last line) and I'll explain it.",
  "Agar xato hali ham boʻlsa, **xato matnini toʻliq** (ayniqsa oxirgi qatorini) joylashtiring, men uni tushuntiraman.",
  "Если ошибка осталась, вставьте **полный текст ошибки** (особенно последнюю строку), и я его объясню."
 ],
 [
  "I read your code line by line and couldn't spot an obvious mistake. 🔍",
  "Kodingizni qatorma-qator oʻqib chiqdim va aniq xato topmadim. 🔍",
  "Я прочитал ваш код строка за строкой и не нашёл явной ошибки. 🔍"
 ],
 [
  "To find it together:",
  "Keling, birga topamiz:",
  "Давайте найдём её вместе:"
 ],
 [
  "Run it and paste the **exact error message** here, if there is one.",
  "Uni ishga tushiring va agar xato chiqsa, **aniq xato matnini** shu yerga joylashtiring.",
  "Запустите код и, если появится ошибка, вставьте сюда **точный текст ошибки**."
 ],
 [
  "If there's no error but the result is wrong, tell me what you **expected** and what you **got**.",
  "Xato yoʻq, lekin natija notoʻgʻri boʻlsa, nimani **kutganingiz**ni va nima **chiqqanini** ayting.",
  "Если ошибки нет, но результат неправильный, напишите, что вы **ожидали** и что **получили**."
 ],
 [
  "Add `print()` lines to see the values of your variables at each step — most bugs show up immediately that way.",
  "Har bir qadamda oʻzgaruvchilaringiz qiymatini koʻrish uchun `print()` qatorlarini qoʻshing — koʻpchilik xatolar shu zahoti koʻrinib qoladi.",
  "Добавьте строки с `print()`, чтобы видеть значения переменных на каждом шаге, — большинство ошибок сразу становятся видны."
 ],
 [
  "Here's what your code does, so you can compare it with what you intended:",
  "Mana kodingiz nima qiladi — buni oʻzingiz moʻljallagan narsa bilan solishtirishingiz mumkin:",
  "Вот что делает ваш код — сравните это с тем, что вы задумали:"
 ],
 [
  "**Ways to make it even better:**",
  "**Uni yanada yaxshilash yoʻllari:**",
  "**Как сделать ещё лучше:**"
 ],
 [
  "**Style:** this already looks clean and readable — nice work! ✨",
  "**Uslub:** kod allaqachon toza va oʻqishga qulay — barakalla! ✨",
  "**Стиль:** код уже выглядит чистым и понятным — отличная работа! ✨"
 ],
 [
  "Here are the mistakes beginners make most often with **{0}**:",
  "Yangi boshlovchilar **{0}** mavzusida eng koʻp qiladigan xatolar:",
  "Самые частые ошибки новичков по теме **{0}**:"
 ],
 [
  "No worries! Tell me **which topic** you'd like me to explain more simply — for example \"variables\", \"for loops\" or \"functions\" — and I'll take it step by step.",
  "Hech gap emas! Qaysi **mavzuni** soddaroq tushuntirishimni ayting — masalan, «oʻzgaruvchilar», «for sikllari» yoki «funksiyalar» — men uni qadamma-qadam tushuntiraman.",
  "Ничего страшного! Скажите, **какую тему** объяснить проще — например, «переменные», «циклы for» или «функции», — и я разберу её шаг за шагом."
 ],
 [
  "**Learn more:** the lesson **{0}** covers this with practice — `/learn/{1}`",
  "**Batafsil:** bu mavzu **{0}** darsida mashqlar bilan oʻtilgan — `/learn/{1}`",
  "**Подробнее:** эта тема с практикой разобрана в уроке **{0}** — `/learn/{1}`"
 ],
 [
  "I want to make sure I answer the right thing. 🤔 Did you mean one of these?",
  "Toʻgʻri javob berayotganimga ishonch hosil qilmoqchiman. 🤔 Shulardan birini nazarda tutdingizmi?",
  "Хочу убедиться, что отвечаю на нужный вопрос. 🤔 Вы имели в виду что-то из этого?"
 ],
 [
  "ask me \"explain {0}\"",
  "mendan «{0}ni tushuntir» deb soʻrang",
  "спросите меня «объясни {0}»"
 ],
 [
  "Or rephrase your question with the Python word you're curious about (for example \"how does a while loop stop?\").",
  "Yoki savolingizni sizni qiziqtirgan Python soʻzi bilan qayta yozing (masalan, «while sikli qanday toʻxtaydi?»).",
  "Или переформулируйте вопрос со словом из Python, которое вас интересует (например, «как останавливается цикл while?»)."
 ],
 [
  "I'm not sure I understood that question. Could you rephrase it with the Python word you're asking about? For example: \"what is a list\", \"how do I use input()\", or paste your code and I'll take a look.",
  "Savolingizni tushunganimga ishonchim komil emas. Uni oʻzingiz soʻrayotgan Python soʻzi bilan qayta yoza olasizmi? Masalan: «roʻyxat nima», «input() dan qanday foydalanaman» yoki kodingizni joylashtiring, men koʻrib chiqaman.",
  "Я не уверен, что понял вопрос. Можете переформулировать его со словом из Python, о котором спрашиваете? Например: «что такое список», «как пользоваться input()» — или вставьте свой код, и я посмотрю."
 ],
 [
  "**Another example — {0}:**",
  "**Yana bir misol — {0}:**",
  "**Ещё пример — {0}:**"
 ],
 [
  "**Watch out for this common mistake:**",
  "**Mana bu keng tarqalgan xatodan ehtiyot boʻling:**",
  "**Остерегайтесь этой частой ошибки:**"
 ],
 [
  "**Try it yourself:**",
  "**Oʻzingiz sinab koʻring:**",
  "**Попробуйте сами:**"
 ],
 [
  "Related:",
  "Tegishli darslar:",
  "Похожие темы:"
 ]
];
