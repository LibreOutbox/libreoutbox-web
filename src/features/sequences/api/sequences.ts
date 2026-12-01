"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiList } from "@/lib/api/swr";

import { toApiDefinition } from "../lib/api-definition";
import type { SequenceDefinition } from "../lib/definition";

export const SEQUENCE_STATUSES = ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"] as const;
export type Sequence = Schema<"SequenceResponse">;
export type SequenceStatus = Sequence["status"];

export type SequenceInput = {
  key: string;
  name: string;
  description: string | null;
  definition: SequenceDefinition;
};

export const RUN_STATUSES = [
  "ACTIVE",
  "WAITING",
  "COMPLETED",
  "EXITED",
  "FAILED",
  "EXPIRED",
  "CANCELLED",
] as const;

export type SequenceRun = Schema<"RunResponse">;
export type SequenceRunSummary = Schema<"RunSummaryResponse">;
export type SequenceRunStep = Schema<"RunStepResponse">;
export type SequenceVersion = Schema<"SequenceVersionResponse">;
export type SequenceStats = Schema<"SequenceStatsResponse">;
export type ServerValidation = Schema<"SequenceValidationResponse">;

export const SEQUENCES_PATH = "/api/v1/sequences";

export function sequencePath(id: string) {
  return `${SEQUENCES_PATH}/${encodeURIComponent(id)}`;
}

export const SEQUENCE_SORT_FIELDS = ["createdAt", "key"] as const;

export function useSequences(query: {
  page: number;
  size: number;
  status?: string;
  q?: string;
  sort?: string[];
}) {
  return useApiList("/api/v1/sequences", {
    query: { ...query, status: (query.status || undefined) as SequenceStatus | undefined },
  });
}

export function useSequence(id: string) {
  return useApi("/api/v1/sequences/{id}", { params: { id } }, { revalidateOnFocus: false });
}

export function useSequenceVersions(id: string, enabled: boolean) {
  return useApiList(enabled ? "/api/v1/sequences/{id}/versions" : null, {
    params: { id },
    query: { page: 0, size: 50 },
  });
}

export function useSequenceStats(id: string) {
  return useApi("/api/v1/sequences/{id}/stats", { params: { id } });
}

/** Cursor-paged by start time (runs grow with every enrolment). */
export function useSequenceRuns(id: string, query: { cursor: string; status?: string }) {
  return useApiList(
    "/api/v1/sequences/{id}/runs",
    {
      params: { id },
      query: {
        size: 20,
        ...(query.cursor ? { cursor: query.cursor } : {}),
        status: (query.status || undefined) as SequenceRun["status"] | undefined,
      },
    },
    { refreshInterval: 15_000 },
  );
}

export function useSequenceRun(runId: string | null) {
  return useApi(runId ? "/api/v1/sequence-runs/{runId}" : null, {
    params: { runId: runId ?? "" },
  });
}

function toBody(input: Partial<SequenceInput>) {
  const { definition, description, ...rest } = input;

  return {
    ...rest,
    ...(description === undefined ? {} : { description: description ?? "" }),
    ...(definition ? { definition: toApiDefinition(definition) } : {}),
  };
}

export function createSequence(input: SequenceInput) {
  return api.post("/api/v1/sequences", {
    body: {
      ...toBody(input),
      key: input.key,
      name: input.name,
      definition: toApiDefinition(input.definition),
    },
  });
}

export function updateSequence(id: string, input: Partial<SequenceInput>) {
  return api.patch("/api/v1/sequences/{id}", { params: { id }, body: toBody(input) });
}

export function deleteSequence(id: string) {
  return api.delete("/api/v1/sequences/{id}", { params: { id } });
}

export function validateSequenceOnServer(definition: SequenceDefinition) {
  return api.post("/api/v1/sequences/validate", {
    body: { definition: toApiDefinition(definition) },
  });
}

export function changeSequenceState(id: string, action: "publish" | "pause" | "resume") {
  switch (action) {
    case "publish":
      return api.post("/api/v1/sequences/{id}/publish", { params: { id } });
    case "pause":
      return api.post("/api/v1/sequences/{id}/pause", { params: { id } });
    case "resume":
      return api.post("/api/v1/sequences/{id}/resume", { params: { id } });
  }
}

export function startSequenceRun(id: string, body: Schema<"StartRunRequest">) {
  return api.post("/api/v1/sequences/{id}/runs", { params: { id }, body });
}

export function cancelSequenceRun(runId: string) {
  return api.post("/api/v1/sequence-runs/{runId}/cancel", { params: { runId } });
}
