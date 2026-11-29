import type { Ctx } from '../context.js';
import { setType } from '../document.js';
import { ensureRoom, fitText, listRoom, ROW } from '../fit.js';
import { drawContinuedHeading, drawHeading, drawMuted } from './heading.js';

/** A table: its heading, column headings, each column's share of the width (the shares sum to 1), rows and empty words. */
export interface Table {
  title: string;
  columns: readonly string[];
  widths: readonly number[];
  rows: readonly (readonly string[])[];
  empty: string;
}

const CELL_PAD = 4;

/* Each column's left edge, from the frame's left and the columns' shares of its width. */
const columnStarts = (ctx: Ctx, widths: readonly number[]): number[] =>
  widths.map((_, i) => ctx.frame.left + widths.slice(0, i).reduce((a, w) => a + w, 0) * ctx.frame.width);

/* One row: each cell cut to its column, under a light rule (a darker one under the headings). */
function tableRow(ctx: Ctx, row: { t: Table; cells: readonly string[]; head: boolean }): void {
  const { doc, look, frame: f } = ctx;
  const xs = columnStarts(ctx, row.t.widths);
  const y = doc.y;
  row.cells.forEach((cell, i) => {
    const width = (row.t.widths[i] ?? 0) * f.width - 2 * CELL_PAD;
    setType(ctx, row.head ? 'tiny' : 'bodySmall');
    doc.text(fitText(doc, { text: cell, width }), (xs[i] ?? f.left) + CELL_PAD, y + (row.head ? 8 : 6), { width, lineBreak: false });
  });
  doc.moveTo(f.left, y + ROW).lineTo(f.left + f.width, y + ROW).lineWidth(0.5).stroke(row.head ? look.palette.border : look.palette.divider);
  doc.y = y + ROW;
}

/**
 * A section with a table: its heading, the column headings, then one row per entry; carried over to a new page, the
 * heading comes again as "continued" and the column headings with it.
 * @param ctx the drawing context
 * @param t the table
 */
export function drawTable(ctx: Ctx, t: Table): void {
  drawHeading(ctx, t.title, listRoom(ctx.doc, t.rows.length + 1));
  if (!t.rows.length) return drawMuted(ctx, t.empty);
  tableRow(ctx, { t, cells: t.columns, head: true });
  for (const cells of t.rows) {
    if (ensureRoom(ctx, ROW)) {
      drawContinuedHeading(ctx, t.title);
      tableRow(ctx, { t, cells: t.columns, head: true });
    }
    tableRow(ctx, { t, cells, head: false });
  }
}
