"use client";

import { KeyRound, Link2 } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";

import type { MessagePreviewLink } from "../api/messages";
import { isOpenableUrl, linkHost } from "../lib/links";
import { OpenLinkDialog } from "./open-link-dialog";

/**
 * The links of a previewed email. They are disabled inside the preview frame, so this list is the
 * only way to open one, and every link asks for confirmation first.
 */
export function PreviewLinksList({ links }: { links: readonly MessagePreviewLink[] }) {
  const [selected, setSelected] = useState<MessagePreviewLink | null>(null);

  if (links.length === 0) {
    return <p className="text-sm text-muted-foreground">This email has no links.</p>;
  }

  return (
    <>
      <ul className="divide-y rounded-md border" aria-label="Links in this email">
        {links.map((link, index) => (
          <li key={`${String(index)}-${link.url}`} className="flex items-start gap-2 p-2">
            <Link2 className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0 flex-1">
              {isOpenableUrl(link.url) ? (
                <button
                  type="button"
                  className="min-h-10 w-full text-left text-sm break-all hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                  onClick={() => {
                    setSelected(link);
                  }}
                >
                  <span className="font-medium">{linkHost(link.url)}</span>
                  <span className="block text-xs text-muted-foreground">{link.url}</span>
                </button>
              ) : (
                <p className="text-sm break-all text-muted-foreground">
                  {link.url} <span className="text-xs">(cannot be opened from the dashboard)</span>
                </p>
              )}
            </div>
            {link.possiblyOneTime ? (
              <Badge variant="outline" className="shrink-0 gap-1 font-normal">
                <KeyRound aria-hidden />
                May be one-time
              </Badge>
            ) : null}
          </li>
        ))}
      </ul>
      <OpenLinkDialog
        link={selected}
        onClose={() => {
          setSelected(null);
        }}
      />
    </>
  );
}
