"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";

import { isQuickSearchShortcut } from "../lib/search-hits";
import { QuickSearchDialog } from "./quick-search-dialog";

/** The header's search button; Cmd+K (macOS) or Ctrl+K opens it from anywhere. */
export function QuickSearch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isQuickSearchShortcut(event)) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="min-h-10 gap-2 text-muted-foreground sm:min-h-8 sm:w-56 sm:justify-start"
        onClick={() => {
          setOpen(true);
        }}
      >
        <Search aria-hidden />
        <span className="max-sm:sr-only">Search…</span>
        <Kbd className="ml-auto hidden sm:inline-flex" aria-hidden>
          ⌘K
        </Kbd>
      </Button>
      <QuickSearchDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
