# learning-passport

Make a **learning passport** PDF for a learner: a certificate-style cover, then a detailed record of their subjects and
levels, the topics they completed, quizzes, activities, recent activity and time spent by week.

It works for any learning product: you pass a plain learner record and, if you like, your branding, levels and words.
The library builds every label itself ("3 lessons completed", "Best 80%, 2 tries", "1 h 20 min"), lays the record out over
as many pages as it needs, and never cuts text off: long lines end with an ellipsis, long lists continue on a new page
under a "continued" heading, and every page is numbered.

| Cover | Record |
| --- | --- |
| ![The cover of the sample passport](examples/sample-page-1.png) | ![The first record page of the sample passport](examples/sample-page-2.png) |

The sample ([examples/sample-passport.pdf](examples/sample-passport.pdf)) is made by [examples/basic.ts](examples/basic.ts)
from entirely fictional data.

- Built on [pdfkit](https://pdfkit.org); no other runtime dependency.
- Neutral default look, every colour and word replaceable.
- Uses the built-in Helvetica by default, so no font files are needed.
- Written in TypeScript, with types included. ESM; Node.js 20.19 or later.

## Install

The package is not on npm yet. Install it from GitHub (npm 12 and later turn off git installs unless you allow them):

```sh
npm install github:codeimara/learning-passport --allow-git=all
```

The package is compiled while it installs.

## Quick start

```ts
import { writeFile } from 'node:fs/promises';
import { generatePassport } from 'learning-passport';

const pdf = await generatePassport(
  {
    learnerName: 'Amara Okafor',
    organisation: 'Riverside Learning Centre',
    period: { from: '2026-09-01', to: '2026-11-27' },
    subjects: [
      {
        name: 'Mathematics',
        level: 'secure',
        lessonsCompleted: 2,
        topics: [
          { title: 'Place value to 1,000', group: 'Number', completedOn: '2026-09-07' },
          { title: 'Equivalent fractions', group: 'Fractions', completedOn: '2026-10-13' },
        ],
      },
    ],
    quizzes: [{ title: 'Fractions', subject: 'Mathematics', scorePercent: 85, passed: true, takenOn: '2026-10-21' }],
    activities: [{ title: 'Number bonds to 100', subject: 'Mathematics', bestPercent: 100, attempts: 3, lastOn: '2026-09-21' }],
    minutesByWeek: [{ weekStarting: '2026-09-07', minutes: 120 }],
  },
  {
    branding: { productName: 'Bright Steps', primaryColour: '#24476B' },
    footerText: 'Prepared by Bright Steps.',
  },
);

await writeFile('amara-learning-passport.pdf', pdf);
```

Stream it instead, for example straight into an HTTP response:

```ts
import { writePassport } from 'learning-passport';

res.setHeader('Content-Type', 'application/pdf');
await writePassport(record, options, res);
```

The input is checked before a byte is written, so a bad record never leaves half a file.

## What the passport shows

1. **Cover** (always one page): a band with your logo or product name, the title, the learner's name, the organisation, the
   period, and each subject with its level badge and lessons completed. When more subjects than fit, the last row says how
   many more are in the record. At the foot: the day it was prepared and your footer text.
2. **Record pages**, each with a slim header (logo and "Learning Passport · name") and a footer (your footer text and
   "Page n of N", counting the cover as page 1):
   - the **notice**, in a box, when you give one;
   - **Summary**: lessons completed (the sum of the subjects'), quizzes taken, activities tried and time spent (the sum
     of the weeks');
   - **Subjects and levels**: a card per subject with its level, lessons completed, description and dated topics;
   - **Recent activity**: the latest topics, quizzes and activities, newest first, worked out from the record;
   - **Quizzes** and **Activity best scores** as tables;
   - **Time spent by week** as bars, oldest week first.

Topics, quizzes and activities are shown in the order you give them.

## The learner record

Only `learnerName` is required; every list may be left out or empty. Dates may be a `Date`, an ISO day (`"2026-11-03"`)
or an ISO date-time (`"2026-11-03T14:20:00Z"`). An ISO day is always shown as that calendar day; a `Date` or a date-time is
shown in `options.timeZone`.

```ts
interface LearnerRecord {
  learnerName: string;                       // up to 200 characters
  organisation?: string;
  period?: { from?: DateInput; to?: DateInput };
  subjects?: {
    name: string;
    description?: string;                    // up to 1,000 characters
    level: string;                           // the id of one of your levels
    lessonsCompleted: number;                // whole number, 0 or more
    topics?: { title: string; group?: string; completedOn: DateInput }[];
  }[];
  quizzes?: { title: string; subject?: string; scorePercent: number; passed?: boolean; takenOn: DateInput }[];
  activities?: { title: string; subject?: string; bestPercent: number; attempts: number; lastOn: DateInput }[];
  minutesByWeek?: { weekStarting: DateInput; minutes: number }[];
}
```

A quiz with no `passed` has no pass mark, and shows its score alone.

## Options

Every option may be left out.

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `branding.productName` | `string` | none | Shown in the bands when there is no logo; the PDF's author. |
| `branding.logo` | `Buffer` \| `string` \| `VectorLogo` | none | A PNG or JPEG (bytes or file path), or vector paths. Scaled to fit the bands. |
| `branding.primaryColour` | `#RRGGBB` | `#1F3A5F` | Bands, section headings and week bars. Band text is black or white, whichever reads better. |
| `branding.accentColour` | `#RRGGBB` | `#B08D3C` | The cover's rule and border. |
| `levels` | `LevelDefinition[]` | see below | The levels a subject can be at, lowest first. |
| `words` | `WordsOverride` | British English | Any word or phrase; see [Words](#words-and-other-languages). |
| `locale` | BCP 47 tag | `"en-GB"` | Dates, numbers, percentages and plural rules, through `Intl`. |
| `timeZone` | IANA zone | `"UTC"` | The zone `Date`s and date-times are written in. |
| `dateFormat` | `Intl.DateTimeFormatOptions` | `{ day: 'numeric', month: 'long', year: 'numeric' }` | How dates are written. |
| `pageSize` | `"A4"` \| `"Letter"` | `"A4"` | The page size. |
| `fonts` | `{ regular?, bold? }` | Helvetica | TrueType/OpenType files (path or `Buffer`). |
| `notice` | `{ title?, text }` | none | A boxed note at the start of the record (text up to 1,500 characters). |
| `footerText` | `string` | none | A line at the foot of every page (cut to two lines, three on the cover). |
| `preparedAt` | `DateInput` | now | The "Prepared" day on the cover. |
| `recentLimit` | `number` | `10` | Lines in Recent activity; `0` leaves the section out. |

### Levels

The default levels are `not_started` (Not started), `foundation` (Foundation), `developing` (Developing) and `secure`
(Secure), exported as `DEFAULT_LEVELS`. Use your own:

```ts
const options = {
  levels: [
    { id: 'bronze', label: 'Bronze', colour: '#CD7F32' },
    { id: 'silver', label: 'Silver', colour: '#C0C0C0' },
    { id: 'gold', label: 'Gold', colour: '#FFD700', textColour: '#333333' },
  ],
};
```

A subject's `level` must then be one of these ids. `textColour` is optional: black or white is picked for contrast.

### Logos

- **PNG or JPEG**: `logo: await readFile('logo.png')` or `logo: '/path/to/logo.png'`.
- **Vector paths** stay sharp at any print size: `logo: { width, height, paths: [{ d, fill? }] }`, where `width` and
  `height` are the viewBox size and `d` is SVG path data. A path with no `fill` is drawn in the band's text colour.
- **A simple SVG** (filled `<path>` elements and a `viewBox`) can be read with `logoFromSvg`:

```ts
import { logoFromSvg } from 'learning-passport';
const logo = logoFromSvg(await readFile('logo.svg', 'utf8'));
```

Flatten transforms, strokes and other shapes into filled paths first; `logoFromSvg` does not read them.

### Fonts

The built-in Helvetica covers Western European letters only. If any text (a name, a title, one of your words) has letters
it cannot draw, such as "Ọ", "ł" or Japanese, the library refuses the input and says where, rather than printing the
wrong characters. Pass a font that has them:

```ts
const options = { fonts: { regular: 'fonts/NotoSans-Regular.ttf', bold: 'fonts/NotoSans-Bold.ttf' } };
```

No font is bundled with this package.

## Words and other languages

Every word on the passport can be replaced through `options.words`, merged over the defaults (exported as `DEFAULT_WORDS`
and `DEFAULT_PHRASES`). Plain words are strings; anything built from numbers or dates is a phrase function, given the
values and a set of helpers bound to `locale`:

| Helper | Example (`en-GB`) |
| --- | --- |
| `w.number(1250)` | `1,250` |
| `w.percent(80)` | `80%` |
| `w.plural(1, { one: 'try', other: 'tries' })` | `try` |
| `w.count(3, { one: 'lesson', other: 'lessons' })` | `3 lessons` |

Plural forms follow `Intl.PluralRules`, so languages with more forms work: `{ one, few, many, other }` for Polish, for example.

```ts
import type { PassportOptions } from 'learning-passport';

const options: PassportOptions = {
  locale: 'fr-FR',
  timeZone: 'Europe/Paris',
  words: {
    title: "Passeport d'apprentissage",
    sections: { summary: 'Résumé', subjects: 'Matières et niveaux' },
    columns: { quizzes: ['Date', 'Quiz', 'Score'] },
    phrases: {
      lessonsCompleted: (n, w) => w.count(n, { one: 'leçon terminée', other: 'leçons terminées' }),
      prepared: (date) => `Préparé le ${date}`,
      pageOf: ({ n, of }) => `Page ${n} sur ${of}`,
    },
  },
};
```

The words you can set:

- `title`
- `sections`: `summary`, `subjects`, `recent`, `quizzes`, `activities`, `weeks`
- `figures`: `lessonsCompleted`, `quizzesTaken`, `activitiesTried`, `timeSpent`
- `empty`: `subjects`, `recent`, `quizzes`, `activities`, `weeks` (shown when a list is empty)
- `columns`: `recent` (4 headings), `quizzes` (3), `activities` (3)
- `recentKinds`: `lesson`, `quiz`, `activity`
- `phrases`: `lessonsCompleted(n, w)`, `quizResult({ scorePercent, passed }, w)`, `activityResult({ bestPercent, attempts }, w)`,
  `duration(minutes, w)`, `period({ from, to })`, `weekOf(date)`, `prepared(date)`, `pageOf({ n, of })`, `continued(name)`,
  `moreSubjects(n, w)`, `header({ title, learnerName })`, `named({ subject, title })`

An unknown key, or a value of the wrong form (a string where a phrase function belongs, or the wrong number of column
headings), is reported as an error, so a typo never passes silently.

## Errors

`generatePassport` and `writePassport` reject, and `validatePassport` throws, a `PassportValidationError` when the record
or the options are not right. It lists every problem at once, each with its path:

```ts
import { PassportValidationError, validatePassport } from 'learning-passport';

try {
  validatePassport(record, options);
} catch (e) {
  if (e instanceof PassportValidationError) console.log(e.issues);
  // [{ path: 'record.subjects[0].level', message: '"expert" is not one of the levels: not_started, foundation, developing, secure' }]
}
```

Text and lists have upper bounds (a name 200 characters, a title 300, 5,000 topics in a subject, and so on), so no input
can push the layout off the page or exhaust memory.

## API

| Export | Description |
| --- | --- |
| `generatePassport(record, options?)` | `Promise<Buffer>`: the PDF's bytes. |
| `writePassport(record, options, writable)` | `Promise<void>`: streams the PDF; settles when the stream finishes. |
| `validatePassport(record, options?)` | Checks the input without drawing; throws `PassportValidationError`. |
| `logoFromSvg(svg)` | Reads a simple SVG into a `VectorLogo`. |
| `PassportValidationError` | The error class, with `issues: { path, message }[]`. |
| `DEFAULT_LEVELS`, `DEFAULT_WORDS`, `DEFAULT_PHRASES`, `DEFAULT_COLOURS` | The defaults, for reading or wrapping. |

All the input types (`LearnerRecord`, `PassportOptions`, `LevelDefinition`, `WordsOverride`, ...) are exported too.

## Development

```sh
npm ci
npm run lint      # eslint and the TypeScript check
npm test          # vitest
npm run build     # compiles to dist/
npm run example   # builds, then writes examples/sample-passport.pdf
```

## Licence

[MIT](LICENSE) © Imara Systems
