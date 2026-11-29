// Makes examples/sample-passport.pdf from entirely fictional data. Run with `npm run example` (Node 22.6+ runs this
// TypeScript file directly; it imports the built package by its own name).
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { generatePassport, type LearnerRecord, type PassportOptions } from 'learning-passport';

const day = (n: number): string => new Date(Date.UTC(2026, 8, 1 + n)).toISOString().slice(0, 10);

const record: LearnerRecord = {
  learnerName: 'Amara Okafor',
  organisation: 'Riverside Learning Centre',
  period: { from: '2026-09-01', to: '2026-11-27' },
  subjects: [
    {
      name: 'Mathematics',
      description: 'Number, place value and the four operations, then fractions.',
      level: 'secure',
      lessonsCompleted: 14,
      topics: [
        'Counting in tens', 'Place value to 1,000', 'Adding three-digit numbers', 'Subtracting with exchange',
        'Times tables: 3, 4 and 8', 'Dividing with remainders', 'Unit fractions', 'Equivalent fractions',
        'Adding fractions with the same denominator', 'Measuring length', 'Perimeter of shapes', 'Telling the time to five minutes',
        'Reading bar charts', 'Solving two-step word problems',
      ].map((title, i) => ({ title, group: i < 6 ? 'Number' : 'Fractions and measures', completedOn: day(i * 6) })),
    },
    {
      name: 'English',
      level: 'developing',
      lessonsCompleted: 9,
      topics: [
        'Nouns and noun phrases', 'Writing a character description', 'Using inverted commas', 'Planning a story',
        'Paragraphs', 'Prefixes: un-, dis-, mis-', 'Reading a poem aloud', 'Writing instructions', 'Editing for punctuation',
      ].map((title, i) => ({ title, group: 'Writing', completedOn: day(3 + i * 9) })),
    },
    {
      name: 'Science',
      level: 'foundation',
      lessonsCompleted: 4,
      topics: [
        { title: 'Parts of a plant', group: 'Plants', completedOn: day(10) },
        { title: 'What plants need to grow', group: 'Plants', completedOn: day(24) },
        { title: 'Light and shadows', group: 'Light', completedOn: day(52) },
        { title: 'Magnets and materials', group: 'Forces', completedOn: day(80) },
      ],
    },
    { name: 'Art and design', level: 'not_started', lessonsCompleted: 0 },
  ],
  quizzes: [
    { title: 'Place value', subject: 'Mathematics', scorePercent: 90, passed: true, takenOn: day(8) },
    { title: 'Fractions', subject: 'Mathematics', scorePercent: 85, passed: true, takenOn: day(50) },
    { title: 'Punctuation check', subject: 'English', scorePercent: 55, passed: false, takenOn: day(40) },
    { title: 'Plants warm-up', subject: 'Science', scorePercent: 60, takenOn: day(10) },
  ],
  activities: [
    { title: 'Number bonds to 100', subject: 'Mathematics', bestPercent: 100, attempts: 3, lastOn: day(20) },
    { title: 'Spot the noun', subject: 'English', bestPercent: 80, attempts: 2, lastOn: day(35) },
    { title: 'Sort the materials', subject: 'Science', bestPercent: 75, attempts: 1, lastOn: day(81) },
  ],
  minutesByWeek: [95, 120, 60, 140, 110, 30, 0, 150, 125, 90, 175, 80].map((minutes, i) => ({ weekStarting: day(i * 7 - 1), minutes })),
};

// A small open-book mark, drawn as vector paths, so the sample carries a logo without any image file.
const logo = {
  width: 220,
  height: 48,
  paths: [
    { d: 'M4 8 C 16 4 30 6 40 12 L 40 44 C 30 38 16 36 4 40 Z' },
    { d: 'M44 12 C 54 6 68 4 80 8 L 80 40 C 68 36 54 38 44 44 Z' },
    { d: 'M96 10 h6 v30 h-6 z M110 10 h6 v30 h-6 z M124 18 h6 v22 h-6 z M138 6 h6 v34 h-6 z', fill: '#F5D37A' },
  ],
};

const options: PassportOptions = {
  branding: { productName: 'Bright Steps', logo, primaryColour: '#24476B', accentColour: '#C49A3A' },
  notice: {
    title: 'About this passport',
    text: 'This is a record of the learning Amara took part in. It is not an assessment or a qualification. Levels show how far she has got in each subject.',
  },
  footerText: 'Bright Steps is a fictional product used to show the learning-passport library. All names and data are made up.',
  preparedAt: '2026-11-29',
  timeZone: 'Europe/London',
};

const pdf = await generatePassport(record, options);
const out = fileURLToPath(new URL('./sample-passport.pdf', import.meta.url));
await writeFile(out, pdf);
console.log(`Wrote ${out} (${pdf.length} bytes)`);
