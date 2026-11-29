"use client";
import { useTp } from "./LocaleProvider";

/** A number with its word in the right form: <Tp word="day" n={6} /> → "6 days" / "6 kun" / "6 дней". */
export function Tp({ word, n }: { word: string; n: number }) {
  const tp = useTp();
  return <>{tp(word, n)}</>;
}
