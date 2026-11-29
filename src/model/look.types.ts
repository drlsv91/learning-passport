import type { DEFAULT_COLOURS } from '../config/colours.config.js';

/** A logo ready to draw: an image with its pixel size, or vector paths with their viewBox size. */
export type ResolvedLogo =
  | { kind: 'image'; bytes: Buffer; width: number; height: number }
  | { kind: 'vector'; width: number; height: number; paths: { d: string; fill: string }[] };

/** Every colour the drawing uses, `#RRGGBB`. */
export type Palette = { [K in keyof typeof DEFAULT_COLOURS]: string } & { onPrimary: string };

/** A level's badge colours, by id. */
export type LevelLook = ReadonlyMap<string, { label: string; background: string; text: string }>;

/** A font for the document: a built-in name, or a file or bytes to register. */
export type ResolvedFont = { builtIn: string } | { source: string | Buffer };

/** The resolved look: what the drawing reads instead of the raw options. */
export interface Look {
  palette: Palette;
  levels: LevelLook;
  logo: ResolvedLogo | null;
  productName: string | null;
  fonts: { regular: ResolvedFont; bold: ResolvedFont };
  pageSize: string;
}
