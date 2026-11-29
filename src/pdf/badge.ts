import { LAYOUT } from '../config/layout.config.js';
import type { Pen } from './context.js';
import { setType } from './document.js';
import { fitText } from './fit.js';

/* The space inside a badge on each side of its words. */
const PAD = 8;

/**
 * A level badge: a rounded box in the level's colours with its label, never wider than `max`.
 * @param pen the document and the look
 * @param level the level's id
 * @param at the top-left corner and the widest the badge may be
 * @returns the badge's width, so text can follow it
 */
export function drawLevelBadge(pen: Pen, level: string, at: { x: number; y: number; max: number }): number {
  const look = pen.look.levels.get(level);
  if (!look) return 0;
  const doc = setType(pen, 'labelSmall', look.text);
  const label = fitText(doc, { text: look.label, width: at.max - 2 * PAD });
  const width = doc.widthOfString(label) + 2 * PAD;
  doc.roundedRect(at.x, at.y, width, LAYOUT.badgeHeight, 3).fill(look.background);
  setType(pen, 'labelSmall', look.text).text(label, at.x + PAD, at.y + 4.5, { width: width - 2 * PAD + 1, lineBreak: false });
  return width;
}
