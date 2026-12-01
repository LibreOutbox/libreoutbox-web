"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoTip } from "@/components/info-tip";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getErrorMessage } from "@/lib/api/errors";
import { formatNumber } from "@/lib/format";
import type { Predicate } from "@/lib/predicates/types";

import { useAudienceEstimate } from "../api/audiences";

/** Live recipient estimate, refreshed shortly after the definition stops changing. */
export function AudienceEstimateCard({ definition }: { definition: Predicate | null }) {
  const debounced = useDebouncedValue(definition, 500);
  const { data, error, isLoading } = useAudienceEstimate(debounced);

  return (
    <Card aria-live="polite">
      <CardHeader>
        <CardTitle className="flex items-center gap-1 text-sm">
          Estimated recipients <InfoTip term="estimate" label="About the estimate" />
        </CardTitle>
        <CardDescription>Contacts matching now.</CardDescription>
      </CardHeader>
      <CardContent>
        {definition === null ? (
          <p className="text-sm text-muted-foreground">Fix the definition to see an estimate.</p>
        ) : error ? (
          <p role="alert" className="text-sm text-destructive">
            {getErrorMessage(error)}
          </p>
        ) : isLoading || !data ? (
          <Skeleton className="h-16" />
        ) : (
          <dl className="space-y-2 text-sm">
            <div className="flex items-baseline justify-between">
              <dt className="text-muted-foreground">Eligible</dt>
              <dd className="font-mono text-2xl font-semibold tabular-nums">
                {formatNumber(data.eligible)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Matched</dt>
              <dd className="font-mono tabular-nums">{formatNumber(data.matched)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Excluded: unsubscribed</dt>
              <dd className="font-mono tabular-nums">{formatNumber(data.excludedUnsubscribed)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Excluded: suppressed</dt>
              <dd className="font-mono tabular-nums">{formatNumber(data.excludedSuppressed)}</dd>
            </div>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
