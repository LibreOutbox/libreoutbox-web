"use client";

import {
  Activity,
  FileCode2,
  Inbox,
  Megaphone,
  Users,
  UsersRound,
  Webhook,
  Route,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getErrorMessage } from "@/lib/api/errors";

import { useQuickSearch, type SearchHitType } from "../api/search";
import { groupSearchHits, searchHitHref } from "../lib/search-hits";

const ICONS: Record<SearchHitType, LucideIcon> = {
  CONTACT: Users,
  MESSAGE: Inbox,
  EVENT: Activity,
  CAMPAIGN: Megaphone,
  TEMPLATE: FileCode2,
  SEQUENCE: Route,
  AUDIENCE: UsersRound,
  WEBHOOK: Webhook,
};

export const QUICK_SEARCH_DEBOUNCE_MS = 250;

type QuickSearchDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function StatusLine({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground"
    >
      {children}
    </p>
  );
}

/** Command-palette style search over `GET /search`, grouped by type; Enter opens the hit. */
export function QuickSearchDialog({ open, onOpenChange }: QuickSearchDialogProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, QUICK_SEARCH_DEBOUNCE_MS).trim();
  const { data, error, isLoading } = useQuickSearch(open ? debounced : "");
  const settled = data?.query === debounced;
  const groups = settled ? groupSearchHits(data.hits) : [];

  function close(next: boolean) {
    onOpenChange(next);

    if (!next) {
      setQuery("");
    }
  }

  function status() {
    if (!query.trim()) {
      return (
        <StatusLine>
          Find contacts, emails, events, campaigns and more by ID, email, key or name.
        </StatusLine>
      );
    }

    if (error && !settled) {
      return <StatusLine>{getErrorMessage(error)}</StatusLine>;
    }

    if (isLoading || debounced !== query.trim() || !settled) {
      return (
        <StatusLine>
          <Spinner aria-hidden /> Searching…
        </StatusLine>
      );
    }

    return groups.length === 0 ? <StatusLine>No results for “{debounced}”.</StatusLine> : null;
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:top-[15%] sm:max-w-lg sm:translate-y-0">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">
          Search by ID, email address, key or name. Use the arrow keys to choose a result.
        </DialogDescription>
        <Command shouldFilter={false} label="Search" className="max-sm:h-dvh">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Search by ID, email, key or name…"
            aria-label="Search"
          />
          <CommandList className="max-sm:max-h-none max-sm:flex-1">
            {status()}
            {groups.map((group) => {
              const Icon = ICONS[group.type];

              return (
                <CommandGroup key={group.type} heading={group.label}>
                  {group.hits.map((hit) => (
                    <CommandItem
                      key={`${hit.type}-${hit.id}`}
                      value={`${hit.type}-${hit.id}`}
                      className="min-h-10"
                      onSelect={() => {
                        close(false);
                        router.push(searchHitHref(hit));
                      }}
                    >
                      <Icon aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{hit.label}</span>
                      {hit.secondaryLabel ? (
                        <span className="max-w-[40%] truncate text-xs text-muted-foreground">
                          {hit.secondaryLabel}
                        </span>
                      ) : null}
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
