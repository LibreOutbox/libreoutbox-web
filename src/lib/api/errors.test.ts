import { ApiError, getErrorMessage, isApiError, toApiError, UNKNOWN_ERROR_CODE } from "./errors";

describe("toApiError", () => {
  it("given the contract error shape, when parsing, then code, message and field errors are kept", () => {
    // GIVEN
    const payload = {
      error: {
        code: "VALIDATION_FAILED",
        message: "The request is invalid.",
        details: "hint",
        fields: [
          { field: "email", code: "INVALID", message: "must be a well-formed email address" },
        ],
      },
      timestamp: "2026-11-28T10:15:30Z",
      path: "/api/v1/contacts",
      traceId: "trace-1",
    };

    // WHEN
    const error = toApiError(400, payload);

    // THEN
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.code).toBe("VALIDATION_FAILED");
    expect(error.message).toBe("The request is invalid.");
    expect(error.fieldErrors).toEqual([
      { field: "email", code: "INVALID", message: "must be a well-formed email address" },
    ]);
    expect(error.is("VALIDATION_FAILED")).toBe(true);
    expect(error.details).toBe("hint");
    expect(error.traceId).toBe("trace-1");
  });

  it("given a template error with a position, when parsing, then line, column and partial are kept", () => {
    // WHEN
    const error = toApiError(400, {
      error: {
        code: "VALIDATION_FAILED",
        message: "Invalid",
        fields: [
          {
            field: "html",
            code: "TEMPLATE_SYNTAX_ERROR",
            message: "Parse error",
            line: 3,
            column: 7,
            partial: "footer",
          },
        ],
      },
    });

    // THEN
    expect(error.fieldErrors[0]).toEqual({
      field: "html",
      code: "TEMPLATE_SYNTAX_ERROR",
      message: "Parse error",
      line: 3,
      column: 7,
      partial: "footer",
    });
  });

  it("given a field error without a code, when parsing, then it defaults to INVALID", () => {
    // WHEN
    const error = toApiError(400, {
      error: { code: "VALIDATION_FAILED", fields: [{ field: "name", message: "required" }] },
    });

    // THEN
    expect(error.fieldErrors[0]?.code).toBe("INVALID");
    expect(error.message).toBe("The request is invalid.");
  });

  it("given nullable members sent as null, when parsing, then they are treated as absent", () => {
    // WHEN
    const error = toApiError(409, {
      error: { code: "CONFLICT", message: null, details: null, fields: null },
      path: null,
      traceId: null,
    });

    // THEN
    expect(error.code).toBe("CONFLICT");
    expect(error.message).toBe("The request conflicts with the current state.");
    expect(error.details).toBeUndefined();
    expect(error.traceId).toBeUndefined();
    expect(error.fieldErrors).toEqual([]);
  });

  it("given a field error with null position and code, when parsing, then defaults apply", () => {
    // WHEN
    const error = toApiError(400, {
      error: {
        code: "VALIDATION_FAILED",
        message: "Invalid",
        fields: [{ field: "html", code: null, message: "bad", line: null, column: null }],
      },
    });

    // THEN
    expect(error.fieldErrors[0]).toEqual({ field: "html", code: "INVALID", message: "bad" });
    expect(error.fieldErrors[0]?.line).toBeUndefined();
  });

  it.each([
    [502, "<html>Bad gateway</html>", "Something went wrong. Please try again."],
    [429, undefined, "Too many requests. Please wait a moment and try again."],
    [403, { error: "nope" }, "You do not have permission to do that."],
    [
      503,
      { code: "LEGACY_SHAPE" },
      "The service is temporarily unavailable. Please try again in a moment.",
    ],
  ])(
    "given status %i with an unexpected body, when parsing, then a fallback error is built",
    (status, payload, message) => {
      // WHEN
      const error = toApiError(status, payload);

      // THEN
      expect(error.code).toBe(UNKNOWN_ERROR_CODE);
      expect(error.message).toBe(message);
      expect(error.fieldErrors).toEqual([]);
    },
  );
});

describe("isApiError", () => {
  it("given errors of different kinds, when checking, then only matching ApiErrors pass", () => {
    // GIVEN
    const conflict = new ApiError({ status: 409, code: "CONFLICT", message: "Taken" });

    // WHEN
    const results = [
      isApiError(conflict),
      isApiError(conflict, "CONFLICT"),
      isApiError(conflict, "NOT_FOUND"),
      isApiError(new Error("plain")),
    ];

    // THEN
    expect(results).toEqual([true, true, false, false]);
  });
});

describe("getErrorMessage", () => {
  it("given an ApiError or another error, when getting a message, then API messages are shown and others fall back", () => {
    // GIVEN
    const apiError = new ApiError({
      status: 409,
      code: "CONFLICT",
      message: "Key already exists.",
    });

    // WHEN
    const messages = [
      getErrorMessage(apiError),
      getErrorMessage(new Error("internal detail"), "Failed."),
    ];

    // THEN
    expect(messages).toEqual(["Key already exists.", "Failed."]);
  });
});
