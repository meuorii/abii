/** Only this error's fixed, learner-safe copy may cross the HTTP boundary. */
export class ImportError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function publicError(error: unknown) {
  return error instanceof ImportError ? error : new ImportError(
    "The import service couldn’t confirm this request. Check the current import before retrying.", 503);
}
