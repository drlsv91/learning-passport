import type { Issues } from '../validate/issues.js';
import type { PassportView } from './view.types.js';

/* The characters Windows-1252 has beyond Latin-1, which pdfkit's built-in fonts can also draw. */
const WIN_ANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');

/* Whether a built-in font (Helvetica) can draw the character. */
const drawable = (ch: string): boolean => {
  const code = ch.codePointAt(0) ?? 0;
  return (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || code === 0x0a || WIN_ANSI_EXTRA.has(ch);
};

/* Every string in the view, with where it is, phrases included through a sample call. */
function strings(value: unknown, path: string): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}[${i}]`));
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([k, v]) => strings(v, `${path}.${k}`));
}

/**
 * Notes every piece of text the built-in fonts cannot draw (letters outside Western European, such as "Ọ", "ł" or "ア"),
 * which would otherwise come out as wrong characters. The fix is to pass `options.fonts` with a font that has them. Called by
 * the renderer when no font was given.
 * @param issues where problems are noted
 * @param view the passport ready to draw
 */
export function checkBuiltInFontText(issues: Issues, view: PassportView): void {
  const samples = { continued: view.phrases.continued('x'), pageOf: view.phrases.pageOf(1, 2), moreSubjects: view.phrases.moreSubjects(2) };
  for (const [path, text] of strings({ ...view, phrases: samples }, 'text')) {
    const bad = [...text].filter((ch) => !drawable(ch));
    if (bad.length) issues.add(path, `has characters the built-in font cannot draw (${[...new Set(bad)].join(' ')}); pass options.fonts with a font that has them`);
  }
}
