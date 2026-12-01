import { onboardingProgress, onboardingSteps } from "./onboarding";

describe("onboarding", () => {
  it.each([
    [
      { hasProvider: false, hasPublishedTemplate: false, hasMessage: false, hasSequence: false },
      0,
      false,
    ],
    [
      { hasProvider: true, hasPublishedTemplate: true, hasMessage: false, hasSequence: false },
      2,
      false,
    ],
    [
      { hasProvider: true, hasPublishedTemplate: true, hasMessage: true, hasSequence: true },
      4,
      true,
    ],
  ])("given %j, when computing progress, then %i steps are done", (input, done, complete) => {
    // WHEN
    const progress = onboardingProgress(onboardingSteps(input));

    // THEN
    expect(progress).toEqual({ done, total: 4, complete });
  });

  it("given the steps, when listing, then they follow provider, template, message, sequence", () => {
    // WHEN
    const ids = onboardingSteps({
      hasProvider: false,
      hasPublishedTemplate: false,
      hasMessage: false,
      hasSequence: false,
    }).map((step) => step.id);

    // THEN
    expect(ids).toEqual(["provider", "template", "message", "sequence"]);
  });
});
