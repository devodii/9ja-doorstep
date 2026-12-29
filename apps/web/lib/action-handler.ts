const ERROR_STATUS = {
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  validation_failed: 400,
  invalid_transition: 422,
  reason_required: 422,
  rate_limited: 429,
};

export type ErrorCode = keyof typeof ERROR_STATUS;

export class AppError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.status = ERROR_STATUS[code];
  }
}

type Failure = { __error: { code: ErrorCode; message: string; details?: unknown } };

export async function execute<T>(promise: Promise<T>): Promise<T> {
  const result = await promise;
  if (result && typeof result === "object" && "__error" in result) {
    const { code, message, details } = (result as Failure).__error;
    throw new AppError(code, message, details);
  }

  return result;
}
