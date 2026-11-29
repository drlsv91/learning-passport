import { describe, expect, it } from 'vitest';
import { LAYOUT } from '../src/config/layout.config.ts';
import { drawRecorded, manyQuizzes, manyTopics, sampleRecord, type Recorded } from './helpers.ts';

/* The texts on one page. */
const onPage = (r: Recorded, page: number): string[] => r.texts.filter((t) => t.page === page).map((t) => t.text);
/* The bottom of the room the record may write in, above the footer. */
const contentFoot = (r: Recorded): number => r.pageHeight - LAYOUT.margin - LAYOUT.footer;
const footerY = (r: Recorded): number => r.pageHeight - LAYOUT.margin - 24;

describe('long lists continue on new pages', () => {
  it('carries a long subject card over with its bar repeated, continued', () => {
    const r = drawRecorded(sampleRecord({ subjects: [{ name: 'Mathematics', level: 'secure', lessonsCompleted: 120, topics: manyTopics(120) }] }));
    const continued = r.texts.filter((t) => t.text === 'Mathematics, continued');
    expect(continued.length).toBeGreaterThanOrEqual(3);
    expect(new Set(continued.map((t) => t.page)).size).toBe(continued.length);
    expect(r.texts.filter((t) => /^Topic \d+$/.test(t.text))).toHaveLength(120);
  });

  it('carries a long table over with a continued heading and its column headings again', () => {
    const r = drawRecorded(sampleRecord({ quizzes: manyQuizzes(90) }), { recentLimit: 0 });
    const continued = r.texts.filter((t) => t.text === 'Quizzes, continued');
    expect(continued.length).toBeGreaterThanOrEqual(2);
    for (const c of continued) expect(onPage(r, c.page)).toContain('Quiz');
    expect(r.texts.filter((t) => /^Quiz \d+$/.test(t.text))).toHaveLength(90);
  });

  it('carries a long week chart over with a continued heading', () => {
    const weeks = Array.from({ length: 60 }, (_, i) => ({ weekStarting: new Date(Date.UTC(2025, 0, 6 + 7 * i)), minutes: 30 + i }));
    const r = drawRecorded(sampleRecord({ minutesByWeek: weeks }));
    expect(r.texts.some((t) => t.text === 'Time spent by week, continued')).toBe(true);
    expect(r.texts.filter((t) => t.text.startsWith('Week of '))).toHaveLength(60);
  });

  it('keeps a short table whole rather than splitting it', () => {
    const r = drawRecorded(sampleRecord({ quizzes: manyQuizzes(8) }), { recentLimit: 0 });
    const pages = new Set(r.texts.filter((t) => /^Quiz \d+$/.test(t.text)).map((t) => t.page));
    expect(pages.size).toBe(1);
  });

  it('never writes record text into the footer', () => {
    const r = drawRecorded(sampleRecord({
      subjects: Array.from({ length: 12 }, (_, i) => ({ name: `Subject ${i}`, description: 'A description long enough to wrap. '.repeat(6), level: 'developing', lessonsCompleted: 7, topics: manyTopics(7) })),
      quizzes: manyQuizzes(70),
    }));
    const body = r.texts.filter((t) => t.page > 0 && t.y > LAYOUT.header && t.y !== footerY(r));
    expect(body.length).toBeGreaterThan(100);
    for (const t of body) expect(t.y + t.size).toBeLessThanOrEqual(contentFoot(r) + 1);
  });

  it('numbers every record page, counting the cover', () => {
    const r = drawRecorded(sampleRecord({ quizzes: manyQuizzes(90) }));
    const numbers = r.texts.filter((t) => /^Page \d+ of \d+$/.test(t.text));
    expect(numbers.map((t) => t.text)).toEqual(Array.from({ length: r.pages - 1 }, (_, i) => `Page ${i + 2} of ${r.pages}`));
  });
});

describe('the cover', () => {
  it('stays one page with many subjects, saying how many more are in the record', () => {
    const subjects = Array.from({ length: 40 }, (_, i) => ({ name: `Subject ${i + 1}`, level: 'foundation', lessonsCompleted: 1 }));
    const r = drawRecorded(sampleRecord({ subjects }));
    const cover = onPage(r, 0);
    const more = cover.find((t) => t.startsWith('and '));
    const shown = cover.filter((t) => /^Subject \d+$/.test(t)).length;
    expect(more).toBe(`and ${40 - shown} more subjects in the record`);
    expect(shown).toBeGreaterThan(5);
    for (const t of r.texts.filter((x) => x.page === 0)) expect(t.y + t.size).toBeLessThanOrEqual(r.pageHeight - LAYOUT.coverBorderInset);
  });

  it('cuts a very long name or subject to fit, never running off the page', () => {
    const long = 'Wolfeschlegelsteinhausenbergerdorff '.repeat(5).trim();
    const r = drawRecorded({ learnerName: long, subjects: [{ name: long, level: 'secure', lessonsCompleted: 1 }] });
    const cover = onPage(r, 0);
    expect(cover.filter((t) => t.endsWith('…')).length).toBeGreaterThanOrEqual(2);
    expect(cover).not.toContain(long);
  });

  it('shows the product name in the band when there is no logo', () => {
    const r = drawRecorded({ learnerName: 'A' }, { branding: { productName: 'Bright Steps' } });
    expect(onPage(r, 0)).toContain('Bright Steps');
    expect(onPage(r, 1)).toContain('Bright Steps');
  });

  it('cuts a long footer text to its lines', () => {
    const r = drawRecorded({ learnerName: 'A' }, { footerText: 'Content credit. '.repeat(30) });
    const footers = r.texts.filter((t) => t.text.startsWith('Content credit.'));
    expect(footers.length).toBeGreaterThanOrEqual(2);
    for (const f of footers) expect(f.text.endsWith('…')).toBe(true);
  });
});
