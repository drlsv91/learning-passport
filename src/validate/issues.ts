import { PassportValidationError, type PassportIssue } from '../errors.js';

/** Collects the problems found while checking the input, then throws them together. */
export class Issues {
  private readonly found: PassportIssue[] = [];

  /** Notes one problem. */
  add(path: string, message: string): void {
    this.found.push({ path, message });
  }

  /** Whether any problem has been noted. */
  get any(): boolean {
    return this.found.length > 0;
  }

  /**
   * Throws every problem noted so far, if there is one.
   * @throws PassportValidationError
   */
  throwIfAny(): void {
    if (this.found.length) throw new PassportValidationError(this.found);
  }
}
