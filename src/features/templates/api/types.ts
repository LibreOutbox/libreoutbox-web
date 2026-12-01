import { type Schema } from "@/lib/api/openapi";

export const TEMPLATE_CATEGORIES = ["TRANSACTIONAL", "MARKETING"] as const;

export type Template = Schema<"TemplateResponse">;
export type TemplateCategory = Template["category"];
export type TemplateInput = Schema<"CreateTemplateRequest">;
export type TemplateUpdate = Schema<"UpdateTemplateRequest">;
export type TemplateTestResult = Schema<"TemplateTestResponse">;
export type TemplatePreview = Schema<"TemplatePreviewResponse">;
export type TemplatePreviewRequest = Schema<"PreviewTemplateRequest">;
export type TemplateRevisionSummary = Schema<"TemplateRevisionSummaryResponse">;
export type TemplateRevision = Schema<"TemplateRevisionResponse">;

export type Partial = Schema<"PartialResponse">;
export type PartialUsage = Schema<"PartialUsageResponse">;
export type PartialRevisionSummary = Schema<"PartialRevisionSummaryResponse">;
export type PartialRevision = Schema<"PartialRevisionResponse">;
export type PartialInput = Schema<"CreatePartialRequest">;
export type PartialUpdate = Schema<"UpdatePartialRequest">;

export type PreviewContext = Schema<"TemplatePreviewContextResponse">;
export type PreviewContextUpdate = Schema<"UpdateTemplatePreviewContextRequest">;
export type TemplateVariables = Schema<"TemplateVariablesResponse">;
