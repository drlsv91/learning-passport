import { LAYOUT } from '../../config/layout.config.js';
import type { Ctx } from '../context.js';
import { setType } from '../document.js';
import { ensureRoom, fitText, listRoom, ROW } from '../fit.js';
import { drawContinuedHeading, drawHeading, drawMuted } from './heading.js';

const TIME_WIDTH = 72;

/**
 * Time by week as bars: the week, a bar as long as its share of the longest week, and the time; carried over to a new page,
 * the heading comes again as "continued".
 * @param ctx the drawing context
 */
export function drawWeeks(ctx: Ctx): void {
  const { doc, look, view, frame: f } = ctx;
  const title = view.words.sections.weeks;
  drawHeading(ctx, title, listRoom(doc, view.weeks.length));
  if (!view.weeks.length) return drawMuted(ctx, view.words.empty.weeks);
  const most = Math.max(...view.weeks.map((w) => w.minutes), 1);
  const room = f.width - LAYOUT.barLabel - TIME_WIDTH - 8;
  for (const w of view.weeks) {
    if (ensureRoom(ctx, ROW)) drawContinuedHeading(ctx, title);
    const y = doc.y;
    setType(ctx, 'bodySmall').text(fitText(doc, { text: w.label, width: LAYOUT.barLabel - 8 }), f.left, y + 5, { width: LAYOUT.barLabel - 8, lineBreak: false });
    if (w.minutes > 0) doc.roundedRect(f.left + LAYOUT.barLabel, y + 6, Math.max(2, (room * w.minutes) / most), LAYOUT.barHeight, 3).fill(look.palette.primary);
    setType(ctx, 'bodySmall').text(fitText(doc, { text: w.minutesLabel, width: TIME_WIDTH }), f.left + LAYOUT.barLabel + room + 8, y + 5, { width: TIME_WIDTH, lineBreak: false });
    doc.y = y + ROW;
  }
}
