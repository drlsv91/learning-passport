// The bounds the input is checked against, so no field can push the layout off the page or the process out of memory.

export const MAX_TEXT = {
  name: 200,
  title: 300,
  description: 1000,
  noticeTitle: 200,
  noticeText: 1500,
  footerText: 500,
  productName: 100,
  levelId: 50,
  levelLabel: 40,
  word: 300,
} as const;

export const MAX_ITEMS = {
  subjects: 500,
  topics: 5000,
  quizzes: 5000,
  activities: 5000,
  weeks: 1000,
  levels: 20,
  logoPaths: 500,
} as const;

/** The default number of lines in Recent activity, and the most it may be set to. */
export const RECENT = { default: 10, max: 200 } as const;
