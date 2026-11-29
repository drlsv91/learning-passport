// The default look: a neutral navy and a muted gold on white, with greys for cards and rules.

export const DEFAULT_COLOURS = {
  primary: '#1F3A5F',
  accent: '#B08D3C',
  ink: '#1F2933',
  muted: '#52606D',
  paper: '#FFFFFF',
  coverPaper: '#FBFAF7',
  mist: '#F1F3F5',
  border: '#DDE1E6',
  divider: '#ECEEF1',
} as const;

/** The two text colours a badge or band picks between, whichever reads better on its background. */
export const CONTRAST_TEXT = { dark: '#000000', light: '#FFFFFF' } as const;
