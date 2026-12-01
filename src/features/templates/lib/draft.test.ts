import { buildTemplate } from "@/testing/fixtures";

import { draftChanges, isSameDraft, toDraftContent } from "./draft";

describe("draftChanges", () => {
  it("given an edited draft, when diffing, then only changed fields are sent", () => {
    // GIVEN
    const saved = toDraftContent(buildTemplate({ preheader: "Hi" }));

    // WHEN
    const changes = draftChanges(saved, { ...saved, html: "<p>New</p>", preheader: "" });

    // THEN
    expect(changes).toEqual({ html: "<p>New</p>", preheader: "" });
  });

  it("given an unchanged draft, when comparing, then it is the same", () => {
    // GIVEN
    const saved = toDraftContent(buildTemplate());

    // WHEN
    const same = isSameDraft(saved, { ...saved });

    // THEN
    expect(same).toBe(true);
    expect(saved.text).toBe("");
  });
});
