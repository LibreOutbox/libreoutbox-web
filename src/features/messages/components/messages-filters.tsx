"use client";

import { X } from "lucide-react";
import { useId } from "react";

import { InfoTip } from "@/components/info-tip";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useCampaigns } from "@/features/campaigns/api/campaigns";
import { useTemplates } from "@/features/templates/api/templates";
import { humanizeEnum } from "@/lib/format";

import { MESSAGE_ORIGINS, MESSAGE_STATUSES } from "../api/messages";

export const MESSAGE_FILTER_NAMES = [
  "status",
  "origin",
  "templateKey",
  "campaignId",
  "contactId",
  "from",
  "to",
] as const;

export type MessageFilterName = (typeof MESSAGE_FILTER_NAMES)[number];

type MessagesFiltersProps = {
  q: string;
  filters: Record<MessageFilterName, string>;
  onQueryChange: (value: string) => void;
  onFilterChange: (name: MessageFilterName, value: string) => void;
};

/** Filter options come from the first page (100) of templates and campaigns. */
const OPTION_PAGE = { page: 0, size: 100 };

/** Search and filters of the messages log; every filter is an exact, indexed match on the server. */
export function MessagesFilters({
  q,
  filters,
  onQueryChange,
  onFilterChange,
}: MessagesFiltersProps) {
  const fromId = useId();
  const toId = useId();
  const { data: templates } = useTemplates(OPTION_PAGE);
  const { data: campaigns } = useCampaigns(OPTION_PAGE);

  return (
    <div className="mb-3 space-y-2">
      <div className="flex items-center gap-2">
        <SearchInput
          value={q}
          onSearch={onQueryChange}
          placeholder="Message ID, recipient, idempotency key…"
          label="Search messages"
        />
        <InfoTip label="What you can search">
          <p className="mb-1">Exact matches only:</p>
          <ul className="list-disc pl-4">
            <li>Message ID</li>
            <li>Recipient email address</li>
            <li>Idempotency key</li>
            <li>Provider message ID</li>
            <li>Origin reference (sequence step or correlation ID)</li>
          </ul>
        </InfoTip>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
        <NativeSelect
          aria-label="Status"
          className="w-full sm:w-auto"
          value={filters.status}
          onChange={(event) => {
            onFilterChange("status", event.target.value);
          }}
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {MESSAGE_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {humanizeEnum(status)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Origin"
          className="w-full sm:w-auto"
          value={filters.origin}
          onChange={(event) => {
            onFilterChange("origin", event.target.value);
          }}
        >
          <NativeSelectOption value="">All origins</NativeSelectOption>
          {MESSAGE_ORIGINS.map((origin) => (
            <NativeSelectOption key={origin} value={origin}>
              {humanizeEnum(origin)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Template"
          className="w-full sm:w-auto"
          value={filters.templateKey}
          onChange={(event) => {
            onFilterChange("templateKey", event.target.value);
          }}
        >
          <NativeSelectOption value="">All templates</NativeSelectOption>
          {filters.templateKey &&
          !templates?.items.some((template) => template.key === filters.templateKey) ? (
            <NativeSelectOption value={filters.templateKey}>
              {filters.templateKey}
            </NativeSelectOption>
          ) : null}
          {(templates?.items ?? []).map((template) => (
            <NativeSelectOption key={template.id} value={template.key}>
              {template.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Campaign"
          className="w-full sm:w-auto"
          value={filters.campaignId}
          onChange={(event) => {
            onFilterChange("campaignId", event.target.value);
          }}
        >
          <NativeSelectOption value="">All campaigns</NativeSelectOption>
          {filters.campaignId &&
          !campaigns?.items.some((campaign) => campaign.id === filters.campaignId) ? (
            <NativeSelectOption value={filters.campaignId}>
              Campaign {filters.campaignId.slice(0, 8)}…
            </NativeSelectOption>
          ) : null}
          {(campaigns?.items ?? []).map((campaign) => (
            <NativeSelectOption key={campaign.id} value={campaign.id}>
              {campaign.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <div className="grid gap-1">
          <Label htmlFor={fromId} className="text-xs text-muted-foreground">
            Created from
          </Label>
          <Input
            id={fromId}
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(event) => {
              onFilterChange("from", event.target.value);
            }}
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor={toId} className="text-xs text-muted-foreground">
            Created to
          </Label>
          <Input
            id={toId}
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(event) => {
              onFilterChange("to", event.target.value);
            }}
          />
        </div>
        {filters.contactId ? (
          <Button
            variant="secondary"
            size="sm"
            className="min-h-10 sm:min-h-8"
            onClick={() => {
              onFilterChange("contactId", "");
            }}
          >
            Contact {filters.contactId.slice(0, 8)}…
            <X data-icon="inline-end" aria-hidden />
            <span className="sr-only">Clear contact filter</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
