import "server-only";
import type { Locale } from "@/i18n/locales";
import { humanText } from "@/i18n/content";
import { translate } from "@/i18n/translate";
import { latinToCyrillic } from "@/i18n/translit";
import { PHRASES } from "./phrases";

/**
 * Languages for PyBuddy Lite. The engine is synchronous, so the reader's language is set
 * once per answer with `withLocale()`.
 *   t`Line ${n}: …`  a sentence template, translated from ./phrases.ts
 *   c(text)          lesson / error / glossary text, from the human translations
 * Anything without a translation stays in English.
 */
let LOC: Locale = "en";
export const tutorLocale = () => LOC;
export function withLocale<T>(locale: Locale, fn: () => T): T {
  const prev = LOC;
  LOC = locale;
  try { return fn(); } finally { LOC = prev; }
}

const UZ = new Map<string, string>(), RU = new Map<string, string>();
for (const [en, uz, ru] of PHRASES) { if (uz) UZ.set(en, uz); if (ru) RU.set(en, ru); }
const cyr = new Map<string, string>();

/** Key of a template: the literal parts joined with {0}, {1}, … */
export const templateKey = (parts: readonly string[]) => parts.reduce((acc, p, i) => acc + (i ? `{${i - 1}}` : "") + p, "");

const missing = new Set<string>();
/** Templates that had no translation (for the check script). */
export const missingPhrases = () => [...missing];

function phrase(key: string): string {
  if (LOC === "en") return key;
  const src = LOC === "ru" ? RU.get(key) : UZ.get(key);
  if (!src) { if (process.env.TUTOR_I18N_CHECK) missing.add(key); return key; }
  if (LOC !== "uz-Cyrl") return src;
  let v = cyr.get(src);
  if (v === undefined) { v = latinToCyrillic(src); cyr.set(src, v); }
  return v;
}

export function t(parts: TemplateStringsArray, ...vals: unknown[]): string {
  const tpl = phrase(templateKey(parts));
  return tpl.replace(/\{(\d+)\}/g, (m, i) => (Number(i) < vals.length ? String(vals[Number(i)] ?? "") : m));
}

/** Content written by people (lessons, errors, glossary): human translation or the English original. */
export function c(text: string | undefined | null): string {
  if (!text) return text ?? "";
  if (LOC === "en") return text;
  const hit = humanText(LOC, text);
  if (hit) return hit;
  const ui = translate(LOC, text);
  if (ui !== text) return ui;
  if (process.env.TUTOR_I18N_CHECK) missing.add(`content: ${text}`);
  return text;
}
