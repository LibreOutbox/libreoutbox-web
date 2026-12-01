import {
  previewContextKey,
  previewContextRequest,
  previewRequest,
  SAMPLE_CONTACT,
  testSendRequest,
} from "./preview-context";

describe("preview requests", () => {
  it("given a chosen contact, when building the requests, then the contact id is sent without a sample contact", () => {
    // GIVEN
    const input = { contactId: "c1", data: { a: 1 } };

    // WHEN
    const preview = previewRequest(input);
    const test = testSendRequest("me@example.com", input);
    const context = previewContextRequest(input);

    // THEN
    expect(preview).toEqual({ contactId: "c1", data: { a: 1 } });
    expect(test).toEqual({ to: "me@example.com", contactId: "c1", data: { a: 1 } });
    expect(context).toEqual({ contactId: "c1", data: { a: 1 } });
  });

  it("given the sample contact, when building the requests, then previews carry the sample and the context omits the contact", () => {
    // GIVEN
    const input = { contactId: null, data: {} };

    // WHEN
    const preview = previewRequest(input);
    const context = previewContextRequest(input);

    // THEN
    expect(preview).toEqual({ contact: { ...SAMPLE_CONTACT }, data: {} });
    expect(context).toEqual({ data: {} });
  });

  it("given two contexts, when keying them, then only equal contacts and data match", () => {
    // WHEN
    const same = previewContextKey({ contactId: "c1", data: { a: 1 } });
    const other = previewContextKey({ contactId: null, data: { a: 1 } });

    // THEN
    expect(same).toBe(previewContextKey({ contactId: "c1", data: { a: 1 } }));
    expect(other).not.toBe(same);
  });
});
