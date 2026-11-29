import { LAYOUT } from '../../config/layout.config.js';
import type { ViewSubject } from '../../model/view.types.js';
import { drawLevelBadge } from '../badge.js';
import type { Ctx } from '../context.js';
import { setType } from '../document.js';
import { ensureRoom, fitText, pageRoom, ROW } from '../fit.js';
import { drawHeading, drawMuted } from './heading.js';

const { card: CARD } = LAYOUT;
const PAD = 12;
const DATE_WIDTH = 118;
const BADGE_MAX = 140;

/* A card's bar: the subject's name (or "Name, continued"), its level badge and its lessons completed. */
function cardBar(ctx: Ctx, bar: { s: ViewSubject; name: string }): void {
  const { doc, look, frame: f } = ctx;
  const top = doc.y;
  doc.roundedRect(f.left, top, f.width, CARD.bar, 6).fill(look.palette.mist);
  setType(ctx, 'labelSmall').fontSize(12);
  doc.text(fitText(doc, { text: bar.name, width: CARD.name }), f.left + PAD, top + 9, { width: CARD.name, lineBreak: false });
  const badge = drawLevelBadge(ctx, bar.s.level, { x: f.left + CARD.name + 2 * PAD, y: top + 6, max: BADGE_MAX });
  const room = f.width - CARD.name - badge - 4 * PAD;
  setType(ctx, 'bodySmall', 'muted');
  doc.text(fitText(doc, { text: bar.s.lessonsLabel, width: room }), f.left + f.width - PAD - room, top + 10, { width: room, align: 'right', lineBreak: false });
  doc.y = top + CARD.bar + 4;
}

/* The description's height when wrapped inside the card, 0 when there is none. */
function descriptionHeight(ctx: Ctx, s: ViewSubject): number {
  if (!s.description) return 0;
  return setType(ctx, 'bodySmall', 'muted').heightOfString(s.description, { width: ctx.frame.width - 2 * PAD }) + 6;
}

/* One topic: its title (and group) and the day it was completed, under a light rule. */
function topicRow(ctx: Ctx, t: ViewSubject['topics'][number]): void {
  const { doc, look, frame: f } = ctx;
  const y = doc.y;
  const width = f.width - DATE_WIDTH - 3 * PAD;
  setType(ctx, 'bodySmall');
  doc.text(fitText(doc, { text: t.text, width }), f.left + PAD, y + 6, { width, lineBreak: false });
  setType(ctx, 'bodySmall', 'muted');
  doc.text(fitText(doc, { text: t.dateLabel, width: DATE_WIDTH }), f.left + f.width - PAD - DATE_WIDTH, y + 6, { width: DATE_WIDTH, align: 'right', lineBreak: false });
  doc.moveTo(f.left + PAD, y + ROW).lineTo(f.left + f.width - PAD, y + ROW).lineWidth(0.5).stroke(look.palette.divider);
  doc.y = y + ROW;
}

/* One subject's card, kept whole on one page when it fits on one; a longer card carries over with its bar repeated,
   "continued". */
function subjectCard(ctx: Ctx, s: ViewSubject): void {
  const { doc, frame: f } = ctx;
  const head = CARD.bar + 4 + descriptionHeight(ctx, s);
  const whole = head + s.topics.length * ROW;
  ensureRoom(ctx, whole <= pageRoom(doc) ? whole : head + 2 * ROW);
  cardBar(ctx, { s, name: s.name });
  if (s.description) {
    setType(ctx, 'bodySmall', 'muted').text(s.description, f.left + PAD, doc.y + 2, { width: f.width - 2 * PAD });
    doc.y += 4;
  }
  for (const t of s.topics) {
    if (ensureRoom(ctx, ROW)) cardBar(ctx, { s, name: ctx.view.phrases.continued(s.name) });
    topicRow(ctx, t);
  }
  doc.y += CARD.gap;
}

/**
 * Subjects and levels: one card per subject with its dated topics, or the words for none.
 * @param ctx the drawing context
 */
export function drawSubjects(ctx: Ctx): void {
  const { view } = ctx;
  drawHeading(ctx, view.words.sections.subjects);
  if (!view.subjects.length) return drawMuted(ctx, view.words.empty.subjects);
  for (const s of view.subjects) subjectCard(ctx, s);
}
