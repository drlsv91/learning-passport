import { CONTRAST_TEXT } from '../config/colours.config.js';

/* A colour channel's share of the light, as WCAG counts it. */
function channel(hex: string): number {
  const c = parseInt(hex, 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * A `#RRGGBB` colour's relative luminance (0 is black, 1 is white).
 * @param colour the colour
 * @returns its luminance
 */
export function luminance(colour: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => channel(colour.slice(i, i + 2)));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/**
 * Black or white, whichever has the greater contrast on the background. Used for level badges and the bands.
 * @param background a `#RRGGBB` colour
 * @returns the text colour
 */
export function readableOn(background: string): string {
  const l = luminance(background);
  const onWhite = 1.05 / (l + 0.05);
  const onBlack = (l + 0.05) / 0.05;
  return onWhite >= onBlack ? CONTRAST_TEXT.light : CONTRAST_TEXT.dark;
}
