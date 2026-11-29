import { LAYOUT } from '../config/layout.config.js';
import type { Look } from '../model/look.types.js';
import type { PassportView } from '../model/view.types.js';
import type { Ctx, Doc } from './context.js';
import { addRecordPage, frameOf } from './document.js';
import { drawCover } from './cover.js';
import { drawPageFurniture } from './furniture.js';
import { drawRecordPages } from './record-pages.js';

/**
 * Draws the whole passport on a new document (as made by createDocument, on its first page): the cover, then the record
 * pages, then every record page's header and footer. Does not end the document.
 * @param doc the document
 * @param view the passport ready to draw
 * @param look the resolved look
 */
export function drawPassport(doc: Doc, view: PassportView, look: Look): void {
  const cover: Ctx = { doc, look, view, frame: { left: LAYOUT.margin, width: doc.page.width - 2 * LAYOUT.margin } };
  drawCover(cover);
  addRecordPage(cover);
  const ctx: Ctx = { doc, look, view, frame: frameOf(doc) };
  doc.x = ctx.frame.left;
  doc.y = doc.page.margins.top;
  drawRecordPages(ctx);
  drawPageFurniture(ctx);
}
