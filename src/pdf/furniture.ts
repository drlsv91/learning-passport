import { LAYOUT as L } from '../config/layout.config.js';
import type { Ctx } from './context.js';
import { setType } from './document.js';
import { fitLines, fitText } from './fit.js';
import { drawLogo } from './logo.js';

const GAP = 24;

/* The slim header: the logo (or product name) on a band, and "Learning Passport · <name>" at its right. */
function header(ctx: Ctx): void {
  const { doc, look, view, frame: f } = ctx;
  doc.rect(0, 0, doc.page.width, L.header).fill(look.palette.primary);
  let used = 0;
  if (look.logo) used = drawLogo(doc, look.logo, { x: f.left, y: (L.header - L.headerLogo) / 2, height: L.headerLogo, max: f.width / 3 });
  else if (look.productName) {
    setType(ctx, 'labelSmall', 'onPrimary');
    const name = fitText(doc, { text: look.productName, width: f.width / 3 });
    doc.text(name, f.left, L.header / 2 - 6, { lineBreak: false });
    used = doc.widthOfString(name);
  }
  const room = f.width - used - GAP;
  setType(ctx, 'labelSmall', 'onPrimary');
  doc.text(fitText(doc, { text: view.headerTitle, width: room }), f.left + f.width - room, L.header / 2 - 6, { width: room, align: 'right', lineBreak: false });
}

/* The footer: the footer text (two lines at most) and "Page n of N". */
function footer(ctx: Ctx, page: { n: number; of: number }): void {
  const { doc, look, view, frame: f } = ctx;
  const y = doc.page.height - L.margin - 24;
  doc.moveTo(f.left, y - 8).lineTo(f.left + f.width, y - 8).lineWidth(0.5).stroke(look.palette.border);
  const textWidth = f.width - L.pageNumberWidth - 16;
  setType(ctx, 'tiny');
  if (view.footerText) doc.text(fitLines(doc, { text: view.footerText, width: textWidth, lines: L.footerLines }), f.left, y, { width: textWidth });
  const number = fitText(doc, { text: view.phrases.pageOf(page.n, page.of), width: L.pageNumberWidth });
  doc.text(number, f.left + f.width - L.pageNumberWidth, y, { width: L.pageNumberWidth, align: 'right', lineBreak: false });
}

/**
 * Draws, once every page is laid out, each record page's header and footer, counting the cover as page 1. The bottom margin
 * is lifted while the footer is drawn, so writing below it never starts a page of its own.
 * @param ctx the drawing context, with the pages buffered
 */
export function drawPageFurniture(ctx: Ctx): void {
  const { doc } = ctx;
  const range = doc.bufferedPageRange();
  for (let i = range.start + 1; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    header(ctx);
    footer(ctx, { n: i - range.start + 1, of: range.count });
    doc.page.margins.bottom = bottom;
  }
}
