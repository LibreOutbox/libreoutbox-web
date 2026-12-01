"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

type SearchInputProps = {
  value: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  label?: string;
  /** Delay after the last keystroke before the search applies (Enter applies at once). */
  debounceMs?: number;
};

export const SEARCH_DEBOUNCE_MS = 300;

/** Search box that applies once typing pauses (or on Enter), so lists do not refetch per keystroke. */
export function SearchInput({
  value,
  onSearch,
  placeholder = "Search…",
  label = "Search",
  debounceMs = SEARCH_DEBOUNCE_MS,
}: SearchInputProps) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );

  function apply(next: string) {
    clearTimeout(timer.current);

    if (next.trim() !== value) {
      onSearch(next);
    }
  }

  return (
    <form
      role="search"
      className="w-full sm:max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        apply(draft);
      }}
    >
      <InputGroup>
        <InputGroupAddon>
          <Search aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          aria-label={label}
          placeholder={placeholder}
          value={draft}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => {
              apply(next);
            }, debounceMs);
          }}
        />
      </InputGroup>
    </form>
  );
}
