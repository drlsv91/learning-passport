import { DEFAULT_LEVELS } from '../config/levels.config.js';
import { MAX_ITEMS, MAX_TEXT } from '../config/limits.config.js';
import { readableOn } from '../model/colour.js';
import type { LevelLook } from '../model/look.types.js';
import { colour, isObject, list, text } from './guards.js';
import type { Issues } from './issues.js';

type LevelEntry = [string, { label: string; background: string; text: string }];

/* One level definition, or null when it is not right. */
function level(issues: Issues, item: { path: string; value: unknown }): LevelEntry | null {
  if (!isObject(item.value)) return (issues.add(item.path, 'must be { id, label, colour }'), null);
  const v = item.value;
  const id = text(issues, { path: `${item.path}.id`, value: v.id }, { max: MAX_TEXT.levelId });
  const label = text(issues, { path: `${item.path}.label`, value: v.label }, { max: MAX_TEXT.levelLabel });
  const background = v.colour === undefined ? void issues.add(`${item.path}.colour`, 'is required') : colour(issues, { path: `${item.path}.colour`, value: v.colour });
  const fore = colour(issues, { path: `${item.path}.textColour`, value: v.textColour });
  if (!id || !label || !background) return null;
  return [id, { label, background, text: fore ?? readableOn(background) }];
}

/**
 * The levels a subject may be at, in order, each with its badge colours. At least one; ids are unique.
 * @param issues where problems are noted
 * @param value `options.levels`
 * @returns the levels by id
 */
export function resolveLevels(issues: Issues, value: unknown): LevelLook {
  const path = 'options.levels';
  const items = value === undefined ? DEFAULT_LEVELS : list(issues, { path, value }, MAX_ITEMS.levels);
  if (value !== undefined && Array.isArray(value) && !value.length) issues.add(path, 'must have at least one level');
  const entries = items.map((v, i) => level(issues, { path: `${path}[${i}]`, value: v })).filter((e): e is LevelEntry => e !== null);
  const levels = new Map(entries);
  if (levels.size < entries.length) issues.add(path, 'level ids must be unique');
  return levels;
}
