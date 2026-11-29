import PDFDocument from 'pdfkit';
import { LAYOUT, TYPE, type ColourRole, type TypeRole } from '../config/layout.config.js';
import type { Look } from '../model/look.types.js';
import type { Doc, Frame, Pen } from './context.js';

/* The names the two fonts are registered under. */
const FONT_NAMES = { regular: 'passport-regular', bold: 'passport-bold' } as const;

/** The margins of a record page: room for the slim header above and the footer below. */
export const RECORD_MARGINS = {
  top: LAYOUT.margin + LAYOUT.header, bottom: LAYOUT.margin + LAYOUT.footer, left: LAYOUT.margin, right: LAYOUT.margin,
} as const;

/**
 * A new PDF document with its pages buffered (so page numbers can be drawn once every page is laid out) and the passport's
 * fonts registered. The first page has no margins: it is the cover.
 * @param look the resolved look
 * @param info the document's title and author
 * @returns the document
 */
export function createDocument(look: Look, info: { title: string; author: string | null }): Doc {
  const doc = new PDFDocument({
    size: look.pageSize, margin: 0, bufferPages: true,
    info: { Title: info.title, ...(info.author ? { Author: info.author } : {}), Creator: 'learning-passport' },
  });
  for (const weight of ['regular', 'bold'] as const) {
    const font = look.fonts[weight];
    if ('source' in font) doc.registerFont(FONT_NAMES[weight], font.source);
  }
  return doc;
}

/* The font name to use for a weight: the registered one, or the built-in. */
const fontName = (look: Look, weight: 'regular' | 'bold'): string => {
  const font = look.fonts[weight];
  return 'builtIn' in font ? font.builtIn : FONT_NAMES[weight];
};

/**
 * Sets the font, size and colour of one of the type roles; `colour` overrides the role's own.
 * @param pen the document and the look
 * @param role the type role
 * @param colour another colour role, or a `#RRGGBB` colour
 * @returns the document, so a call can be chained
 */
export function setType(pen: Pen, role: TypeRole, colour?: ColourRole | string): Doc {
  const t = TYPE[role];
  const wanted = colour ?? t.colour;
  const fill = wanted.startsWith('#') ? wanted : pen.look.palette[wanted as ColourRole];
  return pen.doc.font(fontName(pen.look, t.weight)).fontSize(t.size).fillColor(fill);
}

/**
 * Adds a record page, with room for the header and footer drawn later.
 * @param pen the document and the look
 */
export function addRecordPage(pen: Pen): void {
  pen.doc.addPage({ size: pen.look.pageSize, margins: RECORD_MARGINS });
}

/**
 * The frame of the document's current page.
 * @param doc the document
 * @returns its left edge and usable width
 */
export const frameOf = (doc: Doc): Frame => ({ left: doc.page.margins.left, width: doc.page.width - doc.page.margins.left - doc.page.margins.right });
