// Error codes of edu-api: docs/DOMAIN-SHARED.md, section 6.
export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "INVALID_CREDENTIALS"
  | "FORBIDDEN"
  | "ORIGIN_FORBIDDEN"
  | "USER_BLOCKED"
  | "COURSE_NOT_PURCHASED"
  | "LESSON_LOCKED"
  | "SOLUTION_LOCKED"
  | "NOT_FOUND"
  | "EMAIL_TAKEN"
  | "HAS_SUBMISSIONS"
  | "INVALID_STATUS_TRANSITION"
  | "TOKEN_INVALID"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

export interface ApiErrorDetail {
  field: string;
  rule: string;
}

/** Every failed API call rejects with this error. The UI shows `errors.<code>`, never `message`. */
export class ApiError<TBody = unknown> extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: ApiErrorDetail[];
  /** The raw error body, for the generated query hooks. */
  readonly body?: TBody;

  constructor(init: {
    status: number;
    code: ApiErrorCode;
    message?: string;
    details?: ApiErrorDetail[];
    body?: TBody;
  }) {
    super(init.message ?? init.code);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.body = init.body;
  }

  /** Builds the error from a response body; anything that is not `{ code }` becomes INTERNAL_ERROR. */
  static fromResponse(status: number, body: unknown): ApiError {
    if (isErrorBody(body)) {
      return new ApiError({
        status,
        code: body.code,
        message: body.message,
        details: body.details,
        body,
      });
    }
    return new ApiError({ status, code: "INTERNAL_ERROR", body });
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

function isErrorBody(
  body: unknown,
): body is { code: ApiErrorCode; message?: string; details?: ApiErrorDetail[] } {
  return (
    typeof body === "object" &&
    body !== null &&
    typeof (body as { code?: unknown }).code === "string"
  );
}
