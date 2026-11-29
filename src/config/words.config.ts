import type { PassportPhrases, PassportWords, WordTools } from '../types.js';

// The default words, in British English. Every one may be overridden through `options.words`.

const LESSON = { one: 'lesson', other: 'lessons' } as const;
const TRY = { one: 'try', other: 'tries' } as const;
const MORE_SUBJECT = { one: 'more subject', other: 'more subjects' } as const;

/* "45 min", "1 h", "1 h 20 min"; part minutes are rounded to the nearest whole minute. */
function duration(minutes: number, w: WordTools): string {
  const whole = Math.round(minutes);
  if (whole < 60) return `${w.number(whole)} min`;
  const rest = whole % 60;
  const hours = `${w.number(Math.floor(whole / 60))} h`;
  return rest ? `${hours} ${w.number(rest)} min` : hours;
}

/* "2 November 2026 to 10 November 2026", "From 2 November 2026", "Up to 10 November 2026", or no line. */
function period(dates: { from: string | null; to: string | null }): string | null {
  if (dates.from && dates.to) return `${dates.from} to ${dates.to}`;
  if (dates.from) return `From ${dates.from}`;
  if (dates.to) return `Up to ${dates.to}`;
  return null;
}

/* "80%, passed", "40%, not passed yet", or the score alone when no pass mark applies. */
function quizResult(quiz: { scorePercent: number; passed: boolean | null }, w: WordTools): string {
  const score = w.percent(quiz.scorePercent);
  if (quiz.passed === null) return score;
  return quiz.passed ? `${score}, passed` : `${score}, not passed yet`;
}

/** The default phrases, exported so an override can wrap one of them. */
export const DEFAULT_PHRASES: Readonly<PassportPhrases> = Object.freeze({
  lessonsCompleted: (n: number, w: WordTools) => `${w.count(n, LESSON)} completed`,
  quizResult,
  activityResult: (a: { bestPercent: number; attempts: number }, w: WordTools) => `Best ${w.percent(a.bestPercent)}, ${w.count(a.attempts, TRY)}`,
  duration,
  period,
  weekOf: (date: string) => `Week of ${date}`,
  prepared: (date: string) => `Prepared ${date}`,
  pageOf: (page: { n: number; of: number }) => `Page ${page.n} of ${page.of}`,
  continued: (name: string) => `${name}, continued`,
  moreSubjects: (n: number, w: WordTools) => `and ${w.count(n, MORE_SUBJECT)} in the record`,
  header: (parts: { title: string; learnerName: string }) => `${parts.title} · ${parts.learnerName}`,
  named: (parts: { subject: string | null; title: string }) => (parts.subject ? `${parts.subject}: ${parts.title}` : parts.title),
});

/* The default words, typed so each table's headings keep their count. */
const WORDS: PassportWords = {
  title: 'Learning Passport',
  sections: {
    summary: 'Summary', subjects: 'Subjects and levels', recent: 'Recent activity', quizzes: 'Quizzes',
    activities: 'Activity best scores', weeks: 'Time spent by week',
  },
  figures: { lessonsCompleted: 'Lessons completed', quizzesTaken: 'Quizzes taken', activitiesTried: 'Activities tried', timeSpent: 'Time spent' },
  empty: {
    subjects: 'No subjects in this period.', recent: 'Nothing done in this period.', quizzes: 'No quizzes in this period.',
    activities: 'No activities in this period.', weeks: 'No time recorded in this period.',
  },
  columns: {
    recent: ['Date', 'Kind', 'Item', 'Result'],
    quizzes: ['Date', 'Quiz', 'Score'],
    activities: ['Last tried', 'Activity', 'Best score'],
  },
  recentKinds: { lesson: 'Lesson', quiz: 'Quiz', activity: 'Activity' },
  phrases: DEFAULT_PHRASES,
};

/** The default words. */
export const DEFAULT_WORDS: Readonly<PassportWords> = Object.freeze(WORDS);
