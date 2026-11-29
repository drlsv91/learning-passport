import type { ResolvedLogo } from '../model/look.types.js';
import type { Doc } from './context.js';

/**
 * The width a logo takes when drawn at a height, never wider than `max` (a very wide logo is scaled down to fit).
 * @param logo the logo
 * @param box the height it is drawn at and the widest it may be
 * @returns its width and height as drawn
 */
export function logoBox(logo: ResolvedLogo, box: { height: number; max: number }): { width: number; height: number } {
  const ratio = logo.width / logo.height;
  const width = Math.min(box.height * ratio, box.max);
  return { width, height: width / ratio };
}

/**
 * Draws the logo with its top-left corner at (x, y), scaled to fit the box: an image as it is, vector paths as paths so they
 * stay sharp. Called by the cover band and each record page's header.
 * @param doc the document
 * @param logo the logo
 * @param at where, how tall and the widest it may be
 * @returns the width it took
 */
export function drawLogo(doc: Doc, logo: ResolvedLogo, at: { x: number; y: number; height: number; max: number }): number {
  const box = logoBox(logo, at);
  const y = at.y + (at.height - box.height) / 2;
  if (logo.kind === 'image') {
    doc.image(logo.bytes, at.x, y, { width: box.width, height: box.height });
    return box.width;
  }
  doc.save().translate(at.x, y).scale(box.height / logo.height);
  for (const p of logo.paths) doc.path(p.d).fill(p.fill);
  doc.restore();
  return box.width;
}
