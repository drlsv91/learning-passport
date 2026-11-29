import { describe, expect, it } from 'vitest';
import { DEFAULT_PHRASES } from '../src/index.ts';
import { wordTools } from '../src/model/word-tools.ts';
import { preparePassport } from '../src/render.ts';
import type { LearnerRecord, PassportOptions } from '../src/types.ts';
import { PREPARED, sampleRecord } from './helpers.ts';

const viewOf = (record: LearnerRecord, options: PassportOptions = {}) => preparePassport(record, { preparedAt: PREPARED, ...options }).view;
const en = wordTools('en-GB');

describe('default phrases', () => {
  it('counts lessons with the right plural', () => {
    expect(DEFAULT_PHRASES.lessonsCompleted(0, en)).toBe('0 lessons completed');
    expect(DEFAULT_PHRASES.lessonsCompleted(1, en)).toBe('1 lesson completed');
    expect(DEFAULT_PHRASES.lessonsCompleted(1250, en)).toBe('1,250 lessons completed');
  });

  it('writes quiz results with and without a pass mark', () => {
    expect(DEFAULT_PHRASES.quizResult({ scorePercent: 80, passed: true }, en)).toBe('80%, passed');
    expect(DEFAULT_PHRASES.quizResult({ scorePercent: 40, passed: false }, en)).toBe('40%, not passed yet');
    expect(DEFAULT_PHRASES.quizResult({ scorePercent: 62.5, passed: null }, en)).toBe('62.5%');
  });

  it('writes activity results', () => {
    expect(DEFAULT_PHRASES.activityResult({ bestPercent: 80, attempts: 1 }, en)).toBe('Best 80%, 1 try');
    expect(DEFAULT_PHRASES.activityResult({ bestPercent: 100, attempts: 3 }, en)).toBe('Best 100%, 3 tries');
  });

  it('writes durations', () => {
    expect(DEFAULT_PHRASES.duration(0, en)).toBe('0 min');
    expect(DEFAULT_PHRASES.duration(45.4, en)).toBe('45 min');
    expect(DEFAULT_PHRASES.duration(60, en)).toBe('1 h');
    expect(DEFAULT_PHRASES.duration(80, en)).toBe('1 h 20 min');
  });

  it('writes the period from whichever ends are known', () => {
    expect(DEFAULT_PHRASES.period({ from: 'A', to: 'B' })).toBe('A to B');
    expect(DEFAULT_PHRASES.period({ from: 'A', to: null })).toBe('From A');
    expect(DEFAULT_PHRASES.period({ from: null, to: 'B' })).toBe('Up to B');
    expect(DEFAULT_PHRASES.period({ from: null, to: null })).toBeNull();
  });
});

describe('the view built from a record', () => {
  it('computes the summary figures from the numbers', () => {
    const view = viewOf(sampleRecord({ minutesByWeek: [{ weekStarting: '2026-08-31', minutes: 50 }, { weekStarting: '2026-09-07', minutes: 70 }] }));
    expect(view.figures.map((f) => `${f.label}: ${f.value}`)).toEqual(['Lessons completed: 4', 'Quizzes taken: 1', 'Activities tried: 1', 'Time spent: 2 h']);
  });

  it('labels subjects, topics, quizzes, activities and weeks', () => {
    const view = viewOf(sampleRecord());
    expect(view.subjects[0]).toMatchObject({ name: 'Mathematics', level: 'secure', lessonsLabel: '3 lessons completed' });
    expect(view.subjects[0]?.topics[0]).toEqual({ text: 'Place value · Number', dateLabel: '3 September 2026' });
    expect(view.subjects[1]?.lessonsLabel).toBe('1 lesson completed');
    expect(view.quizzes).toEqual([['4 September 2026', 'Mathematics: Place value', '80%, passed']]);
    expect(view.activities).toEqual([['5 September 2026', 'Mathematics: Number bonds', 'Best 90%, 2 tries']]);
    expect(view.weeks).toEqual([{ label: 'Week of 31 August 2026', minutes: 95, minutesLabel: '1 h 35 min' }]);
    expect(view.periodLabel).toBe('1 September 2026 to 27 November 2026');
    expect(view.preparedLabel).toBe('Prepared 29 November 2026');
    expect(view.headerTitle).toBe('Learning Passport · Amara Okafor');
  });

  it('keeps ISO days on their calendar day and writes date-times in the time zone', () => {
    const record: LearnerRecord = { learnerName: 'A', quizzes: [
      { title: 'Day', scorePercent: 1, takenOn: '2026-10-01' },
      { title: 'Late', scorePercent: 1, takenOn: '2026-10-01T23:30:00Z' },
    ] };
    expect(viewOf(record, { timeZone: 'Pacific/Kiritimati' }).quizzes.map((q) => q[0])).toEqual(['1 October 2026', '2 October 2026']);
    expect(viewOf(record, { timeZone: 'America/New_York' }).quizzes.map((q) => q[0])).toEqual(['1 October 2026', '1 October 2026']);
  });

  it('lists recent activity newest first, up to the limit, and leaves it out at 0', () => {
    const view = viewOf(sampleRecord(), { recentLimit: 3 });
    expect(view.recent).toEqual([
      ['10 September 2026', 'Lesson', 'English: Nouns', ''],
      ['5 September 2026', 'Activity', 'Mathematics: Number bonds', 'Best 90%, 2 tries'],
      ['4 September 2026', 'Quiz', 'Mathematics: Place value', '80%, passed'],
    ]);
    expect(viewOf(sampleRecord(), { recentLimit: 0 })).toMatchObject({ showRecent: false, recent: [] });
  });

  it('sorts weeks oldest first', () => {
    const view = viewOf({ learnerName: 'A', minutesByWeek: [{ weekStarting: '2026-09-14', minutes: 1 }, { weekStarting: '2026-09-07', minutes: 2 }] });
    expect(view.weeks.map((w) => w.minutes)).toEqual([2, 1]);
  });
});

