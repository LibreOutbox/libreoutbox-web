"use client";

import { Check, ChevronsUpDown, UserRound } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { useContact, useContacts } from "@/features/contacts/api/contacts";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { getErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

import { SAMPLE_CONTACT } from "../lib/preview-context";

export const CONTACT_SEARCH_DEBOUNCE_MS = 250;
const RESULT_SIZE = 20;

type ContactPickerProps = {
  /** The chosen contact, or null for the sample contact. */
  value: string | null;
  onChange: (contactId: string | null) => void;
  disabled?: boolean;
  /** Id of the visible label. */
  labelledBy: string;
};

/**
 * Searchable contact combobox for previews. The search is the contacts list's `q` (start of the
 * email address, external ID or contact ID) and shows the first page of matches; the sample
 * contact is always available.
 */
export function ContactPicker({ value, onChange, disabled, labelledBy }: ContactPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const listId = useId();
  const search = useDebouncedValue(query.trim(), CONTACT_SEARCH_DEBOUNCE_MS);
  const { data, error, isLoading } = useContacts(
    open ? { page: 0, size: RESULT_SIZE, ...(search ? { q: search } : {}) } : null,
  );
  const { data: selected } = useContact(value);
  const contacts = data?.items ?? [];
  const label = value ? (selected?.email ?? "Loading contact…") : "Sample contact";

  function choose(contactId: string | null) {
    onChange(contactId);
    setOpen(false);
    setQuery("");
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-labelledby={labelledBy}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className="flex min-w-0 items-center gap-2">
            <UserRound className="text-muted-foreground" aria-hidden />
            <span className="truncate">{label}</span>
          </span>
          <ChevronsUpDown className="opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <Command shouldFilter={false} label="Search contacts">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Email, external ID or contact ID…"
            aria-label="Search contacts"
          />
          <CommandList id={listId}>
            <CommandGroup>
              <CommandItem
                value="sample"
                onSelect={() => {
                  choose(null);
                }}
              >
                <Check className={cn(value ? "invisible" : undefined)} aria-hidden />
                <span className="flex min-w-0 flex-col">
                  <span>Sample contact</span>
                  <span className="text-xs text-muted-foreground">
                    {SAMPLE_CONTACT.email}, no attributes
                  </span>
                </span>
              </CommandItem>
            </CommandGroup>
            <CommandGroup heading="Contacts">
              {isLoading || search !== query.trim() ? (
                <p
                  role="status"
                  className="flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground"
                >
                  <Spinner aria-hidden /> Searching…
                </p>
              ) : null}
              {error ? (
                <p role="alert" className="px-2 py-3 text-sm text-destructive">
                  {getErrorMessage(error)}
                </p>
              ) : null}
              {!isLoading && !error && contacts.length === 0 ? (
                <p className="px-2 py-3 text-sm text-muted-foreground">No matching contacts.</p>
              ) : null}
              {contacts.map((contact) => (
                <CommandItem
                  key={contact.id}
                  value={contact.id}
                  onSelect={() => {
                    choose(contact.id);
                  }}
                >
                  <Check className={cn(value !== contact.id && "invisible")} aria-hidden />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{contact.email}</span>
                    {contact.externalId ? (
                      <span className="truncate text-xs text-muted-foreground">
                        {contact.externalId}
                      </span>
                    ) : null}
                  </span>
                </CommandItem>
              ))}
              {data?.page.hasNext ? (
                <p className="px-2 py-2 text-xs text-muted-foreground">
                  Showing the first {RESULT_SIZE}. Type to narrow the search.
                </p>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
