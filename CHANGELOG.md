# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-11-29

### Added

- `generatePassport(record, options)` returning the PDF as a `Buffer`, and `writePassport(record, options, writable)` streaming it.
- `validatePassport(record, options)` to check input without drawing; `PassportValidationError` lists every problem with its path.
- A certificate-style cover (band with logo or product name, learner, organisation, period, each subject's level and lessons
  completed), then the record: an optional notice, summary figures, subject cards with dated topics, recent activity,
  quizzes, activity best scores and time by week.
- Long subject cards, tables and the week chart continue on new pages with "continued" headings; short ones are kept whole.
  Every one-line text is cut to fit with an ellipsis; the cover is always one page.
- Configurable levels, words (every label and phrase, with `Intl.PluralRules` plural forms), locale, time zone, date format,
  branding (PNG/JPEG logo, vector logo, colours, product name), fonts, page size (A4 or Letter), notice and footer text.
- `logoFromSvg` to read a simple SVG into vector logo paths.
