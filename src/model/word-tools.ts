import type { PluralForms, WordTools } from '../types.js';

/**
 * The helpers every phrase is given, bound to one locale: numbers, percentages and plural forms through Intl.
 * @param locale a BCP 47 locale, e.g. "en-GB"
 * @returns the helpers
 * @throws RangeError when the locale is not a valid tag
 */
export function wordTools(locale: string): WordTools {
  const rules = new Intl.PluralRules(locale);
  const numbers = new Intl.NumberFormat(locale);
  const percents = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const plural = (n: number, forms: PluralForms): string => forms[rules.select(n)] ?? forms.other;
  return {
    locale,
    number: (n) => numbers.format(n),
    percent: (n) => percents.format(n / 100),
    plural,
    count: (n, forms) => `${numbers.format(n)} ${plural(n, forms)}`,
  };
}
