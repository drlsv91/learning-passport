import { MAX_ITEMS, MAX_TEXT } from '../config/limits.config.js';
import { parseDate, type ParsedDate } from '../model/dates.js';
import { isObject, list, number, text, type Field } from './guards.js';
import type { Issues } from './issues.js';

/** A topic, checked. */
export interface CheckedTopic { title: string; group: string | null; completedOn: ParsedDate }
/** A subject, checked; its level is one of the configured ids. */
export interface CheckedSubject { name: string; description: string | null; level: string; lessonsCompleted: number; topics: CheckedTopic[] }
/** A quiz, checked; `passed` is null when the quiz has no pass mark. */
export interface CheckedQuiz { title: string; subject: string | null; scorePercent: number; passed: boolean | null; takenOn: ParsedDate }
/** An activity, checked. */
export interface CheckedActivity { title: string; subject: string | null; bestPercent: number; attempts: number; lastOn: ParsedDate }
/** A week, checked. */
export interface CheckedWeek { weekStarting: ParsedDate; minutes: number }

/** The learner record, checked and trimmed, with every date read and every list present. */
export interface CheckedRecord {
  learnerName: string;
  organisation: string | null;
  period: { from: ParsedDate | null; to: ParsedDate | null };
  subjects: CheckedSubject[];
  quizzes: CheckedQuiz[];
  activities: CheckedActivity[];
  weeks: CheckedWeek[];
}

/** The fields of one list item, and where it sits. */
interface Item { path: string; v: Record<string, unknown> }

const PERCENT = { min: 0, max: 100 } as const;
const at = (item: Item, key: string): Field => ({ path: `${item.path}.${key}`, value: item.v[key] });
const name = (issues: Issues, f: Field): string => text(issues, f, { max: MAX_TEXT.name }) ?? '';
const title = (issues: Issues, f: Field): string => text(issues, f, { max: MAX_TEXT.title }) ?? '';
const optionalName = (issues: Issues, f: Field): string | null => text(issues, f, { max: MAX_TEXT.name, optional: true }) ?? null;
const epoch = (): ParsedDate => ({ at: new Date(0), dayOnly: true });

/* A required date. */
function date(issues: Issues, f: Field): ParsedDate {
  const parsed = parseDate(f.value);
  if (!parsed) issues.add(f.path, 'must be a Date, an ISO day ("2026-11-03") or an ISO date-time');
  return parsed ?? epoch();
}

/* Each item of a list, checked by `check`; an item that is not an object is noted. */
function items<T>(issues: Issues, field: Field & { max: number }, check: (item: Item) => T): T[] {
  return list(issues, field, field.max).flatMap((v, i) => {
    const path = `${field.path}[${i}]`;
    if (!isObject(v)) return (issues.add(path, 'must be an object'), []);
    return [check({ path, v })];
  });
}

/* One subject and its topics; its level must be one of the configured ids. */
function subject(issues: Issues, item: Item, levels: ReadonlySet<string>): CheckedSubject {
  const level = text(issues, at(item, 'level'), { max: MAX_TEXT.levelId }) ?? '';
  if (level && !levels.has(level)) issues.add(`${item.path}.level`, `"${level}" is not one of the levels: ${[...levels].join(', ')}`);
  const topics = items(issues, { ...at(item, 'topics'), max: MAX_ITEMS.topics }, (t) => ({
    title: title(issues, at(t, 'title')), group: optionalName(issues, at(t, 'group')), completedOn: date(issues, at(t, 'completedOn')),
  }));
  return {
    name: name(issues, at(item, 'name')),
    description: text(issues, at(item, 'description'), { max: MAX_TEXT.description, optional: true }) ?? null,
    level,
    lessonsCompleted: number(issues, at(item, 'lessonsCompleted'), { min: 0, integer: true }) ?? 0,
    topics,
  };
}

/* One quiz. */
function quiz(issues: Issues, item: Item): CheckedQuiz {
  const passed = item.v.passed;
  if (passed !== undefined && passed !== null && typeof passed !== 'boolean') issues.add(`${item.path}.passed`, 'must be true, false or left out');
  return {
    title: title(issues, at(item, 'title')), subject: optionalName(issues, at(item, 'subject')),
    scorePercent: number(issues, at(item, 'scorePercent'), PERCENT) ?? 0, passed: typeof passed === 'boolean' ? passed : null,
    takenOn: date(issues, at(item, 'takenOn')),
  };
}

/* One activity. */
const activity = (issues: Issues, item: Item): CheckedActivity => ({
  title: title(issues, at(item, 'title')), subject: optionalName(issues, at(item, 'subject')),
  bestPercent: number(issues, at(item, 'bestPercent'), PERCENT) ?? 0,
  attempts: number(issues, at(item, 'attempts'), { min: 1, integer: true }) ?? 1, lastOn: date(issues, at(item, 'lastOn')),
});

/* The period: either end may be left out, and it may not end before it starts. */
function period(issues: Issues, value: unknown): CheckedRecord['period'] {
  if (value === undefined || value === null) return { from: null, to: null };
  if (!isObject(value)) return (issues.add('record.period', 'must be { from?, to? }'), { from: null, to: null });
  const item: Item = { path: 'record.period', v: value };
  const from = value.from === undefined ? null : date(issues, at(item, 'from'));
  const to = value.to === undefined ? null : date(issues, at(item, 'to'));
  if (from && to && from.at > to.at) issues.add('record.period', 'must not end before it starts');
  return { from, to };
}

/**
 * Checks the learner record and reads every date. Problems are noted, not thrown, so they are reported with the options'.
 * Called by generatePassport and writePassport after the options are resolved.
 * @param issues where problems are noted
 * @param record the consumer's record
 * @param levels the configured level ids a subject may name
 * @returns the checked record (complete only when no problem was noted)
 */
export function checkRecord(issues: Issues, record: unknown, levels: ReadonlySet<string>): CheckedRecord {
  const r = isObject(record) ? record : {};
  if (!isObject(record)) issues.add('record', 'must be an object with at least a learnerName');
  const item: Item = { path: 'record', v: r };
  return {
    learnerName: name(issues, at(item, 'learnerName')),
    organisation: optionalName(issues, at(item, 'organisation')),
    period: period(issues, r.period),
    subjects: items(issues, { ...at(item, 'subjects'), max: MAX_ITEMS.subjects }, (s) => subject(issues, s, levels)),
    quizzes: items(issues, { ...at(item, 'quizzes'), max: MAX_ITEMS.quizzes }, (q) => quiz(issues, q)),
    activities: items(issues, { ...at(item, 'activities'), max: MAX_ITEMS.activities }, (a) => activity(issues, a)),
    weeks: items(issues, { ...at(item, 'minutesByWeek'), max: MAX_ITEMS.weeks }, (w) => ({
      weekStarting: date(issues, at(w, 'weekStarting')), minutes: number(issues, at(w, 'minutes'), { min: 0 }) ?? 0,
    })),
  };
}
