import { existsSync, readFileSync } from 'node:fs';
import { MAX_ITEMS } from '../config/limits.config.js';
import { imageSize } from '../model/image-size.js';
import type { ResolvedLogo } from '../model/look.types.js';
import { colour, isObject, list, number, type Field } from './guards.js';
import type { Issues } from './issues.js';

/* A PNG or JPEG given as bytes. */
function imageLogo(issues: Issues, field: Field & { value: Buffer }): ResolvedLogo | undefined {
  const size = imageSize(field.value);
  if (!size) return void issues.add(field.path, 'must be a PNG or JPEG image');
  return { kind: 'image', bytes: field.value, width: size.width, height: size.height };
}

/* A PNG or JPEG given as a file path. */
function fileLogo(issues: Issues, field: Field & { value: string }): ResolvedLogo | undefined {
  if (!existsSync(field.value)) return void issues.add(field.path, `no file at ${field.value}`);
  return imageLogo(issues, { path: field.path, value: readFileSync(field.value) });
}

/* Vector paths with their viewBox size; a path with no fill takes the band's text colour. */
function vectorLogo(issues: Issues, field: Field & { value: Record<string, unknown> }, bandText: string): ResolvedLogo | undefined {
  const width = number(issues, { path: `${field.path}.width`, value: field.value.width }, { min: 0, above: true });
  const height = number(issues, { path: `${field.path}.height`, value: field.value.height }, { min: 0, above: true });
  const raw = list(issues, { path: `${field.path}.paths`, value: field.value.paths }, MAX_ITEMS.logoPaths);
  const paths = raw.map((p, i) => {
    const at = `${field.path}.paths[${i}]`;
    const d = isObject(p) && typeof p.d === 'string' && p.d.trim() ? p.d : void issues.add(`${at}.d`, 'must be SVG path data');
    const fill = isObject(p) ? colour(issues, { path: `${at}.fill`, value: p.fill }) : undefined;
    return { d: d ?? '', fill: fill ?? bandText };
  });
  if (!raw.length) issues.add(`${field.path}.paths`, 'must have at least one path');
  return width && height ? { kind: 'vector', width, height, paths } : undefined;
}

/**
 * Checks the branding's logo and makes it ready to draw. Called by the options' validation.
 * @param issues where problems are noted
 * @param field the logo option and its path
 * @param bandText the colour of text on the bands, for vector paths with no fill
 * @returns the logo, or null when there is none (or it is not right)
 */
export function resolveLogo(issues: Issues, field: Field, bandText: string): ResolvedLogo | null {
  const { path, value } = field;
  if (value === undefined || value === null) return null;
  if (Buffer.isBuffer(value)) return imageLogo(issues, { path, value }) ?? null;
  if (typeof value === 'string') return fileLogo(issues, { path, value }) ?? null;
  if (isObject(value)) return vectorLogo(issues, { path, value }, bandText) ?? null;
  issues.add(path, 'must be a PNG or JPEG Buffer, a path to one, or { width, height, paths }');
  return null;
}
