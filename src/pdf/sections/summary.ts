import { LAYOUT, TYPE } from '../../config/layout.config.js';
import type { Ctx } from '../context.js';
import { setType } from '../document.js';
import { fitText, shrinkToFit } from '../fit.js';
import { drawHeading } from './heading.js';

const { figure: FIGURE } = LAYOUT;
const PAD = 12;

/**
 * The summary figures side by side, each in its own box: the value (made smaller to fit, such as a long time) over its label.
 * @param ctx the drawing context
 */
export function drawSummary(ctx: Ctx): void {
  const { doc, look, view, frame: f } = ctx;
  drawHeading(ctx, view.words.sections.summary, FIGURE.height + 40);
  const count = view.figures.length;
  const w = (f.width - FIGURE.gap * (count - 1)) / count;
  const top = doc.y;
  view.figures.forEach(({ label, value }, i) => {
    const x = f.left + i * (w + FIGURE.gap);
    doc.roundedRect(x, top, w, FIGURE.height, 8).fillAndStroke(look.palette.paper, look.palette.border);
    shrinkToFit(setType(ctx, 'figure'), { text: value, width: w - 2 * PAD, size: TYPE.figure.size, least: LAYOUT.minFigureSize });
    doc.text(fitText(doc, { text: value, width: w - 2 * PAD }), x + PAD, top + 10, { width: w - 2 * PAD, lineBreak: false });
    setType(ctx, 'tiny');
    doc.text(fitText(doc, { text: label, width: w - 2 * PAD }), x + PAD, top + 38, { width: w - 2 * PAD, lineBreak: false });
  });
  doc.y = top + FIGURE.height + 8;
}
