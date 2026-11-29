import type { Ctx } from '../context.js';
import { setType } from '../document.js';
import { ensureRoom } from '../fit.js';

const PAD = 14;

/**
 * The notice, first on the record, in a box so it cannot be missed: its title (when it has one) and its text, wrapped.
 * @param ctx the drawing context
 */
export function drawNotice(ctx: Ctx): void {
  const { doc, look, view, frame: f } = ctx;
  if (!view.notice) return;
  const inner = f.width - 2 * PAD;
  const titleHeight = view.notice.title ? setType(ctx, 'labelSmall').fontSize(12).heightOfString(view.notice.title, { width: inner }) + 6 : 0;
  const textHeight = setType(ctx, 'bodySmall').heightOfString(view.notice.text, { width: inner });
  const height = titleHeight + textHeight + 2 * PAD;
  ensureRoom(ctx, height);
  const top = doc.y;
  doc.roundedRect(f.left, top, f.width, height, 10).fillAndStroke(look.palette.mist, look.palette.border);
  if (view.notice.title) setType(ctx, 'labelSmall').fontSize(12).text(view.notice.title, f.left + PAD, top + PAD, { width: inner });
  setType(ctx, 'bodySmall').text(view.notice.text, f.left + PAD, top + PAD + titleHeight, { width: inner });
  doc.y = top + height + 4;
}
