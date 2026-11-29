import { describe, expect, it } from 'vitest';
import { PassportValidationError, validatePassport } from '../src/index.ts';
import type { LearnerRecord, PassportOptions } from '../src/types.ts';
import { sampleRecord } from './helpers.ts';

/* The issues a bad input raises, as "path: message" lines. */
function issuesOf(record: unknown, options?: unknown): string[] {
  try {
    validatePassport(record as LearnerRecord, options as PassportOptions);
  } catch (e) {
    if (e instanceof PassportValidationError) return e.issues.map((i) => `${i.path}: ${i.message}`);
    throw e;
  }
  return [];
}

describe('record validation', () => {
  it('accepts a record with only a name', () => {
    expect(issuesOf({ learnerName: 'Amara Okafor' })).toEqual([]);
  });

  it('accepts the full sample', () => {
    expect(issuesOf(sampleRecord())).toEqual([]);
  });

  it('refuses a missing or empty name', () => {
    expect(issuesOf({})).toContain('record.learnerName: is required');
    expect(issuesOf({ learnerName: '   ' })).toContain('record.learnerName: must not be empty');
  });

  it('refuses a record that is not an object', () => {
    expect(issuesOf(null)[0]).toMatch(/^record: must be an object/);
  });

  it('lists every problem at once, with its path', () => {
    const issues = issuesOf({
      learnerName: 'Amara Okafor',
      subjects: [{ name: 'Maths', level: 'expert', lessonsCompleted: -1, topics: [{ title: 'x', completedOn: '2026-02-30' }] }],
      quizzes: [{ title: 'q', scorePercent: 120, takenOn: 'yesterday', passed: 'yes' }],
      activities: [{ title: 'a', bestPercent: 50, attempts: 0, lastOn: '2026-10-01' }],
      minutesByWeek: [{ weekStarting: '2026-10-05', minutes: Number.NaN }],
    });
    expect(issues).toEqual(expect.arrayContaining([
      'subjects[0].level: "expert" is not one of the levels: not_started, foundation, developing, secure',
      'subjects[0].lessonsCompleted: must be 0 or more',
      'subjects[0].topics[0].completedOn: must be a Date, an ISO day ("2026-11-03") or an ISO date-time',
      'quizzes[0].scorePercent: must be 100 or less',
      'quizzes[0].takenOn: must be a Date, an ISO day ("2026-11-03") or an ISO date-time',
      'quizzes[0].passed: must be true, false or left out',
      'activities[0].attempts: must be 1 or more',
      'minutesByWeek[0].minutes: must be a number',
    ].map((m) => `record.${m}`)));
    expect(issues).toHaveLength(8);
  });

  it('refuses a period that ends before it starts', () => {
    expect(issuesOf({ learnerName: 'A', period: { from: '2026-11-01', to: '2026-10-01' } })).toEqual(['record.period: must not end before it starts']);
  });

  it('refuses over-long text and over-long lists', () => {
    expect(issuesOf({ learnerName: 'x'.repeat(201) })).toEqual(['record.learnerName: must be at most 200 characters']);
    expect(issuesOf({ learnerName: 'A', quizzes: 'none' })).toEqual(['record.quizzes: must be a list']);
  });

  it('accepts Date objects and ISO date-times', () => {
    expect(issuesOf({ learnerName: 'A', quizzes: [{ title: 'q', scorePercent: 1, takenOn: new Date('2026-10-01T09:00:00Z') }] })).toEqual([]);
    expect(issuesOf({ learnerName: 'A', quizzes: [{ title: 'q', scorePercent: 1, takenOn: '2026-10-01T09:00:00+01:00' }] })).toEqual([]);
    expect(issuesOf({ learnerName: 'A', quizzes: [{ title: 'q', scorePercent: 1, takenOn: new Date('nope') }] })).toHaveLength(1);
  });

  it('refuses letters the built-in font cannot draw, naming each place they appear', () => {
    const issues = issuesOf({ learnerName: 'Ọlá Adébáyọ̀' });
    expect(issues.map((i) => i.split(':')[0])).toEqual(['text.learnerName', 'text.headerTitle']);
    expect(issues[0]).toMatch(/text\.learnerName: has characters the built-in font cannot draw .*options\.fonts/);
    expect(issuesOf({ learnerName: 'Zoë Müller-Łoś' })[0]).toMatch(/Ł/);
    expect(issuesOf({ learnerName: 'Zoë Müller' })).toEqual([]);
  });
});

describe('options validation', () => {
  const ok = { learnerName: 'A' };

  it('refuses bad colours, page size, locale and recent limit', () => {
    const issues = issuesOf(ok, { branding: { primaryColour: 'navy', accentColour: '#12345' }, pageSize: 'A3', locale: 'not a locale!', recentLimit: 2.5 });
    expect(issues).toEqual(expect.arrayContaining([
      'options.branding.primaryColour: must be a colour such as #1F3A5F',
      'options.branding.accentColour: must be a colour such as #1F3A5F',
      'options.pageSize: must be "A4" or "Letter"',
      'options.recentLimit: must be a whole number',
    ]));
    expect(issues.some((i) => i.startsWith('options.locale'))).toBe(true);
  });

  it('refuses an unknown time zone', () => {
    expect(issuesOf(ok, { timeZone: 'Mars/Olympus' })[0]).toMatch(/^options\.locale \/ options\.timeZone/);
  });

  it('refuses unknown words and words of the wrong form', () => {
    expect(issuesOf(ok, { words: { titel: 'x', sections: { summery: 'x' }, phrases: { lessonsCompleted: 'x' }, columns: { quizzes: ['a', 'b'] } } })).toEqual([
      'options.words.titel: is not a known word',
      'options.words.sections.summery: is not a known word',
      'options.words.phrases.lessonsCompleted: must be a function',
      'options.words.columns.quizzes: must be a list of 3 strings',
    ]);
  });

  it('refuses bad levels', () => {
    expect(issuesOf(ok, { levels: [] })).toContain('options.levels: must have at least one level');
    expect(issuesOf(ok, { levels: [{ id: 'a', label: 'A', colour: '#fff' }, { id: 'a', label: 'B', colour: '#000' }] })).toEqual(['options.levels: level ids must be unique']);
    expect(issuesOf(ok, { levels: [{ id: 'a', label: 'A' }] })).toEqual(['options.levels[0].colour: is required']);
  });

  it('refuses a logo that is not an image, and a missing logo or font file', () => {
    expect(issuesOf(ok, { branding: { logo: Buffer.from('GIF89a') } })).toEqual(['options.branding.logo: must be a PNG or JPEG image']);
    expect(issuesOf(ok, { branding: { logo: '/no/such/logo.png' } })).toEqual(['options.branding.logo: no file at /no/such/logo.png']);
    expect(issuesOf(ok, { fonts: { regular: '/no/such/font.ttf' } })).toEqual(['options.fonts.regular: no file at /no/such/font.ttf']);
    expect(issuesOf(ok, { branding: { logo: { width: 10, height: 0, paths: [] } } })).toEqual([
      'options.branding.logo.height: must be more than 0',
      'options.branding.logo.paths: must have at least one path',
    ]);
  });

  it('reports record and option problems together', () => {
    const issues = issuesOf({}, { pageSize: 'A5' });
    expect(issues).toEqual(['options.pageSize: must be "A4" or "Letter"', 'record.learnerName: is required']);
  });

  it('gives a readable message', () => {
    expect(() => validatePassport({} as LearnerRecord)).toThrow(/The learning passport input is not valid:\n {2}- record\.learnerName: is required/);
  });
});
