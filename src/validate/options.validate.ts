import { existsSync } from 'node:fs';
import { DEFAULT_COLOURS } from '../config/colours.config.js';
import { BUILT_IN_FONTS, PAGE_SIZES } from '../config/layout.config.js';
import { MAX_TEXT, RECENT } from '../config/limits.config.js';
import { readableOn } from '../model/colour.js';
import { dateWriter, parseDate, type DateWriter, type ParsedDate } from '../model/dates.js';
import type { Look, Palette, ResolvedFont } from '../model/look.types.js';
import { wordTools } from '../model/word-tools.js';
import type { PassportOptions, PassportWords, WordTools } from '../types.js';
import { colour, isObject, number, text } from './guards.js';
import type { Issues } from './issues.js';
import { resolveLevels } from './levels.validate.js';
import { resolveLogo } from './logo.validate.js';
import { mergeWords } from './words.validate.js';

/** The options checked and filled in with their defaults: what the rest of the library reads. */
export interface Resolved {
  look: Look;
  words: PassportWords;
  tools: WordTools;
  writeDate: DateWriter;
  preparedAt: ParsedDate;
  recentLimit: number;
  notice: { title: string | null; text: string } | null;
  footerText: string | null;
  /** Whether the built-in fonts are in use, which can only draw Western European letters. */
  builtInFonts: boolean;
}

const DEFAULT_DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

/* The palette, with the branding's two colours over the defaults. */
function palette(issues: Issues, branding: Record<string, unknown>): Palette {
  const primary = colour(issues, { path: 'options.branding.primaryColour', value: branding.primaryColour }) ?? DEFAULT_COLOURS.primary;
  const accent = colour(issues, { path: 'options.branding.accentColour', value: branding.accentColour }) ?? DEFAULT_COLOURS.accent;
  return { ...DEFAULT_COLOURS, primary, accent, onPrimary: readableOn(primary) };
}

/* One font: a file that exists or bytes, else the built-in one. */
function font(issues: Issues, field: { path: string; value: unknown; builtIn: string }): ResolvedFont {
  const { path, value } = field;
  if (value === undefined) return { builtIn: field.builtIn };
  if (Buffer.isBuffer(value)) return { source: value };
  if (typeof value === 'string' && existsSync(value)) return { source: value };
  issues.add(path, typeof value === 'string' ? `no file at ${value}` : 'must be a font file path or a Buffer');
  return { builtIn: field.builtIn };
}

/* The regular and bold fonts. */
function fonts(issues: Issues, value: unknown): Look['fonts'] {
  const given = isObject(value) ? value : {};
  if (value !== undefined && !isObject(value)) issues.add('options.fonts', 'must be { regular?, bold? }');
  return {
    regular: font(issues, { path: 'options.fonts.regular', value: given.regular, builtIn: BUILT_IN_FONTS.regular }),
    bold: font(issues, { path: 'options.fonts.bold', value: given.bold, builtIn: BUILT_IN_FONTS.bold }),
  };
}

/* The look: colours, levels, logo, product name, fonts and page size. */
function look(issues: Issues, options: PassportOptions): Look {
  const branding: Record<string, unknown> = isObject(options.branding) ? options.branding : {};
  if (options.branding !== undefined && !isObject(options.branding)) issues.add('options.branding', 'must be an object');
  const colours = palette(issues, branding);
  const size = options.pageSize ?? 'A4';
  if (!(size in PAGE_SIZES)) issues.add('options.pageSize', 'must be "A4" or "Letter"');
  return {
    palette: colours,
    levels: resolveLevels(issues, options.levels),
    logo: resolveLogo(issues, { path: 'options.branding.logo', value: branding.logo }, colours.onPrimary),
    productName: text(issues, { path: 'options.branding.productName', value: branding.productName }, { max: MAX_TEXT.productName, optional: true }) ?? null,
    fonts: fonts(issues, options.fonts),
    pageSize: PAGE_SIZES[size as keyof typeof PAGE_SIZES] ?? PAGE_SIZES.A4,
  };
}

/* The locale's helpers and date writer; a locale or time zone Intl does not know is noted and the defaults used. */
function intl(issues: Issues, options: PassportOptions): { tools: WordTools; writeDate: DateWriter } {
  const locale = options.locale ?? 'en-GB';
  const rule = { locale, timeZone: options.timeZone ?? 'UTC', format: options.dateFormat ?? DEFAULT_DATE_FORMAT };
  try {
    return { tools: wordTools(locale), writeDate: dateWriter(rule) };
  } catch (e) {
    issues.add('options.locale / options.timeZone / options.dateFormat', `not accepted by Intl: ${(e as Error).message}`);
    return { tools: wordTools('en-GB'), writeDate: dateWriter({ locale: 'en-GB', timeZone: 'UTC', format: DEFAULT_DATE_FORMAT }) };
  }
}

/* The boxed notice at the start of the record. */
function notice(issues: Issues, value: unknown): Resolved['notice'] {
  if (value === undefined) return null;
  if (!isObject(value)) return (issues.add('options.notice', 'must be { title?, text }'), null);
  const title = text(issues, { path: 'options.notice.title', value: value.title }, { max: MAX_TEXT.noticeTitle, optional: true });
  const body = text(issues, { path: 'options.notice.text', value: value.text }, { max: MAX_TEXT.noticeText });
  return body ? { title: title ?? null, text: body } : null;
}

/* When the passport is prepared: the option, or now. */
function preparedAt(issues: Issues, value: unknown): ParsedDate {
  if (value === undefined) return { at: new Date(), dayOnly: false };
  const parsed = parseDate(value);
  if (!parsed) issues.add('options.preparedAt', 'must be a Date or an ISO date');
  return parsed ?? { at: new Date(), dayOnly: false };
}

/**
 * Checks every option and fills in the defaults. Problems are noted, not thrown, so they are reported with the record's.
 * Called by generatePassport and writePassport before the record is checked.
 * @param issues where problems are noted
 * @param options the consumer's options
 * @returns the resolved options
 */
export function resolveOptions(issues: Issues, options: PassportOptions | undefined): Resolved {
  const given: PassportOptions = isObject(options) ? options : {};
  if (options !== undefined && !isObject(options)) issues.add('options', 'must be an object');
  const resolvedLook = look(issues, given);
  const recent = given.recentLimit === undefined ? RECENT.default : number(issues, { path: 'options.recentLimit', value: given.recentLimit }, { min: 0, max: RECENT.max, integer: true });
  return {
    look: resolvedLook,
    words: mergeWords(issues, given.words),
    ...intl(issues, given),
    preparedAt: preparedAt(issues, given.preparedAt),
    recentLimit: recent ?? RECENT.default,
    notice: notice(issues, given.notice),
    footerText: text(issues, { path: 'options.footerText', value: given.footerText }, { max: MAX_TEXT.footerText, optional: true }) ?? null,
    builtInFonts: 'builtIn' in resolvedLook.fonts.regular || 'builtIn' in resolvedLook.fonts.bold,
  };
}
