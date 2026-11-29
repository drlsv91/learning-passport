// The passport's geometry, in PDF points (A4 is 595 x 842, Letter 612 x 792), and its type roles.

export const LAYOUT = {
  margin: 48,
  coverBand: 120,
  coverLogo: 44,
  coverBorderInset: 14,
  header: 44,
  headerLogo: 20,
  footer: 40,
  badgeHeight: 18,
  rowHeight: 22,
  barHeight: 10,
  barLabel: 170,
  /** The room a section heading needs below it, so a heading is never left alone at the foot of a page. */
  headingRoom: 70,
  /** A list this many rows or shorter starts on a new page rather than split, when it fits on one. */
  keepWholeRows: 16,
  card: { bar: 30, gap: 10, name: 170 },
  figure: { height: 56, gap: 10 },
  coverRow: { height: 36, least: 24, nameWidth: 170, badgeX: 200 },
  /** The cover's foot: its height above the bottom margin, and the lines its footer text may use. */
  coverFoot: { height: 72, lines: 3 },
  footerLines: 2,
  pageNumberWidth: 80,
  minFigureSize: 10,
  minNameSize: 16,
} as const;

/** The page sizes pdfkit knows by name. */
export const PAGE_SIZES = { A4: 'A4', Letter: 'LETTER' } as const;

/** A colour role in the palette. */
export type ColourRole = 'ink' | 'muted' | 'primary' | 'onPrimary' | 'accent';

/** Each type role: regular or bold, its size and its colour. */
export const TYPE = {
  heading: { weight: 'bold', size: 24, colour: 'primary' },
  coverName: { weight: 'bold', size: 28, colour: 'ink' },
  lead: { weight: 'regular', size: 14, colour: 'ink' },
  body: { weight: 'regular', size: 12, colour: 'muted' },
  section: { weight: 'bold', size: 15, colour: 'primary' },
  figure: { weight: 'bold', size: 20, colour: 'ink' },
  bodySmall: { weight: 'regular', size: 10.5, colour: 'ink' },
  labelSmall: { weight: 'bold', size: 10.5, colour: 'ink' },
  tiny: { weight: 'regular', size: 8.5, colour: 'muted' },
} as const satisfies Record<string, { weight: 'regular' | 'bold'; size: number; colour: ColourRole }>;

export type TypeRole = keyof typeof TYPE;

/** The built-in fonts used when no font is given; they need no files. */
export const BUILT_IN_FONTS = { regular: 'Helvetica', bold: 'Helvetica-Bold' } as const;
