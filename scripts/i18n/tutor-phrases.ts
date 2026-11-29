/**
 * Lists every t`…` / tr`…` template in PyBuddy Lite and checks it has a translation in
 * src/lib/tutor/phrases.ts. `--todo` writes the missing ones to scripts/i18n/content-todo/tutor-phrases.json.
 * Also checks that code spans and {n} placeholders survive in each translation.
 */
import ts from "typescript";
import { readFileSync, writeFileSync } from "node:fs";
import { PHRASES } from "../../src/lib/tutor/phrases";

const FILES = ["src/lib/tutor/local.ts"];
const keys = new Set<string>();
for (const f of FILES) {
  const src = ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true);
  const visit = (n: ts.Node) => {
    if (ts.isTaggedTemplateExpression(n) && ts.isIdentifier(n.tag) && (n.tag.text === "t" || n.tag.text === "tr")) {
      const tpl = n.template;
      if (ts.isNoSubstitutionTemplateLiteral(tpl)) keys.add(tpl.text);
      else keys.add(tpl.head.text + tpl.templateSpans.map((s, i) => `{${i}}` + s.literal.text).join(""));
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}
const have = new Map(PHRASES.map((p) => [p[0], p]));
const missing = [...keys].filter((k) => !have.has(k));
const unused = PHRASES.filter((p) => !keys.has(p[0])).map((p) => p[0]);
const spans = (s: string) => (s.match(/`[^`\n]+`|\{\d+\}/g) ?? []).sort().join(" | ");
let bad = 0;
for (const [en, uz, ru] of PHRASES) for (const [lang, tr] of [["uz", uz], ["ru", ru]]) {
  if (spans(en) !== spans(tr)) { bad++; console.log(`✗ ${lang}: code/placeholders differ\n  en: ${en}\n  ${lang}: ${tr}`); }
}
console.log(`${keys.size} templates, ${missing.length} missing, ${unused.length} unused, ${bad} broken`);
if (unused.length) console.log("unused:", unused.slice(0, 10));
if (process.argv.includes("--todo")) writeFileSync("scripts/i18n/content-todo/tutor-phrases.json", JSON.stringify(missing, null, 1));
else if (missing.length) console.log(missing.slice(0, 20).join("\n"));
if (bad || (missing.length && !process.argv.includes("--todo"))) process.exit(1);
