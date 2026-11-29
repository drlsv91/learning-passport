// learning-passport: a learning passport PDF for any learning product.

export { generatePassport, validatePassport, writePassport } from './render.js';
export { PassportValidationError, type PassportIssue } from './errors.js';
export { DEFAULT_LEVELS } from './config/levels.config.js';
export { DEFAULT_PHRASES, DEFAULT_WORDS } from './config/words.config.js';
export { DEFAULT_COLOURS } from './config/colours.config.js';
export { logoFromSvg } from './model/svg-logo.js';
export type {
  DateInput, FontSource, LearnerRecord, LevelDefinition, LogoSource, PassportActivity, PassportBranding, PassportOptions,
  PassportPhrases, PassportQuiz, PassportSubject, PassportTopic, PassportWeek, PassportWords, PluralForms, VectorLogo,
  WordsOverride, WordTools,
} from './types.js';
