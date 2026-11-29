import type { Look } from '../model/look.types.js';
import type { PassportView } from '../model/view.types.js';

export type Doc = PDFKit.PDFDocument;

/** The page's left edge and the width the record may use. */
export interface Frame {
  left: number;
  width: number;
}

/** The document and the look: enough to set type and draw. */
export interface Pen {
  doc: Doc;
  look: Look;
}

/** Everything a page section draws from. */
export interface Ctx extends Pen {
  view: PassportView;
  frame: Frame;
}
