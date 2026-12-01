import { z } from "zod";

/** Stable error codes from the API contract. Clients branch on these, never on messages. */
export const API_ERROR_CODES = [
  "VALIDATION_FAILED",
  "BAD_REQUEST",
  "WORKSPACE_REQUIRED",
  "UNAUTHENTICATED",
  "USAGE_LIMIT_REACHED",
  "FORBIDDEN",
  "CSRF_TOKEN_INVALID",
  "NOT_FOUND",
  "METHOD_NOT_ALLOWED",
  "NOT_ACCEPTABLE",
  "CONFLICT",
  "SETUP_REQUIRED",
  "SETUP_COMPLETED",
  "MESSAGE_CONTENT_EXPIRED",
  "PRECONDITION_FAILED",
  "PAYLOAD_TOO_LARGE",
  "UNSUPPORTED_MEDIA_TYPE",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "SERVICE_UNAVAILABLE",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Used when the response is not in the contract's error shape (proxy errors, network failures). */
export const UNKNOWN_ERROR_CODE = "UNKNOWN";
export const NETWORK_ERROR_CODE = "NETWORK_ERROR";

/** The envelope's optional members are documented as nullable: accept `null` and absence alike. */
function absentOrNull<T extends z.ZodType>(schema: T) {
  return schema
    .nullish()
    .transform((value) => value ?? undefined)
    .optional();
}

const fieldErrorSchema = z.object({
  field: z.string(),
  code: z
    .string()
    .nullish()
    .transform((value) => value ?? "INVALID"),
  message: z.string(),
  line: absentOrNull(z.number().int()),
  column: absentOrNull(z.number().int()),
  partial: absentOrNull(z.string()),
});

/** The contract's error envelope: `{error: {code, message, details?, fields?}, timestamp, path, traceId?}`. */
const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: absentOrNull(z.string()),
    details: absentOrNull(z.string()),
    fields: z
      .array(fieldErrorSchema)
      .nullish()
      .transform((value) => value ?? []),
  }),
  traceId: absentOrNull(z.string()),
});

export type ApiFieldError = z.infer<typeof fieldErrorSchema>;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: string | undefined;
  readonly traceId: string | undefined;
  readonly fieldErrors: ApiFieldError[];

  constructor(input: {
    status: number;
    code: string;
    message: string;
    details?: string;
    traceId?: string;
    fieldErrors?: ApiFieldError[];
  }) {
    super(input.message);
    this.name = "ApiError";
    this.status = input.status;
    this.code = input.code;
    this.details = input.details;
    this.traceId = input.traceId;
    this.fieldErrors = input.fieldErrors ?? [];
  }

  is(code: ApiErrorCode): boolean {
    return this.code === code;
  }
}

export function isApiError(error: unknown, code?: ApiErrorCode): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}

const FALLBACK_MESSAGES: Record<number, string> = {
  400: "The request is invalid.",
  401: "Please sign in again.",
  403: "You do not have permission to do that.",
  404: "The requested item was not found.",
  409: "The request conflicts with the current state.",
  410: "This is no longer available.",
  413: "The request is too large.",
  429: "Too many requests. Please wait a moment and try again.",
  503: "The service is temporarily unavailable. Please try again in a moment.",
};

function fallbackMessage(status: number) {
  return FALLBACK_MESSAGES[status] ?? "Something went wrong. Please try again.";
}

/** Builds an {@link ApiError} from a parsed (or unparseable) error response body. */
export function toApiError(status: number, payload: unknown): ApiError {
  const parsed = errorResponseSchema.safeParse(payload);

  if (!parsed.success) {
    return new ApiError({ status, code: UNKNOWN_ERROR_CODE, message: fallbackMessage(status) });
  }

  const { error, traceId } = parsed.data;

  return new ApiError({
    status,
    code: error.code,
    message: error.message ?? fallbackMessage(status),
    details: error.details,
    traceId,
    fieldErrors: error.fields,
  });
}

/** Friendlier wording for codes whose server message is generic. */
const CODE_MESSAGES: Partial<Record<string, string>> = {
  SERVICE_UNAVAILABLE:
    "The template renderer or another service is temporarily unavailable. Your changes are not lost; try again in a moment.",
  CSRF_TOKEN_INVALID: "Your security token expired. Please try again.",
};

/** A human-readable message for toasts and alerts. */
export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  if (error instanceof ApiError) {
    return CODE_MESSAGES[error.code] ?? error.message;
  }

  return fallback;
}

/** The message plus the trace id, for alerts where users may report the problem. */
export function getErrorDescription(error: unknown): string | undefined {
  if (error instanceof ApiError && error.traceId) {
    return `Reference: ${error.traceId}`;
  }

  return undefined;
}
