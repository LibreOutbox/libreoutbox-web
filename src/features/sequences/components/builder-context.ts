"use client";

import { createContext, useContext } from "react";

import type { ValidationIssue } from "../lib/validation";

export type BuilderContextValue = {
  issuesByStep: ReadonlyMap<string, ValidationIssue[]>;
  triggerIssues: readonly ValidationIssue[];
};

export const BuilderContext = createContext<BuilderContextValue>({
  issuesByStep: new Map(),
  triggerIssues: [],
});

export function useBuilderIssues() {
  return useContext(BuilderContext);
}
