"use client";

import { Mail, MousePointerClick, Send, ShieldAlert, Users, Route } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentWorkspace } from "@/lib/auth/use-current-workspace";
import { formatNumber, formatPercent, safeRatio } from "@/lib/format";

import { STATS_PERIODS, useStatsOverview, type StatsPeriod } from "../api/stats";
import { ActivityChart } from "./activity-chart";
import { OnboardingChecklist } from "./onboarding-checklist";
import { RecentMessages } from "./recent-messages";

export function DashboardPage() {
  const workspace = useCurrentWorkspace();
  const [days, setDays] = useState<StatsPeriod>(30);
  const { data: stats, error, isLoading, mutate } = useStatsOverview(days);
  const totals = stats?.totals;

  return (
    <div className="space-y-6">
      <PageHeader
        title={workspace ? workspace.name : "Dashboard"}
        actions={
          <NativeSelect
            aria-label="Period"
            value={String(days)}
            onChange={(event) => {
              setDays(Number(event.target.value) as StatsPeriod);
            }}
          >
            {STATS_PERIODS.map((period) => (
              <NativeSelectOption key={period} value={String(period)}>
                Last {period} days
              </NativeSelectOption>
            ))}
          </NativeSelect>
        }
      />
      <OnboardingChecklist />
      {error && !stats ? (
        <ErrorState error={error} onRetry={() => void mutate()} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <StatCard
              label="Sent"
              icon={Send}
              loading={isLoading}
              value={formatNumber(totals?.sent)}
            />
            <StatCard
              label="Delivered"
              icon={Mail}
              loading={isLoading}
              value={formatNumber(totals?.delivered)}
              hint={
                totals
                  ? `${formatPercent(safeRatio(totals.delivered, totals.sent))} of sent`
                  : undefined
              }
            />
            <StatCard
              label="Opened"
              icon={Mail}
              loading={isLoading}
              value={formatNumber(totals?.opened)}
              hint={
                totals
                  ? `${formatPercent(safeRatio(totals.opened, totals.delivered))} open rate`
                  : undefined
              }
            />
            <StatCard
              label="Clicked"
              icon={MousePointerClick}
              loading={isLoading}
              value={formatNumber(totals?.clicked)}
              hint={
                totals
                  ? `${formatPercent(safeRatio(totals.clicked, totals.delivered))} click rate`
                  : undefined
              }
            />
            <StatCard
              label="Bounced / failed"
              icon={ShieldAlert}
              loading={isLoading}
              value={
                totals ? `${formatNumber(totals.bounced)} / ${formatNumber(totals.failed)}` : "—"
              }
            />
            <StatCard
              label="Contacts"
              icon={Users}
              loading={isLoading}
              value={formatNumber(stats?.contacts)}
              hint={
                stats
                  ? `${formatNumber(stats.activeSequences)} active sequence${stats.activeSequences === 1 ? "" : "s"}`
                  : undefined
              }
            />
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Activity</CardTitle>
                <CardDescription>Sent, opened and clicked per day.</CardDescription>
              </CardHeader>
              <CardContent>
                {stats ? <ActivityChart series={stats.series} /> : <Skeleton className="h-64" />}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Recent emails</CardTitle>
                <Link
                  href="/messages"
                  className="inline-flex min-h-10 items-center text-xs text-muted-foreground hover:underline md:min-h-0"
                >
                  View all
                </Link>
              </CardHeader>
              <CardContent>
                <RecentMessages />
              </CardContent>
            </Card>
          </div>
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Route className="size-3.5" aria-hidden /> Open and click rates depend on tracking
            support in recipients’ mail clients.
          </p>
        </>
      )}
    </div>
  );
}
