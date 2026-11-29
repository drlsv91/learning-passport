import { LAYOUT as L, TYPE } from '../config/layout.config.js';
import type { ViewSubject } from '../model/view.types.js';
import { drawLevelBadge } from './badge.js';
import type { Ctx } from './context.js';
import { setType } from './document.js';
import { fitLines, fitText, shrinkToFit } from './fit.js';
import { drawLogo } from './logo.js';

/* The cover's subject list: where it starts, how tall each row is, and how many subjects get their own row. */
interface RowPlan { top: number; height: number; shown: number; more: number }

const CARD_PAD = 8;
const BADGE_MAX = 120;
const LESSONS_X = 330;

/* The page, its band with the logo (or the product name), the certificate border and the accent rule. */
function frame(ctx: Ctx): void {
  const { doc, look } = ctx;
  const { width, height } = doc.page;
  doc.rect(0, 0, width, height).fill(look.palette.coverPaper);
  doc.rect(0, 0, width, L.coverBand).fill(look.palette.primary);
  const inset = L.coverBorderInset;
  doc.rect(inset, inset, width - 2 * inset, height - 2 * inset).lineWidth(1).stroke(look.palette.accent);
  if (look.logo) drawLogo(doc, look.logo, { x: L.margin, y: (L.coverBand - L.coverLogo) / 2, height: L.coverLogo, max: ctx.frame.width / 2 });
  else if (look.productName) {
    setType(ctx, 'figure', 'onPrimary').text(fitText(doc, { text: look.productName, width: ctx.frame.width }), L.margin, L.coverBand / 2 - 12, { lineBreak: false });
  }
  doc.rect(L.margin, L.coverBand + 40, 40, 4).fill(look.palette.accent);
}

/* The title, then who: the learner's name (made smaller to fit, then cut), the organisation and the period. */
function who(ctx: Ctx): void {
  const { doc, view, frame: f } = ctx;
  setType(ctx, 'heading').text(fitText(doc, { text: view.title, width: f.width }), f.left, L.coverBand + 56, { width: f.width, lineBreak: false });
  doc.y += 14;
  shrinkToFit(setType(ctx, 'coverName'), { text: view.learnerName, width: f.width, size: TYPE.coverName.size, least: L.minNameSize });
  doc.text(fitText(doc, { text: view.learnerName, width: f.width }), f.left, doc.y, { width: f.width, lineBreak: false });
  doc.y += 4;
  if (view.organisation) setType(ctx, 'lead').text(fitText(doc, { text: view.organisation, width: f.width }), f.left, doc.y + 4, { width: f.width, lineBreak: false });
  if (view.periodLabel) setType(ctx, 'body').text(fitText(doc, { text: view.periodLabel, width: f.width }), f.left, doc.y + 4, { width: f.width, lineBreak: false });
}

/* How the subject rows share the room above the foot: every subject when they fit at the least height, else the most that
   fit with a last row saying how many more are in the record. */
function plan(ctx: Ctx, count: number): RowPlan {
  const top = ctx.doc.y + 28;
  const room = ctx.doc.page.height - L.margin - L.coverFoot.height - 16 - top - 2 * CARD_PAD;
  const fit = Math.max(Math.floor(room / L.coverRow.least), 1);
  if (count <= fit) return { top, height: Math.max(L.coverRow.least, Math.min(L.coverRow.height, room / count)), shown: count, more: 0 };
  return { top, height: L.coverRow.least, shown: fit - 1, more: count - (fit - 1) };
}

/* One subject's row: its name, its level badge and its lessons completed, each kept to its own column. */
function subjectRow(ctx: Ctx, row: { s: ViewSubject; y: number; height: number }): void {
  const { doc, frame: f } = ctx;
  const middle = row.y + row.height / 2;
  setType(ctx, 'labelSmall').fontSize(12);
  doc.text(fitText(doc, { text: row.s.name, width: L.coverRow.nameWidth }), f.left + 20, middle - 6, { width: L.coverRow.nameWidth, lineBreak: false });
  drawLevelBadge(ctx, row.s.level, { x: f.left + L.coverRow.badgeX, y: middle - L.badgeHeight / 2, max: BADGE_MAX });
  const room = f.width - LESSONS_X - 20;
  setType(ctx, 'bodySmall', 'muted');
  doc.text(fitText(doc, { text: row.s.lessonsLabel, width: room }), f.left + LESSONS_X, middle - 6, { width: room, align: 'right', lineBreak: false });
}

/* Every subject on a white card, one row each, or the words for none. */
function subjectRows(ctx: Ctx): void {
  const { doc, look, view, frame: f } = ctx;
  if (!view.subjects.length) return void setType(ctx, 'body').text(view.words.empty.subjects, f.left, doc.y + 28, { width: f.width });
  const p = plan(ctx, view.subjects.length);
  const rows = p.shown + (p.more ? 1 : 0);
  doc.roundedRect(f.left, p.top, f.width, p.height * rows + 2 * CARD_PAD, 10).fillAndStroke(look.palette.paper, look.palette.border);
  view.subjects.slice(0, p.shown).forEach((s, i) => {
    const y = p.top + CARD_PAD + i * p.height;
    if (i > 0) doc.moveTo(f.left + 16, y).lineTo(f.left + f.width - 16, y).lineWidth(0.5).stroke(look.palette.divider);
    subjectRow(ctx, { s, y, height: p.height });
  });
  const lastY = p.top + CARD_PAD + p.shown * p.height + p.height / 2 - 6;
  if (p.more) setType(ctx, 'bodySmall', 'muted').text(view.phrases.moreSubjects(p.more), f.left + 20, lastY, { width: f.width - 40, lineBreak: false });
}

/* At the foot: when it was prepared, and the footer text. */
function foot(ctx: Ctx): void {
  const { doc, look, view, frame: f } = ctx;
  const y = doc.page.height - L.margin - L.coverFoot.height;
  doc.moveTo(f.left, y).lineTo(f.left + f.width, y).lineWidth(0.5).stroke(look.palette.border);
  setType(ctx, 'labelSmall').text(fitText(doc, { text: view.preparedLabel, width: f.width }), f.left, y + 10, { width: f.width, lineBreak: false });
  if (!view.footerText) return;
  setType(ctx, 'tiny');
  doc.text(fitLines(doc, { text: view.footerText, width: f.width, lines: L.coverFoot.lines }), f.left, y + 26, { width: f.width });
}

/**
 * The passport's first page, a certificate: the band with the logo or product name, the title, the learner, the
 * organisation and the period, each subject with its level and lessons completed (and how many more when not all fit), then
 * when it was prepared and the footer text. Always exactly one page.
 * @param ctx the drawing context, on the first page, with no margins
 */
export function drawCover(ctx: Ctx): void {
  frame(ctx);
  who(ctx);
  subjectRows(ctx);
  foot(ctx);
}
