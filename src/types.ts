// The public shapes: what a consumer passes in (the learner record and the options) and the words they may override.

/** A day or a moment: a `Date`, an ISO day (`"2026-11-03"`) or an ISO date-time (`"2026-11-03T14:20:00Z"`). */
export type DateInput = Date | string;

/** One topic (a lesson, a unit, a module...) the learner completed in a subject. */
export interface PassportTopic {
  /** What the topic is called, e.g. "Adding fractions". */
  title: string;
  /** An optional grouping shown after the title, e.g. the unit: "Adding fractions · Fractions". */
  group?: string;
  /** When it was completed. */
  completedOn: DateInput;
}

/** One subject over the period: its level, how many lessons were completed and the topics behind them. */
export interface PassportSubject {
  /** The subject's name, e.g. "Mathematics". */
  name: string;
  /** An optional short description, shown under the subject's bar in the record. */
  description?: string;
  /** The id of one of the configured levels (see `PassportOptions.levels`), e.g. `"developing"`. */
  level: string;
  /** Lessons completed in the subject; a whole number, 0 or more. */
  lessonsCompleted: number;
  /** The topics completed, shown in the order given. */
  topics?: PassportTopic[];
}

/** One quiz taken. */
export interface PassportQuiz {
  title: string;
  /** The subject the quiz belongs to, shown before its title. */
  subject?: string;
  /** The score, 0 to 100. */
  scorePercent: number;
  /** Whether it reached a pass mark. Leave it out for a quiz with no pass mark: the score is shown alone. */
  passed?: boolean;
  takenOn: DateInput;
}

/** One activity (or practice set) with the best of the learner's tries. */
export interface PassportActivity {
  title: string;
  subject?: string;
  /** The best score of all tries, 0 to 100. */
  bestPercent: number;
  /** How many tries; a whole number, 1 or more. */
  attempts: number;
  /** When it was last tried. */
  lastOn: DateInput;
}

/** Minutes of learning in one week. */
export interface PassportWeek {
  /** The first day of the week. */
  weekStarting: DateInput;
  /** Whole or part minutes, 0 or more. */
  minutes: number;
}

/** The learner record a passport is drawn from. Only `learnerName` is required; every list may be left out or empty. */
export interface LearnerRecord {
  learnerName: string;
  /** The school, centre or programme, shown on the cover under the name. */
  organisation?: string;
  /** The period the record covers. Either end may be left out. */
  period?: { from?: DateInput; to?: DateInput };
  subjects?: PassportSubject[];
  quizzes?: PassportQuiz[];
  activities?: PassportActivity[];
  minutesByWeek?: PassportWeek[];
}

/** A logo drawn as vector paths (an SVG's own `d` attributes), sharp at any print size. */
export interface VectorLogo {
  /** The drawing's viewBox width and height. */
  width: number;
  height: number;
  /** Each path's `d` data and its fill colour (`#RRGGBB`); a path with no fill is drawn in the band's text colour. */
  paths: { d: string; fill?: string }[];
}

/** A logo: a PNG or JPEG as a `Buffer`, a path to a PNG or JPEG file, or vector paths. */
export type LogoSource = Buffer | string | VectorLogo;

/** The look of the passport. Every colour is `#RGB` or `#RRGGBB`. */
export interface PassportBranding {
  /** Your product's name: the document's author, and shown in the cover band when there is no logo. */
  productName?: string;
  logo?: LogoSource;
  /** The bands, section headings and week bars. */
  primaryColour?: string;
  /** The cover's rule and border. */
  accentColour?: string;
}

/** One level a subject can be at, in order from the lowest. */
export interface LevelDefinition {
  /** What a subject's `level` names, e.g. `"secure"`. */
  id: string;
  /** The words on the badge, e.g. "Secure". */
  label: string;
  /** The badge's background. */
  colour: string;
  /** The badge's text colour; by default black or white, whichever reads better on `colour`. */
  textColour?: string;
}

/** A font: a path to a TrueType/OpenType file, or its bytes. */
export type FontSource = string | Buffer;

