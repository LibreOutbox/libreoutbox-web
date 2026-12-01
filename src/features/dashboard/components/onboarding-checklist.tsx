"use client";

import { CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useProviders } from "@/features/providers/api/providers";
import { useMessages } from "@/features/messages/api/messages";
import { useTemplates } from "@/features/templates/api/templates";
import { useSequences } from "@/features/sequences/api/sequences";
import { isNullish } from "@/lib/nullish";
import { cn } from "@/lib/utils";

import { onboardingProgress, onboardingSteps } from "../lib/onboarding";

/** Shown until every getting-started step is done. */
export function OnboardingChecklist() {
  const providers = useProviders();
  const templates = useTemplates({ page: 0, size: 100 });
  const messages = useMessages({ size: 1 });
  const sequences = useSequences({ page: 0, size: 1 });

  if (!providers.data || !templates.data || !messages.data || !sequences.data) {
    return null;
  }

  const steps = onboardingSteps({
    hasProvider: providers.data.items.length > 0,
    hasPublishedTemplate: templates.data.items.some(
      (template) => !isNullish(template.publishedRevision),
    ),
    hasMessage: messages.data.items.length > 0,
    hasSequence: sequences.data.items.length > 0,
  });
  const progress = onboardingProgress(steps);

  if (progress.complete) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Get started</CardTitle>
        <CardDescription>
          {progress.done} of {progress.total} done
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid gap-2 md:grid-cols-2">
          {steps.map((step) => (
            <li key={step.id}>
              <Link
                href={step.href}
                className={cn(
                  "flex gap-3 rounded-md border p-3 transition-colors hover:bg-accent",
                  step.done && "opacity-60",
                )}
              >
                {step.done ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Done" />
                ) : (
                  <Circle
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-label="To do"
                  />
                )}
                <span>
                  <span className="block text-sm font-medium">{step.title}</span>
                  <span className="block text-xs text-muted-foreground">{step.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
