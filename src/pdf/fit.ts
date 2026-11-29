import { LAYOUT } from '../config/layout.config.js';
import type { Ctx, Doc } from './context.js';
import { addRecordPage } from './document.js';

const ELLIPSIS = '…';

/**
 * The text cut to fit one line of the width, in the document's current font, ending with an ellipsis when cut. Used for
 * every one-line cell, so a long title never runs into its neighbour or off the page.
 * @param doc the document, with the font and size the text is drawn in already set
 * @param line the text and the width it must fit
 * @returns the text, whole or cut
 */
export function fitText(doc: Doc, line: { text: string; width: number }): string {
  if (doc.widthOfString(line.text) <= line.width) return line.text;
  let kept = line.text;
  while (kept.length > 1 && doc.widthOfString(`${kept}${ELLIPSIS}`) > line.width) kept = kept.slice(0, -1);
  return `${kept.trimEnd()}${ELLIPSIS}`;
}

/**
 * The text cut, a word at a time, until it wraps to no more than `lines` lines of the width, ending with an ellipsis when cut.
 * Used for the footer text, which has a fixed room.
 * @param doc the document, with the font and size already set
 * @param block the text, the width and the most lines
 * @returns the text, whole or cut
 */
export function fitLines(doc: Doc, block: { text: string; width: number; lines: number }): string {
  const room = block.lines * doc.currentLineHeight(true) + 0.5;
  const fits = (t: string): boolean => doc.heightOfString(t, { width: block.width }) <= room;
  if (fits(block.text)) return block.text;
  const words = block.text.split(/\s+/);
  while (words.length > 1 && !fits(`${words.join(' ')}${ELLIPSIS}`)) words.pop();
  return fitText(doc, { text: `${words.join(' ')}${ELLIPSIS}`, width: block.width * block.lines });
}

/**
 * Makes the font smaller, half a point at a time from `size` down to `least`, until the text fits the width on one line.
 * @param doc the document, with the font already set at `size`
 * @param line the text, the width, the size it starts at and the smallest size allowed
 * @returns the document, so a call can be chained
 */
export function shrinkToFit(doc: Doc, line: { text: string; width: number; size: number; least: number }): Doc {
  let size = line.size;
  while (size > line.least && doc.widthOfString(line.text) > line.width) doc.fontSize((size -= 0.5));
  return doc;
}

/**
 * Starts a new record page when what is drawn next would run into the footer, so no card or row is cut in two.
 * @param ctx the drawing context
 * @param height the height about to be drawn
 * @returns true when a new page was started
 */
export function ensureRoom(ctx: Ctx, height: number): boolean {
  const { doc } = ctx;
  if (doc.y + height <= doc.page.height - doc.page.margins.bottom) return false;
  addRecordPage(ctx);
  doc.x = ctx.frame.left;
  return true;
}

/**
 * The height left on the current page above the footer.
 * @param doc the document
 * @returns the points left
 */
export const roomLeft = (doc: Doc): number => doc.page.height - doc.page.margins.bottom - doc.y;

/** The usable height of a whole record page. */
export const pageRoom = (doc: Doc): number => doc.page.height - doc.page.margins.top - doc.page.margins.bottom;

/**
 * The room a section heading should ask for: the whole list when it is short and fits on a page (so it is never split for
 * a row or two), else just enough for the heading and its first rows.
 * @param doc the document
 * @param rows the list's row count, including any column-heading row
 * @returns the room to ask for below the heading
 */
export function listRoom(doc: Doc, rows: number): number {
  const whole = rows * LAYOUT.rowHeight + 20;
  return rows <= LAYOUT.keepWholeRows && whole <= pageRoom(doc) - 20 ? whole : LAYOUT.headingRoom;
}

/** The row height every table and list uses. */
export const ROW = LAYOUT.rowHeight;
