/** One problem with the input: where it is (e.g. `subjects[2].level`) and what is wrong. */
export interface PassportIssue {
  path: string;
  message: string;
}

/**
 * Thrown by `generatePassport` and `writePassport` when the record or the options are not right. Lists every problem found,
 * not only the first, so a caller can fix them all at once.
 */
export class PassportValidationError extends Error {
  readonly issues: readonly PassportIssue[];

  constructor(issues: readonly PassportIssue[]) {
    const lines = issues.map((i) => `  - ${i.path}: ${i.message}`).join('\n');
    super(`The learning passport input is not valid:\n${lines}`);
    this.name = 'PassportValidationError';
    this.issues = issues;
  }
}
