import type { Resolved } from '../validate/options.validate.js';
import type { CheckedRecord, CheckedSubject } from '../validate/record.validate.js';
import { recentRows } from './recent.js';
import type { PassportView, ViewSubject, ViewWeek } from './view.types.js';

/* One subject with its labels; a topic is "Title · Group" as written in the record. */
function subject(s: CheckedSubject, r: Resolved): ViewSubject {
  return {
    name: s.name,
    description: s.description,
    level: s.level,
    lessonsLabel: r.words.phrases.lessonsCompleted(s.lessonsCompleted, r.tools),
    topics: s.topics.map((t) => ({ text: [t.title, t.group].filter(Boolean).join(' · '), dateLabel: r.writeDate(t.completedOn) })),
  };
}

/* The weeks, oldest first, each with its label and time. */
function weeks(record: CheckedRecord, r: Resolved): ViewWeek[] {
  return [...record.weeks]
    .sort((a, b) => a.weekStarting.at.getTime() - b.weekStarting.at.getTime())
    .map((w) => ({ label: r.words.phrases.weekOf(r.writeDate(w.weekStarting)), minutes: w.minutes, minutesLabel: r.words.phrases.duration(w.minutes, r.tools) }));
}

/* The four summary figures. */
function figures(record: CheckedRecord, r: Resolved): PassportView['figures'] {
  const { figures: f, phrases } = r.words;
  const lessons = record.subjects.reduce((sum, s) => sum + s.lessonsCompleted, 0);
  const minutes = record.weeks.reduce((sum, w) => sum + w.minutes, 0);
  return [
    { label: f.lessonsCompleted, value: r.tools.number(lessons) },
    { label: f.quizzesTaken, value: r.tools.number(record.quizzes.length) },
    { label: f.activitiesTried, value: r.tools.number(record.activities.length) },
    { label: f.timeSpent, value: phrases.duration(minutes, r.tools) },
  ];
}

/* The cover's period line, from whichever ends the record has. */
function periodLabel(record: CheckedRecord, r: Resolved): string | null {
  const { from, to } = record.period;
  return r.words.phrases.period({ from: from && r.writeDate(from), to: to && r.writeDate(to) });
}

/* The quiz and activity tables' rows, in the order the record gives them. */
function tables(record: CheckedRecord, r: Resolved): Pick<PassportView, 'quizzes' | 'activities'> {
  const { phrases } = r.words;
  return {
    quizzes: record.quizzes.map((q) => [r.writeDate(q.takenOn), phrases.named(q), phrases.quizResult(q, r.tools)]),
    activities: record.activities.map((a) => [r.writeDate(a.lastOn), phrases.named(a), phrases.activityResult(a, r.tools)]),
  };
}

/**
 * The passport ready to draw: every label built from the checked record, the words and the locale. Called by the renderer
 * once the input has passed its checks.
 * @param record the checked record
 * @param r the resolved options
 * @returns the view
 */
export function buildView(record: CheckedRecord, r: Resolved): PassportView {
  const { words: w, tools } = r;
  return {
    title: w.title,
    learnerName: record.learnerName,
    organisation: record.organisation,
    periodLabel: periodLabel(record, r),
    preparedLabel: w.phrases.prepared(r.writeDate(r.preparedAt)),
    headerTitle: w.phrases.header({ title: w.title, learnerName: record.learnerName }),
    figures: figures(record, r),
    subjects: record.subjects.map((s) => subject(s, r)),
    showRecent: r.recentLimit > 0,
    recent: recentRows(record, r),
    ...tables(record, r),
    weeks: weeks(record, r),
    notice: r.notice,
    footerText: r.footerText,
    words: { sections: w.sections, empty: w.empty, columns: w.columns },
    phrases: { pageOf: (n, of) => w.phrases.pageOf({ n, of }), continued: w.phrases.continued, moreSubjects: (n) => w.phrases.moreSubjects(n, tools) },
  };
}
