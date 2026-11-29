import { DEFAULT_WORDS } from '../config/words.config.js';
import { MAX_TEXT } from '../config/limits.config.js';
import type { PassportWords } from '../types.js';
import { isObject } from './guards.js';
import type { Issues } from './issues.js';

type Group = Record<string, unknown>;

/* Whether an override value has the same form as the default it replaces. */
function sameForm(value: unknown, base: unknown): string | null {
  if (typeof base === 'string') return typeof value === 'string' && value.length <= MAX_TEXT.word ? null : `must be a string of at most ${MAX_TEXT.word} characters`;
  if (typeof base === 'function') return typeof value === 'function' ? null : 'must be a function';
  if (Array.isArray(base)) {
    const ok = Array.isArray(value) && value.length === base.length && value.every((v) => typeof v === 'string');
    return ok ? null : `must be a list of ${base.length} strings`;
  }
  return 'is not a word that can be set';
}

/* One value checked against its default: the value when it has the default's form, else the default (and the problem noted). */
function checked(issues: Issues, field: { path: string; value: unknown; base: unknown }): unknown {
  const problem = sameForm(field.value, field.base);
  if (problem) issues.add(field.path, problem);
  return problem ? field.base : field.value;
}

/* One group (sections, figures, phrases...): each key must be one the defaults have, with the same form. */
function mergeGroup(issues: Issues, group: { path: string; base: Group; value: unknown }): Group {
  if (!isObject(group.value)) return (issues.add(group.path, 'must be an object'), group.base);
  const merged: Group = { ...group.base };
  for (const [key, value] of Object.entries(group.value)) {
    const path = `${group.path}.${key}`;
    if (key in group.base) merged[key] = checked(issues, { path, value, base: group.base[key] });
    else issues.add(path, 'is not a known word');
  }
  return merged;
}

/**
 * The default words with the consumer's overrides merged over them, two levels deep. An unknown key or a value of the wrong
 * form (a string for a phrase function, a list of the wrong length) is noted, so a typo never passes silently.
 * @param issues where problems are noted
 * @param value `options.words`
 * @returns the words to use
 */
export function mergeWords(issues: Issues, value: unknown): PassportWords {
  if (value === undefined) return DEFAULT_WORDS;
  if (!isObject(value)) return (issues.add('options.words', 'must be an object'), DEFAULT_WORDS);
  const base = DEFAULT_WORDS as unknown as Group;
  const merged: Group = { ...base };
  for (const [key, part] of Object.entries(value)) {
    const path = `options.words.${key}`;
    if (!(key in base)) issues.add(path, 'is not a known word');
    else if (isObject(base[key])) merged[key] = mergeGroup(issues, { path, base: base[key] as Group, value: part });
    else merged[key] = checked(issues, { path, value: part, base: base[key] });
  }
  return merged as unknown as PassportWords;
}
