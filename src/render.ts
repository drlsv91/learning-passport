import type { Writable } from 'node:stream';
import { checkBuiltInFontText } from './model/encodable.js';
import { buildView } from './model/view.js';
import type { Look } from './model/look.types.js';
import type { PassportView } from './model/view.types.js';
import { createDocument } from './pdf/document.js';
import { drawPassport } from './pdf/draw.js';
import type { Doc } from './pdf/context.js';
import type { LearnerRecord, PassportOptions } from './types.js';
import { Issues } from './validate/issues.js';
import { resolveOptions } from './validate/options.validate.js';
import { checkRecord } from './validate/record.validate.js';

/**
 * Checks the record and the options together and builds the view, throwing every problem at once. Used by the public
 * functions below and by the tests; not part of the package's public API.
 * @param record the learner record
 * @param options the options
 * @returns the view and the look
 * @throws PassportValidationError listing every problem found
 */
export function preparePassport(record: LearnerRecord, options?: PassportOptions): { view: PassportView; look: Look } {
  const issues = new Issues();
  const resolved = resolveOptions(issues, options);
  const checked = checkRecord(issues, record, new Set(resolved.look.levels.keys()));
  issues.throwIfAny();
  const view = buildView(checked, resolved);
  if (resolved.builtInFonts) checkBuiltInFontText(issues, view);
  issues.throwIfAny();
  return { view, look: resolved.look };
}

/**
 * Checks a record and options without drawing anything, for example before queueing a passport to be made later.
 * @param record the learner record
 * @param options the options
 * @throws PassportValidationError listing every problem found
 */
export function validatePassport(record: LearnerRecord, options?: PassportOptions): void {
  preparePassport(record, options);
}

/* The document drawn and ended; its bytes flow to whoever listens. */
function drawnDocument(prepared: { view: PassportView; look: Look }): Doc {
  const doc = createDocument(prepared.look, { title: prepared.view.headerTitle, author: prepared.look.productName });
  drawPassport(doc, prepared.view, prepared.look);
  return doc;
}

/**
 * Makes the learning passport PDF: a certificate-style cover, then the detailed record.
 * @param record the learner record; only `learnerName` is required
 * @param options branding, levels, words, locale and the rest; all optional
 * @returns the PDF's bytes
 * @throws PassportValidationError (the promise rejects) when the record or the options are not right
 * @example
 * const pdf = await generatePassport({ learnerName: 'Amara Okafor' }, { branding: { productName: 'Bright Steps' } });
 */
export async function generatePassport(record: LearnerRecord, options?: PassportOptions): Promise<Buffer> {
  const prepared = preparePassport(record, options);
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const doc = drawnDocument(prepared);
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
}

/**
 * Writes the learning passport PDF to a stream, such as a file or an HTTP response. The input is checked before a single
 * byte is written, so an invalid record never leaves a half-written file.
 * @param record the learner record; only `learnerName` is required
 * @param options branding, levels, words, locale and the rest; all optional
 * @param writable where the PDF goes
 * @returns a promise that settles when the stream has finished (or failed)
 * @throws PassportValidationError (the promise rejects) when the record or the options are not right
 */
export async function writePassport(record: LearnerRecord, options: PassportOptions | undefined, writable: Writable): Promise<void> {
  const prepared = preparePassport(record, options);
  return new Promise((resolve, reject) => {
    const doc = drawnDocument(prepared);
    writable.on('finish', resolve);
    writable.on('error', reject);
    doc.on('error', reject);
    doc.pipe(writable);
    doc.end();
  });
}
