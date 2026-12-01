"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { ErrorState } from "@/components/error-state";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatPercent } from "@/lib/format";

import { useCampaignReport } from "../api/campaigns";
import { funnel, progress, reportRates } from "../lib/report-metrics";

const chartConfig = { value: { label: "Contacts", color: "var(--chart-1)" } } satisfies ChartConfig;

export function CampaignReport({ campaignId, live }: { campaignId: string; live: boolean }) {
  const { data: report, error, mutate } = useCampaignReport(campaignId, live);

  if (error && !report) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!report) {
    return <Skeleton className="h-64" />;
  }

  const rates = reportRates(report);

  return (
    <div className="space-y-6">
      {live ? (
        <div className="space-y-1">
          <div className="flex justify-between text-sm">
            <span>Progress</span>
            <span className="font-mono">{formatPercent(progress(report))}</span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress(report) * 100)}
            aria-label="Sending progress"
          >
            <div
              className="h-full bg-brand transition-all"
              style={{ width: `${progress(report) * 100}%` }}
            />
          </div>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard
          label="Recipients"
          value={formatNumber(report.recipients)}
          hint={`${formatNumber(report.skipped)} skipped`}
        />
        <StatCard
          label="Delivered"
          value={formatNumber(report.delivered)}
          hint={`${formatPercent(rates.delivery)} of submitted`}
        />
        <StatCard
          label="Opened"
          value={formatNumber(report.opened)}
          hint={`${formatPercent(rates.open)} open rate`}
        />
        <StatCard
          label="Clicked"
          value={formatNumber(report.clicked)}
          hint={`${formatPercent(rates.click)} click rate`}
        />
        <StatCard
          label="Failed"
          value={formatNumber(report.failed)}
          hint={`${formatNumber(report.queued)} still queued`}
        />
        <StatCard
          label="Bounced"
          value={formatNumber(report.bounced)}
          hint={`${formatPercent(rates.bounce)} bounce rate`}
        />
        <StatCard
          label="Complaints"
          value={formatNumber(report.complained)}
          hint={`${formatPercent(rates.complaint)} complaint rate`}
        />
        <StatCard
          label="Unsubscribed"
          value={formatNumber(report.unsubscribed)}
          hint={formatPercent(rates.unsubscribe)}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
            <BarChart data={funnel(report)} accessibilityLayer>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={40} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" fill="var(--color-value)" radius={4} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
