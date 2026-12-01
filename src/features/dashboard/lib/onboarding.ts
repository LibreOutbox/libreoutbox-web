export type OnboardingStep = {
  id: string;
  title: string;
  description: string;
  href: string;
  done: boolean;
};

export type OnboardingInput = {
  hasProvider: boolean;
  hasPublishedTemplate: boolean;
  hasMessage: boolean;
  hasSequence: boolean;
};

/** The getting-started checklist: provider → template → first email → sequence. */
export function onboardingSteps(input: OnboardingInput): OnboardingStep[] {
  return [
    {
      id: "provider",
      title: "Add a provider",
      description: "Connect an email provider to start sending.",
      href: "/providers",
      done: input.hasProvider,
    },
    {
      id: "template",
      title: "Create and publish a template",
      description: "Write your first email with Handlebars variables and partials.",
      href: "/templates",
      done: input.hasPublishedTemplate,
    },
    {
      id: "message",
      title: "Send a test email",
      description: "Send from the dashboard or with POST /api/v1/messages.",
      href: "/messages",
      done: input.hasMessage,
    },
    {
      id: "sequence",
      title: "Build a sequence",
      description: "Automate a welcome series on user.signed_up.",
      href: "/sequences",
      done: input.hasSequence,
    },
  ];
}

export function onboardingProgress(steps: readonly OnboardingStep[]): {
  done: number;
  total: number;
  complete: boolean;
} {
  const done = steps.filter((step) => step.done).length;

  return { done, total: steps.length, complete: done === steps.length };
}
