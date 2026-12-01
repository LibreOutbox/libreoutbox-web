import { loginSchema, setupSchema, signupSchema } from "./auth-schemas";

const validSignup = {
  displayName: "Ada",
  email: "ada@example.com",
  password: "a".repeat(12),
  confirmPassword: "a".repeat(12),
};

describe("loginSchema", () => {
  it.each([
    [{ email: "", password: "x" }, "email", "Email is required."],
    [{ email: "not-an-email", password: "x" }, "email", "Enter a valid email address."],
    [{ email: "ada@example.com", password: "" }, "password", "Password is required."],
    [
      { email: "ada@example.com", password: "a".repeat(129) },
      "password",
      "Use at most 128 characters.",
    ],
  ])("given %j, when validating, then %s reports %j", (values, field, message) => {
    // WHEN
    const result = loginSchema.safeParse(values);

    // THEN
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: [field], message }),
    );
  });

  it("given an email with spaces, when validating, then it is trimmed", () => {
    // WHEN
    const result = loginSchema.parse({ email: "  ada@example.com ", password: "secret" });

    // THEN
    expect(result.email).toBe("ada@example.com");
  });
});

describe("signupSchema", () => {
  it.each([
    [11, false],
    [12, true],
    [128, true],
    [129, false],
  ])("given a password of %i characters, when validating, then valid is %s", (length, valid) => {
    // GIVEN
    const password = "p".repeat(length);

    // WHEN
    const result = signupSchema.safeParse({ ...validSignup, password, confirmPassword: password });

    // THEN
    expect(result.success).toBe(valid);
  });

  it("given different confirmation, when validating, then the confirmation field is flagged", () => {
    // WHEN
    const result = signupSchema.safeParse({ ...validSignup, confirmPassword: "b".repeat(12) });

    // THEN
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: ["confirmPassword"], message: "Passwords do not match." }),
    );
  });

  it("given a blank display name, when validating, then it is required", () => {
    // WHEN
    const result = signupSchema.safeParse({ ...validSignup, displayName: "   " });

    // THEN
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: ["displayName"], message: "Name is required." }),
    );
  });
});

describe("setupSchema", () => {
  const values = { ...validSignup, workspaceName: "Acme", setupCode: "ABCD-EFGH-JKLM" };

  it.each([
    ["", false],
    ["   ", false],
    ["ABCD-EFGH-JKLM", true],
    ["abcd efgh jklm", true],
    ["x".repeat(64), true],
    ["x".repeat(65), false],
  ])("given setup code %j, when validating, then valid is %s", (setupCode, valid) => {
    // WHEN
    const result = setupSchema.safeParse({ ...values, setupCode });

    // THEN
    expect(result.success).toBe(valid);
  });

  it("given no workspace name, when validating, then it is required", () => {
    // WHEN
    const result = setupSchema.safeParse({ ...values, workspaceName: "" });

    // THEN
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: ["workspaceName"], message: "Workspace name is required." }),
    );
  });
});
