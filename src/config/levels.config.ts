import type { LevelDefinition } from '../types.js';

/** The default levels, lowest first, on a light-to-deep blue scale. */
export const DEFAULT_LEVELS: readonly LevelDefinition[] = Object.freeze([
  { id: 'not_started', label: 'Not started', colour: '#E5E7EB' },
  { id: 'foundation', label: 'Foundation', colour: '#DCE8F5' },
  { id: 'developing', label: 'Developing', colour: '#8FB3DB' },
  { id: 'secure', label: 'Secure', colour: '#1F4E8C' },
]);
