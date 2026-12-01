import { toTrackEventInput, trackEventSchema, type TrackEventValues } from "./track-event-schema";

const base: TrackEventValues = {
  name: "order.completed",
  contactBy: "email",
  contactValue: "ada@example.com",
  eventId: "",
  correlationKey: "",
  data: "",
};

describe("trackEventSchema", () => {
  it.each([
    ["email.opened", false],
    ["contact.created", false],
    ["system.tick", false],
    ["emails.digest", true],
    ["order.completed", true],
  ])("given the event name %s, when validating, then valid is %s", (name, valid) => {
    // WHEN
    const result = trackEventSchema.safeParse({ ...base, name });

    // THEN
    expect(result.success).toBe(valid);
  });

  it.each([
    [{ contactValue: "not-an-email" }, "contactValue", "Enter a valid email address."],
    [{ contactValue: "" }, "contactValue", "Identify the contact."],
    [{ data: "[]" }, "data", "Enter a JSON object."],
  ])("given %j, when validating, then %s is flagged", (override, field, message) => {
    // WHEN
    const result = trackEventSchema.safeParse({ ...base, ...override });

    // THEN
    expect(result.error?.issues).toContainEqual(
      expect.objectContaining({ path: [field], message }),
    );
  });

  it.each<[TrackEventValues["contactBy"], string, object]>([
    ["email", "ada@example.com", { email: "ada@example.com" }],
    ["externalId", "user-42", { externalId: "user-42" }],
    ["id", "c1", { id: "c1" }],
  ])(
    "given contact by %s, when converting, then the contact reference matches the contract",
    (contactBy, contactValue, contact) => {
      // WHEN
      const input = toTrackEventInput({
        ...base,
        contactBy,
        contactValue,
        correlationKey: "order-7",
        data: '{"total":42}',
      });

      // THEN
      expect(input).toEqual({
        name: "order.completed",
        contact,
        correlationKey: "order-7",
        data: { total: 42 },
      });
    },
  );
});
