/**
 * Splits text into prose paragraphs and ```code blocks```, keeping the exact separators,
 * so prose can be translated paragraph by paragraph while code is passed through untouched.
 */
export type Piece = { prose: boolean; text: string };

export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  for (const [i, part] of text.split(/(```[\s\S]*?```)/g).entries()) {
    if (i % 2) { out.push({ prose: false, text: part }); continue; }
    for (const [j, p] of part.split(/(\n[ \t]*\n+)/g).entries()) {
      if (!p) continue;
      // separators, whitespace-only chunks and chunks with no words are kept as they are
      const prose = j % 2 === 0 && /[A-Za-z]{2}/.test(p.replace(/`[^`\n]*`/g, ""));
      out.push({ prose, text: p });
    }
  }
  return out;
}

/** The prose paragraphs (trimmed), i.e. what needs a translation. */
export const proseParagraphs = (text: string) => pieces(text).filter((p) => p.prose).map((p) => p.text.trim());