describe('custom words and locale', () => {
  it('uses another language through the words and the locale', () => {
    const view = viewOf(sampleRecord(), {
      locale: 'fr-FR',
      words: {
        title: 'Passeport d’apprentissage',
        sections: { summary: 'Résumé' },
        phrases: {
          lessonsCompleted: (n, w) => `${w.count(n, { one: 'leçon terminée', other: 'leçons terminées' })}`,
          quizResult: (q, w) => `${w.percent(q.scorePercent)}${q.passed ? ', réussi' : ''}`,
          prepared: (d) => `Préparé le ${d}`,
        },
      },
    });
    expect(view.title).toBe('Passeport d’apprentissage');
    expect(view.words.sections).toMatchObject({ summary: 'Résumé', subjects: 'Subjects and levels' });
    expect(view.subjects.map((s) => s.lessonsLabel)).toEqual(['3 leçons terminées', '1 leçon terminée']);
    expect(view.quizzes[0]).toEqual(['4 septembre 2026', 'Mathematics: Place value', '80 %, réussi']);
    expect(view.preparedLabel).toBe('Préparé le 29 novembre 2026');
  });

  it('picks plural forms by the locale’s rules', () => {
    const pl = wordTools('pl-PL');
    const forms = { one: 'lekcja', few: 'lekcje', many: 'lekcji', other: 'lekcji' };
    expect([1, 2, 5, 22].map((n) => pl.count(n, forms))).toEqual(['1 lekcja', '2 lekcje', '5 lekcji', '22 lekcje']);
  });

  it('uses a custom date format', () => {
    const view = viewOf(sampleRecord(), { dateFormat: { year: 'numeric', month: '2-digit', day: '2-digit' } });
    expect(view.quizzes[0]?.[0]).toBe('04/09/2026');
  });
});

describe('custom levels', () => {
  const levels = [
    { id: 'bronze', label: 'Bronze', colour: '#CD7F32' },
    { id: 'gold', label: 'Gold', colour: '#FFD700', textColour: '#333333' },
  ];

  it('accepts subjects at the custom levels and gives each badge a readable text colour', () => {
    const { look } = preparePassport({ learnerName: 'A', subjects: [{ name: 'Art', level: 'gold', lessonsCompleted: 1 }] }, { levels });
    expect([...look.levels.keys()]).toEqual(['bronze', 'gold']);
    expect(look.levels.get('bronze')).toEqual({ label: 'Bronze', background: '#CD7F32', text: '#000000' });
    expect(look.levels.get('gold')?.text).toBe('#333333');
  });

  it('refuses the default level ids once custom levels are set', () => {
    expect(() => preparePassport({ learnerName: 'A', subjects: [{ name: 'Art', level: 'secure', lessonsCompleted: 1 }] }, { levels })).toThrow(/"secure" is not one of the levels: bronze, gold/);
  });

  it('picks white text on a dark badge', () => {
    const { look } = preparePassport({ learnerName: 'A' }, { levels: [{ id: 'x', label: 'X', colour: '#123' }] });
    expect(look.levels.get('x')).toEqual({ label: 'X', background: '#112233', text: '#FFFFFF' });
  });
});
