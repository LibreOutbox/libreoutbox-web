"use client";

import { ChevronDown } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const COMPOSE_COMMAND = "docker compose logs libreoutbox | grep -A 4 'setup code'";

/** Where the one-time setup code is printed; collapsed until asked for. */
export function SetupCodeHelp() {
  return (
    <Collapsible className="min-w-0 text-sm">
      <CollapsibleTrigger className="group inline-flex min-h-10 items-center gap-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline md:min-h-0">
        Where is the setup code?
        <ChevronDown
          className="size-4 transition-transform group-data-[state=open]:rotate-180"
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="min-w-0 space-y-2 pt-2 text-muted-foreground">
        <p>The server prints it in its log on first start. With Docker Compose:</p>
        <div className="flex min-w-0 items-center gap-2 rounded-md bg-muted px-2 py-1">
          <code className="min-w-0 flex-1 text-xs break-all">{COMPOSE_COMMAND}</code>
          <CopyButton value={COMPOSE_COMMAND} label="Copy command" variant="ghost" size="icon-sm" />
        </div>
        <p>
          It changes on every restart until setup is done, unless{" "}
          <code>LIBREOUTBOX_SETUP_CODE</code> is set.
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}
