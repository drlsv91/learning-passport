import type { VectorLogo } from '../types.js';

const NAMED_FILLS: Readonly<Record<string, string>> = { white: '#FFFFFF', black: '#000000' };

/* A fill attribute as `#RRGGBB`, or undefined for none, a gradient or a name we do not know. */
function fillOf(tag: string): string | undefined {
  const raw = /\sfill="([^"]+)"/.exec(tag)?.[1]?.trim().toLowerCase();
  if (!raw) return undefined;
  if (NAMED_FILLS[raw]) return NAMED_FILLS[raw];
  return /^#[0-9a-f]{3}([0-9a-f]{3})?$/.test(raw) ? raw.toUpperCase() : undefined;
}

/**
 * Reads a simple SVG (a viewBox and `<path d="..." fill="...">` elements) into vector logo paths. Transforms, strokes,
 * gradients and other shapes are not read: flatten the logo to filled paths first.
 * @param svg the SVG's text
 * @returns the logo, ready for `branding.logo`
 * @throws Error when the SVG has no `viewBox="0 0 w h"` or no path
 */
export function logoFromSvg(svg: string): VectorLogo {
  const box = /viewBox="\s*0[\s,]+0[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(svg);
  if (!box) throw new Error('the SVG needs a viewBox="0 0 width height"');
  const paths = [...svg.matchAll(/<path\b[^>]*>/g)].flatMap(([tag]) => {
    const d = /\sd="([^"]+)"/.exec(tag)?.[1];
    return d ? [{ d, fill: fillOf(tag) }] : [];
  });
  if (!paths.length) throw new Error('the SVG has no <path d="..."> to draw');
  return { width: Number(box[1]), height: Number(box[2]), paths };
}
