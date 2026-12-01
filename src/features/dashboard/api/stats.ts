"use client";

import { type Schema } from "@/lib/api/openapi";
import { useApi } from "@/lib/api/swr";

export type StatsOverview = Schema<"StatsOverviewResponse">;

export const STATS_PERIODS = [7, 30, 90] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];

export function useStatsOverview(days: StatsPeriod) {
  return useApi("/api/v1/stats/overview", { query: { days } });
}
