import type { DateInput } from '../types.js';

/** A checked date: the moment, and whether it was given as a calendar day only (an ISO day such as "2026-11-03"). */
export interface ParsedDate {
  at: Date;
  dayOnly: boolean;
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/* An ISO day as noon UTC, so it is the same calendar day wherever it is read; null when the day does not exist (2026-02-30). */
function isoDay(value: string): Date | null {
  const m = ISO_DAY.exec(value);
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const at = new Date(Date.UTC(year, month - 1, day, 12));
  return at.getUTCMonth() === month - 1 && at.getUTCDate() === day ? at : null;
}

/**
 * Reads a date the consumer passed: a valid `Date`, an ISO day or an ISO date-time. Called by the record's validation.
 * @param value the input
 * @returns the date, or null when it is not one of those
 */
export function parseDate(value: DateInput | unknown): ParsedDate | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : { at: new Date(value.getTime()), dayOnly: false };
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (ISO_DAY.test(trimmed)) {
    const at = isoDay(trimmed);
    return at ? { at, dayOnly: true } : null;
  }
  if (!ISO_DATE_TIME.test(trimmed)) return null;
  const at = new Date(trimmed);
  return Number.isNaN(at.getTime()) ? null : { at, dayOnly: false };
}

/** Writes checked dates in words. */
export type DateWriter = (date: ParsedDate) => string;

/**
 * A date writer for the locale: date-times in the time zone asked for, ISO days as their own calendar day.
 * @param rule the locale, the time zone and the Intl date options
 * @returns the writer
 * @throws RangeError when the locale or the time zone is not known to Intl
 */
export function dateWriter(rule: { locale: string; timeZone: string; format: Intl.DateTimeFormatOptions }): DateWriter {
  const zoned = new Intl.DateTimeFormat(rule.locale, { ...rule.format, timeZone: rule.timeZone });
  const days = new Intl.DateTimeFormat(rule.locale, { ...rule.format, timeZone: 'UTC' });
  return (date) => (date.dayOnly ? days : zoned).format(date.at);
}