/** The plural forms of a word, by `Intl.PluralRules` category; `other` is required. */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** The helpers every phrase is given, bound to the passport's locale. */
export interface WordTools {
  locale: string;
  /** A number in the locale's digits, e.g. "1,250". */
  number(n: number): string;
  /** A percentage, e.g. "80%". */
  percent(n: number): string;
  /** The form of a word for a count, e.g. `plural(1, { one: 'try', other: 'tries' })` is "try". */
  plural(n: number, forms: PluralForms): string;
  /** A count with its word, e.g. `count(3, { one: 'lesson', other: 'lessons' })` is "3 lessons". */
  count(n: number, forms: PluralForms): string;
}

/** The phrases the library builds from numbers, dates and words. Override any of them for another language. */
export interface PassportPhrases {
  /** "3 lessons completed". */
  lessonsCompleted(n: number, w: WordTools): string;
  /** "80%, passed", "40%, not passed yet", or "65%" when the quiz has no pass mark. */
  quizResult(quiz: { scorePercent: number; passed: boolean | null }, w: WordTools): string;
  /** "Best 80%, 3 tries". */
  activityResult(activity: { bestPercent: number; attempts: number }, w: WordTools): string;
  /** "45 min", "1 h 20 min". */
  duration(minutes: number, w: WordTools): string;
  /** The cover's period line from the formatted dates, or null for no line. */
  period(dates: { from: string | null; to: string | null }): string | null;
  /** "Week of 9 November 2026". */
  weekOf(date: string): string;
  /** "Prepared 29 November 2026". */
  prepared(date: string): string;
  /** "Page 2 of 5". */
  pageOf(page: { n: number; of: number }): string;
  /** A section or card carried over to a new page: "Mathematics, continued". */
  continued(name: string): string;
  /** The cover's last row when not every subject fits there: "and 4 more subjects in the record". */
  moreSubjects(n: number, w: WordTools): string;
  /** The record pages' header: "Learning Passport · Amara Okafor". */
  header(parts: { title: string; learnerName: string }): string;
  /** An item named with its subject: "Mathematics: Adding fractions". */
  named(parts: { subject: string | null; title: string }): string;
}

/** Every word the passport shows. */
export interface PassportWords {
  title: string;
  sections: { summary: string; subjects: string; recent: string; quizzes: string; activities: string; weeks: string };
  figures: { lessonsCompleted: string; quizzesTaken: string; activitiesTried: string; timeSpent: string };
  empty: { subjects: string; recent: string; quizzes: string; activities: string; weeks: string };
  /** Table headings; each list keeps its length. */
  columns: { recent: [string, string, string, string]; quizzes: [string, string, string]; activities: [string, string, string] };
  recentKinds: { lesson: string; quiz: string; activity: string };
  phrases: PassportPhrases;
}

/** Any part of the words, merged over the defaults. */
export type WordsOverride = {
  [K in keyof PassportWords]?: PassportWords[K] extends string ? string : Partial<PassportWords[K]>;
};

/** How the passport is made. Every option may be left out. */
export interface PassportOptions {
  branding?: PassportBranding;
  /** The levels in order from the lowest; by default Not started, Foundation, Developing, Secure. */
  levels?: readonly LevelDefinition[];
  words?: WordsOverride;
  /** A BCP 47 locale for dates, numbers and plurals; `"en-GB"` by default. */
  locale?: string;
  /** An IANA time zone for date-times (ISO days are always that calendar day); `"UTC"` by default. */
  timeZone?: string;
  /** How dates are written; `{ day: 'numeric', month: 'long', year: 'numeric' }` by default. */
  dateFormat?: Intl.DateTimeFormatOptions;
  pageSize?: 'A4' | 'Letter';
  /** Your own fonts. By default the built-in Helvetica, which covers Western European letters only. */
  fonts?: { regular?: FontSource; bold?: FontSource };
  /** A boxed note at the start of the record, e.g. what the passport is and is not. */
  notice?: { title?: string; text: string };
  /** A line (or two) at the foot of every page, e.g. a content credit. */
  footerText?: string;
  /** The day the passport is prepared; now by default. */
  preparedAt?: DateInput;
  /** How many lines the Recent activity section shows; 10 by default, 0 leaves the section out. */
  recentLimit?: number;
}
