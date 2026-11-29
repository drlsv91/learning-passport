import type { Issues } from './issues.js';

/** A value to check, and where it sits in the input. */
export interface Field {
  path: string;
  value: unknown;
}

/** Whether a value is a plain object (not null, not an array). */
export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A string, trimmed, no longer than `max`. A missing optional string is undefined; a missing or empty required one is noted.
 * @param issues where problems are noted
 * @param field the value and its path
 * @param rule the most characters, and whether it may be left out
 * @returns the trimmed string, or undefined
 */
export function text(issues: Issues, field: Field, rule: { max: number; optional?: boolean }): string | undefined {
  if (field.value === undefined || field.value === null) {
    if (!rule.optional) issues.add(field.path, 'is required');
    return undefined;
  }
  if (typeof field.value !== 'string') return void issues.add(field.path, 'must be a string');
  const trimmed = field.value.trim();
  if (!trimmed && !rule.optional) return void issues.add(field.path, 'must not be empty');
  if (trimmed.length > rule.max) return void issues.add(field.path, `must be at most ${rule.max} characters`);
  return trimmed || undefined;
}

/**
 * A finite number within bounds, and whole when asked.
 * @param issues where problems are noted
 * @param field the value and its path
 * @param rule the bounds (`above` makes `min` itself refused) and whether it must be whole
 * @returns the number, or undefined when it is not right
 */
export function number(issues: Issues, field: Field, rule: { min: number; max?: number; integer?: boolean; above?: boolean }): number | undefined {
  const n = field.value;
  if (typeof n !== 'number' || !Number.isFinite(n)) return void issues.add(field.path, 'must be a number');
  if (rule.integer && !Number.isInteger(n)) return void issues.add(field.path, 'must be a whole number');
  if (rule.above && n <= rule.min) return void issues.add(field.path, `must be more than ${rule.min}`);
  if (n < rule.min) return void issues.add(field.path, `must be ${rule.min} or more`);
  if (rule.max !== undefined && n > rule.max) return void issues.add(field.path, `must be ${rule.max} or less`);
  return n;
}

/**
 * An optional list, no longer than `max`. A missing list is empty.
 * @param issues where problems are noted
 * @param field the value and its path
 * @param max the most items
 * @returns the items, or an empty list when it is missing or not right
 */
export function list(issues: Issues, field: Field, max: number): unknown[] {
  if (field.value === undefined || field.value === null) return [];
  if (!Array.isArray(field.value)) return (issues.add(field.path, 'must be a list'), []);
  if (field.value.length > max) return (issues.add(field.path, `must have at most ${max} items`), []);
  return field.value;
}

/**
 * A `#RGB` or `#RRGGBB` colour, given back as upper-case `#RRGGBB`.
 * @param issues where problems are noted
 * @param field the value and its path
 * @returns the colour, or undefined when it is missing or not right
 */
export function colour(issues: Issues, field: Field): string | undefined {
  if (field.value === undefined) return undefined;
  const match = typeof field.value === 'string' ? /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(field.value.trim()) : null;
  if (!match?.[1]) return void issues.add(field.path, 'must be a colour such as #1F3A5F');
  const hex = match[1].length === 3 ? [...match[1]].map((c) => c + c).join('') : match[1];
  return `#${hex.toUpperCase()}`;
}
