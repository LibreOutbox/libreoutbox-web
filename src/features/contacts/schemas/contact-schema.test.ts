import { contactFormSchema, toContactFormValues, toContactInput } from "./contact-schema";

describe("contact form schema", () => {
  it("given a contact, when converting to form values and back, then the input matches the API shape", () => {
    // GIVEN
    const contact = {
      id: "c1",
      email: "ada@example.com",
      subscribed: false,
      attributes: { plan: "pro", seats: 3 },
      status: "ACTIVE" as const,
      createdAt: "",
      updatedAt: "",
    };

    // WHEN
    const input = toContactInput(contactFormSchema.parse(toContactFormValues(contact)));

    // THEN
    expect(input).toEqual({
      email: "ada@example.com",
      subscribed: false,
      attributes: { plan: "pro", seats: 3 },
    });
  });

  it("given no contact, when building defaults, then new contacts are not subscribed and have no attributes", () => {
    // WHEN
    const values = toContactFormValues();

    // THEN
    expect(values).toEqual({ email: "", externalId: "", subscribed: false, attributes: [] });
  });

  it.each([
    [{ email: "nope" }, "email", "Enter a valid email address."],
    [{ externalId: "x".repeat(256) }, "externalId", "Use at most 255 characters."],
  ])("given %j, when validating, then %s is invalid", (override, field, message) => {
    // WHEN
    const result = contactFormSchema.safeParse({
      ...toContactFormValues(),
      email: "a@b.co",
      ...override,
    });

    // THEN
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: [field], message }),
    );
  });
});
