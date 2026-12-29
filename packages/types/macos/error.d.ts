/**
 * A macOS error (`NSError`). Cannot be constructed in JS; only the runtime creates it.
 */
declare class NSError extends Error {
  private constructor();
  readonly name: string;
  /** The system error domain, such as `'NSCocoaErrorDomain'`. */
  readonly domain: string;
  /** The error's number within its domain. */
  readonly code: number;
}
