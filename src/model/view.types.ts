import type { PassportWords } from '../types.js';

/** One subject, ready to draw. */
export interface ViewSubject {
  name: string;
  description: string | null;
  /** The level's id, for its badge. */
  level: string;
  lessonsLabel: string;
  topics: { text: string; dateLabel: string }[];
}

/** One week's bar. */
export interface ViewWeek {
  label: string;
  minutes: number;
  minutesLabel: string;
}

/**
 * The passport ready to draw: every label made from the record's numbers and dates and the words, so the drawing never
 * formats anything itself.
 */
export interface PassportView {
  title: string;
  learnerName: string;
  organisation: string | null;
  periodLabel: string | null;
  preparedLabel: string;
  headerTitle: string;
  figures: { label: string; value: string }[];
  subjects: ViewSubject[];
  /** Whether the Recent activity section is drawn (`recentLimit` above 0). */
  showRecent: boolean;
  recent: string[][];
  quizzes: string[][];
  activities: string[][];
  weeks: ViewWeek[];
  notice: { title: string | null; text: string } | null;
  footerText: string | null;
  words: Pick<PassportWords, 'sections' | 'empty' | 'columns'>;
  phrases: { pageOf(n: number, of: number): string; continued(name: string): string; moreSubjects(n: number): string };
}
