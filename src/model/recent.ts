import type { Resolved } from '../validate/options.validate.js';
import type { CheckedRecord } from '../validate/record.validate.js';
import type { ParsedDate } from './dates.js';

/* One line of recent activity before it is written: when, and its cells after the date. */
interface Line { on: ParsedDate; cells: [string, string, string] }

/* Every completed topic, quiz and activity as a line. */
function lines(record: CheckedRecord, r: Resolved): Line[] {
  const { words: w, tools } = r;
  const named = w.phrases.named;
  const topics = record.subjects.flatMap((s) => s.topics.map((t): Line => ({
    on: t.completedOn, cells: [w.recentKinds.lesson, named({ subject: s.name, title: t.title }), ''],
  })));
  const quizzes = record.quizzes.map((q): Line => ({
    on: q.takenOn, cells: [w.recentKinds.quiz, named({ subject: q.subject, title: q.title }), w.phrases.quizResult(q, tools)],
  }));
  const activities = record.activities.map((a): Line => ({
    on: a.lastOn, cells: [w.recentKinds.activity, named({ subject: a.subject, title: a.title }), w.phrases.activityResult(a, tools)],
  }));
  return [...topics, ...quizzes, ...activities];
}

/**
 * The Recent activity rows: the latest topics completed, quizzes taken and activities tried, newest first, as many as
 * `recentLimit` allows. Worked out from the record, so the consumer never passes them. Called by buildView.
 * @param record the checked record
 * @param r the resolved options
 * @returns each row's cells: date, kind, item, result
 */
export function recentRows(record: CheckedRecord, r: Resolved): string[][] {
  if (r.recentLimit === 0) return [];
  return lines(record, r)
    .sort((a, b) => b.on.at.getTime() - a.on.at.getTime())
    .slice(0, r.recentLimit)
    .map((line) => [r.writeDate(line.on), ...line.cells]);
}
