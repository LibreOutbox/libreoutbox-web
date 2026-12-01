"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiList } from "@/lib/api/swr";

export const CAMPAIGN_STATUSES = [
  "DRAFT",
  "SCHEDULED",
  "SENDING",
  "PAUSED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type Campaign = Schema<"CampaignResponse">;
export type CampaignStatus = Campaign["status"];
export type CampaignInput = Schema<"CreateCampaignRequest">;
export type CampaignUpdate = Schema<"UpdateCampaignRequest">;
export type CampaignGuardrails = Schema<"CampaignGuardrailsRequest">;
export type CampaignReport = Schema<"CampaignReportResponse">;
export type CampaignRecipient = Schema<"CampaignRecipientResponse">;
export type CampaignTestResult = Schema<"CampaignTestResultResponse">;

export const CAMPAIGNS_PATH = "/api/v1/campaigns";

export function campaignPath(id: string) {
  return `${CAMPAIGNS_PATH}/${encodeURIComponent(id)}`;
}

export const CAMPAIGN_SORT_FIELDS = ["createdAt", "name"] as const;

export function useCampaigns(query: {
  page: number;
  size: number;
  status?: string;
  q?: string;
  sort?: string[];
}) {
  return useApiList("/api/v1/campaigns", {
    query: { ...query, status: query.status as CampaignStatus | undefined },
  });
}

export function useCampaign(id: string) {
  return useApi(
    "/api/v1/campaigns/{id}",
    { params: { id } },
    // Keep progress fresh while the campaign is sending.
    { refreshInterval: (latest) => (latest?.status === "SENDING" ? 5000 : 0) },
  );
}

export function useCampaignReport(id: string, live: boolean) {
  return useApi(
    "/api/v1/campaigns/{id}/report",
    { params: { id } },
    { refreshInterval: live ? 5000 : 0 },
  );
}

/** Cursor-paged in capture order (a campaign can have millions of recipients). */
export function useCampaignRecipients(id: string, query: { cursor: string; status?: string }) {
  return useApiList("/api/v1/campaigns/{id}/recipients", {
    params: { id },
    query: {
      size: 20,
      ...(query.cursor ? { cursor: query.cursor } : {}),
      status: (query.status || undefined) as CampaignRecipient["status"] | undefined,
    },
  });
}

export function createCampaign(input: CampaignInput) {
  return api.post("/api/v1/campaigns", { body: input });
}

export function updateCampaign(id: string, input: CampaignUpdate) {
  return api.patch("/api/v1/campaigns/{id}", { params: { id }, body: input });
}

export function deleteCampaign(id: string) {
  return api.delete("/api/v1/campaigns/{id}", { params: { id } });
}

export function sendCampaignTest(id: string, emails: string[]) {
  return api.post("/api/v1/campaigns/{id}/test", { params: { id }, body: { emails } });
}

export function launchCampaign(id: string, body: Schema<"LaunchCampaignRequest">) {
  return api.post("/api/v1/campaigns/{id}/launch", { params: { id }, body });
}

export function changeCampaignState(
  id: string,
  action: "pause" | "resume" | "cancel",
  guardrails?: CampaignGuardrails,
) {
  switch (action) {
    case "pause":
      return api.post("/api/v1/campaigns/{id}/pause", { params: { id } });
    case "resume":
      return api.post("/api/v1/campaigns/{id}/resume", {
        params: { id },
        body: guardrails ? { guardrails } : {},
      });
    case "cancel":
      return api.post("/api/v1/campaigns/{id}/cancel", { params: { id } });
  }
}
