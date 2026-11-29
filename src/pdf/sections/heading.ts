import { LAYOUT } from '../../config/layout.config.js';
import type { Ctx } from '../context.js';
import { setType } from '../document.js';
import { ensureRoom, fitText } from '../fit.js';

/**
 * A section heading, never left alone at the foot of a page: a new page is started first when the heading and `need` points
 * below it would not fit.
 * @param ctx the drawing context
 * @param text the heading
 * @param need the room the section's first lines need below the heading
 */
export function drawHeading(ctx: Ctx, text: string, need: number = LAYOUT.headingRoom): void {
  const { doc, frame: f } = ctx;
  ensureRoom(ctx, need);
  doc.y += 14;
  setType(ctx, 'section').text(fitText(doc, { text, width: f.width }), f.left, doc.y, { width: f.width, lineBreak: false });
  doc.y += 6;
}

/**
 * A heading carried over to the top of a new page: "Quizzes, continued".
 * @param ctx the drawing context
 * @param text the section's heading
 */
export function drawContinuedHeading(ctx: Ctx, text: string): void {
  const { doc, frame: f } = ctx;
  setType(ctx, 'section').text(fitText(doc, { text: ctx.view.phrases.continued(text), width: f.width }), f.left, doc.y, { width: f.width, lineBreak: false });
  doc.y += 6;
}

/**
 * A line of muted text, such as the words for an empty list.
 * @param ctx the drawing context
 * @param text the words
 */
export function drawMuted(ctx: Ctx, text: string): void {
  ensureRoom(ctx, LAYOUT.rowHeight);
  setType(ctx, 'bodySmall', 'muted').text(text, ctx.frame.left, ctx.doc.y, { width: ctx.frame.width });
}
