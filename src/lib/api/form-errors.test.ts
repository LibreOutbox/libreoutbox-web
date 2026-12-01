import { ApiError } from "./errors";
import { applyServerFieldErrors, asSentence, toFormPath } from "./form-errors";

type Values = { email: string; smtp: { password: string }; name: string };

function validationError(fieldErrors: { field: string; message: string }[]) {
  return new ApiError({
    status: 400,
    code: "VALIDATION_FAILED",
    message: "The request is invalid.",
    fieldErrors: fieldErrors.map((error) => ({ ...error, code: "INVALID" })),
  });
}

describe("toFormPath", () => {
  it.each([
    ["email", "email"],
    ["steps[0].name", "steps.0.name"],
    ["attributes[plan]", "attributes.plan"],
  ])("given %j, when converting, then returns %j", (input, expected) => {
    // WHEN
    const path = toFormPath(input);

    // THEN
    expect(path).toBe(expected);
  });
});

describe("applyServerFieldErrors", () => {
  it("given field errors for known fields, when applying, then each field gets its server message", () => {
    // GIVEN
    const setError = vi.fn();
    const error = validationError([
      { field: "email", message: "must be a well-formed email address" },
      { field: "smtp.password", message: "is required" },
    ]);

    // WHEN
    const applied = applyServerFieldErrors<Values>(error, setError, [
      "email",
      "smtp.password",
      "name",
    ]);

    // THEN
    expect(applied).toBe(true);
    expect(setError).toHaveBeenCalledWith("email", {
      type: "INVALID",
      message: "Must be a well-formed email address.",
    });
    expect(setError).toHaveBeenCalledWith("smtp.password", {
      type: "INVALID",
      message: "Is required.",
    });
  });

  it("given a nested field the form only knows at the top level, when applying, then the top-level field is used", () => {
    // GIVEN
    const setError = vi.fn();
    const error = validationError([{ field: "name.value", message: "too long" }]);

    // WHEN
    applyServerFieldErrors<Values>(error, setError, ["name"]);

    // THEN
    expect(setError).toHaveBeenCalledWith("name", { type: "INVALID", message: "Too long." });
  });

  it("given unknown fields, when applying, then they are collected into the root server error", () => {
    // GIVEN
    const setError = vi.fn();
    const error = validationError([{ field: "workspace", message: "is archived" }]);

    // WHEN
    const applied = applyServerFieldErrors<Values>(error, setError, ["email"]);

    // THEN
    expect(applied).toBe(false);
    expect(setError).toHaveBeenCalledWith("root.server", {
      type: "server",
      message: "workspace: is archived",
    });
  });

  it.each([
    [
      new ApiError({ status: 409, code: "CONFLICT", message: "Key already exists." }),
      "Key already exists.",
    ],
    [new Error("boom"), "Something went wrong. Please try again."],
  ])(
    "given a non-field error, when applying, then it becomes the root server error",
    (error, message) => {
      // GIVEN
      const setError = vi.fn();

      // WHEN
      const applied = applyServerFieldErrors<Values>(error, setError, ["email"]);

      // THEN
      expect(applied).toBe(false);
      expect(setError).toHaveBeenCalledWith("root.server", { type: "server", message });
    },
  );
});

describe("asSentence", () => {
  it.each([
    ["is incorrect", "Is incorrect."],
    ["Enter a valid email address.", "Enter a valid email address."],
    ["  must be a valid URL ", "Must be a valid URL."],
    ["Already taken?", "Already taken?"],
    ["", ""],
  ])("given %j, when formatting, then it reads %j", (message, expected) => {
    // WHEN
    const result = asSentence(message);

    // THEN
    expect(result).toBe(expected);
  });
});
