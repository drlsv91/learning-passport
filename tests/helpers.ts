// Shared test fixtures and a recording render, defined once for every test file. All names and data are fictional.
import { createRequire } from 'node:module';
import { crc32, deflateSync } from 'node:zlib';
import { createDocument } from '../src/pdf/document.ts';
import { drawPassport } from '../src/pdf/draw.ts';
import { preparePassport } from '../src/render.ts';
import type { LearnerRecord, PassportOptions, PassportQuiz, PassportTopic } from '../src/types.ts';

const require = createRequire(import.meta.url);
const { PDFDocument: PdfLib } = require('pdf-lib') as typeof import('pdf-lib');

/** A fixed day so no test depends on the clock. */
export const PREPARED = '2026-11-29';

/** A small, complete record. */
export function sampleRecord(overrides: Partial<LearnerRecord> = {}): LearnerRecord {
  return {
    learnerName: 'Amara Okafor',
    organisation: 'Riverside Learning Centre',
    period: { from: '2026-09-01', to: '2026-11-27' },
    subjects: [
      { name: 'Mathematics', level: 'secure', lessonsCompleted: 3, topics: [{ title: 'Place value', group: 'Number', completedOn: '2026-09-03' }] },
      { name: 'English', level: 'foundation', lessonsCompleted: 1, topics: [{ title: 'Nouns', completedOn: '2026-09-10' }] },
    ],
    quizzes: [{ title: 'Place value', subject: 'Mathematics', scorePercent: 80, passed: true, takenOn: '2026-09-04' }],
    activities: [{ title: 'Number bonds', subject: 'Mathematics', bestPercent: 90, attempts: 2, lastOn: '2026-09-05' }],
    minutesByWeek: [{ weekStarting: '2026-08-31', minutes: 95 }],
    ...overrides,
  };
}

/** `n` topics, one a day from 1 September 2026. */
export const manyTopics = (n: number): PassportTopic[] =>
  Array.from({ length: n }, (_, i) => ({ title: `Topic ${i + 1}`, completedOn: new Date(Date.UTC(2026, 8, 1 + (i % 80))) }));

/** `n` quizzes. */
export const manyQuizzes = (n: number): PassportQuiz[] =>
  Array.from({ length: n }, (_, i) => ({ title: `Quiz ${i + 1}`, scorePercent: i % 101, takenOn: '2026-10-01' }));

/** One piece of text drawn: what, on which page (0 is the cover), where, and at what size. */
export interface Drawn { text: string; page: number; y: number; size: number }

/** The page geometry the drawing used. */
export interface Recorded { texts: Drawn[]; pages: number; pageHeight: number }

/* Wraps the document so every text call is recorded with its page. */
function record(doc: PDFKit.PDFDocument, texts: Drawn[]): void {
  let page = 0;
  const raw = doc as unknown as Record<string, (...a: unknown[]) => unknown> & { _fontSize: number };
  const { text, addPage, switchToPage } = raw;
  raw.text = function (this: unknown, ...a: unknown[]) {
    if (typeof a[0] === 'string') texts.push({ text: a[0], page, y: Number(a[2] ?? doc.y), size: raw._fontSize });
    return text!.apply(doc, a);
  };
  raw.addPage = function (...a: unknown[]) {
    const out = addPage!.apply(doc, a);
    page = doc.bufferedPageRange().count - 1;
    return out;
  };
  raw.switchToPage = function (...a: unknown[]) {
    page = Number(a[0]);
    return switchToPage!.apply(doc, a);
  };
}

/** Draws a passport while recording every piece of text, without writing a file. */
export function drawRecorded(rec: LearnerRecord, options: PassportOptions = {}): Recorded {
  const { view, look } = preparePassport(rec, { preparedAt: PREPARED, ...options });
  const doc = createDocument(look, { title: 'test', author: null });
  const texts: Drawn[] = [];
  record(doc, texts);
  drawPassport(doc, view, look);
  const pages = doc.bufferedPageRange().count;
  const pageHeight = doc.page.height;
  doc.end();
  return { texts, pages, pageHeight };
}

/** The page count and the size of each page of a PDF, read back with pdf-lib. */
export async function readPdf(bytes: Buffer): Promise<{ pages: number; sizes: { width: number; height: number }[]; title: string | undefined }> {
  const pdf = await PdfLib.load(bytes);
  return { pages: pdf.getPageCount(), sizes: pdf.getPages().map((p) => p.getSize()), title: pdf.getTitle() };
}

/* One PNG chunk: length, type, data and CRC. */
function chunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([head, body, crc]);
}

/** A valid solid-grey PNG of the size asked for, built in memory so no image file is needed. */
export function makePng(width: number, height: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 0, 0, 0, 0], 8); // 8-bit greyscale
  const rows = Buffer.concat(Array.from({ length: height }, () => Buffer.concat([Buffer.from([0]), Buffer.alloc(width, 0x80)])));
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
