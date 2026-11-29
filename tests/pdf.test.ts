import { existsSync, readFileSync } from 'node:fs';
import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { generatePassport, logoFromSvg, PassportValidationError, writePassport } from '../src/index.ts';
import { makePng, readPdf, sampleRecord, PREPARED } from './helpers.ts';

describe('generatePassport', () => {
  it('makes a PDF that parses, with a cover and record pages', async () => {
    const pdf = await generatePassport(sampleRecord(), { preparedAt: PREPARED });
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    const read = await readPdf(pdf);
    expect(read.pages).toBe(2);
    expect(read.sizes[0]).toEqual({ width: 595.28, height: 841.89 });
    expect(read.title).toBe('Learning Passport · Amara Okafor');
  });

  it('makes a passport from a name alone', async () => {
    const read = await readPdf(await generatePassport({ learnerName: 'Amara Okafor' }));
    expect(read.pages).toBe(2);
  });

  it('uses Letter pages when asked', async () => {
    const read = await readPdf(await generatePassport(sampleRecord(), { pageSize: 'Letter' }));
    expect(read.sizes.every((s) => s.width === 612 && s.height === 792)).toBe(true);
  });

  it('draws a PNG logo, a vector logo and custom colours', async () => {
    const branding = { productName: 'Bright Steps', primaryColour: '#0B6E4F', accentColour: '#F2A541' };
    const png = await generatePassport(sampleRecord(), { branding: { ...branding, logo: makePng(40, 10) } });
    const vector = await generatePassport(sampleRecord(), { branding: { ...branding, logo: { width: 10, height: 10, paths: [{ d: 'M0 0 H10 V10 H0 Z' }] } } });
    expect((await readPdf(png)).pages).toBe(2);
    expect((await readPdf(vector)).pages).toBe(2);
  });

  it('rejects with every problem when the input is not right', async () => {
    await expect(generatePassport({ learnerName: '' })).rejects.toBeInstanceOf(PassportValidationError);
  });
});

describe('writePassport', () => {
  it('streams the same kind of PDF to a writable', async () => {
    const out = new PassThrough();
    const chunks: Buffer[] = [];
    out.on('data', (c: Buffer) => chunks.push(c));
    await writePassport(sampleRecord(), { preparedAt: PREPARED }, out);
    const pdf = Buffer.concat(chunks);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect((await readPdf(pdf)).pages).toBe(2);
  });

  it('writes nothing when the input is not right', async () => {
    const out = new PassThrough();
    let written = 0;
    out.on('data', (c: Buffer) => (written += c.length));
    await expect(writePassport({ learnerName: '' }, undefined, out)).rejects.toBeInstanceOf(PassportValidationError);
    expect(written).toBe(0);
  });
});

describe('logoFromSvg', () => {
  it('reads the viewBox and the filled paths', () => {
    const svg = '<svg viewBox="0 0 120 40"><path d="M0 0h10v10z" fill="#abc"/><path fill="white" d="M5 5h1v1z"/><path d="M1 1h2v2z"/></svg>';
    expect(logoFromSvg(svg)).toEqual({ width: 120, height: 40, paths: [{ d: 'M0 0h10v10z', fill: '#ABC' }, { d: 'M5 5h1v1z', fill: '#FFFFFF' }, { d: 'M1 1h2v2z', fill: undefined }] });
  });

  it('refuses an SVG with no viewBox or no path', () => {
    expect(() => logoFromSvg('<svg><path d="M0 0"/></svg>')).toThrow(/viewBox/);
    expect(() => logoFromSvg('<svg viewBox="0 0 1 1"><rect/></svg>')).toThrow(/no <path/);
  });
});

// A font the machine already has (macOS, or Ubuntu as on CI), so no font file is bundled for the test.
const SYSTEM_FONT = ['/System/Library/Fonts/Supplemental/Arial Unicode.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'].find((p) => existsSync(p));

describe('custom fonts', () => {
  it.skipIf(!SYSTEM_FONT)('draws names the built-in font cannot, once a font is given', async () => {
    const font = SYSTEM_FONT as string;
    const pdf = await generatePassport({ learnerName: 'Ọlá Adébáyọ̀', organisation: 'Łódź' }, { fonts: { regular: font, bold: readFileSync(font) } });
    expect((await readPdf(pdf)).pages).toBe(2);
  });
});
