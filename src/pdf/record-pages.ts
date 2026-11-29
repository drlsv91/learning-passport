import type { Ctx } from './context.js';
import { drawNotice } from './sections/notice.js';
import { drawSubjects } from './sections/subjects.js';
import { drawSummary } from './sections/summary.js';
import { drawTable } from './sections/table.js';
import { drawWeeks } from './sections/weeks.js';

/* Each table's column shares of the width. */
const WIDTHS = { recent: [0.2, 0.14, 0.44, 0.22], quizzes: [0.22, 0.54, 0.24], activities: [0.22, 0.5, 0.28] } as const;

/**
 * The record pages after the cover, in order: the notice, the summary figures, each subject's card with its dated topics,
 * recent activity (left out when `recentLimit` is 0), the quizzes, the activities' best scores, and time by week.
 * @param ctx the drawing context, on the first record page
 */
export function drawRecordPages(ctx: Ctx): void {
  const { sections, columns, empty } = ctx.view.words;
  drawNotice(ctx);
  drawSummary(ctx);
  drawSubjects(ctx);
  if (ctx.view.showRecent) {
    drawTable(ctx, { title: sections.recent, columns: columns.recent, widths: WIDTHS.recent, rows: ctx.view.recent, empty: empty.recent });
  }
  drawTable(ctx, { title: sections.quizzes, columns: columns.quizzes, widths: WIDTHS.quizzes, rows: ctx.view.quizzes, empty: empty.quizzes });
  drawTable(ctx, { title: sections.activities, columns: columns.activities, widths: WIDTHS.activities, rows: ctx.view.activities, empty: empty.activities });
  drawWeeks(ctx);
}
